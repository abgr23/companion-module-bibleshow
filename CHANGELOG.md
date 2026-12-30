# Changelog

All notable changes to **companion-module-bibleshow** are documented here.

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
