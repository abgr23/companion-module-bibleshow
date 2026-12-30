'use strict'

const assert = require('assert')
const { parseChapterHtml, parseBooksHtml, buildCommandPath } = require('../src/client')
const { parseReference, resolveBookNumber } = require('../src/books')

// 1. Test chapter parsing with active showing row (including off-by-one <tr id='42:17:2'> quirk)
const sampleShowHtml = `
<HTML><BODY>
<script>
document.title = 'BibleShow: லூக்கா 17:1 (TAM)';
</script>
<p class="reference">லூக்கா 17:1 (TAM)</p>
<table class='txtbib'>
<tr class='shwrow' id='42:17:2'><td class='col1'><span class='nrver'><span class='chpclr'>17</span> : <span class='vrsclr'>1</span></span><br><INPUT TYPE=BUTTON OnClick='window.location.href="/TAM:42:17:1:frz";' VALUE='❄' class='frzbut'><INPUT TYPE=BUTTON OnClick='window.location.href="/::::hid";' VALUE='✕' class='hidebut'></td><td><span class='txtver'>பின்பு அவர்: <span class='Isus'>இடறல்கள் வராமல்போவது கூடாதகாரியம்</span></span></td></tr>
<tr class='bibrow' id='42:17:3'><td></td><td><a href="/TAM:42:17:2:" style='display:block;'><span class='txtver'>Second verse</span></a></td></tr>
</table>
<script>var target = document.getElementById('42:17:1');</script>
</BODY></HTML>
`

const parsedShow = parseChapterHtml(sampleShowHtml)
assert.strictEqual(parsedShow.isChapterView, true)
assert.strictEqual(parsedShow.version, 'TAM')
assert.strictEqual(parsedShow.book, 42)
assert.strictEqual(parsedShow.bookName, 'Luke')
assert.strictEqual(parsedShow.bookAbbr, 'Luk')
assert.strictEqual(parsedShow.chapter, 17)
assert.strictEqual(parsedShow.verse, 1) // Must be 1, NOT 2 from tr.id!
assert.strictEqual(parsedShow.state, 'showing')
assert.strictEqual(parsedShow.isLive, true)
assert.strictEqual(parsedShow.verseCount, 2)
assert.ok(parsedShow.verseText.includes('இடறல்கள்'))

// 2. Test preview row parsing
const samplePrvHtml = sampleShowHtml.replace("class='shwrow'", "class='prvrow'").replace(":frz", ":shw")
const parsedPrv = parseChapterHtml(samplePrvHtml)
assert.strictEqual(parsedPrv.state, 'preview')
assert.strictEqual(parsedPrv.isLive, false)

// 3. Test frozen row parsing
const sampleFrzHtml = sampleShowHtml.replace("class='shwrow'", "class='frzrow'")
const parsedFrz = parseChapterHtml(sampleFrzHtml)
assert.strictEqual(parsedFrz.state, 'frozen')
assert.strictEqual(parsedFrz.isLive, true)

// 4. Test books & versions parsing
const sampleBooksHtml = `
<INPUT TYPE=BUTTON OnClick='window.location.href="/KJV::::kb1";' VALUE='KJV'>
<INPUT TYPE=BUTTON OnClick='window.location.href="/TAM::::kb1";' disabled="disabled" style="cursor:default" VALUE='TAM'>
<INPUT TYPE=BUTTON class='law bkclr' OnClick='window.location.href="/TAM:1:::kb2";' VALUE='ஆதி'>
<INPUT TYPE=BUTTON class='gospel bkclr' OnClick='window.location.href="/TAM:43:::kb2";' VALUE='யோவா'>
`
const catalog = parseBooksHtml(sampleBooksHtml)
assert.deepStrictEqual(catalog.versions, ['KJV', 'TAM'])
assert.strictEqual(catalog.activeVersion, 'TAM')
assert.deepStrictEqual(catalog.books, [
	{ num: 1, label: 'ஆதி' },
	{ num: 43, label: 'யோவா' },
])

// 5. Test command path builder
assert.strictEqual(
	buildCommandPath({ version: 'TAM', book: 42, chapter: 17, verse: 1, action: 'shw' }),
	'/TAM:42:17:1:shw'
)
assert.strictEqual(buildCommandPath({ action: 'hid' }), '/::::hid')
assert.strictEqual(buildCommandPath({ action: 'next' }), '/::::next')

// 6. Test reference parser
assert.deepStrictEqual(parseReference('John 3:16', catalog.books, catalog.versions), {
	version: '',
	book: 43,
	chapter: 3,
	verse: 16,
})
assert.deepStrictEqual(parseReference('KJV 1 Cor 13:4', catalog.books, catalog.versions), {
	version: 'KJV',
	book: 46,
	chapter: 13,
	verse: 4,
})
assert.deepStrictEqual(parseReference('TAM:42:17:1', catalog.books, catalog.versions), {
	version: 'TAM',
	book: 42,
	chapter: 17,
	verse: 1,
})
assert.deepStrictEqual(parseReference('43:3:16', catalog.books, catalog.versions), {
	version: '',
	book: 43,
	chapter: 3,
	verse: 16,
})
assert.strictEqual(resolveBookNumber('யோவா', catalog.books), 43)

// 7. Test dynamic Book → Chapter → Verse picker & exact verse counts
const { getChapterCount, getVerseCount } = require('../src/verse_counts')
const { getSlotInfo, getPickerTotalPages, getPickerVariables } = require('../src/picker')
assert.strictEqual(getChapterCount(19), 150) // Psalms
assert.strictEqual(getVerseCount(19, 119), 176) // Psalm 119
assert.strictEqual(getVerseCount(42, 17), 37) // Luke 17
assert.strictEqual(getChapterCount(66), 22) // Revelation

const mockInst = {
	state: { book: 42, chapter: 17, verse: 1, verseCount: 37, state: 'showing' },
	picker: { mode: 'books', page: 0, selectedBook: 42, selectedChapter: 17, tapMode: 'shw' },
}
assert.strictEqual(getPickerTotalPages(mockInst), 5) // 66 books / 14 = 5 pages
assert.strictEqual(getSlotInfo(mockInst, 1).text, 'Gen')
mockInst.picker.page = 2 // 29..42
assert.strictEqual(getSlotInfo(mockInst, 14).text, 'Luke')
assert.strictEqual(getSlotInfo(mockInst, 14).value, 42)
mockInst.picker.mode = 'chapters'
mockInst.picker.page = 1 // 15..24
assert.strictEqual(getSlotInfo(mockInst, 3).text, '17')
assert.strictEqual(getSlotInfo(mockInst, 11).empty, true)
mockInst.picker.mode = 'verses'
mockInst.picker.page = 0 // 1..14
assert.strictEqual(getSlotInfo(mockInst, 1).text, '1')
assert.strictEqual(getSlotInfo(mockInst, 1).bgcolor, (200 << 16)) // Showing red!
const pvars = getPickerVariables(mockInst)
assert.strictEqual(pvars.picker_mode, 'VERSE')
assert.strictEqual(pvars.picker_page, '1/3') // 37 / 14 = 3 pages

// 8. Test Tamil vs English book labels + Font sizing
const { formatBookLabel, adjustFontSize } = require('../src/picker')
const langInst = { config: { labelLanguage: 'auto' }, state: { version: 'TAM' }, fontOffset: 0 }
assert.strictEqual(formatBookLabel(langInst, 43), 'யோவா')
langInst.state.version = 'KJV'
assert.strictEqual(formatBookLabel(langInst, 43), 'John')
langInst.config.labelLanguage = 'tamil'
assert.strictEqual(formatBookLabel(langInst, 19), 'சங்')
langInst.fontOffset = 1
assert.strictEqual(adjustFontSize(langInst, '18'), '24')
langInst.fontOffset = -1
assert.strictEqual(adjustFontSize(langInst, '18'), '16')

// 9. Test History tracking & persistence
const os = require('os')
const fs = require('fs')
const path = require('path')
const { pushHistoryItem, saveHistoryToFile, loadHistoryFromFile, getHistorySlotInfo } = require('../src/history')
const hist = []
pushHistoryItem(hist, { version: 'TAM', book: 42, chapter: 17, verse: 1 })
pushHistoryItem(hist, { version: 'KJV', book: 43, chapter: 3, verse: 16 })
pushHistoryItem(hist, { version: 'TAM', book: 42, chapter: 17, verse: 1 }) // deduplicate to top!
assert.strictEqual(hist.length, 2)
assert.strictEqual(hist[0].book, 42)
const tmpHist = path.join(os.tmpdir(), 'bs_test_history.json')
saveHistoryToFile(tmpHist, hist)
const loadedHist = loadHistoryFromFile(tmpHist)
fs.unlinkSync(tmpHist)
assert.strictEqual(loadedHist.length, 2)
const hInfo = getHistorySlotInfo(
	{ config: { labelLanguage: 'auto' }, state: { version: 'TAM', book: 42, chapter: 17, verse: 1, state: 'showing' }, history: loadedHist, historyPage: 0, fontOffset: 0 },
	1,
	formatBookLabel,
	adjustFontSize
)
assert.ok(hInfo.text.includes('லூக்'))
assert.strictEqual(hInfo.bgcolor, (200 << 16))

// 10. Test offline TSK Cross-References database
const { getCrossReferences, getTskSlotInfo } = require('../src/tsk')
const refs = getCrossReferences(43, 3, 16) // John 3:16
assert.ok(refs.length > 10, `Expected >10 TSK refs for John 3:16, got ${refs.length}`)
assert.strictEqual(refs[0].book, 45) // Rom 5:8
const tInfo = getTskSlotInfo(
	{ config: { labelLanguage: 'auto' }, state: { version: 'KJV', book: 43, chapter: 3, verse: 16, state: 'showing' }, currentTskRefs: refs, tsk: { page: 0 }, fontOffset: 0 },
	1,
	formatBookLabel,
	adjustFontSize
)
assert.ok(tInfo.text.includes('Rom'))
assert.ok(tInfo.text.includes('5:8'))

// 11. Test TSK source pinning for Gen 1:1 -> John 1:1-3
const genRefs = getCrossReferences(1, 1, 1) // Gen 1:1
assert.ok(genRefs.length > 5)
assert.strictEqual(genRefs[0].book, 43) // John 1:1-3
assert.strictEqual(genRefs[0].chapter, 1)
assert.strictEqual(genRefs[0].verse, 1)

// 12. Test API v1-inspired features that work on port 8282 (USFM, display, autoplay, can.*)
assert.strictEqual(parsedShow.bookUsfm, 'LUK')
assert.strictEqual(parsedShow.display, 'live')
assert.strictEqual(parsedShow.autoplay, false)
assert.strictEqual(parsedShow.can.hide, true)
assert.strictEqual(parsedShow.can.freeze, true)
assert.strictEqual(parsedShow.can.show, false)
assert.strictEqual(parsedPrv.display, 'hidden')
assert.strictEqual(parsedPrv.can.show, true)
assert.strictEqual(parsedPrv.can.hide, false)
assert.strictEqual(parsedFrz.display, 'frozen')
assert.strictEqual(resolveBookNumber('JHN'), 43)
assert.strictEqual(resolveBookNumber('1CO'), 46)
assert.deepStrictEqual(parseReference('JHN 3:16'), { version: '', book: 43, chapter: 3, verse: 16 })

// Gen 1:1 boundary check for can.prevVerse / can.prevChapter
const gen1Html = sampleShowHtml
	.replace("getElementById('42:17:1')", "getElementById('1:1:1')")
	.replace("class='chpclr'>17</span>", "class='chpclr'>1</span>")
	.replace("class='vrsclr'>1</span>", "class='vrsclr'>1</span>")
	.replace('/TAM:42:17:1:frz', '/KJV:1:1:1:frz')
const parsedGen1 = parseChapterHtml(gen1Html)
assert.strictEqual(parsedGen1.bookUsfm, 'GEN')
assert.strictEqual(parsedGen1.can.prevVerse, false)
assert.strictEqual(parsedGen1.can.prevChapter, false)
assert.strictEqual(parsedGen1.can.nextVerse, true)

// 13. Test verses[] { n, t } extraction & ref + verse snippet formatting on buttons
assert.strictEqual(parsedShow.verses.length, 2)
assert.strictEqual(parsedShow.verses[0].n, 1)
assert.ok(parsedShow.verses[0].t.includes('இடறல்கள்'))
assert.strictEqual(parsedShow.verses[1].n, 2)
assert.strictEqual(parsedShow.verses[1].t, 'Second verse')

const snippetCache = new Map([
	['KJV:43:3:16', 'For God so loved the world, that he gave his only begotten Son'],
	['43:3:16', 'For God so loved the world, that he gave his only begotten Son'],
])
const snippetMock = {
	config: { labelLanguage: 'english', showVerseText: true, snippetLength: 32 },
	state: { version: 'KJV', book: 43, chapter: 3, verse: 16, verseCount: 36, state: 'showing' },
	picker: { mode: 'verses', page: 1, selectedBook: 43, selectedChapter: 3, tapMode: 'shw' },
	verseTextCache: snippetCache,
	fontOffset: 0,
}
const slot16 = getSlotInfo(snippetMock, 2) // page 1 slot 2 = verse 16
assert.ok(slot16.text.startsWith('John 3:16\nFor God so'))
assert.ok(slot16.text.includes('\n'))
assert.strictEqual(slot16.size, 'auto')
assert.ok(slot16.text.endsWith('…'))

const histWithText = []
pushHistoryItem(histWithText, {
	version: 'KJV',
	book: 43,
	chapter: 3,
	verse: 16,
	text: 'For God so loved the world',
})
const hSnippetInfo = getHistorySlotInfo(
	{ config: { labelLanguage: 'english', showVerseText: true, snippetLength: 24 }, state: snippetMock.state, history: histWithText, historyPage: 0, fontOffset: 0 },
	1,
	formatBookLabel,
	adjustFontSize
)
assert.ok(hSnippetInfo.text.startsWith('John 3:16\nFor God so'))
assert.strictEqual(hSnippetInfo.size, 'auto')

// Plain verse number (no snippet cached) must stay crisp 24pt, NOT giant 'auto'
const plainSlot1 = getSlotInfo({ ...snippetMock, picker: { ...snippetMock.picker, page: 0 } }, 1)
assert.strictEqual(plainSlot1.text, '1')
assert.strictEqual(plainSlot1.size, '24')

// 14. Verify advanced feedbacks omit `size` when fontOffset === 0 (preserves Companion v5 Shrink to fit)
const { getFeedbacks } = require('../src/feedbacks')
const fbInst = {
	config: { labelLanguage: 'english', showVerseText: true, snippetLength: 24 },
	state: { version: 'KJV', book: 43, chapter: 3, verse: 16, verseCount: 36, state: 'showing' },
	picker: { mode: 'verses', page: 0, selectedBook: 43, selectedChapter: 3, tapMode: 'shw' },
	history: histWithText,
	historyPage: 0,
	currentTskRefs: refs,
	tsk: { page: 0 },
	availableVersions: ['KJV', 'TAM'],
	verseTextCache: snippetCache,
	fontOffset: 0,
}
const fbs0 = getFeedbacks(fbInst)
assert.strictEqual('size' in fbs0.picker_slot.callback({ options: { slot: 1 } }), false)
assert.strictEqual('size' in fbs0.history_slot.callback({ options: { slot: 1 } }), false)
assert.strictEqual('size' in fbs0.tsk_slot.callback({ options: { slot: 1 } }), false)
fbInst.fontOffset = 1
const fbs1 = getFeedbacks(fbInst)
assert.strictEqual('size' in fbs1.picker_slot.callback({ options: { slot: 1 } }), true)
assert.strictEqual('size' in fbs1.history_slot.callback({ options: { slot: 1 } }), true)
assert.strictEqual('size' in fbs1.tsk_slot.callback({ options: { slot: 1 } }), true)

// 15. Verify Beta-ported Tamil visualLength, TSK Verse Display & Reader Strip, is_hidden, connected
const { visualLength, formatVerseSnippet, splitVerseIntoChunks, getTskVerseDisplayInfo, getTskVerseChunkSlotInfo } = require('../src/tsk')
const tamilSample = 'ஆதியிலே தேவன் வானத்தையும் பூமியையும் சிருஷ்டித்தார் பூமியானது ஒழுங்கின்மையும் வெறுமையுமாய் இருந்தது'
assert.ok(visualLength(tamilSample) < tamilSample.length, 'Expected visualLength to ignore Tamil combining marks')
const tamSnip = formatVerseSnippet(tamilSample, 30)
assert.ok(tamSnip.endsWith('…'))
assert.ok(visualLength(tamSnip) <= 30)
const chunks = splitVerseIntoChunks('For God so loved the world that he gave his only begotten Son that whosoever believeth in him should not perish', 38)
assert.ok(chunks.length >= 3)
const readerInst = {
	config: { labelLanguage: 'english' },
	state: { version: 'KJV', book: 43, chapter: 3, verse: 16, state: 'showing', display: 'live', verseText: chunks.join(' ') },
	tsk: { selectedBook: 43, selectedChapter: 3, selectedVerse: 16, selectedText: chunks.join(' '), textChunk: 0, stripPage: 0 },
	connected: true,
	fontOffset: 0,
}
const vd = getTskVerseDisplayInfo(readerInst, formatBookLabel, { mode: 'chunk', source: 'selected', maxChars: 38 })
assert.ok(vd.text.includes('John 3:16 (1/'))
const strip1 = getTskVerseChunkSlotInfo(readerInst, 1, formatBookLabel, { slotsPerPage: 7, maxChars: 38, source: 'selected', showRefOnFirst: true })
assert.ok(strip1.text.startsWith('John 3:16\n'))
const fbs2 = getFeedbacks({ ...fbInst, connected: true, state: { ...fbInst.state, display: 'hidden' }, fontOffset: 0 })
assert.strictEqual(fbs2.is_hidden.callback(), true)
assert.strictEqual(fbs2.connected.callback(), true)
assert.strictEqual('size' in fbs2.tsk_verse_display.callback({ options: { mode: 'chunk', source: 'selected', maxChars: 55 } }), false)
assert.strictEqual('size' in fbs2.tsk_verse_chunk_slot.callback({ options: { slot: 1, slotsPerPage: 7, maxChars: 38, source: 'selected', showRefOnFirst: true } }), false)

console.log('All BibleShow parser tests passed!')
