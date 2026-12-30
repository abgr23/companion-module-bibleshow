'use strict'

const { InstanceBase, InstanceStatus, runEntrypoint } = require('@companion-module/base')
const { getConfigFields } = require('./src/config')
const { BibleShowClient } = require('./src/client')
const { getActions } = require('./src/actions')
const { getFeedbacks } = require('./src/feedbacks')
const { VARIABLE_DEFINITIONS, getVariableValues } = require('./src/variables')
const { getPresets } = require('./src/presets')
const {
	FONT_STEPS,
	clampPickerPage,
	ensurePickerFocusPage,
	getSlotInfo,
	getPickerTotalPages,
	formatBookLabel,
	adjustFontSize,
} = require('./src/picker')
const {
	getDefaultHistoryFilePath,
	loadHistoryFromFile,
	saveHistoryToFile,
	pushHistoryItem,
	getHistoryTotalPages,
	getHistorySlotInfo,
} = require('./src/history')
const {
	TSK_SLOTS,
	loadTskDatabase,
	getCrossReferences,
	getTskTotalPages,
	getTskSlotInfo,
	splitVerseIntoChunks,
} = require('./src/tsk')
const UpgradeScripts = require('./src/upgrades')

class BibleShowInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.config = {}
		this.client = new BibleShowClient()
		this.pollTimer = null
		this.pollInFlight = false
		this.connected = false
		this.stateRev = 0
		this.lastStateSignature = ''
		this.availableVersions = []
		this.discoveredBooks = []
		this.fontOffset = 0
		this.verseFontSize = ''
		this.refFontSize = ''
		this.history = []
		this.historyPage = 0
		this.historySavedFlash = false
		this.historySavedTimer = null
		this.verseTextCache = new Map() // Bounded cache populated from chapter views (just like API v1 /chapter verses[])
		this.showVerseTextOverride = undefined
		this.tsk = {
			page: 0,
			pageSize: TSK_SLOTS,
			lastKey: '',
			pinned: false,
			sourceBook: 0,
			sourceChapter: 0,
			sourceVerse: 0,
			sourceText: '',
			selectedBook: 0,
			selectedChapter: 0,
			selectedVerse: 0,
			selectedText: '',
			textChunk: 0,
			stripPage: 0,
		}
		this.currentTskRefs = []
		this.picker = {
			mode: 'books', // 'books' | 'chapters' | 'verses'
			page: 0,
			selectedBook: 43, // John
			selectedChapter: 1,
			tapMode: 'shw', // 'shw' | 'prv'
			initializedFromLive: false,
		}
		this.state = {
			isChapterView: false,
			title: '',
			reference: '',
			version: '',
			book: 0,
			bookName: '',
			bookAbbr: '',
			bookUsfm: '',
			chapter: 0,
			verse: 0,
			verseText: '',
			verseCount: 0,
			state: 'idle',
			display: 'hidden',
			autoplay: false,
			isLive: false,
			can: {
				show: false,
				hide: false,
				freeze: false,
				prevVerse: false,
				nextVerse: false,
				prevChapter: false,
				nextChapter: false,
			},
		}
	}

	async init(config) {
		this.config = config || {}
		this.updateClientConfig()
		this.history = loadHistoryFromFile(getDefaultHistoryFilePath(this.config), (lvl, msg) =>
			this.log(lvl, msg)
		)
		loadTskDatabase((lvl, msg) => this.log(lvl, msg))
		this.setVariableDefinitions(VARIABLE_DEFINITIONS)
		this.initDefinitions()
		this.setVariableValues(getVariableValues(this))

		this.updateStatus(InstanceStatus.Connecting)
		await this.refreshCatalog()
		await this.refreshState()
		await this.refreshVerseFontSize()
		this.startPolling()
	}

	async configUpdated(config) {
		const prevHistoryFile = getDefaultHistoryFilePath(this.config)
		this.config = config || {}
		const nextHistoryFile = getDefaultHistoryFilePath(this.config)
		if (nextHistoryFile !== prevHistoryFile) {
			this.history = loadHistoryFromFile(nextHistoryFile, (lvl, msg) => this.log(lvl, msg))
			this.historyPage = 0
		}
		this.stopPolling()
		this.updateClientConfig()
		this.updateStatus(InstanceStatus.Connecting)
		await this.refreshCatalog()
		await this.refreshState()
		await this.refreshVerseFontSize()
		this.startPolling()
	}

	async destroy() {
		this.stopPolling()
		if (this.historySavedTimer) {
			clearTimeout(this.historySavedTimer)
			this.historySavedTimer = null
		}
		this.log('debug', 'BibleShow module destroyed')
	}

	getConfigFields() {
		return getConfigFields()
	}

	updateClientConfig() {
		this.client.updateConnection({
			host: this.config.host || '127.0.0.1',
			port: Number(this.config.port) || 8282,
			fontPort: Number(this.config.fontBridgePort) || 8283,
			timeoutMs: Number(this.config.timeout) || 5000,
		})
	}

	initDefinitions() {
		this.setActionDefinitions(getActions(this))
		this.setFeedbackDefinitions(getFeedbacks(this))
		this.setPresetDefinitions(getPresets(this))
	}

	startPolling() {
		this.stopPolling()
		if (this.config.enablePolling === false) return
		const interval = Math.max(250, Number(this.config.pollInterval) || 1000)
		this.pollTimer = setInterval(() => {
			if (this.pollInFlight) return
			this.refreshState()
		}, interval)
	}

	stopPolling() {
		if (this.pollTimer) {
			clearInterval(this.pollTimer)
			this.pollTimer = null
		}
	}

	setConnectionState(isConnected, errorMsg) {
		if (isConnected) {
			if (!this.connected) {
				this.log('info', `Connected to BibleShow at ${this.client.host}:${this.client.port}`)
			}
			this.connected = true
			this.updateStatus(InstanceStatus.Ok)
		} else {
			if (this.connected) {
				this.log('warn', `Lost connection to BibleShow: ${errorMsg || 'unknown error'}`)
			}
			this.connected = false
			this.lastStateSignature = ''
			this.updateStatus(InstanceStatus.ConnectionFailure, errorMsg || 'Connection failed')
		}
	}

	applyParsedState(parsed) {
		if (!parsed) return
		const prev = this.state

		// When BibleShow returns a non-chapter page (like books list), preserve last known book/chapter/verse
		if (parsed.isChapterView) {
			this.state = {
				...parsed,
				version: parsed.version || prev.version,
				book: parsed.book || prev.book,
				bookName: parsed.bookName || prev.bookName,
				bookAbbr: parsed.bookAbbr || prev.bookAbbr,
				bookUsfm: parsed.bookUsfm || prev.bookUsfm,
				chapter: parsed.chapter || prev.chapter,
			}
			// Populate bounded verseTextCache from chapter HTML verses[] { n, t }
			if (Array.isArray(parsed.verses) && this.state.book > 0 && this.state.chapter > 0) {
				const verKey = String(this.state.version || '').toUpperCase()
				for (const v of parsed.verses) {
					if (!v || !v.n || !v.t) continue
					if (verKey) this.verseTextCache.set(`${verKey}:${this.state.book}:${this.state.chapter}:${v.n}`, v.t)
					this.verseTextCache.set(`${this.state.book}:${this.state.chapter}:${v.n}`, v.t)
				}
				// Keep cache bounded (~4000 keys)
				while (this.verseTextCache.size > 4000) {
					const oldestKey = this.verseTextCache.keys().next().value
					this.verseTextCache.delete(oldestKey)
				}
			}
			// Seed picker on first live read, and follow BibleShow when book/chapter/verse changes (just like Beta!)
			const prevBook = prev.book || 0
			const prevChapter = prev.chapter || 0
			const prevVerse = prev.verse || 0
			const bookChanged = this.state.book > 0 && this.state.book !== prevBook
			const chapterChanged = this.state.chapter > 0 && this.state.chapter !== prevChapter
			const verseChanged = this.state.verse > 0 && this.state.verse !== prevVerse
			if (!this.picker.initializedFromLive && this.state.book > 0) {
				this.picker.selectedBook = this.state.book
				this.picker.selectedChapter = this.state.chapter || 1
				this.picker.initializedFromLive = true
				if (this.picker.mode === 'verses') {
					ensurePickerFocusPage(this, this.state.verse || 1)
				} else if (this.picker.mode === 'chapters') {
					ensurePickerFocusPage(this, this.state.chapter || 1)
				} else {
					ensurePickerFocusPage(this, this.picker.selectedBook)
				}
			} else if (this.picker.initializedFromLive && (bookChanged || chapterChanged || verseChanged)) {
				if (bookChanged || chapterChanged) {
					this.picker.selectedBook = this.state.book || this.picker.selectedBook
					this.picker.selectedChapter = this.state.chapter || 1
				}
				if (this.picker.mode === 'verses') {
					ensurePickerFocusPage(this, this.state.verse || 1)
				} else if (this.picker.mode === 'chapters' && (bookChanged || chapterChanged)) {
					ensurePickerFocusPage(this, this.picker.selectedChapter)
				} else if (this.picker.mode === 'books' && bookChanged) {
					ensurePickerFocusPage(this, this.picker.selectedBook)
				}
			}
			// Auto-record history when viewing/showing a verse (including snippet text!)
			if (
				this.config.autoHistory !== false &&
				this.state.book > 0 &&
				this.state.chapter > 0 &&
				this.state.verse > 0 &&
				(this.state.state === 'showing' || this.state.state === 'preview' || this.state.state === 'frozen')
			) {
				pushHistoryItem(this.history, {
					version: this.state.version,
					book: this.state.book,
					chapter: this.state.chapter,
					verse: this.state.verse,
					text: this.state.verseText || '',
				})
			}
			// Refresh TSK cross-references when current verse changes (unless pinned to a source verse!)
			const tskKey = `${this.state.book}:${this.state.chapter}:${this.state.verse}`
			if (
				!this.tsk.pinned &&
				this.state.book > 0 &&
				this.state.chapter > 0 &&
				this.state.verse > 0
			) {
				if (tskKey !== this.tsk.lastKey) {
					this.setTskSource(this.state.book, this.state.chapter, this.state.verse, false)
				}
				// Keep TSK verse display synced to active verse when not pinned (just like Beta!)
				this.tsk.selectedBook = this.state.book
				this.tsk.selectedChapter = this.state.chapter
				this.tsk.selectedVerse = this.state.verse
				this.tsk.selectedText = this.state.verseText || ''
				this.tsk.textChunk = 0
				this.tsk.stripPage = 0
			} else if (
				this.tsk.selectedBook === this.state.book &&
				this.tsk.selectedChapter === this.state.chapter &&
				this.tsk.selectedVerse === this.state.verse &&
				this.state.verseText
			) {
				this.tsk.selectedText = this.state.verseText
			}
			if (
				this.tsk.sourceBook === this.state.book &&
				this.tsk.sourceChapter === this.state.chapter &&
				this.tsk.sourceVerse === this.state.verse &&
				this.state.verseText
			) {
				this.tsk.sourceText = this.state.verseText
			}
		} else if (parsed.version) {
			this.state = {
				...prev,
				version: parsed.version,
				title: parsed.title || prev.title,
			}
		}

		// Diff-only updates (mirrors API v1 SSE rev counter) to avoid unnecessary Companion IPC traffic
		const sig = JSON.stringify({
			connected: this.connected,
			state: this.state.state,
			display: this.state.display,
			version: this.state.version,
			book: this.state.book,
			chapter: this.state.chapter,
			verse: this.state.verse,
			verseText: this.state.verseText,
			verseCount: this.state.verseCount,
			can: this.state.can,
			tskKey: this.tsk.lastKey,
			tskPinned: this.tsk.pinned,
			historyLen: this.history.length,
			cacheSize: this.verseTextCache.size,
			showText: this.showVerseTextOverride,
		})
		if (sig !== this.lastStateSignature) {
			this.lastStateSignature = sig
			this.stateRev++
			this.setVariableValues(getVariableValues(this))
			this.checkFeedbacks()
		}
	}

	updatePickerUI() {
		clampPickerPage(this)
		this.setVariableValues(getVariableValues(this))
		this.checkFeedbacks(
			'picker_slot',
			'picker_mode_active',
			'picker_tap_mode_live',
			'history_slot',
			'tsk_slot',
			'tsk_pinned',
			'tsk_verse_display',
			'tsk_verse_chunk_slot',
			'history_saved',
			'is_hidden',
			'connected'
		)
	}

	// --- BibleShow Displayed Verse Font Size (via Windows Font Bridge port 8283) ---
	async refreshVerseFontSize() {
		try {
			const res = await this.client.getVerseFontSize()
			if (res && res.ok && res.size !== undefined) {
				this.verseFontSize = String(res.size)
				this.setVariableValues(getVariableValues(this))
			}
		} catch (err) {
			// Font bridge is optional; log only at debug level during background sync
			this.log('debug', `Verse font bridge unreachable: ${err.message}`)
		}
	}

	async adjustVerseFont(op, value) {
		try {
			const res = await this.client.changeVerseFontSize(op, value)
			if (res && res.ok) {
				this.verseFontSize = String(res.size)
				this.setVariableValues(getVariableValues(this))
				this.log('info', `BibleShow Verse Maximum Size set to ${res.size}`)
			} else {
				this.log('warn', `Verse font change failed: ${(res && res.error) || 'unknown error'}`)
			}
		} catch (err) {
			this.log(
				'error',
				`Verse font bridge error (${this.client.host}:${this.client.fontPort}): ${err.message}. Run bridge/Start-FontBridge.bat on the BibleShow PC.`
			)
		}
	}

	async adjustRefFont(op, value) {
		try {
			const res = await this.client.changeRefFontSize(op, value)
			if (res && res.ok) {
				this.refFontSize = String(res.size)
				this.setVariableValues(getVariableValues(this))
				this.log('info', `BibleShow Reference Maximum Size set to ${res.size}`)
			} else {
				this.log('warn', `Reference font change failed: ${(res && res.error) || 'unknown error'}`)
			}
		} catch (err) {
			this.log(
				'error',
				`Reference font bridge error (${this.client.host}:${this.client.fontPort}): ${err.message}`
			)
		}
	}

	// --- Font Size Controls (Stream Deck button font size) ---
	stepFontSize(delta) {
		const maxUp = FONT_STEPS.length - 1
		this.fontOffset = Math.max(-2, Math.min(maxUp - 1, (this.fontOffset || 0) + delta))
		this.updatePickerUI()
	}

	resetFontSize() {
		this.fontOffset = 0
		this.updatePickerUI()
	}

	toggleButtonVerseText() {
		const current =
			typeof this.showVerseTextOverride === 'boolean'
				? this.showVerseTextOverride
				: this.config.showVerseText !== false
		this.showVerseTextOverride = !current
		this.updatePickerUI()
	}

	// --- History Controls ---
	stepHistoryPage(delta) {
		const total = getHistoryTotalPages(this.history)
		let next = (this.historyPage || 0) + delta
		if (next < 0) next = total - 1
		if (next >= total) next = 0
		this.historyPage = next
		this.updatePickerUI()
	}

	addCurrentToHistory() {
		if (!this.state.book || !this.state.chapter || !this.state.verse) {
			this.log('warn', 'No active verse to add to history')
			return
		}
		pushHistoryItem(this.history, {
			version: this.state.version,
			book: this.state.book,
			chapter: this.state.chapter,
			verse: this.state.verse,
			text: this.state.verseText || '',
		})
		this.historyPage = 0
		this.updatePickerUI()
	}

	saveHistory() {
		const filePath = getDefaultHistoryFilePath(this.config)
		try {
			saveHistoryToFile(filePath, this.history, (lvl, msg) => this.log(lvl, msg))
			this.historySavedFlash = true
			if (this.historySavedTimer) clearTimeout(this.historySavedTimer)
			this.historySavedTimer = setTimeout(() => {
				this.historySavedFlash = false
				this.checkFeedbacks('history_saved')
			}, 2000)
			this.checkFeedbacks('history_saved')
		} catch (err) {
			this.log('error', `Failed to save history to ${filePath}: ${err.message}`)
		}
	}

	clearHistory() {
		this.history = []
		this.historyPage = 0
		this.updatePickerUI()
	}

	async handleHistorySlot(slotIndex, overrideAction) {
		const info = getHistorySlotInfo(this, slotIndex, formatBookLabel, adjustFontSize)
		if (info.empty || !info.item) return
		this.tsk.pinned = false
		const version =
			info.item.version ||
			(this.config.defaultVersion && this.config.defaultVersion.trim()) ||
			this.state.version ||
			(this.availableVersions.length > 0 ? this.availableVersions[0] : '')
		const action =
			overrideAction === 'shw' || overrideAction === 'prv' || overrideAction === 'frz' || overrideAction === 'add'
				? overrideAction
				: this.picker.tapMode || 'shw'
		await this.executeCommand({
			version,
			book: info.item.book,
			chapter: info.item.chapter,
			verse: info.item.verse,
			action,
		})
	}

	// --- TSK Cross-Reference Controls ---
	setTskSource(book, chapter, verse, pinned = false) {
		const b = Number(book) || 0
		const c = Number(chapter) || 0
		const v = Number(verse) || 0
		if (!b || !c || !v) return
		const key = `${b}:${c}:${v}`
		this.tsk.sourceBook = b
		this.tsk.sourceChapter = c
		this.tsk.sourceVerse = v
		this.tsk.pinned = Boolean(pinned)
		if (this.state.book === b && this.state.chapter === c && this.state.verse === v && this.state.verseText) {
			this.tsk.sourceText = this.state.verseText
		}
		if (key !== this.tsk.lastKey) {
			this.tsk.lastKey = key
			this.tsk.page = 0
			this.tsk.selectedBook = b
			this.tsk.selectedChapter = c
			this.tsk.selectedVerse = v
			this.tsk.selectedText = this.tsk.sourceText || ''
			this.tsk.textChunk = 0
			this.tsk.stripPage = 0
			this.currentTskRefs = getCrossReferences(b, c, v, (lvl, msg) => this.log(lvl, msg))
		}
	}

	syncTskToLive() {
		this.tsk.pinned = false
		if (this.state.book > 0 && this.state.chapter > 0 && this.state.verse > 0) {
			this.setTskSource(this.state.book, this.state.chapter, this.state.verse, false)
		}
		this.updatePickerUI()
	}

	toggleTskPin() {
		if (this.tsk.pinned) {
			this.syncTskToLive()
		} else if (this.state.book > 0 && this.state.chapter > 0 && this.state.verse > 0) {
			this.setTskSource(this.state.book, this.state.chapter, this.state.verse, true)
			this.updatePickerUI()
		}
	}

	stepTskPage(delta, pageSizeOverride = 0) {
		if (pageSizeOverride > 0) {
			this.tsk.pageSize = Math.max(1, Math.min(TSK_SLOTS, Number(pageSizeOverride) || TSK_SLOTS))
		}
		const pageSize = this.tsk.pageSize || TSK_SLOTS
		const total = getTskTotalPages(this.currentTskRefs, pageSize)
		let next = (this.tsk.page || 0) + delta
		if (next < 0) next = total - 1
		if (next >= total) next = 0
		this.tsk.page = next
		this.updatePickerUI()
	}

	stepTskVerseChunk(delta = 1, maxChars = 55) {
		const text = this.tsk.selectedText || this.state.verseText || ''
		const chunks = splitVerseIntoChunks(text, maxChars)
		const total = Math.max(1, chunks.length)
		let next = (this.tsk.textChunk || 0) + delta
		if (next < 0) next = total - 1
		if (next >= total) next = 0
		this.tsk.textChunk = next
		this.updatePickerUI()
	}

	stepTskStripPage(delta = 1, slotsPerPage = 7, maxChars = 38) {
		const text = this.tsk.selectedText || this.state.verseText || ''
		const chunks = splitVerseIntoChunks(text, maxChars)
		const total = Math.max(1, Math.ceil(chunks.length / Math.max(1, Number(slotsPerPage) || 7)))
		let next = (this.tsk.stripPage || 0) + delta
		if (next < 0) next = total - 1
		if (next >= total) next = 0
		this.tsk.stripPage = next
		this.updatePickerUI()
	}

	async showSelectedTskVerse() {
		const b = this.tsk.selectedBook || this.state.book || 0
		const c = this.tsk.selectedChapter || this.state.chapter || 0
		const v = this.tsk.selectedVerse || this.state.verse || 0
		if (!b || !c || !v) return
		const version =
			(this.config.defaultVersion && this.config.defaultVersion.trim()) ||
			this.state.version ||
			(this.availableVersions.length > 0 ? this.availableVersions[0] : '')
		await this.executeCommand({ version, book: b, chapter: c, verse: v, action: 'shw' })
	}

	async handleTskSlot(slotIndex, overrideAction, lockSource = true) {
		const info = getTskSlotInfo(this, slotIndex, formatBookLabel, adjustFontSize)
		if (info.empty || !info.ref) return

		// Anchor/pin TSK to the current source verse BEFORE navigating to the cross-ref
		if (lockSource && !this.tsk.pinned && this.state.book > 0 && this.state.chapter > 0 && this.state.verse > 0) {
			this.setTskSource(this.state.book, this.state.chapter, this.state.verse, true)
		}

		// Point TSK Verse Display immediately at the selected cross-reference
		this.tsk.selectedBook = info.ref.book
		this.tsk.selectedChapter = info.ref.chapter
		this.tsk.selectedVerse = info.ref.verse
		this.tsk.textChunk = 0
		this.tsk.stripPage = 0
		const cachedExact =
			this.verseTextCache.get(`${String(this.state.version || '').toUpperCase()}:${info.ref.book}:${info.ref.chapter}:${info.ref.verse}`) ||
			this.verseTextCache.get(`${info.ref.book}:${info.ref.chapter}:${info.ref.verse}`) ||
			''
		this.tsk.selectedText = cachedExact
		this.updatePickerUI()

		const version =
			(this.config.defaultVersion && this.config.defaultVersion.trim()) ||
			this.state.version ||
			(this.availableVersions.length > 0 ? this.availableVersions[0] : '')
		const action =
			overrideAction === 'shw' || overrideAction === 'prv' || overrideAction === 'frz' || overrideAction === 'add'
				? overrideAction
				: 'prv'
		await this.executeCommand({
			version,
			book: info.ref.book,
			chapter: info.ref.chapter,
			verse: info.ref.verse,
			action,
		})
	}

	setPickerMode(mode, syncToLive = false) {
		if (mode !== 'books' && mode !== 'chapters' && mode !== 'verses') return
		if (syncToLive && this.state.book > 0) {
			this.picker.selectedBook = this.state.book
			this.picker.selectedChapter = this.state.chapter || 1
		}
		this.picker.mode = mode
		if (mode === 'books') {
			ensurePickerFocusPage(this, this.picker.selectedBook)
		} else if (mode === 'chapters') {
			ensurePickerFocusPage(this, this.picker.selectedChapter)
		} else if (mode === 'verses') {
			const focusVerse =
				this.state.book === this.picker.selectedBook &&
				this.state.chapter === this.picker.selectedChapter &&
				this.state.verse > 0
					? this.state.verse
					: 1
			ensurePickerFocusPage(this, focusVerse)
		}
		this.updatePickerUI()
	}

	stepPickerPage(delta) {
		const total = getPickerTotalPages(this)
		let next = this.picker.page + delta
		if (next < 0) next = total - 1
		if (next >= total) next = 0
		this.picker.page = next
		this.updatePickerUI()
	}

	togglePickerTapMode() {
		this.picker.tapMode = this.picker.tapMode === 'shw' ? 'prv' : 'shw'
		this.updatePickerUI()
	}

	syncPickerToLive() {
		if (this.state.book > 0) {
			this.picker.selectedBook = this.state.book
			this.picker.selectedChapter = this.state.chapter || 1
			this.setPickerMode('verses', false)
		} else {
			this.updatePickerUI()
		}
	}

	async handlePickerSlot(slotIndex, overrideAction) {
		const info = getSlotInfo(this, slotIndex)
		if (info.empty) return

		if (this.picker.mode === 'books') {
			this.picker.selectedBook = info.value
			this.picker.selectedChapter = 1
			this.picker.mode = 'chapters'
			this.picker.page = 0
			this.updatePickerUI()
			return
		}

		if (this.picker.mode === 'chapters') {
			this.picker.selectedChapter = info.value
			this.picker.mode = 'verses'
			this.picker.page = 0
			this.updatePickerUI()
			return
		}

		// verses mode: unpin TSK so it follows the newly selected main verse
		this.tsk.pinned = false
		const version =
			(this.config.defaultVersion && this.config.defaultVersion.trim()) ||
			this.state.version ||
			(this.availableVersions.length > 0 ? this.availableVersions[0] : '')
		const action =
			overrideAction === 'shw' || overrideAction === 'prv' || overrideAction === 'frz' || overrideAction === 'add'
				? overrideAction
				: this.picker.tapMode || 'shw'

		await this.executeCommand({
			version,
			book: this.picker.selectedBook,
			chapter: this.picker.selectedChapter,
			verse: info.value,
			action,
		})
	}

	async refreshCatalog() {
		try {
			const catalog = await this.client.getBooksAndVersions()
			const versionsChanged =
				JSON.stringify(catalog.versions) !== JSON.stringify(this.availableVersions)
			const booksChanged =
				JSON.stringify(catalog.books) !== JSON.stringify(this.discoveredBooks)

			if (catalog.versions.length > 0) this.availableVersions = catalog.versions
			if (catalog.books.length > 0) this.discoveredBooks = catalog.books
			if (catalog.activeVersion && !this.state.version) {
				this.state.version = catalog.activeVersion
			}

			if (versionsChanged || booksChanged) {
				this.initDefinitions()
			}
			this.setConnectionState(true)
			this.setVariableValues(getVariableValues(this))
		} catch (err) {
			this.log('debug', `Catalog refresh failed: ${err.message}`)
			this.setConnectionState(false, err.message)
		}
	}

	async refreshState() {
		if (this.pollInFlight) return
		this.pollInFlight = true
		try {
			const parsed = await this.client.getState()
			this.setConnectionState(true)
			this.applyParsedState(parsed)
		} catch (err) {
			this.setConnectionState(false, err.message)
			this.setVariableValues(getVariableValues(this))
		} finally {
			this.pollInFlight = false
		}
	}

	async executeCommand(params) {
		try {
			const { path, state } = await this.client.sendCommand(params)
			this.log('debug', `Sent BibleShow command: ${path}`)
			this.setConnectionState(true)
			if (state.isChapterView) {
				this.applyParsedState(state)
			} else {
				// Non-chapter response (e.g. kb1); fetch current chapter state if available
				this.applyParsedState(state)
			}
		} catch (err) {
			this.log('error', `BibleShow command failed: ${err.message}`)
			this.setConnectionState(false, err.message)
			this.setVariableValues(getVariableValues(this))
		}
	}
}

runEntrypoint(BibleShowInstance, UpgradeScripts)
