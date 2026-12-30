'use strict'

const { PICKER_SLOTS, getPickerVariables } = require('./picker')

const VARIABLE_DEFINITIONS = [
	{ variableId: 'connected', name: 'Connected to BibleShow' },
	{ variableId: 'state', name: 'Display State (showing / preview / frozen / playing / idle)' },
	{ variableId: 'is_live', name: 'Is Live On Screen (true / false)' },
	{ variableId: 'version', name: 'Active Bible Version Code' },
	{ variableId: 'reference', name: 'Current Reference (Localized)' },
	{ variableId: 'book_num', name: 'Current Book Number (1-66)' },
	{ variableId: 'book_name', name: 'Current Book Name (English)' },
	{ variableId: 'book_abbr', name: 'Current Book Abbreviation (English)' },
	{ variableId: 'chapter', name: 'Current Chapter Number' },
	{ variableId: 'verse', name: 'Current Verse Number' },
	{ variableId: 'verse_text', name: 'Current Verse Text' },
	{ variableId: 'verse_count', name: 'Total Verses in Current Chapter' },
	{ variableId: 'available_versions', name: 'Installed Bible Versions' },
	{ variableId: 'picker_mode', name: 'Picker Mode (BOOKS / CHAPTER / VERSE)' },
	{ variableId: 'picker_page', name: 'Picker Page (e.g. 1/5)' },
	{ variableId: 'picker_book', name: 'Picker Selected Book Name' },
	{ variableId: 'picker_book_abbr', name: 'Picker Selected Book Abbreviation' },
	{ variableId: 'picker_chapter', name: 'Picker Selected Chapter' },
	{ variableId: 'picker_tap_mode', name: 'Picker Tap Mode (LIVE / PRV)' },
	...Array.from({ length: PICKER_SLOTS }, (_, i) => ({
		variableId: `picker_slot_${i + 1}`,
		name: `Picker Slot ${i + 1} Label`,
	})),
]

function getVariableValues(instance) {
	const s = instance.state
	return {
		connected: instance.connected ? 'true' : 'false',
		state: s.state || 'idle',
		is_live: s.isLive ? 'true' : 'false',
		version: s.version || '',
		reference: s.reference || '',
		book_num: s.book || '',
		book_name: s.bookName || '',
		book_abbr: s.bookAbbr || '',
		chapter: s.chapter || '',
		verse: s.verse || '',
		verse_text: s.verseText || '',
		verse_count: s.verseCount || 0,
		available_versions: instance.availableVersions.join(', '),
		...getPickerVariables(instance),
	}
}

module.exports = {
	VARIABLE_DEFINITIONS,
	getVariableValues,
}
