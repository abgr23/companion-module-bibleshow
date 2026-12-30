'use strict'

/**
 * Standard 66-book Protestant canon mapping (1-indexed to match BibleShow5 book numbers).
 */
const STANDARD_BOOKS = [
	{ num: 1, name: 'Genesis', abbr: 'Gen', aliases: ['ge', 'gen', 'gn', 'genesis'] },
	{ num: 2, name: 'Exodus', abbr: 'Exo', aliases: ['ex', 'exo', 'exod', 'exodus'] },
	{ num: 3, name: 'Leviticus', abbr: 'Lev', aliases: ['le', 'lv', 'lev', 'leviticus'] },
	{ num: 4, name: 'Numbers', abbr: 'Num', aliases: ['nu', 'nm', 'num', 'numbers'] },
	{ num: 5, name: 'Deuteronomy', abbr: 'Deu', aliases: ['de', 'dt', 'deu', 'deut', 'deuteronomy'] },
	{ num: 6, name: 'Joshua', abbr: 'Jos', aliases: ['jos', 'josh', 'joshua'] },
	{ num: 7, name: 'Judges', abbr: 'Jdg', aliases: ['jdg', 'judg', 'judges', 'jg'] },
	{ num: 8, name: 'Ruth', abbr: 'Rut', aliases: ['ru', 'rut', 'rth', 'ruth'] },
	{ num: 9, name: '1 Samuel', abbr: '1Sa', aliases: ['1sa', '1sam', '1samuel', 'i samuel', '1 sm'] },
	{ num: 10, name: '2 Samuel', abbr: '2Sa', aliases: ['2sa', '2sam', '2samuel', 'ii samuel', '2 sm'] },
	{ num: 11, name: '1 Kings', abbr: '1Ki', aliases: ['1ki', '1kgs', '1kin', '1kings', 'i kings'] },
	{ num: 12, name: '2 Kings', abbr: '2Ki', aliases: ['2ki', '2kgs', '2kin', '2kings', 'ii kings'] },
	{ num: 13, name: '1 Chronicles', abbr: '1Ch', aliases: ['1ch', '1chr', '1chron', '1chronicles'] },
	{ num: 14, name: '2 Chronicles', abbr: '2Ch', aliases: ['2ch', '2chr', '2chron', '2chronicles'] },
	{ num: 15, name: 'Ezra', abbr: 'Ezr', aliases: ['ezr', 'ezra'] },
	{ num: 16, name: 'Nehemiah', abbr: 'Neh', aliases: ['ne', 'neh', 'nehemiah'] },
	{ num: 17, name: 'Esther', abbr: 'Est', aliases: ['es', 'est', 'esth', 'esther'] },
	{ num: 18, name: 'Job', abbr: 'Job', aliases: ['jb', 'job'] },
	{ num: 19, name: 'Psalms', abbr: 'Psa', aliases: ['ps', 'psa', 'psalm', 'psalms', 'pslm'] },
	{ num: 20, name: 'Proverbs', abbr: 'Pro', aliases: ['pr', 'pro', 'prov', 'proverbs'] },
	{ num: 21, name: 'Ecclesiastes', abbr: 'Ecc', aliases: ['ec', 'ecc', 'eccl', 'eccles', 'ecclesiastes'] },
	{ num: 22, name: 'Song of Solomon', abbr: 'Sng', aliases: ['so', 'sos', 'sng', 'song', 'songofsolomon', 'songofsongs', 'cant'] },
	{ num: 23, name: 'Isaiah', abbr: 'Isa', aliases: ['is', 'isa', 'isaiah'] },
	{ num: 24, name: 'Jeremiah', abbr: 'Jer', aliases: ['je', 'jer', 'jeremiah'] },
	{ num: 25, name: 'Lamentations', abbr: 'Lam', aliases: ['la', 'lam', 'lamentations'] },
	{ num: 26, name: 'Ezekiel', abbr: 'Ezk', aliases: ['ez', 'eze', 'ezk', 'ezek', 'ezekiel'] },
	{ num: 27, name: 'Daniel', abbr: 'Dan', aliases: ['da', 'dn', 'dan', 'daniel'] },
	{ num: 28, name: 'Hosea', abbr: 'Hos', aliases: ['ho', 'hos', 'hosea'] },
	{ num: 29, name: 'Joel', abbr: 'Joe', aliases: ['jl', 'joe', 'joel'] },
	{ num: 30, name: 'Amos', abbr: 'Amo', aliases: ['am', 'amo', 'amos'] },
	{ num: 31, name: 'Obadiah', abbr: 'Oba', aliases: ['ob', 'oba', 'obad', 'obadiah'] },
	{ num: 32, name: 'Jonah', abbr: 'Jon', aliases: ['jon', 'jnh', 'jonah'] },
	{ num: 33, name: 'Micah', abbr: 'Mic', aliases: ['mi', 'mic', 'micah'] },
	{ num: 34, name: 'Nahum', abbr: 'Nah', aliases: ['na', 'nah', 'nam', 'nahum'] },
	{ num: 35, name: 'Habakkuk', abbr: 'Hab', aliases: ['hab', 'hb', 'habakkuk'] },
	{ num: 36, name: 'Zephaniah', abbr: 'Zep', aliases: ['zep', 'zeph', 'zp', 'zephaniah'] },
	{ num: 37, name: 'Haggai', abbr: 'Hag', aliases: ['hag', 'hg', 'haggai'] },
	{ num: 38, name: 'Zechariah', abbr: 'Zec', aliases: ['zec', 'zech', 'zc', 'zechariah'] },
	{ num: 39, name: 'Malachi', abbr: 'Mal', aliases: ['mal', 'ml', 'malachi'] },
	{ num: 40, name: 'Matthew', abbr: 'Mat', aliases: ['mt', 'mat', 'matt', 'matthew'] },
	{ num: 41, name: 'Mark', abbr: 'Mrk', aliases: ['mk', 'mr', 'mrk', 'mark'] },
	{ num: 42, name: 'Luke', abbr: 'Luk', aliases: ['lk', 'lu', 'luk', 'luke'] },
	{ num: 43, name: 'John', abbr: 'Jhn', aliases: ['jn', 'jhn', 'joh', 'john'] },
	{ num: 44, name: 'Acts', abbr: 'Act', aliases: ['ac', 'act', 'acts'] },
	{ num: 45, name: 'Romans', abbr: 'Rom', aliases: ['ro', 'rm', 'rom', 'romans'] },
	{ num: 46, name: '1 Corinthians', abbr: '1Co', aliases: ['1co', '1cor', '1corinthians'] },
	{ num: 47, name: '2 Corinthians', abbr: '2Co', aliases: ['2co', '2cor', '2corinthians'] },
	{ num: 48, name: 'Galatians', abbr: 'Gal', aliases: ['ga', 'gal', 'galatians'] },
	{ num: 49, name: 'Ephesians', abbr: 'Eph', aliases: ['ep', 'eph', 'ephesians'] },
	{ num: 50, name: 'Philippians', abbr: 'Php', aliases: ['ph', 'php', 'phil', 'philippians'] },
	{ num: 51, name: 'Colossians', abbr: 'Col', aliases: ['col', 'cl', 'colossians'] },
	{ num: 52, name: '1 Thessalonians', abbr: '1Th', aliases: ['1th', '1thess', '1thessalonians'] },
	{ num: 53, name: '2 Thessalonians', abbr: '2Th', aliases: ['2th', '2thess', '2thessalonians'] },
	{ num: 54, name: '1 Timothy', abbr: '1Ti', aliases: ['1ti', '1tim', '1timothy'] },
	{ num: 55, name: '2 Timothy', abbr: '2Ti', aliases: ['2ti', '2tim', '2timothy'] },
	{ num: 56, name: 'Titus', abbr: 'Tit', aliases: ['ti', 'tit', 'titus'] },
	{ num: 57, name: 'Philemon', abbr: 'Phm', aliases: ['phm', 'phlm', 'philemon'] },
	{ num: 58, name: 'Hebrews', abbr: 'Heb', aliases: ['he', 'heb', 'hebrews'] },
	{ num: 59, name: 'James', abbr: 'Jas', aliases: ['ja', 'jas', 'jam', 'james'] },
	{ num: 60, name: '1 Peter', abbr: '1Pe', aliases: ['1pe', '1pet', '1peter'] },
	{ num: 61, name: '2 Peter', abbr: '2Pe', aliases: ['2pe', '2pet', '2peter'] },
	{ num: 62, name: '1 John', abbr: '1Jn', aliases: ['1jn', '1jhn', '1joh', '1john'] },
	{ num: 63, name: '2 John', abbr: '2Jn', aliases: ['2jn', '2jhn', '2joh', '2john'] },
	{ num: 64, name: '3 John', abbr: '3Jn', aliases: ['3jn', '3jhn', '3joh', '3john'] },
	{ num: 65, name: 'Jude', abbr: 'Jud', aliases: ['jud', 'jde', 'jude'] },
	{ num: 66, name: 'Revelation', abbr: 'Rev', aliases: ['re', 'rev', 'revelation', 'revelations'] },
]

const USFM_BY_NUM = [
	'',
	'GEN', 'EXO', 'LEV', 'NUM', 'DEU', 'JOS', 'JDG', 'RUT', '1SA', '2SA',
	'1KI', '2KI', '1CH', '2CH', 'EZR', 'NEH', 'EST', 'JOB', 'PSA', 'PRO',
	'ECC', 'SNG', 'ISA', 'JER', 'LAM', 'EZK', 'DAN', 'HOS', 'JOL', 'AMO',
	'OBA', 'JON', 'MIC', 'NAM', 'HAB', 'ZEP', 'HAG', 'ZEC', 'MAL',
	'MAT', 'MRK', 'LUK', 'JHN', 'ACT', 'ROM', '1CO', '2CO', 'GAL', 'EPH',
	'PHP', 'COL', '1TH', '2TH', '1TI', '2TI', 'TIT', 'PHM', 'HEB', 'JAS',
	'1PE', '2PE', '1JN', '2JN', '3JN', 'JUD', 'REV',
]

const BOOK_BY_NUM = new Map(
	STANDARD_BOOKS.map((b) => [b.num, { ...b, usfm: USFM_BY_NUM[b.num] || '' }])
)

function getUsfmByNum(num) {
	return USFM_BY_NUM[Number(num)] || ''
}

function normalizeKey(str) {
	return String(str || '')
		.trim()
		.toLowerCase()
		.replace(/[.\s_-]+/g, '')
}

function getBookByNum(num) {
	return BOOK_BY_NUM.get(Number(num)) || null
}

/**
 * Look up a book number by English name/abbreviation, numeric ID, or discovered BibleShow labels.
 * @param {string} input
 * @param {Array<{num:number, label:string}>} [discoveredBooks]
 * @returns {number|null}
 */
function resolveBookNumber(input, discoveredBooks) {
	const raw = String(input || '').trim()
	if (!raw) return null

	if (/^\d+$/.test(raw)) {
		const n = Number(raw)
		return n >= 1 && n <= 100 ? n : null
	}

	const key = normalizeKey(raw)

	// Check discovered BibleShow book labels first (handles Tamil or custom localized labels)
	if (Array.isArray(discoveredBooks)) {
		for (const db of discoveredBooks) {
			if (normalizeKey(db.label) === key) return db.num
		}
	}

	// Exact USFM code, alias, name, or abbr match
	for (const b of STANDARD_BOOKS) {
		const usfm = USFM_BY_NUM[b.num] || ''
		if (usfm && normalizeKey(usfm) === key) return b.num
		if (normalizeKey(b.name) === key || normalizeKey(b.abbr) === key) return b.num
		if (b.aliases.some((a) => normalizeKey(a) === key)) return b.num
	}

	// Prefix match (only if >= 3 chars to stay unambiguous)
	if (key.length >= 3) {
		for (const b of STANDARD_BOOKS) {
			if (normalizeKey(b.name).startsWith(key)) return b.num
		}
	}

	return null
}

/**
 * Parse a freeform scripture reference such as:
 *   "John 3:16", "Gen 1:1", "1 Cor 13:4", "Ps 23", "43:3:16", "TAM:42:17:1", "KJV John 3:16"
 * @param {string} raw
 * @param {Array<{num:number, label:string}>} [discoveredBooks]
 * @param {string[]} [knownVersions]
 * @returns {{version:string, book:number, chapter:number, verse:number}|null}
 */
function parseReference(raw, discoveredBooks, knownVersions) {
	const str = String(raw || '').trim()
	if (!str) return null

	// Numeric book:chapter[:verse] format first (so "43:3:16" is not misread as version "43")
	const colonNum = str.match(/^(\d+):(\d+)(?::(\d+))?$/)
	if (colonNum) {
		return {
			version: '',
			book: Number(colonNum[1]),
			chapter: Number(colonNum[2]),
			verse: colonNum[3] ? Number(colonNum[3]) : 1,
		}
	}

	// Direct BibleShow colon format: "VER:BOOK:CHAPTER[:VERSE][:ACTION]"
	const colonFull = str.match(/^([A-Za-z][A-Za-z0-9_-]*):(\d+):(\d+)(?::(\d+))?(?::[a-z]*)?$/)
	if (colonFull) {
		return {
			version: colonFull[1].toUpperCase(),
			book: Number(colonFull[2]),
			chapter: Number(colonFull[3]),
			verse: colonFull[4] ? Number(colonFull[4]) : 1,
		}
	}

	// Optional leading version code separated by space, e.g. "KJV John 3:16"
	let version = ''
	let rest = str
	const verPrefix = rest.match(/^([A-Za-z0-9_-]{2,10})\s+(.+)$/)
	if (verPrefix && Array.isArray(knownVersions)) {
		const candidate = verPrefix[1].toUpperCase()
		if (knownVersions.some((v) => v.toUpperCase() === candidate)) {
			version = candidate
			rest = verPrefix[2].trim()
		}
	}

	// Standard format: "<Book Name> <Chapter>[:<Verse>]" (also accepts "." or space between chapter and verse)
	const m = rest.match(/^(.+?)\s+(\d+)(?:\s*[:.,]\s*(\d+))?$/)
	if (!m) return null

	const book = resolveBookNumber(m[1], discoveredBooks)
	if (!book) return null

	return {
		version,
		book,
		chapter: Number(m[2]),
		verse: m[3] ? Number(m[3]) : 1,
	}
}

module.exports = {
	STANDARD_BOOKS,
	USFM_BY_NUM,
	getUsfmByNum,
	getBookByNum,
	resolveBookNumber,
	parseReference,
}
