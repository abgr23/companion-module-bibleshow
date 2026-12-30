'use strict'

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
	}
}

module.exports = {
	VARIABLE_DEFINITIONS,
	getVariableValues,
}
