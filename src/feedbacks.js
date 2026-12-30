'use strict'

const { combineRgb } = require('@companion-module/base')
const { STANDARD_BOOKS } = require('./books')
const { PICKER_SLOTS, getSlotInfo, formatBookLabel, adjustFontSize } = require('./picker')
const { HISTORY_SLOTS, getHistorySlotInfo } = require('./history')
const { TSK_SLOTS, TSK_VERSE_CHUNK_SLOTS, getTskSlotInfo, getTskVerseDisplayInfo, getTskVerseChunkSlotInfo } = require('./tsk')

function getFeedbacks(instance) {
	const bookChoices = STANDARD_BOOKS.map((b) => ({ id: b.num, label: `${b.num}. ${b.name}` }))
	const versionChoices =
		instance.availableVersions.length > 0
			? instance.availableVersions.map((v) => ({ id: v, label: v }))
			: [{ id: 'KJV', label: 'KJV' }, { id: 'TAM', label: 'TAM' }]

	return {
		is_showing: {
			name: 'Verse Is Live (Showing)',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(200, 0, 0),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => instance.state.state === 'showing',
		},

		is_frozen: {
			name: 'Verse Is Frozen',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 140, 180),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => instance.state.state === 'frozen',
		},

		is_preview: {
			name: 'Verse Is Previewing (Hidden)',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 140, 60),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => instance.state.state === 'preview',
		},

		is_playing: {
			name: 'Playlist Is Playing',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(140, 0, 160),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => instance.state.state === 'playing',
		},

		is_hidden: {
			name: 'Display Is Hidden',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(60, 60, 60),
				color: combineRgb(200, 200, 200),
			},
			options: [],
			callback: () => instance.state.display === 'hidden',
		},

		connected: {
			name: 'Connected to BibleShow (port 8282)',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 145, 70),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => Boolean(instance.connected),
		},

		display_state: {
			name: 'Display State Matches',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(200, 140, 0),
				color: combineRgb(0, 0, 0),
			},
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'State',
					default: 'showing',
					choices: [
						{ id: 'showing', label: 'Showing (Live)' },
						{ id: 'preview', label: 'Preview (Hidden)' },
						{ id: 'frozen', label: 'Frozen' },
						{ id: 'playing', label: 'Playing (Playlist)' },
						{ id: 'idle', label: 'Idle / None' },
					],
				},
			],
			callback: (feedback) => instance.state.state === feedback.options.state,
		},

		active_version: {
			name: 'Active Bible Version Matches',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 102, 204),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					type: 'dropdown',
					id: 'version',
					label: 'Version',
					default: versionChoices[0].id,
					choices: versionChoices,
					allowCustom: true,
				},
			],
			callback: (feedback) =>
				String(instance.state.version || '').toLowerCase() ===
				String(feedback.options.version || '').trim().toLowerCase(),
		},

		active_reference: {
			name: 'Active Reference Matches',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(200, 0, 0),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					type: 'dropdown',
					id: 'book',
					label: 'Book',
					default: 43,
					choices: bookChoices,
				},
				{
					type: 'number',
					id: 'chapter',
					label: 'Chapter',
					default: 3,
					min: 1,
					max: 150,
				},
				{
					type: 'number',
					id: 'verse',
					label: 'Verse (0 = any)',
					default: 16,
					min: 0,
					max: 200,
				},
				{
					type: 'dropdown',
					id: 'stateFilter',
					label: 'State Filter',
					default: 'any',
					choices: [
						{ id: 'any', label: 'Any State' },
						{ id: 'showing', label: 'Showing (Live) Only' },
						{ id: 'frozen', label: 'Frozen Only' },
						{ id: 'preview', label: 'Preview Only' },
					],
				},
			],
			callback: (feedback) => {
				const optBook = Number(feedback.options.book)
				const optChp = Number(feedback.options.chapter)
				const optVrs = Number(feedback.options.verse)
				if (instance.state.book !== optBook || instance.state.chapter !== optChp) return false
				if (optVrs > 0 && instance.state.verse !== optVrs) return false
				if (feedback.options.stateFilter !== 'any' && instance.state.state !== feedback.options.stateFilter) {
					return false
				}
				return true
			},
		},

		// --- Dynamic Book → Chapter → Verse Picker Feedbacks ---
		picker_slot: {
			name: 'Picker: Dynamic Slot Style & Label',
			type: 'advanced',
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
					type: 'checkbox',
					id: 'showVerseText',
					label: 'Show Verse Text Inside Buttons (Verses Mode)',
					default: true,
				},
				{
					type: 'number',
					id: 'snippetChars',
					label: 'Max Verse Characters',
					default: 40,
					min: 16,
					max: 120,
					isVisible: (opts) => opts.showVerseText !== false,
				},
			],
			callback: (feedback) => {
				const info = getSlotInfo(instance, Number(feedback.options.slot) || 1, {
					showVerseText: feedback.options.showVerseText !== false,
					snippetChars: Number(feedback.options.snippetChars) || 40,
				})
				const out = {
					text: info.text,
					color: info.color,
					bgcolor: info.bgcolor,
				}
				// Preserve button fontsize & "Shrink to fit" (Companion v5) unless user adjusted fontOffset
				if (Number(instance.fontOffset) !== 0) out.size = info.size
				return out
			},
		},

		picker_mode_active: {
			name: 'Picker: Mode Tab Is Active',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(255, 200, 40),
				color: combineRgb(0, 0, 0),
			},
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Mode',
					default: 'books',
					choices: [
						{ id: 'books', label: 'Books' },
						{ id: 'chapters', label: 'Chapters' },
						{ id: 'verses', label: 'Verses' },
					],
				},
			],
			callback: (feedback) => instance.picker.mode === feedback.options.mode,
		},

		picker_tap_mode_live: {
			name: 'Picker: Verse Tap Mode Is LIVE',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(190, 0, 0),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => instance.picker.tapMode === 'shw',
		},

		// --- History Feedbacks ---
		history_slot: {
			name: 'History: Dynamic Slot Style & Label',
			type: 'advanced',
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
					type: 'checkbox',
					id: 'showVerseText',
					label: 'Show Verse Text Inside Button',
					default: true,
				},
				{
					type: 'number',
					id: 'snippetChars',
					label: 'Max Verse Characters',
					default: 48,
					min: 16,
					max: 120,
					isVisible: (opts) => opts.showVerseText !== false,
				},
			],
			callback: (feedback) => {
				const info = getHistorySlotInfo(
					instance,
					Number(feedback.options.slot) || 1,
					formatBookLabel,
					adjustFontSize,
					{
						showVerseText: feedback.options.showVerseText !== false,
						snippetChars: Number(feedback.options.snippetChars) || 48,
					}
				)
				const out = {
					text: info.text,
					color: info.color,
					bgcolor: info.bgcolor,
				}
				// Preserve button fontsize & "Shrink to fit" (Companion v5) unless user adjusted fontOffset
				if (Number(instance.fontOffset) !== 0) out.size = info.size
				return out
			},
		},

		history_saved: {
			name: 'History: Recently Saved Flash',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 165, 65),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => Boolean(instance.historySavedFlash),
		},

		// --- TSK Cross-Reference Feedbacks ---
		tsk_slot: {
			name: 'TSK: Dynamic Slot Style & Label',
			type: 'advanced',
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
					type: 'checkbox',
					id: 'showVerseText',
					label: 'Show Verse Text Inside Button',
					default: true,
				},
				{
					type: 'number',
					id: 'snippetChars',
					label: 'Max Verse Characters',
					default: 48,
					min: 16,
					max: 120,
					isVisible: (opts) => opts.showVerseText !== false,
				},
			],
			callback: (feedback) => {
				const info = getTskSlotInfo(
					instance,
					Number(feedback.options.slot) || 1,
					formatBookLabel,
					adjustFontSize,
					undefined,
					{
						showVerseText: feedback.options.showVerseText !== false,
						snippetChars: Number(feedback.options.snippetChars) || 48,
					}
				)
				const out = {
					text: info.text,
					color: info.color,
					bgcolor: info.bgcolor,
				}
				// Preserve button fontsize & "Shrink to fit" (Companion v5) unless user adjusted fontOffset
				if (Number(instance.fontOffset) !== 0) out.size = info.size
				return out
			},
		},
		tsk_pinned: {
			name: 'TSK: Source Verse Is Pinned',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(220, 150, 0),
				color: combineRgb(0, 0, 0),
			},
			options: [],
			callback: () => Boolean(instance.tsk && instance.tsk.pinned),
		},
		tsk_verse_display: {
			name: 'TSK: Display Verse Text on Button',
			type: 'advanced',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Text Mode',
					default: 'chunk',
					choices: [
						{ id: 'chunk', label: 'Readable Pages (tap to scroll)' },
						{ id: 'full', label: 'Full Verse Text (auto-fit font)' },
					],
				},
				{
					type: 'dropdown',
					id: 'source',
					label: 'Verse Source',
					default: 'selected',
					choices: [
						{ id: 'selected', label: 'Selected / Previewed TSK Verse' },
						{ id: 'pinned', label: 'Pinned TSK Source Verse' },
					],
				},
				{
					type: 'number',
					id: 'maxChars',
					label: 'Characters per Page (Paged mode)',
					default: 55,
					min: 20,
					max: 200,
					isVisible: (opts) => opts.mode !== 'full',
				},
			],
			callback: (feedback) => {
				const info = getTskVerseDisplayInfo(instance, formatBookLabel, {
					mode: feedback.options.mode || 'chunk',
					source: feedback.options.source || 'selected',
					maxChars: Number(feedback.options.maxChars) || 55,
				})
				const out = {
					text: info.text,
					color: info.color,
					bgcolor: info.bgcolor,
				}
				if (Number(instance.fontOffset) !== 0) out.size = info.size
				return out
			},
		},
		tsk_verse_chunk_slot: {
			name: 'TSK: Verse Reader Strip Slot (1-14)',
			type: 'advanced',
			options: [
				{
					type: 'number',
					id: 'slot',
					label: 'Strip Slot Number (1-14)',
					default: 1,
					min: 1,
					max: 14,
				},
				{
					type: 'number',
					id: 'slotsPerPage',
					label: 'Total Buttons in Strip',
					default: TSK_VERSE_CHUNK_SLOTS,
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
				{
					type: 'dropdown',
					id: 'source',
					label: 'Verse Source',
					default: 'selected',
					choices: [
						{ id: 'selected', label: 'Selected / Previewed TSK Verse' },
						{ id: 'pinned', label: 'Pinned TSK Source Verse' },
					],
				},
				{
					type: 'checkbox',
					id: 'showRefOnFirst',
					label: 'Show Reference Header on Slot 1',
					default: true,
				},
			],
			callback: (feedback) => {
				const info = getTskVerseChunkSlotInfo(instance, Number(feedback.options.slot) || 1, formatBookLabel, {
					slotsPerPage: Number(feedback.options.slotsPerPage) || TSK_VERSE_CHUNK_SLOTS,
					maxChars: Number(feedback.options.maxChars) || 38,
					source: feedback.options.source || 'selected',
					showRefOnFirst: feedback.options.showRefOnFirst !== false,
				})
				const out = {
					text: info.text,
					color: info.color,
					bgcolor: info.bgcolor,
				}
				if (Number(instance.fontOffset) !== 0) out.size = info.size
				return out
			},
		},

		autoplay_active: {
			name: 'AutoPlay Is Active',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(140, 0, 160),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => Boolean(instance.state && instance.state.autoplay),
		},

		can_action: {
			name: 'Action Is Currently Available (can.*)',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 110, 80),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					type: 'dropdown',
					id: 'capability',
					label: 'Action',
					default: 'show',
					choices: [
						{ id: 'show', label: 'Show Live' },
						{ id: 'hide', label: 'Hide Live' },
						{ id: 'freeze', label: 'Freeze' },
						{ id: 'prevVerse', label: 'Previous Verse' },
						{ id: 'nextVerse', label: 'Next Verse' },
						{ id: 'prevChapter', label: 'Previous Chapter' },
						{ id: 'nextChapter', label: 'Next Chapter' },
					],
				},
			],
			callback: (feedback) => Boolean(instance.state && instance.state.can && instance.state.can[feedback.options.capability]),
		},
	}
}

module.exports = { getFeedbacks }
