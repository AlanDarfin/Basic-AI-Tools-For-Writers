# V16 Phase 12 — acceptance and release evidence

Status: implementation checkpoint, release blocked pending verification. Phase 11 baseline: 241b7a1, CI #1418 successful. Timeline source: PR #175, 1d9ba41; integrated in 632dd87. No device test or benchmark is claimed.

## Automated gates for new head

- [ ] Clean Node 22 checkout: npm ci --ignore-scripts --no-audit --no-fund; npm run build; verify no differences in main.js, styles.css and src/settings/settings-search-index.js.
- [ ] npm run check (syntax, bundle/CSS synchronization, static JS/CSS/DOM audits, all regressions), community CSS lint, metadata and three-file ZIP smoke test.
- [ ] Confirm 124 ordered stable JS IDs, 53 categorized CSS sources, no orphan sources. Review static conflict candidates; counts are not leaks or timing metrics.

## Device matrix

Record Obsidian version, OS, viewport, theme, commit, result and screenshot/reproduction for each case. Run with light and dark themes.

| Surface | Checks | Desktop 1280×720 / narrow split | Android portrait / landscape |
| --- | --- | --- | --- |
| Timeline | Lines 2–5 × bodies 2–4 × both orientations; named themes; long titles, images, heading-only; marker/rail alignment and clipping | Pending | Pending |
| Homepage / Spaces | Grid/free resize, search, bookmarks, narrow chip and selector, hide/sort and file switching | Pending | Pending |
| Longform / Compendium | Scenes, dividers, navigation, recovery, long names, narrow panes | Pending | Pending |
| Editor / toolbar / status | Reading, Live Preview, selection, keyboard, native panels, scroll clearance, disable/re-enable | Pending | Pending |
| LanguageTool / export | Offsets, stale responses, cancellation, Markdown/HTML/Pandoc | Pending | Pending |
| Integrations / lifecycle | Zotero, calendar, Surfing, companions, activate/restart/disable with pending work | Pending | Pending |
| Upgrade / rollback | Isolated V15.2.0 vault, preserve preferences, notes, drafts and recovery copies; return to 15.2.0 | Pending | Pending |

Record integrations tested or unavailable. For performance, compare identical fixture vaults and conditions in repeated runs and record actual timings.

## Publication gate

- [ ] New-head CI green and real device evidence recorded; blockers resolved.
- [ ] Review Timeline PR #175 reconciliation to avoid double application; review full PR #176.
- [ ] Confirm bilingual notes and rollback instructions. Only then synchronize version metadata, merge and publish in a verified release checkpoint.

## Final automated audit — 2026-11-28

- First clean integration CI [#1420](https://github.com/AlanDarfin/Basic-AI-Tools-For-Writers/actions/runs/46158485942) passed 181/181 regression files at 5a6867c.
- Correction commit 57d1372 fixes CSS audit lexical handling (quoted comment-like text, significant whitespace, case-sensitive custom properties and unmatched braces) and makes retained mobile native-menu relay wrappers inert outside synchronous dispatch. Eight isolated mobile relay scenarios passed.
- Second clean CI [#1421](https://github.com/AlanDarfin/Basic-AI-Tools-For-Writers/actions/runs/46159000943) passed 181/181 regression files, build and committed artifact verification, JS/CSS/DOM audits, CSS lint, metadata and three-file package smoke test. 124 JS modules, 53 CSS modules, 4,300 CSS rule blocks, 449 recurring selectors, zero exact repeated CSS blocks, zero identified duplicate literal command IDs or exact function-body groups, no structural audit warnings. These are static measurements, not proof of absence of runtime defects.
- Device access is unavailable in this session. Desktop/Android visual, performance and actual vault upgrade/rollback acceptance remain pending; retain the explicit publication gate. Version metadata and bilingual release notes are prepared on the draft branch, not published on main.
