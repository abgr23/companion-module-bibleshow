'use strict'

function getConfigFields() {
	return [
		{
			type: 'static-text',
			id: 'info',
			width: 12,
			label: 'BibleShow 5 Remote Control',
			value:
				'Make sure Remote Access is enabled in BibleShow 5 (default port 8282). If Companion runs on another machine, enter this PC\'s LAN IP address and allow TCP port 8282 in Windows Firewall.',
		},
		{
			type: 'textinput',
			id: 'host',
			label: 'BibleShow Host / IP',
			width: 6,
			default: '127.0.0.1',
			tooltip: 'IP address or hostname of the computer running BibleShow 5',
		},
		{
			type: 'number',
			id: 'port',
			label: 'Port',
			width: 3,
			default: 8282,
			min: 1,
			max: 65535,
			tooltip: 'BibleShow remote HTTP server port (default: 8282)',
		},
		{
			type: 'number',
			id: 'timeout',
			label: 'Timeout (ms)',
			width: 3,
			default: 3000,
			min: 500,
			max: 15000,
		},
		{
			type: 'textinput',
			id: 'defaultVersion',
			label: 'Default Bible Version (optional)',
			width: 6,
			default: '',
			tooltip: 'Leave blank to automatically use BibleShow\'s active version (e.g. TAM or KJV).',
		},
		{
			type: 'checkbox',
			id: 'enablePolling',
			label: 'Enable Status Polling',
			width: 3,
			default: true,
		},
		{
			type: 'number',
			id: 'pollInterval',
			label: 'Poll Interval (ms)',
			width: 3,
			default: 1000,
			min: 250,
			max: 60000,
			isVisible: (config) => Boolean(config.enablePolling),
		},
		{
			type: 'dropdown',
			id: 'labelLanguage',
			label: 'Book Name Language (Picker / History / TSK)',
			width: 6,
			default: 'auto',
			choices: [
				{ id: 'auto', label: 'Auto (Tamil for TAM, English for KJV)' },
				{ id: 'english', label: 'Always English' },
				{ id: 'tamil', label: 'Always Tamil' },
			],
		},
		{
			type: 'checkbox',
			id: 'autoHistory',
			label: 'Auto-Record Verse History',
			width: 6,
			default: true,
		},
		{
			type: 'textinput',
			id: 'historyFile',
			label: 'History Save File Path (optional)',
			width: 12,
			default: '',
			tooltip: 'Leave blank to use ~/.bibleshow-companion-history.json. Set a mounted volume path on Docker/NAS to persist across container rebuilds.',
		},
	]
}

module.exports = { getConfigFields }
