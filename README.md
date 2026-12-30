# BibleShow 5 Module for Bitfocus Companion

Controls **BibleShow 5** via its built-in HTTP remote control server (default port `8282`).

## Features

- **Live Display Control**: Show Live (`shw`), Preview (`prv`), Freeze (`frz`), Hide/Clear (`hid`), Show/Hide Toggle, Add to Program (`add`)
- **Navigation**: Next/Previous Verse (`next` / `back`), Next/Previous Chapter (`ahead` / `behind`)
- **Direct Verse Lookup**: Dropdown by Book + Chapter + Verse, or freeform reference parser (e.g. `John 3:16`, `Ps 23:1`, `43:3:16`, `TAM:42:17:1`) with Companion variable support
- **Version Switching**: Auto-discovers installed Bible versions from BibleShow (e.g., `KJV`, `TAM`) with **Switch Version** (preserving current verse!) and **Cycle Version** actions
- **Live Feedbacks**: Color-coded status feedbacks for Showing (`shwrow`), Preview (`prvrow`), Frozen (`frzrow`), Playing (`plyrow`), Active Version, and Active Reference
- **Variables**: `$(bibleshow:reference)`, `$(bibleshow:version)`, `$(bibleshow:book_num)`, `$(bibleshow:book_name)`, `$(bibleshow:book_abbr)`, `$(bibleshow:chapter)`, `$(bibleshow:verse)`, `$(bibleshow:verse_text)`, `$(bibleshow:state)`, `$(bibleshow:is_live)`, `$(bibleshow:verse_count)`, `$(bibleshow:available_versions)`, `$(bibleshow:connected)`
- **Stream Deck Presets**: Ready-to-use buttons for navigation, show/hide/freeze, live status readout, and version switching

## Prerequisites

1. In **BibleShow 5**, enable **Remote Access** (`RemoteAccess=-1` in `BibleShow.ini`, listening on port `8282`).
2. If Bitfocus Companion runs on a different computer (or NAS/Docker) than BibleShow, allow inbound TCP port `8282` in Windows Firewall on the BibleShow PC and configure the PC's LAN IP in the module settings.

## Installation (Developer Module)

1. Install dependencies inside this folder:
   ```bash
   npm install
   ```
   *(Uses only `@companion-module/base` and Node's built-in `http` module — no build step required.)*
2. In **Bitfocus Companion**, open **Settings → Developer Modules Path** and point it to the parent folder containing `companion-module-bibleshow` (e.g. `C:\Users\BPTC-BGR\.gemini\antigravity\scratch`).
3. Restart Companion (or rescan modules), then go to **Connections → Add connection → BibleShow**.
4. Configure **BibleShow Host / IP** (default `127.0.0.1`) and **Port** (default `8282`).

> **Tip for Companion 4.3+ / API 2.0**: Companion 4.x continues to run API 1.x (`node22`) modules out of the box with no changes required.

## Verified BibleShow 5 HTTP Endpoints

| Action | Path |
| --- | --- |
| Current state | `GET /` |
| List versions & books | `GET /::::books` |
| List chapters | `GET /::::chapters` |
| List verses | `GET /::::verses` |
| Show verse live | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:shw` |
| Preview verse | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:prv` |
| Freeze verse | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:frz` |
| Add verse to program | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:add` |
| Select/navigate to verse | `GET /{VER}:{BOOK}:{CHAPTER}:{VERSE}:` |
| Hide / clear live verse | `GET /::::hid` |
| Next verse | `GET /::::next` |
| Previous verse | `GET /::::back` |
| Next chapter | `GET /::::ahead` |
| Previous chapter | `GET /::::behind` |
| Switch version (books view) | `GET /{VER}::::kb1` |

## Testing the Parser Locally

```bash
npm test
```

*(Note: Live tests against a running BibleShow instance can also be run if port 8282 is accessible.)*
