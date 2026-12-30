# Changelog

All notable changes to **companion-module-bibleshow** are documented here.

## [1.6.5] - 2026-12-31

### Fixed (Exact Beta `28283` Config & Behavior Match)
- **Switched `BibleShow5-XL-AllPages.companionconfig` back to Beta's exact `version: 6` (`type: "full"`) schema** with `size: "auto"` on all dynamic slot & reader buttons (`picker_slot_1..14`, `history_slot_1..14`, `tsk_slot_1..14`, `tsk_verse_display`) and fixed `14`/`16`/`18` on static buttons — so Companion imports it identically to `BibleShowBeta-XL-Pages51-53.companionconfig` (works on both Companion v4 and v5, automatically ticking **Shrink to fit** for `size: "auto"`).
- **Feedbacks return `size` identically to Beta** (`src/feedbacks.js`): `picker_slot`, `history_slot`, `tsk_slot`, `tsk_verse_display`, and `tsk_verse_chunk_slot` now always return `{ text, size, color, bgcolor }` instead of omitting `size`.
- **Picker & TSK sync matches Beta** (`main.js`): Picker now follows BibleShow when book, chapter, or verse changes; TSK reader stays synced to the active verse when unpinned and updates immediately when tapping a TSK slot.

## [1.6.4] - 2026-12-31

### Added & Aligned (Full Comparison with Beta `28283`)
- **Tamil-safe `visualLength()` + word-boundary `formatVerseSnippet()` + `splitVerseIntoChunks()`** (`src/tsk.js`), ported directly from Beta `28283` so Tamil combining vowel signs (`\p{M}`) are no longer counted against snippet length, and ref + snippet uses Beta's clean 2-line layout (`Book Ch:V\n<snippet>`).
- **Per-feedback `showVerseText` & `snippetChars` options** on `picker_slot` (default `40`), `history_slot` (default `48`), and `tsk_slot` (default `48`) — matching Beta `28283`.
- **TSK Verse Display & Panoramic Reader Strip** (works locally on `8282` via `verseTextCache` + live verse text):
  - Feedbacks: `tsk_verse_display`, `tsk_verse_chunk_slot`, `is_hidden`, `connected`.
  - Actions: `tsk_verse_next_chunk`, `tsk_verse_show`, `tsk_strip_next_page`, `btn_font_reset`, plus `pageSize` option on `tsk_prev_page` / `tsk_next_page`.
  - Variables: `tsk_source_text`, `tsk_verse_ref`, `tsk_verse_text`, `tsk_verse_chunk`, `tsk_verse_page`, `tsk_strip_page`, `tsk_verse_chunk_1..7`.
- **Rebuilt Page `33` (`BS TSK`) to match Beta Page `53` 1:1**:
  - `(0,6)` = **`tsk_verse_display`** (tap to page text, hold `500 ms` to show live).
  - `(0,7)` = **`↻ SYNC (8282)`** (`refresh` + `connected` green tally).
  - Kept **Page `32` (`BS History`)** Verse Font `A-` / `A+` at `(0,6)` / `(0,7)` as requested, plus all Pages 62–65 cyclic Col 0 links and `(3,0)` short-press Page `27` / long-press `cycle_version`.
- Kept **Companion v5 "Shrink to fit" (`fontsizeAllowShrink: true`)** + tuned `%` sizes (`30%` / `34%` / `38%`) on all 93 buttons in **`BibleShow5-XL-AllPages.companionconfig`**, with `size` omitted from slot/reader feedbacks when `fontOffset === 0`.

## [1.6.3] - 2026-12-31

### Changed
- **Companion v5 native button sizing with "Shrink to fit" enabled (`fontsizeAllowShrink: true`)**:
  - Updated all buttons on Pages `31` (`BS Picker`), `32` (`BS History`), and `33` (`BS TSK`) to Companion v5 `button-layered` format with tuned percentage font sizes (`30%` / `34%` / `38%`) and **"Shrink to fit" ticked** on every button's text layer.
  - Updated `picker_slot`, `history_slot`, and `tsk_slot` feedbacks in `src/feedbacks.js` to omit `size` when `fontOffset === 0`, so dynamic updates never overwrite the button's `fontsize` or untick "Shrink to fit". (Manual `btn_font_increase`/`btn_font_decrease` stepping still overrides `size` when non-zero.)
- **Consolidated into ONE single config file**: Replaced the 3 separate page exports with **`BibleShow5-XL-AllPages.companionconfig`** (`version: 14`, `type: 'full'`), containing Pages `31`, `32`, and `33` plus the `bibleshow` connection template (select only Pages 31–33 and the `bibleshow` connection on import).

## [1.6.2] - 2026-12-31

### Fixed
- Restored crisp fixed font sizes for **plain** buttons so Companion's `auto` doesn't blow them up edge-to-edge:
  - Plain chapter & verse numbers (`1`, `2`, `3`…): **`24`** (uniform & centered!)
  - Plain History & TSK refs (when no text cached): **`14`**
  - Books mode: **`18`**
  - Multi-line **ref + verse text snippets**: **`auto`** (auto-shrinks to fit cleanly!)
- Shortened page export names to **`BS Picker`**, **`BS History`**, and **`BS TSK`** so the `(0,0)` page indicator never wraps mid-word (`BibleSh / ow`).

## [1.6.1] - 2026-12-31

### Fixed
- **Auto-fit button font sizing (`size: 'auto'`) & compact wrapping** across Picker, History, and TSK buttons so reference + verse snippets fit cleanly inside Stream Deck XL keys without clipping:
  - Tightened default `snippetLength` from `36` → `24` (and automatically slightly tighter for wider Tamil glyphs).
  - Wrapped verse snippets into up to 2 short centered lines (`wrapSnippetLines`) below the reference header.
  - Shared snippet/wrap helpers cleanly from `src/picker.js` across `src/history.js` and `src/tsk.js`.

## [1.6.0] - 2026-12-31

### Added
- **Reference + Verse Text Snippets on Buttons (matches API v1 `/chapter` `verses[] { n, t }`)**:
  - `parseChapterHtml()` now extracts every verse's `{ n, t }` text in one pass from port `8282` (zero extra HTTP requests).
  - Bounded `verseTextCache` populates **Picker (verses mode)**, **TSK slots**, and **History slots** (also persisted cleanly in `history.json`!).
  - When text is available, buttons show e.g. **`John 3:16\nFor God so loved the world…`** (Tamil for `TAM`, English for `KJV`); unvisited chapters/refs gracefully show the compact ref/number without disturbing the live projector.
  - Added config options: **Show Verse Text Preview on Buttons** (`showVerseText`, default `true`) and **Button Snippet Length** (`snippetLength`, default `36`).
  - Added action **`toggle_button_verse_text`** and variables **`$(bibleshow:verse_snippet)`** and **`$(bibleshow:ref_with_text)`**.

## [1.5.0] - 2026-12-31

### Added
- **BibleShow HTTP API v1 (`28282`) patterns adapted strictly for what works on port `8282`**:
  - **USFM 3-letter book codes** (`GEN`, `EXO`, ..., `LUK`, `JHN`, ..., `REV`) in `src/books.js` — accepted by `resolveBookNumber()` / `parseReference()` (e.g. `JHN 3:16`, `1CO 13:4`) and exposed as `$(bibleshow:book_usfm)`.
  - **Unified `display` & `autoplay` variables**: `$(bibleshow:display)` (`live` / `frozen` / `playing` / `hidden`) and `$(bibleshow:autoplay)` (`true` / `false`).
  - **Capability flags (`can.*`)**: `$(bibleshow:can_show)`, `can_hide`, `can_freeze`, `can_prev_verse`, `can_next_verse`, `can_prev_chapter`, `can_next_chapter` computed from live `8282` state, footer disabled flags, and 66-book bounds — plus `can_action` and `autoplay_active` feedbacks.
  - **Distinct `selected_ref` vs `live_ref` variables**: `$(bibleshow:live_ref)` stays blank when hidden.
  - **Diff-only updates & `state_rev` counter**: Only pushes `setVariableValues` / `checkFeedbacks` to Companion when state actually changes (mirrors API v1 SSE `rev` pattern).
  - **Single-flight HTTP request queue & 5 s timeout**: Serializes requests to protect BibleShow's UI thread and maps HTTP `403` / `421` / `429` / `503` to clear log messages.
- Intentionally excluded API v1-only endpoints that do not exist on port `8282` (PIN auth, MCP header, SSE `/events`, JPEG `/preview`, parallel `set-versions`, `/catalog`, `/display1..4`).

## [1.4.5] - 2026-12-31

### Changed
- **Prepared repository for official Bitfocus Companion Module Store submission**:
  - Updated `companion/manifest.json` maintainer contact to `Beni (abgr23) <abgr23@gmail.com>` and updated repository/bugs URLs to `https://github.com/abgr23/companion-module-bibleshow`.
  - Added `build-config.cjs` (`extraFiles: ['data']`) so Bitfocus CI (`companion-module-build`) automatically bundles the offline TSK database `data/tsk_refs.json.gz`.
  - Updated `src/tsk.js` to look for `tsk_refs.json.gz` in both `data/` and package root for maximum build compatibility.
  - Replaced local LAN IP `192.168.0.104` with `127.0.0.1` in `companion/HELP.md` and the 3 example `.companionconfig` Stream Deck XL pages.

## [1.4.4] - 2026-12-30

### Reverted
- Reverted `v1.4.3` `BFL-Live` (`Ctrl+Shift+Win`) hotkey action on `(3,0)` back to `v1.4.2` behavior and removed the `BFL-Live` connection stub from `.companionconfig` exports:
  - **Short press (`< 500 ms`, `up`)**: Switches to the **Bible Show** interface page (**Page `27`**).
  - **Long press (`≥ 500 ms`, release group `500`)**: Cycles Bible version (`TAM ↔ KJV`, `mode: "keep"`).

## [1.4.3] - 2026-12-30

### Changed
- **Version Toggler Button (`(3,0)`) on Pages 31, 32, and 33**:
  - **Short press (`< 500 ms`, `up`)**: Triggers **`BFL-Live`** (`Pm2h9QUZBCRi1UVnmyRrT`) `key_combination` with **`key: "super"`**, **`modifiers: ["ctrl", "shift"]`** (`Ctrl+Shift+Win` — BibleShow 5's global Activate BibleShow hotkey).
  - **Long press (`≥ 500 ms`, release group `500`)**: Toggles / cycles Bible version (`TAM ↔ KJV`, `mode: "keep"`).

## [1.4.2] - 2026-12-30

### Changed
- **Version Toggler Button (`(3,0)`) on Pages 31, 32, and 33** (mutually-exclusive release durations):
  - **Short press (`< 500 ms`, `up`)**: Switches to the **Bible Show** interface page (**Page `27`** in `abgr23/companion-git-tracker`).
  - **Long press (`≥ 500 ms`, release group `500`)**: Toggles / cycles Bible version (`TAM ↔ KJV`, `mode: "keep"`) without leaving the page.
- **Font Increase / Decrease & Bridge**: Kept intact as-is for later use once BibleShow adds native font-size HTTP/UIA support.

## [1.4.1] - 2026-12-30

### Fixed
- **Font Bridge (`bridge/BibleShow-FontBridge.ps1`)**: Switched from `HttpListener` to `TcpListener` on `0.0.0.0:8283` (no Admin/`urlacl` required) and added one-time `bridge/Calibrate-Slider.bat` calibration fallback.

## [1.4.0] - 2026-12-30

### Changed
- **TSK Cross-Reference Short Press / Long Press & Source Verse Pinning** (Page 33):
  - **Short press** on any TSK slot (`1..14`) now sends **Preview (`prv`)** immediately.
  - **Long press (500 ms held)** on any TSK slot sends **Program / Show Live (`shw`)**.
  - **Auto-pins the TSK source verse** (e.g. `Gen 1:1`) whenever you tap/hold a cross-reference so browsing `John 1:1-3`, `Heb 11:3`, etc. **keeps displaying `Gen 1:1`'s cross-references** instead of switching to the target verse's cross-references!
  - Added `tsk_toggle_pin`, `tsk_sync_to_live`, `tsk_pinned` feedback (amber highlight when pinned), and variables `$(bibleshow:tsk_source_ref)` & `$(bibleshow:tsk_pinned)`.
  - Navigating via Picker, History, Next/Prev Verse, Chapter, or `show_verse`/`preview_verse`/`go_to_reference` automatically unpins TSK to follow the new main verse.

## [1.3.1] - 2026-12-30

### Changed
- **Restored exact v1.2.0 button layout on Pages 31, 32, and 33** while adopting the **Pages 62–65 cyclic Column 0 pattern**:
  - `(0,0)` = **`pagenum`** (Page Indicator — removed `2nd Home` button)
  - `(1,0)` & `(2,0)` = Cyclic links to the other two BibleShow pages (`31 → [32, 33]`, `32 → [33, 31]`, `33 → [31, 32]`)
  - `(3,0)` = **`VER: $(bibleshow:version)`** (restored to Row 3, Col 0 along with all original Row 3 buttons)
  - Kept real BibleShow 5 displayed **Verse A- / A+** font controls on Pages 32 & 33.

## [1.3.0] - 2026-12-30

### Changed
- **Real BibleShow 5 Displayed Verse Font Size Control** (`bridge/BibleShow-FontBridge.ps1`, `bridge/Start-FontBridge.bat`):
  - Reassigned `font_increase` (`A+`), `font_decrease` (`A-`), `font_set`, and `font_reset` to adjust **BibleShow 5's actual Scripture Verse `Maximum Size:` slider** (`Options → Configure → Text → Verse`, WPF AutomationId `TxtVerFntMaxSld`) via the lightweight Windows PowerShell HTTP bridge on port `8283`!
  - Also added `ref_font_increase` / `ref_font_decrease` for Reference text (`TxtRefFntMaxSld`).
  - Added variables `$(bibleshow:verse_font_size)` and `$(bibleshow:ref_font_size)`, and config options `fontBridgePort` (default `8283`) and `verseFontStep` (default `4`).
  - Kept Stream Deck button text sizing available as `btn_font_increase` / `btn_font_decrease`.
- **Stream Deck XL Column 0 Navigation (Pages 31, 32, 33)**:
  - Replaced generic `Page Up` / `Page Num` / `Page Down` with exact direct page buttons matching the user's Companion setup (`abgr23/companion-git-tracker`):
    - `(0,0)` **`2nd Home`** → Page `2`
    - `(1,0)` **`Bible Picker`** → Page `31`
    - `(2,0)` **`History & Font`** → Page `32`
    - `(3,0)` **`TSK Refs`** → Page `33`
  - Moved `VER: TAM/KJV` cycle button cleanly into Row 3 on all 3 pages.

## [1.2.0] - 2026-12-30

### Added
- **Tamil & English Book Names**: Embedded all 66 exact Tamil book abbreviations from BibleShow 5 (`src/tam_books.js`). Added **Book Name Language** config (`Auto`, `Always English`, `Always Tamil`) — in `Auto` mode, displays Tamil when active version is `TAM` and English when `KJV`.
- **Verse History Page & Persistence** (`src/history.js`):
  - Auto-records up to 140 recently viewed/displayed verses (deduplicated, newest first) across 10 pages of 14 slots.
  - Actions: `history_prev_page`, `history_next_page`, `history_select_slot`, `history_add_current`, `history_save`, `history_clear`.
  - Feedbacks: `history_slot` (advanced), `history_saved` (2-second green `SAVED!` flash).
  - Config options: `autoHistory` and optional `historyFile` (defaults to `~/.bibleshow-companion-history.json`, configurable for persistent NAS/Docker mounts).
- **Offline TSK Cross-References** (`src/tsk.js`, `data/tsk_refs.json.gz`):
  - Bundled 332,150 highest-voted cross-references across 29,364 verses (up to 28 per verse = 2 Stream Deck XL pages) derived from OpenBible.info TSK data (CC-BY).
  - Runs 100% offline inside `bibleshow-1.2.0.tgz` with zero internet required on the NAS.
  - Actions: `tsk_prev_page`, `tsk_next_page`, `tsk_select_slot`. Feedback: `tsk_slot` (advanced).
- **Stream Deck Button Font Controls**:
  - Actions: `font_increase`, `font_decrease`, `font_reset` stepping across `14`, `16`, `18`, `24`, `30`, `44` on dynamic Picker / History / TSK buttons.
  - Variable: `$(bibleshow:font_size)`.
  - *(Note: BibleShow 5 has no HTTP endpoint or hotkey to adjust projector output font size, so these control Stream Deck button font size.)*
- **3 Stream Deck XL Button Pages (8 × 4 = 32 buttons each)**:
  - `BibleShow5-XL-Page1-Picker.companionconfig` — Dynamic Book → Chapter → Verse Picker
  - `BibleShow5-XL-Page2-History.companionconfig` — Verse History, Save/Clear, and Font+ / Font-
  - `BibleShow5-XL-Page3-TSK.companionconfig` — Offline TSK Cross-References for Current Verse

---

## [1.1.0] - 2026-12-30

### Added
- **Dynamic Book → Chapter → Verse Picker** (`src/picker.js`, `src/verse_counts.js`):
  - Exact chapter & verse counts extracted from BibleShow 5 (66 books, 1,189 chapters, 31,102 verses).
  - Browse Books (5 pages of 14, color-coded by BibleShow category), Chapters, and Verses right on the Stream Deck XL **without disrupting the live verse on the projector**.
  - Toggleable **Tap Mode**: switch between `LIVE` (`shw`) and `PRV` (`prv`).
  - Actions: `picker_set_mode`, `picker_prev_page`, `picker_next_page`, `picker_select_slot`, `picker_toggle_tap_mode`, `picker_sync_to_live`.
  - Feedbacks: `picker_slot` (advanced), `picker_mode_active`, `picker_tap_mode_live`.
  - Variables: `picker_mode`, `picker_page`, `picker_book`, `picker_book_abbr`, `picker_chapter`, `picker_tap_mode`, `picker_slot_1`..`picker_slot_14`.
- **Stream Deck XL Picker Page**: Replaced static quick-verse page with dynamic 32-button Book/Chapter/Verse picker page.

---

## [1.0.0] - 2026-12-30

### Added
- Initial Bitfocus Companion module (`@companion-module/base` `~1.11.3`, `node22`, `nodejs-ipc`) controlling BibleShow 5 via its built-in HTTP remote control server (default port `8282`).
- Zero-dependency HTTP client (`src/client.js`) and 66-book reference parser (`src/books.js`).
- Verified live endpoints: `/`, `/::::books`, `/::::chapters`, `/::::verses`, `/::::hid`, `/::::next`, `/::::back`, `/::::ahead`, `/::::behind`, `/{VER}::::kb1`, `/{VER}:{BOOK}:{CH}:{V}:shw|prv|frz|add|`.
- Handled BibleShow's off-by-one `<tr id>` quirk by reading actual verse numbers from `getElementById(...)` and `<span class='vrsclr'>`.
- Offline `.tgz` package builder support via `@companion-module/tools` (`companion/manifest.json`, `companion/HELP.md`).
- Core actions (19), feedbacks (7), variables (13), and presets.

### Fixed
- Fixed `parseReference("43:3:16")` regex order so numeric `book:chapter:verse` matches before the version-prefix pattern.
