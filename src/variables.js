'use strict'

const { PICKER_SLOTS, formatBookLabel, formatSnippet, getSnippetLength, getPickerVariables } = require('./picker')
const { HISTORY_SLOTS, getHistoryTotalPages, getHistorySlotInfo } = require('./history')
const {
	TSK_SLOTS,
	TSK_VERSE_CHUNK_SLOTS,
	getTskTotalPages,
	getTskSlotInfo,
	getTskVerseDisplayInfo,
	getTskVerseChunkSlotInfo,
} = require('./tsk')
const { adjustFontSize } = require('./picker')

const VARIABLE_DEFINITIONS = [
	{ variableId: 'connected', name: 'Connected to BibleShow' },
	{ variableId: 'state', name: 'Display State (showing / preview / frozen / playing / idle)' },
	{ variableId: 'display', name: 'API v1 Display State (live / frozen / playing / hidden)' },
	{ variableId: 'autoplay', name: 'AutoPlay Active (true / false)' },
	{ variableId: 'is_live', name: 'Is Live On Screen (true / false)' },
	{ variableId: 'state_rev', name: 'State Revision Counter (increments on change)' },
	{ variableId: 'version', name: 'Active Bible Version Code' },
	{ variableId: 'reference', name: 'Current Reference (Localized)' },
	{ variableId: 'selected_ref', name: 'Selected Reference (e.g. JHN 3:16)' },
	{ variableId: 'live_ref', name: 'Live / Frozen Reference On Screen (blank when hidden)' },
	{ variableId: 'book_num', name: 'Current Book Number (1-66)' },
	{ variableId: 'book_name', name: 'Current Book Name (English)' },
	{ variableId: 'book_abbr', name: 'Current Book Abbreviation (English)' },
	{ variableId: 'book_usfm', name: 'Current Book USFM Code (e.g. GEN, JHN, REV)' },
	{ variableId: 'book_label', name: 'Current Book Label (Tamil if TAM, English if KJV)' },
	{ variableId: 'chapter', name: 'Current Chapter Number' },
	{ variableId: 'verse', name: 'Current Verse Number' },
	{ variableId: 'verse_text', name: 'Current Verse Text' },
	{ variableId: 'verse_snippet', name: 'Current Verse Text Snippet (button friendly)' },
	{ variableId: 'ref_with_text', name: 'Current Reference + Verse Text Snippet' },
	{ variableId: 'verse_count', name: 'Total Verses in Current Chapter' },
	{ variableId: 'available_versions', name: 'Installed Bible Versions' },
	{ variableId: 'can_show', name: 'Can Show Live (true / false)' },
	{ variableId: 'can_hide', name: 'Can Hide Live (true / false)' },
	{ variableId: 'can_freeze', name: 'Can Freeze Live (true / false)' },
	{ variableId: 'can_prev_verse', name: 'Can Go Previous Verse (true / false)' },
	{ variableId: 'can_next_verse', name: 'Can Go Next Verse (true / false)' },
	{ variableId: 'can_prev_chapter', name: 'Can Go Previous Chapter (true / false)' },
	{ variableId: 'can_next_chapter', name: 'Can Go Next Chapter (true / false)' },
	{ variableId: 'font_size', name: 'Stream Deck Button Font Size' },
	{ variableId: 'verse_font_size', name: 'BibleShow Verse Maximum Font Size (via Font Bridge)' },
	{ variableId: 'ref_font_size', name: 'BibleShow Reference Maximum Font Size (via Font Bridge)' },
	{ variableId: 'picker_mode', name: 'Picker Mode (BOOKS / CHAPTER / VERSE)' },
	{ variableId: 'picker_page', name: 'Picker Page (e.g. 1/5)' },
	{ variableId: 'picker_book', name: 'Picker Selected Book Name' },
	{ variableId: 'picker_book_abbr', name: 'Picker Selected Book Label (Tamil/English)' },
	{ variableId: 'picker_chapter', name: 'Picker Selected Chapter' },
	{ variableId: 'picker_tap_mode', name: 'Picker Tap Mode (LIVE / PRV)' },
	...Array.from({ length: PICKER_SLOTS }, (_, i) => ({
		variableId: `picker_slot_${i + 1}`,
		name: `Picker Slot ${i + 1} Label`,
	})),
	{ variableId: 'history_count', name: 'History Item Count' },
	{ variableId: 'history_page', name: 'History Page (e.g. 1/2)' },
	...Array.from({ length: HISTORY_SLOTS }, (_, i) => ({
		variableId: `history_slot_${i + 1}`,
		name: `History Slot ${i + 1} Label`,
	})),
	{ variableId: 'tsk_count', name: 'TSK Cross-Reference Count for Current Verse' },
	{ variableId: 'tsk_page', name: 'TSK Page (e.g. 1/2)' },
	{ variableId: 'tsk_source_ref', name: 'TSK Source Verse Reference (stays locked while browsing refs)' },
	{ variableId: 'tsk_source_text', name: 'TSK Pinned Source Verse Text' },
	{ variableId: 'tsk_verse_ref', name: 'Selected TSK Verse Reference' },
	{ variableId: 'tsk_verse_text', name: 'Selected TSK Verse Full Text' },
	{ variableId: 'tsk_verse_chunk', name: 'Selected TSK Verse Current Page Text' },
	{ variableId: 'tsk_verse_page', name: 'Selected TSK Verse Page (e.g. 1/3)' },
	{ variableId: 'tsk_strip_page', name: 'TSK Multi-Button Strip Page (e.g. 1/2)' },
	...Array.from({ length: TSK_VERSE_CHUNK_SLOTS }, (_, i) => ({
		variableId: `tsk_verse_chunk_${i + 1}`,
		name: `TSK Verse Strip Slot ${i + 1} Text`,
	})),
	{ variableId: 'tsk_pinned', name: 'TSK Source Pinned State (PIN / AUTO)' },
	...Array.from({ length: TSK_SLOTS }, (_, i) => ({
		variableId: `tsk_slot_${i + 1}`,
		name: `TSK Cross-Reference Slot ${i + 1} Label`,
	})),
]

function getVariableValues(instance) {
	const s = instance.state
	const history = instance.history || []
	const tskRefs = instance.currentTskRefs || []
	const can = s.can || {}
	const selectedRef = s.book ? `${s.bookUsfm || s.bookAbbr || s.book} ${s.chapter}:${s.verse}` : ''
	const liveRef = s.isLive && s.book ? selectedRef : ''
	const values = {
		connected: instance.connected ? 'true' : 'false',
		state: s.state || 'idle',
		display: s.display || 'hidden',
		autoplay: s.autoplay ? 'true' : 'false',
		is_live: s.isLive ? 'true' : 'false',
		state_rev: instance.stateRev || 0,
		version: s.version || '',
		reference: s.reference || '',
		selected_ref: selectedRef,
		live_ref: liveRef,
		book_num: s.book || '',
		book_name: s.bookName || '',
		book_abbr: s.bookAbbr || '',
		book_usfm: s.bookUsfm || '',
		book_label: s.book ? formatBookLabel(instance, s.book) : '',
		chapter: s.chapter || '',
		verse: s.verse || '',
		verse_text: s.verseText || '',
		verse_snippet: formatSnippet(s.verseText || '', getSnippetLength(instance)),
		ref_with_text: s.book
			? `${formatBookLabel(instance, s.book)} ${s.chapter}:${s.verse}${s.verseText ? `\n${formatSnippet(s.verseText, getSnippetLength(instance))}` : ''}`
			: '',
		verse_count: s.verseCount || 0,
		available_versions: instance.availableVersions.join(', '),
		can_show: can.show ? 'true' : 'false',
		can_hide: can.hide ? 'true' : 'false',
		can_freeze: can.freeze ? 'true' : 'false',
		can_prev_verse: can.prevVerse ? 'true' : 'false',
		can_next_verse: can.nextVerse ? 'true' : 'false',
		can_prev_chapter: can.prevChapter ? 'true' : 'false',
		can_next_chapter: can.nextChapter ? 'true' : 'false',
		verse_font_size: instance.verseFontSize || '',
		ref_font_size: instance.refFontSize || '',
		...getPickerVariables(instance),
		history_count: history.length,
		history_page: `${(instance.historyPage || 0) + 1}/${getHistoryTotalPages(history)}`,
		tsk_count: tskRefs.length,
		tsk_page: `${((instance.tsk && instance.tsk.page) || 0) + 1}/${getTskTotalPages(tskRefs, (instance.tsk && instance.tsk.pageSize) || TSK_SLOTS)}`,
		tsk_source_ref:
			instance.tsk && instance.tsk.sourceBook
				? `${formatBookLabel(instance, instance.tsk.sourceBook)} ${instance.tsk.sourceChapter}:${instance.tsk.sourceVerse}`
				: s.book
					? `${formatBookLabel(instance, s.book)} ${s.chapter}:${s.verse}`
					: '',
		tsk_source_text: (instance.tsk && instance.tsk.sourceText) || s.verseText || '',
		tsk_verse_ref: '',
		tsk_verse_text: (instance.tsk && instance.tsk.selectedText) || s.verseText || '',
		tsk_verse_chunk: '',
		tsk_verse_page: '1/1',
		tsk_strip_page: '1/1',
		tsk_pinned: instance.tsk && instance.tsk.pinned ? 'PIN' : 'AUTO',
	}

	const tskVerseInfo = getTskVerseDisplayInfo(instance, formatBookLabel, {
		mode: 'chunk',
		source: 'selected',
		maxChars: 55,
	})
	values.tsk_verse_ref = tskVerseInfo.refLabel
	values.tsk_verse_chunk = tskVerseInfo.chunkText
	values.tsk_verse_page = `${tskVerseInfo.page}/${tskVerseInfo.totalPages}`

	let stripPageText = '1/1'
	for (let i = 1; i <= TSK_VERSE_CHUNK_SLOTS; i++) {
		const chunkInfo = getTskVerseChunkSlotInfo(instance, i, formatBookLabel, {
			slotsPerPage: TSK_VERSE_CHUNK_SLOTS,
			maxChars: 38,
			source: 'selected',
			showRefOnFirst: true,
		})
		values[`tsk_verse_chunk_${i}`] = chunkInfo.text
		if (i === 1) stripPageText = `${chunkInfo.stripPage}/${chunkInfo.totalStripPages}`
	}
	values.tsk_strip_page = stripPageText

	for (let i = 1; i <= HISTORY_SLOTS; i++) {
		values[`history_slot_${i}`] = getHistorySlotInfo(instance, i, formatBookLabel, adjustFontSize).text
	}
	for (let i = 1; i <= TSK_SLOTS; i++) {
		values[`tsk_slot_${i}`] = getTskSlotInfo(instance, i, formatBookLabel, adjustFontSize).text
	}

	return values
}

module.exports = {
	VARIABLE_DEFINITIONS,
	getVariableValues,
}
