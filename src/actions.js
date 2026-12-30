'use strict'

const { STANDARD_BOOKS, parseReference } = require('./books')
const { PICKER_SLOTS } = require('./picker')
const { HISTORY_SLOTS } = require('./history')
const { TSK_SLOTS } = require('./tsk')

function buildVersionChoices(instance) {
	const choices = [{ id: '', label: 'Active / Default Version' }]
	for (const ver of instance.availableVersions) {
		choices.push({ id: ver, label: ver })
	}
	return choices
}

function buildBookChoices(instance) {
	const discoveredMap = new Map(instance.discoveredBooks.map((b) => [b.num, b.label]))
	return STANDARD_BOOKS.map((b) => {
		const localLabel = discoveredMap.get(b.num)
		const label =
			localLabel && localLabel.toLowerCase() !== b.name.toLowerCase()
				? `${b.num}. ${b.name} (${localLabel})`
				: `${b.num}. ${b.name}`
		return { id: b.num, label }
	})
}

function getVerseOptions(instance, includeVersion = true) {
	const opts = []
	if (includeVersion) {
		opts.push({
			type: 'dropdown',
			id: 'version',
			label: 'Bible Version',
			default: '',
			choices: buildVersionChoices(instance),
			allowCustom: true,
			tooltip: 'Leave as Active / Default, pick an installed version, or type a version code (e.g. TAM, KJV).',
		})
	}
	opts.push(
		{
			type: 'dropdown',
			id: 'book',
			label: 'Book',
			default: 43,
			choices: buildBookChoices(instance),
		},
		{
			type: 'textinput',
			id: 'chapter',
			label: 'Chapter',
			default: '3',
			useVariables: true,
		},
		{
			type: 'textinput',
			id: 'verse',
			label: 'Verse',
			default: '16',
			useVariables: true,
		}
	)
	return opts
}

function getEffectiveVersion(instance, requestedVersion) {
	const v = String(requestedVersion || '').trim()
	if (v) return v
	if (instance.config.defaultVersion && instance.config.defaultVersion.trim()) {
		return instance.config.defaultVersion.trim()
	}
	if (instance.state.version) return instance.state.version
	if (instance.availableVersions.length > 0) return instance.availableVersions[0]
	return ''
}

function getModeSuffix(mode, currentState) {
	if (mode === 'keep') {
		if (currentState === 'showing') return 'shw'
		if (currentState === 'frozen') return 'frz'
		if (currentState === 'preview') return 'prv'
		return ''
	}
	if (mode === 'shw' || mode === 'prv' || mode === 'frz' || mode === 'add') return mode
	return ''
}

function parsePositiveInt(str, fallback = 1) {
	const n = parseInt(String(str || '').trim(), 10)
	return Number.isFinite(n) && n >= 1 ? n : fallback
}

function getActions(instance) {
	const versionChoices = buildVersionChoices(instance)
	const discoveredVersionChoices =
		instance.availableVersions.length > 0
			? instance.availableVersions.map((v) => ({ id: v, label: v }))
			: [{ id: 'KJV', label: 'KJV' }, { id: 'TAM', label: 'TAM' }]

	const modeChoices = [
		{ id: 'shw', label: 'Show Live' },
		{ id: 'prv', label: 'Preview' },
		{ id: 'frz', label: 'Freeze' },
		{ id: 'add', label: 'Add to Program' },
		{ id: '', label: 'Select Only' },
	]

	return {
		show_verse: {
			name: 'Show Verse (Go Live)',
			description: 'Display the specified verse live on BibleShow output',
			options: getVerseOptions(instance),
			callback: async (event) => {
				instance.tsk.pinned = false
				const version = await instance.parseVariablesInString(getEffectiveVersion(instance, event.options.version))
				const book = Number(event.options.book) || 1
				const chapter = parsePositiveInt(await instance.parseVariablesInString(String(event.options.chapter)), 1)
				const verse = parsePositiveInt(await instance.parseVariablesInString(String(event.options.verse)), 1)
				await instance.executeCommand({ version, book, chapter, verse, action: 'shw' })
			},
		},

		preview_verse: {
			name: 'Preview Verse',
			description: 'Select and preview a verse without showing it live',
			options: getVerseOptions(instance),
			callback: async (event) => {
				instance.tsk.pinned = false
				const version = await instance.parseVariablesInString(getEffectiveVersion(instance, event.options.version))
				const book = Number(event.options.book) || 1
				const chapter = parsePositiveInt(await instance.parseVariablesInString(String(event.options.chapter)), 1)
				const verse = parsePositiveInt(await instance.parseVariablesInString(String(event.options.verse)), 1)
				await instance.executeCommand({ version, book, chapter, verse, action: 'prv' })
			},
		},

		select_verse: {
			name: 'Select / Jump to Verse',
			description: 'Navigate BibleShow to the specified verse without changing live output state',
			options: getVerseOptions(instance),
			callback: async (event) => {
				instance.tsk.pinned = false
				const version = await instance.parseVariablesInString(getEffectiveVersion(instance, event.options.version))
				const book = Number(event.options.book) || 1
				const chapter = parsePositiveInt(await instance.parseVariablesInString(String(event.options.chapter)), 1)
				const verse = parsePositiveInt(await instance.parseVariablesInString(String(event.options.verse)), 1)
				await instance.executeCommand({ version, book, chapter, verse, action: '' })
			},
		},

		freeze_verse: {
			name: 'Freeze Verse',
			description: 'Freeze the specified verse on screen',
			options: getVerseOptions(instance),
			callback: async (event) => {
				const version = await instance.parseVariablesInString(getEffectiveVersion(instance, event.options.version))
				const book = Number(event.options.book) || 1
				const chapter = parsePositiveInt(await instance.parseVariablesInString(String(event.options.chapter)), 1)
				const verse = parsePositiveInt(await instance.parseVariablesInString(String(event.options.verse)), 1)
				await instance.executeCommand({ version, book, chapter, verse, action: 'frz' })
			},
		},

		add_verse: {
			name: 'Add Verse to Program',
			description: 'Add the specified verse (or the current verse) to the BibleShow Program list',
			options: [
				{
					type: 'checkbox',
					id: 'useCurrent',
					label: 'Use Current Active Verse',
					default: true,
				},
				...getVerseOptions(instance).map((opt) => ({
					...opt,
					isVisible: (options) => !options.useCurrent,
				})),
			],
			callback: async (event) => {
				if (event.options.useCurrent) {
					if (!instance.state.book || !instance.state.chapter || !instance.state.verse) {
						instance.log('warn', 'No active verse to add to program')
						return
					}
					await instance.executeCommand({
						version: getEffectiveVersion(instance, instance.state.version),
						book: instance.state.book,
						chapter: instance.state.chapter,
						verse: instance.state.verse,
						action: 'add',
					})
					return
				}
				const version = await instance.parseVariablesInString(getEffectiveVersion(instance, event.options.version))
				const book = Number(event.options.book) || 1
				const chapter = parsePositiveInt(await instance.parseVariablesInString(String(event.options.chapter)), 1)
				const verse = parsePositiveInt(await instance.parseVariablesInString(String(event.options.verse)), 1)
				await instance.executeCommand({ version, book, chapter, verse, action: 'add' })
			},
		},

		show_current: {
			name: 'Show Current Verse',
			description: 'Push the currently selected/previewed verse live',
			options: [],
			callback: async () => {
				if (!instance.state.book || !instance.state.chapter) {
					await instance.refreshState()
				}
				if (!instance.state.book || !instance.state.chapter) {
					instance.log('warn', 'No active verse available to show')
					return
				}
				await instance.executeCommand({
					version: getEffectiveVersion(instance, instance.state.version),
					book: instance.state.book,
					chapter: instance.state.chapter,
					verse: instance.state.verse || 1,
					action: 'shw',
				})
			},
		},

		preview_current: {
			name: 'Preview Current Verse',
			description: 'Switch the currently active verse to preview mode',
			options: [],
			callback: async () => {
				if (!instance.state.book || !instance.state.chapter) {
					await instance.refreshState()
				}
				if (!instance.state.book || !instance.state.chapter) {
					instance.log('warn', 'No active verse available to preview')
					return
				}
				await instance.executeCommand({
					version: getEffectiveVersion(instance, instance.state.version),
					book: instance.state.book,
					chapter: instance.state.chapter,
					verse: instance.state.verse || 1,
					action: 'prv',
				})
			},
		},

		freeze_current: {
			name: 'Freeze Current Verse',
			description: 'Freeze the currently active verse on screen',
			options: [],
			callback: async () => {
				if (!instance.state.book || !instance.state.chapter) {
					await instance.refreshState()
				}
				if (!instance.state.book || !instance.state.chapter) {
					instance.log('warn', 'No active verse available to freeze')
					return
				}
				await instance.executeCommand({
					version: getEffectiveVersion(instance, instance.state.version),
					book: instance.state.book,
					chapter: instance.state.chapter,
					verse: instance.state.verse || 1,
					action: 'frz',
				})
			},
		},

		hide: {
			name: 'Hide / Clear Live Display',
			description: 'Hide the currently displayed verse on BibleShow output',
			options: [],
			callback: async () => {
				await instance.executeCommand('/::::hid')
			},
		},

		toggle_show_hide: {
			name: 'Toggle Show / Hide',
			description: 'Hide if currently showing live; otherwise show the current active verse',
			options: [],
			callback: async () => {
				if (instance.state.state === 'showing' || instance.state.state === 'frozen') {
					await instance.executeCommand('/::::hid')
				} else {
					if (!instance.state.book || !instance.state.chapter) {
						await instance.refreshState()
					}
					if (!instance.state.book || !instance.state.chapter) {
						instance.log('warn', 'No active verse available to show')
						return
					}
					await instance.executeCommand({
						version: getEffectiveVersion(instance, instance.state.version),
						book: instance.state.book,
						chapter: instance.state.chapter,
						verse: instance.state.verse || 1,
						action: 'shw',
					})
				}
			},
		},

		next_verse: {
			name: 'Next Verse',
			description: 'Advance to the next verse (keeps live/preview state)',
			options: [],
			callback: async () => {
				instance.tsk.pinned = false
				await instance.executeCommand('/::::next')
			},
		},

		prev_verse: {
			name: 'Previous Verse',
			description: 'Go back to the previous verse (keeps live/preview state)',
			options: [],
			callback: async () => {
				instance.tsk.pinned = false
				await instance.executeCommand('/::::back')
			},
		},

		next_chapter: {
			name: 'Next Chapter',
			description: 'Advance to the next chapter',
			options: [],
			callback: async () => {
				instance.tsk.pinned = false
				await instance.executeCommand('/::::ahead')
			},
		},

		prev_chapter: {
			name: 'Previous Chapter',
			description: 'Go back to the previous chapter',
			options: [],
			callback: async () => {
				instance.tsk.pinned = false
				await instance.executeCommand('/::::behind')
			},
		},

		set_version: {
			name: 'Switch Bible Version',
			description: 'Switch Bible version (e.g. TAM ↔ KJV) on the current verse',
			options: [
				{
					type: 'dropdown',
					id: 'version',
					label: 'Bible Version',
					default: discoveredVersionChoices[0].id,
					choices: discoveredVersionChoices,
					allowCustom: true,
				},
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Display Mode',
					default: 'keep',
					choices: [{ id: 'keep', label: 'Keep Current State' }, ...modeChoices],
				},
			],
			callback: async (event) => {
				const version = await instance.parseVariablesInString(String(event.options.version || '').trim())
				if (!version) return

				if (!instance.state.book || !instance.state.chapter) {
					await instance.executeCommand(`/${encodeURIComponent(version)}::::kb1`)
					await instance.refreshCatalog()
					return
				}

				const action = getModeSuffix(event.options.mode, instance.state.state)
				await instance.executeCommand({
					version,
					book: instance.state.book,
					chapter: instance.state.chapter,
					verse: instance.state.verse || 1,
					action,
				})
				await instance.refreshCatalog()
			},
		},

		cycle_version: {
			name: 'Cycle Next Bible Version',
			description: 'Rotate through installed Bible versions (e.g. KJV → TAM → KJV) on the current verse',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Display Mode',
					default: 'keep',
					choices: [{ id: 'keep', label: 'Keep Current State' }, ...modeChoices],
				},
			],
			callback: async (event) => {
				if (instance.availableVersions.length === 0) {
					await instance.refreshCatalog()
				}
				const versions = instance.availableVersions
				if (versions.length === 0) {
					instance.log('warn', 'No Bible versions discovered from BibleShow')
					return
				}
				const currentIdx = versions.findIndex(
					(v) => v.toLowerCase() === String(instance.state.version || '').toLowerCase()
				)
				const nextVersion = versions[(currentIdx + 1) % versions.length]
				if (!instance.state.book || !instance.state.chapter) {
					await instance.executeCommand(`/${encodeURIComponent(nextVersion)}::::kb1`)
					return
				}
				const action = getModeSuffix(event.options.mode, instance.state.state)
				await instance.executeCommand({
					version: nextVersion,
					book: instance.state.book,
					chapter: instance.state.chapter,
					verse: instance.state.verse || 1,
					action,
				})
			},
		},

		go_to_reference: {
			name: 'Go to Reference (Text)',
			description: 'Parse a reference like "John 3:16", "Ps 23:1", "43:3:16", or "TAM:42:17:1"',
			options: [
				{
					type: 'textinput',
					id: 'reference',
					label: 'Reference',
					default: 'John 3:16',
					useVariables: true,
				},
				{
					type: 'dropdown',
					id: 'version',
					label: 'Override Version (optional)',
					default: '',
					choices: versionChoices,
					allowCustom: true,
				},
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Action',
					default: 'shw',
					choices: modeChoices,
				},
			],
			callback: async (event) => {
				const rawRef = await instance.parseVariablesInString(String(event.options.reference || ''))
				const parsed = parseReference(rawRef, instance.discoveredBooks, instance.availableVersions)
				if (!parsed) {
					instance.log('warn', `Could not parse Bible reference: "${rawRef}"`)
					return
				}
				const explicitVer = await instance.parseVariablesInString(String(event.options.version || '').trim())
				const version = explicitVer || parsed.version || getEffectiveVersion(instance, '')
				instance.tsk.pinned = false
				await instance.executeCommand({
					version,
					book: parsed.book,
					chapter: parsed.chapter,
					verse: parsed.verse,
					action: event.options.mode || '',
				})
			},
		},

		refresh: {
			name: 'Refresh State & Versions',
			description: 'Immediately poll BibleShow for current state, installed versions, book labels, and verse font size',
			options: [],
			callback: async () => {
				await instance.refreshCatalog()
				await instance.refreshState()
				await instance.refreshVerseFontSize()
			},
		},

		custom_command: {
			name: 'Send Custom HTTP Path',
			description: 'Send a raw BibleShow remote path (e.g. /TAM:43:3:16:shw)',
			options: [
				{
					type: 'textinput',
					id: 'path',
					label: 'Command Path',
					default: '/::::hid',
					useVariables: true,
				},
			],
			callback: async (event) => {
				const rawPath = await instance.parseVariablesInString(String(event.options.path || '').trim())
				if (!rawPath) return
				await instance.executeCommand(rawPath)
			},
		},

		// --- Dynamic Book → Chapter → Verse Picker Actions ---
		picker_set_mode: {
			name: 'Picker: Switch Mode (Books / Chapters / Verses)',
			description: 'Switch the Stream Deck XL picker grid between Books, Chapters, and Verses',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Picker Mode',
					default: 'books',
					choices: [
						{ id: 'books', label: 'Books' },
						{ id: 'chapters', label: 'Chapters' },
						{ id: 'verses', label: 'Verses' },
					],
				},
				{
					type: 'checkbox',
					id: 'syncToLive',
					label: 'Sync Book/Chapter to Currently Live Verse',
					default: false,
				},
			],
			callback: async (event) => {
				instance.setPickerMode(event.options.mode, Boolean(event.options.syncToLive))
			},
		},

		picker_prev_page: {
			name: 'Picker: Previous Page',
			description: 'Go to the previous page of books, chapters, or verses',
			options: [],
			callback: async () => {
				instance.stepPickerPage(-1)
			},
		},

		picker_next_page: {
			name: 'Picker: Next Page',
			description: 'Go to the next page of books, chapters, or verses',
			options: [],
			callback: async () => {
				instance.stepPickerPage(1)
			},
		},

		picker_select_slot: {
			name: 'Picker: Select Slot (1-14)',
			description: 'Select the book, chapter, or verse shown on dynamic picker slot 1-14',
			options: [
				{
					type: 'number',
					id: 'slot',
					label: 'Slot Number (1-14)',
					default: 1,
					min: 1,
					max: PICKER_SLOTS,
				},
				{
					type: 'dropdown',
					id: 'verseAction',
					label: 'Verse Action Override',
					default: 'picker',
					choices: [
						{ id: 'picker', label: 'Use Picker Tap Mode (Live / Preview)' },
						{ id: 'shw', label: 'Always Show Live' },
						{ id: 'prv', label: 'Always Preview' },
						{ id: 'frz', label: 'Always Freeze' },
						{ id: 'add', label: 'Always Add to Program' },
					],
				},
			],
			callback: async (event) => {
				const slot = Math.max(1, Math.min(PICKER_SLOTS, Number(event.options.slot) || 1))
				const override = event.options.verseAction === 'picker' ? undefined : event.options.verseAction
				await instance.handlePickerSlot(slot, override)
			},
		},

		picker_toggle_tap_mode: {
			name: 'Picker: Toggle Verse Tap Mode (Live / Preview)',
			description: 'Toggle whether tapping a verse in the picker shows it Live immediately or Previews it first',
			options: [],
			callback: async () => {
				instance.togglePickerTapMode()
			},
		},

		picker_sync_to_live: {
			name: 'Picker: Sync to Current Live Verse',
			description: 'Jump the picker grid directly to the currently active book, chapter, and verse',
			options: [],
			callback: async () => {
				instance.syncPickerToLive()
			},
		},

		// --- History Actions ---
		history_prev_page: {
			name: 'History: Previous Page',
			description: 'Show previous page of verse history',
			options: [],
			callback: async () => {
				instance.stepHistoryPage(-1)
			},
		},

		history_next_page: {
			name: 'History: Next Page',
			description: 'Show next page of verse history',
			options: [],
			callback: async () => {
				instance.stepHistoryPage(1)
			},
		},

		history_select_slot: {
			name: 'History: Select Slot (1-14)',
			description: 'Recall and display/preview the verse stored in history slot 1-14',
			options: [
				{
					type: 'number',
					id: 'slot',
					label: 'Slot Number (1-14)',
					default: 1,
					min: 1,
					max: HISTORY_SLOTS,
				},
				{
					type: 'dropdown',
					id: 'verseAction',
					label: 'Verse Action Override',
					default: 'picker',
					choices: [
						{ id: 'picker', label: 'Use Picker Tap Mode (Live / Preview)' },
						{ id: 'shw', label: 'Always Show Live' },
						{ id: 'prv', label: 'Always Preview' },
						{ id: 'frz', label: 'Always Freeze' },
						{ id: 'add', label: 'Always Add to Program' },
					],
				},
			],
			callback: async (event) => {
				const slot = Math.max(1, Math.min(HISTORY_SLOTS, Number(event.options.slot) || 1))
				const override = event.options.verseAction === 'picker' ? undefined : event.options.verseAction
				await instance.handleHistorySlot(slot, override)
			},
		},

		history_add_current: {
			name: 'History: Add Current Verse',
			description: 'Add the currently active verse to the top of history',
			options: [],
			callback: async () => {
				instance.addCurrentToHistory()
			},
		},

		history_save: {
			name: 'History: Save History to File',
			description: 'Persist verse history to disk (defaults to ~/.bibleshow-companion-history.json)',
			options: [],
			callback: async () => {
				instance.saveHistory()
			},
		},

		history_clear: {
			name: 'History: Clear History',
			description: 'Clear all recorded verses from the history list',
			options: [],
			callback: async () => {
				instance.clearHistory()
			},
		},

		// --- TSK Cross-Reference Actions ---
		tsk_prev_page: {
			name: 'TSK: Previous Page',
			description: 'Show previous page of TSK cross-references',
			options: [
				{
					type: 'number',
					id: 'pageSize',
					label: 'Refs per Page (0 = keep current / 14)',
					default: 0,
					min: 0,
					max: TSK_SLOTS,
				},
			],
			callback: async (event) => {
				instance.stepTskPage(-1, Number(event.options.pageSize) || 0)
			},
		},

		tsk_next_page: {
			name: 'TSK: Next Page',
			description: 'Show next page of TSK cross-references',
			options: [
				{
					type: 'number',
					id: 'pageSize',
					label: 'Refs per Page (0 = keep current / 14)',
					default: 0,
					min: 0,
					max: TSK_SLOTS,
				},
			],
			callback: async (event) => {
				instance.stepTskPage(1, Number(event.options.pageSize) || 0)
			},
		},

		tsk_select_slot: {
			name: 'TSK: Select Cross-Reference Slot (1-14)',
			description: 'Preview or show the cross-reference in TSK slot 1-14 while keeping the source verse pinned',
			options: [
				{
					type: 'number',
					id: 'slot',
					label: 'Slot Number (1-14)',
					default: 1,
					min: 1,
					max: TSK_SLOTS,
				},
				{
					type: 'dropdown',
					id: 'verseAction',
					label: 'Action',
					default: 'prv',
					choices: [
						{ id: 'prv', label: 'Preview (Short Press Default)' },
						{ id: 'shw', label: 'Show Live / Program (Long Press Default)' },
						{ id: 'frz', label: 'Freeze' },
						{ id: 'add', label: 'Add to Program' },
					],
				},
				{
					type: 'checkbox',
					id: 'lockSource',
					label: 'Keep Current TSK Source Verse Pinned',
					default: true,
				},
			],
			callback: async (event) => {
				const slot = Math.max(1, Math.min(TSK_SLOTS, Number(event.options.slot) || 1))
				const action = event.options.verseAction || 'prv'
				const lockSource = event.options.lockSource !== false
				await instance.handleTskSlot(slot, action, lockSource)
			},
		},

		tsk_toggle_pin: {
			name: 'TSK: Toggle Pin / Follow Live Verse',
			description: 'Pin TSK to its current source verse or unpin to follow the current live verse',
			options: [],
			callback: async () => {
				instance.toggleTskPin()
			},
		},

		tsk_sync_to_live: {
			name: 'TSK: Update Source to Current Live Verse',
			description: 'Unpin TSK and load cross-references for whichever verse is currently active in BibleShow',
			options: [],
			callback: async () => {
				instance.syncTskToLive()
			},
		},

		tsk_verse_next_chunk: {
			name: 'TSK Verse Display: Next Text Page',
			description: 'Advance to the next readable chunk of the displayed TSK verse text',
			options: [
				{
					type: 'number',
					id: 'maxChars',
					label: 'Characters per Page',
					default: 55,
					min: 20,
					max: 200,
				},
			],
			callback: async (event) => {
				instance.stepTskVerseChunk(1, Number(event.options.maxChars) || 55)
			},
		},

		tsk_verse_show: {
			name: 'TSK Verse Display: Show Selected TSK Verse Live',
			description: 'Show live the verse currently displayed in the TSK Verse Display button',
			options: [],
			callback: async () => {
				await instance.showSelectedTskVerse()
			},
		},

		tsk_strip_next_page: {
			name: 'TSK Verse Strip: Next Strip Page',
			description: 'When a verse spans more than 7 buttons, advance the multi-button verse strip to the next set of chunks',
			options: [
				{
					type: 'number',
					id: 'slotsPerPage',
					label: 'Strip Buttons per Page',
					default: 7,
					min: 1,
					max: 14,
				},
				{
					type: 'number',
					id: 'maxChars',
					label: 'Characters per Button',
					default: 38,
					min: 15,
					max: 120,
				},
			],
			callback: async (event) => {
				instance.stepTskStripPage(1, Number(event.options.slotsPerPage) || 7, Number(event.options.maxChars) || 38)
			},
		},

		// --- BibleShow Displayed Verse Font Size Actions (via Font Bridge port 8283) ---
		font_increase: {
			name: 'Verse Font: Increase Displayed Size (A+)',
			description: 'Increase BibleShow 5 Verse Maximum Size slider via the Windows Font Bridge (port 8283)',
			options: [
				{
					type: 'number',
					id: 'step',
					label: 'Step (0 = use config default)',
					default: 0,
					min: 0,
					max: 50,
				},
			],
			callback: async (event) => {
				const step = Number(event.options.step) || Number(instance.config.verseFontStep) || 4
				await instance.adjustVerseFont('increase', step)
			},
		},

		font_decrease: {
			name: 'Verse Font: Decrease Displayed Size (A-)',
			description: 'Decrease BibleShow 5 Verse Maximum Size slider via the Windows Font Bridge (port 8283)',
			options: [
				{
					type: 'number',
					id: 'step',
					label: 'Step (0 = use config default)',
					default: 0,
					min: 0,
					max: 50,
				},
			],
			callback: async (event) => {
				const step = Number(event.options.step) || Number(instance.config.verseFontStep) || 4
				await instance.adjustVerseFont('decrease', step)
			},
		},

		font_set: {
			name: 'Verse Font: Set Exact Size',
			description: 'Set BibleShow 5 Verse Maximum Size slider to an exact value via the Windows Font Bridge',
			options: [
				{
					type: 'number',
					id: 'size',
					label: 'Font Maximum Size',
					default: 76,
					min: 10,
					max: 200,
				},
			],
			callback: async (event) => {
				await instance.adjustVerseFont('set', Number(event.options.size) || 76)
			},
		},

		ref_font_increase: {
			name: 'Reference Font: Increase Displayed Size',
			description: 'Increase BibleShow 5 Reference Maximum Size slider via the Windows Font Bridge',
			options: [],
			callback: async () => {
				await instance.adjustRefFont('increase', Number(instance.config.verseFontStep) || 4)
			},
		},

		ref_font_decrease: {
			name: 'Reference Font: Decrease Displayed Size',
			description: 'Decrease BibleShow 5 Reference Maximum Size slider via the Windows Font Bridge',
			options: [],
			callback: async () => {
				await instance.adjustRefFont('decrease', Number(instance.config.verseFontStep) || 4)
			},
		},

		font_reset: {
			name: 'Verse Font: Reset to Default (76)',
			description: 'Reset BibleShow 5 Verse Maximum Size to 76 via the Windows Font Bridge',
			options: [],
			callback: async () => {
				await instance.adjustVerseFont('set', 76)
			},
		},

		// --- Optional Stream Deck Button Text Size Actions ---
		btn_font_increase: {
			name: 'Button Text: Increase Size',
			description: 'Increase text size on dynamic Picker / History / TSK Stream Deck buttons',
			options: [],
			callback: async () => {
				instance.stepFontSize(1)
			},
		},

		btn_font_decrease: {
			name: 'Button Text: Decrease Size',
			description: 'Decrease text size on dynamic Picker / History / TSK Stream Deck buttons',
			options: [],
			callback: async () => {
				instance.stepFontSize(-1)
			},
		},

		btn_font_reset: {
			name: 'Button Text: Reset Size',
			description: 'Reset text size override (restores Companion v5 Shrink to fit)',
			options: [],
			callback: async () => {
				instance.resetFontSize()
			},
		},

		toggle_button_verse_text: {
			name: 'Buttons: Toggle Verse Text Snippets On/Off',
			description: 'Toggle showing reference + verse text snippets on Picker, History, and TSK buttons',
			options: [],
			callback: async () => {
				instance.toggleButtonVerseText()
			},
		},
	}
}

module.exports = { getActions }
