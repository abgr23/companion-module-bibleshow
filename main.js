'use strict'

const { InstanceBase, InstanceStatus, runEntrypoint } = require('@companion-module/base')
const { getConfigFields } = require('./src/config')
const { BibleShowClient } = require('./src/client')
const { getActions } = require('./src/actions')
const { getFeedbacks } = require('./src/feedbacks')
const { VARIABLE_DEFINITIONS, getVariableValues } = require('./src/variables')
const { getPresets } = require('./src/presets')
const UpgradeScripts = require('./src/upgrades')

class BibleShowInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.config = {}
		this.client = new BibleShowClient()
		this.pollTimer = null
		this.pollInFlight = false
		this.connected = false
		this.availableVersions = []
		this.discoveredBooks = []
		this.state = {
			isChapterView: false,
			title: '',
			reference: '',
			version: '',
			book: 0,
			bookName: '',
			bookAbbr: '',
			chapter: 0,
			verse: 0,
			verseText: '',
			verseCount: 0,
			state: 'idle',
			isLive: false,
		}
	}

	async init(config) {
		this.config = config || {}
		this.updateClientConfig()
		this.setVariableDefinitions(VARIABLE_DEFINITIONS)
		this.initDefinitions()
		this.setVariableValues(getVariableValues(this))

		this.updateStatus(InstanceStatus.Connecting)
		await this.refreshCatalog()
		await this.refreshState()
		this.startPolling()
	}

	async configUpdated(config) {
		this.config = config || {}
		this.stopPolling()
		this.updateClientConfig()
		this.updateStatus(InstanceStatus.Connecting)
		await this.refreshCatalog()
		await this.refreshState()
		this.startPolling()
	}

	async destroy() {
		this.stopPolling()
		this.log('debug', 'BibleShow module destroyed')
	}

	getConfigFields() {
		return getConfigFields()
	}

	updateClientConfig() {
		this.client.updateConnection({
			host: this.config.host || '127.0.0.1',
			port: Number(this.config.port) || 8282,
			timeoutMs: Number(this.config.timeout) || 3000,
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
				chapter: parsed.chapter || prev.chapter,
			}
		} else if (parsed.version) {
			this.state = {
				...prev,
				version: parsed.version,
				title: parsed.title || prev.title,
			}
		}

		this.setVariableValues(getVariableValues(this))
		this.checkFeedbacks()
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
