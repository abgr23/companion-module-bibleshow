'use strict'

const http = require('http')
const { getBookByNum } = require('./books')
const { getChapterCount, getVerseCount } = require('./verse_counts')

const HTML_ENTITIES = {
	amp: '&',
	lt: '<',
	gt: '>',
	quot: '"',
	apos: "'",
	nbsp: ' ',
}

function decodeHtmlEntities(str) {
	if (!str) return ''
	return str
		.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
		.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
		.replace(/&([a-zA-Z]+);/g, (full, name) => (name in HTML_ENTITIES ? HTML_ENTITIES[name] : full))
}

function stripTags(html) {
	if (!html) return ''
	return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim())
}

/**
 * Parse a chapter view HTML page returned by BibleShow5 HTTP server (port 8282).
 * Note: BibleShow's <tr id="B:C:V"> attribute can be off by +1 from the actual verse number.
 * Always trust `document.getElementById('B:C:V')`, `<span class='vrsclr'>V</span>`, and action URLs.
 *
 * @param {string} html
 * @returns {object}
 */
function parseChapterHtml(html) {
	const result = {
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
		verses: [], // API v1-compatible: Array<{ n: number, t: string }>
		state: 'idle', // 'showing' | 'preview' | 'frozen' | 'playing' | 'idle'
		display: 'hidden', // API v1-compatible: 'live' | 'frozen' | 'playing' | 'hidden'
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

	if (!html || typeof html !== 'string') return result

	// Header title: "BibleShow: லூக்கா 17:1 (TAM)" or "BibleShow: John 3:16 (KJV)" or "BibleShow: (TAM)"
	const titleMatch = html.match(/document\.title\s*=\s*'([^']*)'/)
	if (titleMatch) {
		result.title = decodeHtmlEntities(titleMatch[1]).trim()
		const refPart = result.title.replace(/^BibleShow:\s*/i, '').trim()
		const verInTitle = refPart.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
		if (verInTitle) {
			result.reference = verInTitle[1].trim()
			result.version = verInTitle[2].trim()
		} else {
			result.reference = refPart
		}
	}

	// Fallback reference from header <p class="reference">
	if (!result.reference) {
		const refMatch = html.match(/<p\s+class="reference">([^<]*)<\/p>/i)
		if (refMatch) {
			const refText = decodeHtmlEntities(refMatch[1]).trim()
			const verInRef = refText.match(/^(.*?)\s*\(([^)]+)\)\s*$/)
			if (verInRef) {
				result.reference = verInRef[1].trim()
				if (!result.version) result.version = verInRef[2].trim()
			} else {
				result.reference = refText
			}
		}
	}

	// Active Jump ID: document.getElementById('42:17:1') or ('42:17:')
	const jumpMatch = html.match(/getElementById\('(\d*):(\d*):(\d*)'\)/)
	if (jumpMatch) {
		result.book = jumpMatch[1] ? Number(jumpMatch[1]) : 0
		result.chapter = jumpMatch[2] ? Number(jumpMatch[2]) : 0
		result.verse = jumpMatch[3] ? Number(jumpMatch[3]) : 0
	}

	// Count & extract all verses in the chapter (matches API v1 verses[] { n, t } shape!)
	const rowReAll = /<tr\s+class='(bibrow|prvrow|shwrow|frzrow|plyrow)'[^>]*>([\s\S]*?)<\/tr>/gi
	let rmAll
	while ((rmAll = rowReAll.exec(html)) !== null) {
		const rowHtml = rmAll[2]
		const vrsM = rowHtml.match(/class='vrsclr'>(\d+)<\/span>/)
		const urlVrsM = !vrsM ? rowHtml.match(/\/[A-Za-z0-9_-]+:\d+:\d+:(\d+):/) : null
		const txtM = rowHtml.match(/<span\s+class='txtver'>([\s\S]*?)<\/span>(?:<\/a>)?<\/td>/i)
		const n = vrsM ? Number(vrsM[1]) : urlVrsM ? Number(urlVrsM[1]) : 0
		const t = txtM ? stripTags(txtM[1]) : ''
		if (n > 0) {
			result.verses.push({ n, t })
		}
	}
	const allRows = html.match(/<tr\s+class='(?:bibrow|prvrow|shwrow|frzrow|plyrow)'/gi)
	result.verseCount = allRows ? allRows.length : result.verses.length
	result.isChapterView = result.verseCount > 0 || html.includes("class='txtbib'")

	// Active highlighted row (showing > frozen > playing > preview)
	const priorityClasses = [
		{ cls: 'shwrow', state: 'showing' },
		{ cls: 'frzrow', state: 'frozen' },
		{ cls: 'plyrow', state: 'playing' },
		{ cls: 'prvrow', state: 'preview' },
	]

	for (const { cls, state } of priorityClasses) {
		const rowRe = new RegExp(`<tr\\s+class='${cls}'[^>]*>([\\s\\S]*?)<\\/tr>`, 'i')
		const rowMatch = html.match(rowRe)
		if (rowMatch) {
			const rowHtml = rowMatch[1]
			result.state = state

			// Extract exact chapter:verse from the row label
			const chpMatch = rowHtml.match(/class='chpclr'>(\d+)<\/span>/)
			const vrsMatch = rowHtml.match(/class='vrsclr'>(\d+)<\/span>/)
			if (chpMatch) result.chapter = Number(chpMatch[1])
			if (vrsMatch) result.verse = Number(vrsMatch[1])

			// Extract version/book/chapter/verse from any action URL in the row if present
			const urlMatch = rowHtml.match(/\/([A-Za-z0-9_-]+):(\d+):(\d+):(\d+):[a-z]*/)
			if (urlMatch) {
				result.version = result.version || urlMatch[1]
				result.book = result.book || Number(urlMatch[2])
				result.chapter = result.chapter || Number(urlMatch[3])
				result.verse = result.verse || Number(urlMatch[4])
			}

			// Extract verse text
			const txtMatch = rowHtml.match(/<span\s+class='txtver'>([\s\S]*?)<\/span>(?:<\/a>)?<\/td>/i)
			if (txtMatch) {
				result.verseText = stripTags(txtMatch[1])
			}
			break
		}
	}

	// If no active row was found in a chapter view, infer version from first action link
	if (!result.version && result.isChapterView) {
		const verUrlMatch = html.match(/\/([A-Za-z0-9_-]+):\d+:\d+:\d+:(?:shw|prv|frz|add)?["']/)
		if (verUrlMatch) result.version = verUrlMatch[1]
	}

	const bookInfo = getBookByNum(result.book)
	if (bookInfo) {
		result.bookName = bookInfo.name
		result.bookAbbr = bookInfo.abbr
		result.bookUsfm = bookInfo.usfm || ''
	}

	result.isLive = result.state === 'showing' || result.state === 'frozen' || result.state === 'playing'
	result.autoplay = result.state === 'playing'
	result.display =
		result.state === 'showing'
			? 'live'
			: result.state === 'frozen'
				? 'frozen'
				: result.state === 'playing'
					? 'playing'
					: 'hidden'

	// API v1-style capability flags computed from real 8282 state, footer flags, and 66-book bounds
	const hasSelection = result.book > 0 && result.chapter > 0 && result.verse > 0
	const chCount = getChapterCount(result.book)
	const vrCount = result.verseCount || getVerseCount(result.book, result.chapter)
	const footerIdx = html.indexOf('class="footer"')
	const footer = footerIdx >= 0 ? html.slice(footerIdx) : ''
	const isDisabled = (cmd) => new RegExp(`::::${cmd}["'][^>]*disabled`, 'i').test(footer)

	result.can = {
		show: hasSelection && result.state !== 'showing',
		hide: result.isLive,
		freeze: result.state === 'showing' || result.state === 'playing',
		prevVerse:
			hasSelection &&
			!isDisabled('back') &&
			(result.verse > 1 || result.chapter > 1 || result.book > 1),
		nextVerse:
			hasSelection &&
			!isDisabled('next') &&
			(result.verse < vrCount || result.chapter < chCount || result.book < 66),
		prevChapter:
			result.book > 0 &&
			result.chapter > 0 &&
			!isDisabled('behind') &&
			(result.chapter > 1 || result.book > 1),
		nextChapter:
			result.book > 0 &&
			result.chapter > 0 &&
			!isDisabled('ahead') &&
			(result.chapter < chCount || result.book < 66),
	}

	return result
}

/**
 * Parse `/::::books` HTML page to discover installed Bible versions and localized book abbreviations.
 * @param {string} html
 * @returns {{versions: string[], books: Array<{num:number, label:string}>, activeVersion: string}}
 */
function parseBooksHtml(html) {
	const versions = []
	const seenVersions = new Set()
	const books = []
	const seenBooks = new Set()
	let activeVersion = ''

	if (!html || typeof html !== 'string') {
		return { versions, books, activeVersion }
	}

	// Version buttons: <INPUT TYPE=BUTTON OnClick='window.location.href="/TAM::::kb1";' disabled="disabled" ... VALUE='TAM'>
	const verRe = /<INPUT[^>]*href="\/([^":]+)::::kb1"[^>]*VALUE='([^']*)'/gi
	let vm
	while ((vm = verRe.exec(html)) !== null) {
		const fullTag = vm[0]
		const code = decodeHtmlEntities(vm[1]).trim()
		if (code && !seenVersions.has(code)) {
			seenVersions.add(code)
			versions.push(code)
		}
		if (/disabled/i.test(fullTag)) {
			activeVersion = code
		}
	}

	// Book buttons: <INPUT TYPE=BUTTON class='law bkclr' OnClick='window.location.href="/TAM:1:::kb2";' VALUE='ஆதி'>
	const bookRe = /<INPUT[^>]*href="\/[^":]*:(\d+):::kb2"[^>]*VALUE='([^']*)'/gi
	let bm
	while ((bm = bookRe.exec(html)) !== null) {
		const num = Number(bm[1])
		const label = decodeHtmlEntities(bm[2]).trim()
		if (num >= 1 && !seenBooks.has(num)) {
			seenBooks.add(num)
			books.push({ num, label })
		}
	}

	books.sort((a, b) => a.num - b.num)
	return { versions, books, activeVersion }
}

/**
 * Build a BibleShow5 HTTP command path.
 * @param {{version?:string, book?:number|string, chapter?:number|string, verse?:number|string, action?:string}} params
 * @returns {string}
 */
function buildCommandPath({ version = '', book = '', chapter = '', verse = '', action = '' } = {}) {
	const v = encodeURIComponent(String(version || '').trim())
	const b = book === '' || book === null || book === undefined ? '' : String(book).trim()
	const c = chapter === '' || chapter === null || chapter === undefined ? '' : String(chapter).trim()
	const r = verse === '' || verse === null || verse === undefined ? '' : String(verse).trim()
	const a = String(action || '').trim()
	return `/${v}:${b}:${c}:${r}:${a}`
}

function formatHttpError(statusCode, path) {
	if (statusCode === 403) return `HTTP 403 (Remote access disabled in BibleShow) for ${path}`
	if (statusCode === 421) return `HTTP 421 (Host header refused by BibleShow — use IP or plain hostname) for ${path}`
	if (statusCode === 429) return `HTTP 429 (Rate limited by BibleShow) for ${path}`
	if (statusCode === 503) return `HTTP 503 (BibleShow UI thread busy / timed out) for ${path}`
	return `HTTP ${statusCode} for ${path}`
}

/**
 * Lightweight zero-dependency HTTP client for BibleShow5 Remote Access server.
 * Serializes requests (single-flight queue) with a default 5s timeout to protect BibleShow's UI thread.
 */
class BibleShowClient {
	constructor({ host = '127.0.0.1', port = 8282, fontPort = 8283, timeoutMs = 5000 } = {}) {
		this.host = host
		this.port = Number(port) || 8282
		this.fontPort = Number(fontPort) || 8283
		this.timeoutMs = Number(timeoutMs) || 5000
		this._queue = Promise.resolve()
	}

	updateConnection({ host, port, fontPort, timeoutMs }) {
		if (host !== undefined) this.host = String(host).trim() || '127.0.0.1'
		if (port !== undefined) this.port = Number(port) || 8282
		if (fontPort !== undefined) this.fontPort = Number(fontPort) || 8283
		if (timeoutMs !== undefined) this.timeoutMs = Number(timeoutMs) || 5000
	}

	_enqueue(fn) {
		const next = this._queue.then(fn, fn)
		this._queue = next.catch(() => {})
		return next
	}

	requestJson(path, portOverride) {
		const normalizedPath = path.startsWith('/') ? path : `/${path}`
		const targetPort = Number(portOverride) || this.fontPort || 8283
		return new Promise((resolve, reject) => {
			const req = http.request(
				{
					hostname: this.host,
					port: targetPort,
					path: normalizedPath,
					method: 'GET',
					headers: { Connection: 'close' },
					timeout: this.timeoutMs,
				},
				(res) => {
					const chunks = []
					res.on('data', (chunk) => chunks.push(chunk))
					res.on('end', () => {
						const body = Buffer.concat(chunks).toString('utf8')
						try {
							const data = JSON.parse(body || '{}')
							if (res.statusCode && res.statusCode >= 400 && !data.error) {
								reject(new Error(`HTTP ${res.statusCode} for ${normalizedPath}`))
								return
							}
							resolve(data)
						} catch (err) {
							reject(new Error(`Invalid JSON from font bridge (${normalizedPath}): ${err.message}`))
						}
					})
				}
			)
			req.on('timeout', () => {
				req.destroy(new Error(`Font bridge timed out after ${this.timeoutMs}ms (${normalizedPath})`))
			})
			req.on('error', (err) => reject(err))
			req.end()
		})
	}

	async getVerseFontSize() {
		return this.requestJson('/font')
	}

	async changeVerseFontSize(op, value) {
		if (op === 'increase') return this.requestJson(`/font/increase?step=${encodeURIComponent(value || 4)}`)
		if (op === 'decrease') return this.requestJson(`/font/decrease?step=${encodeURIComponent(value || 4)}`)
		if (op === 'set') return this.requestJson(`/font/set?size=${encodeURIComponent(value)}`)
		return this.getVerseFontSize()
	}

	async changeRefFontSize(op, value) {
		if (op === 'increase') return this.requestJson(`/ref-font/increase?step=${encodeURIComponent(value || 4)}`)
		if (op === 'decrease') return this.requestJson(`/ref-font/decrease?step=${encodeURIComponent(value || 4)}`)
		if (op === 'set') return this.requestJson(`/ref-font/set?size=${encodeURIComponent(value)}`)
		return this.requestJson('/ref-font')
	}

	/**
	 * Issue a GET request to BibleShow5 and return UTF-8 response body.
	 * @param {string} path
	 * @returns {Promise<string>}
	 */
	request(path) {
		const normalizedPath = path.startsWith('/') ? path : `/${path}`
		return this._enqueue(
			() =>
				new Promise((resolve, reject) => {
					const req = http.request(
						{
							hostname: this.host,
							port: this.port,
							path: normalizedPath,
							method: 'GET',
							headers: {
								Connection: 'close',
							},
							timeout: this.timeoutMs,
						},
						(res) => {
							const chunks = []
							res.on('data', (chunk) => chunks.push(chunk))
							res.on('end', () => {
								const body = Buffer.concat(chunks).toString('utf8')
								if (res.statusCode && res.statusCode >= 400) {
									reject(new Error(formatHttpError(res.statusCode, normalizedPath)))
									return
								}
								resolve(body)
							})
						}
					)

					req.on('timeout', () => {
						req.destroy(new Error(`Request timed out after ${this.timeoutMs}ms (${normalizedPath})`))
					})

					req.on('error', (err) => {
						reject(err)
					})

					req.end()
				})
		)
	}

	async getState() {
		const html = await this.request('/')
		return parseChapterHtml(html)
	}

	async getBooksAndVersions() {
		const html = await this.request('/::::books')
		return parseBooksHtml(html)
	}

	async sendCommand(params) {
		const path = typeof params === 'string' ? params : buildCommandPath(params)
		const html = await this.request(path)
		return { path, state: parseChapterHtml(html), html }
	}
}

module.exports = {
	BibleShowClient,
	buildCommandPath,
	parseChapterHtml,
	parseBooksHtml,
	decodeHtmlEntities,
	stripTags,
}
