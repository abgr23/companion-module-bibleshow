'use strict'

const { combineRgb } = require('@companion-module/base')
const { STANDARD_BOOKS } = require('./books')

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
	}
}

module.exports = { getFeedbacks }
