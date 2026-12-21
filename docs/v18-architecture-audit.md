# Basic 18 — architecture audit and implementation plan

## Baseline

- Development starts from the published `17.8.0` release on `main`.
- Release PRs `#214` (LanguageTool review workflow) and `#215` (17.8.0 metadata) are merged.
- The release workflow for `17.8.0` completed successfully.
- No pre-existing v18 branch or open v18 pull request was found when this branch was created.
- This branch is isolated from release work: `feat/v18-writing-variants-snapshots`.

## Existing implementation discovered

The requested v18 direction already has foundations in the codebase. Do not create parallel systems or duplicate these modules.

- `src/writing/variants.js`: selection-based variant creation, editing, ordering, removal, AI-generated alternatives, review-suggestion capture, stepping, and commit actions.
- `src/persistence/snapshots.js`: per-note local snapshots, serialized per-note writes, manifest backup, attachment capture, retention, diff generation, and guarded restore.
- `src/core/core.js`: shared defaults and migration for `variants` and `snapshots`.
- `scripts/js-manifest.js`: ordered source registration; preserve source IDs and load order.
- `tests/v3.test.js`, `tests/v13-snapshot-restore-safety.test.cjs`, and `tests/v13-snapshots-safety.test.cjs`: existing coverage that must remain intact.

## Audit findings

1. Variants and snapshots are already separate, local-first subsystems. Keep that boundary.
2. Variant writes go through `writerSafeReplace`; changes must preserve its stale-text and editor-context protections.
3. Snapshot index mutations are queued per stable note identity. Do not bypass `enqueue` for create/delete/rename operations.
4. Snapshot restore revalidates the active file, editor, live buffer, and disk contents around asynchronous work. Do not weaken this protection.
5. The snapshot store is deliberately separate from Obsidian's Note Snapshots data and defaults to `.basic-ai-history`.
6. The project has a large generated runtime bundle. Source modules, manifests, generated bundles, styles, package metadata, and regression registration must stay synchronized.
7. The release pipeline is version-agnostic and should not be used to publish v18 until feature work and validation are complete.
8. Snapshot integration is cross-cutting, not limited to the writing workspace. Search results confirm callers in the Linter, database workflow, bulk property editing, media drag-and-drop, heading numbering, editor batch find/replace, story graph, data tables, Longform Studio, and core safe replacement.
9. Variants are exposed through the writing workspace, editor decorations, review suggestion acceptance, and stable command IDs registered in the legacy runtime template. Preserve all four entry points.
10. Snapshot defaults are conservative: automatic snapshots are off; the default interval is 300 seconds; attachment capture is off; pre-rewrite and pre-restore snapshots are on; retention is unlimited unless configured.
11. The snapshot test suite already exercises concurrent creation, per-note queue ordering, failed manifest writes, rename identity, autosnapshot cadence migration, and settings persistence. Restore safety tests cover editor replacement, note rename/delete, concurrent disk edits, multi-pane drafts, and backup failures.
12. The package validation chain is broad: `npm run check` includes source checks, runtime load-plan tests, bundle/CSS checks, audits, and the complete regression suite. The sequential test script explicitly includes the v3 and v13 snapshot suites, v14 writing foundation, and v17 responsive UI coverage.
13. `scripts/js-manifest.js` declares the stable source ID `src/v3/variants.js` mapped to `src/writing/variants.js`, and `src/v3/snapshots.js` mapped to `src/persistence/snapshots.js`. Keep these IDs and ordering stable when regenerating the bundle.
14. The current variants flow parses AI output as one alternative per line and strips simple list prefixes. This is a likely hardening target for multiline paragraphs, numbered prose, Markdown lists, and providers that wrap output in explanations; change only with regression tests.
15. The review-to-variant bridge checks that the note still matches the review source before accepting a suggestion. Preserve this stale-review guard and test replacements containing control delimiters.
16. Existing snapshot safety tests are unusually strong. Avoid duplicating their scenarios; add only uncovered edge cases and run the complete project checks before changing release metadata.

## Phase 1 progress

- Completed: caller discovery for the primary variant and snapshot APIs.
- Completed: traced the main review acceptance bridge, writing workspace entry points, command registration, shared safe-replace path, and source-manifest mapping.
- Completed: recorded snapshot defaults and existing regression coverage.
- Completed: inspected the exact settings renderer. Variants expose enable/decorate/review/snapshot-before-commit/confirm-all and a configurable AI prompt; snapshots expose enable/automatic/attachments/pre-edit/pre-restore/store/interval/retention/diff-context controls.
- Completed: traced lifecycle registration. The runtime creates both services, registers the variants editor extension, forwards vault rename events to snapshot identity migration, and forwards Markdown modify events to autosnapshot cadence handling.
- Completed: confirmed autosnapshot cadence is in-memory per note, defaults to off, clamps the interval to at least 60 seconds, and excludes the history directory itself.
- Completed: reviewed the current AI variant response parser. It splits only on line breaks, strips simple bullet/number prefixes, and treats each remaining line as a complete alternative. This can fragment multiline paragraphs and mishandle provider preambles or Markdown-wrapped answers; hardening should use explicit output boundaries and reject malformed/duplicate candidates without changing source text before confirmation.
- Completed: reviewed the LanguageTool bridge. Grammar results are checked against the unchanged source before display; the review action rechecks the current note before adding a variant. The editor also masks Markdown while preserving UTF-16 offsets, so the review integration must retain exact offset mapping and stale-result rejection.
- Scope decision: retain Social Post Cards (`socialBlocks`) and Fictional Chats (`fictionalChats`) as occasional creative-writing tools. Retire Media Gallery (`mediaGallery`) because it is not part of the everyday writing workflow. Translation and LanguageTool remain active.
- Pending: inspect the remaining UI behavior in Obsidian, including mobile and light/dark presentation.

## Phase 2 progress

- Completed: the default AI prompt now requests explicit `--- ALTERNATIVE ---` boundaries, paragraph preservation and no numbering or commentary (`src/core/core.js`).
- Completed: `writerParseAIAlternatives` in `src/writing/variants.js` parses explicit separators, named/list labels and multiline alternatives, strips a single outer Markdown fence, and rejects preambles, malformed fences, nested variant control syntax, oversized/duplicate/original candidates and more than five results.
- Completed: `WriterVariants.aiAlternatives` uses the hardened parser instead of splitting on every line break; generated text remains a draft until an explicit commit.
- Completed: the duplicated/truncated parser insertion was repaired so the source has one parser function and one `WriterVariants` class, and `main.js` was regenerated from the ordered manifest in the same commit.
- Completed: `tests/v18-variants-parser.test.cjs` and `tests/v18-variant-review.test.cjs` cover provider formatting, multiline Markdown, limits, Unicode (UTF-16) review offsets, stale selections, control delimiters, escaped delimiters and original-text preservation; both are registered in the package runner.
- Completed: editor and sidebar actions now respect the module toggle. `step`, `commit`, `commitAll` and `replace` refuse to write when variants are disabled; the sidebar hides edit actions, shows an enable hint and refreshes immediately when the toggle changes. Command IDs and the original text are unchanged.
- Verified: `npm run build` and `npm run check` pass with 199/199 regression files and a synchronized bundle/styles.
- Pending: snapshot hardening (Phase 3).

## Phase 3 progress

- Completed: autosnapshot duplicate suppression. Every successfully saved version (manual, pre-rewrite, pre-restore or automatic) marks the note's in-memory cadence, so the modify event following an explicit backup no longer creates a second, near-identical snapshot. The interval still clamps to at least 60 seconds, the history folder remains excluded and rename migration keeps cadence keys aligned with note identity.
- Completed: two new regressions in `tests/v13-snapshots-safety.test.cjs` cover suppression after an explicit save and normal cadence when no recent version exists; the existing rename/cadence and restore-safety suites remain green.
- Verified: `npm run build` and `npm run check` pass with 199/199 regression files and a synchronized bundle/styles.
- Completed: the restore confirmation now shows a short read-only preview of the saved version and states accurately whether a pre-restore backup will be created. When `snapshotBeforeRestore` or the snapshot module is disabled, the dialog no longer promises an automatic backup. Attachment restore still never overwrites existing files.
- Verified: `npm run build` and `npm run check` pass with 200/200 regression files and a synchronized bundle/styles.
- Pending: the remaining recovery edge cases; Obsidian desktop/Android validation is still outstanding.

## Phase 4 progress

- Completed: independent `variants.aiEnabled` toggle (default on, so saved settings and command IDs are unchanged). It is searchable in settings and also hides the "Generate with AI" sidebar action with an explanation when off.
- Completed: `WriterVariants.aiAlternatives` refuses to call the configured provider when the toggle is off; local variant creation, editing and review-to-variant capture remain available. The enabled path still uses the hardened parser.
- Verified: `npm run build` and `npm run check` pass with 200/200 regression files; the settings search index, bundle and styles were regenerated from their sources.
- Completed: the bilingual "What's new" cards now surface the safer variants, AI toggle and predictable snapshot history; the catalog and renderer lists stay covered by a regression check.
- Phase 5 checkpoint recorded in [V18_VALIDATION.md](V18_VALIDATION.md): clean build, 200/200 regressions, synchronized artifacts, no release metadata or dependency changes.
- Completed: PR #218 was merged after its full GitHub Actions validation passed. Its variants, review and snapshot work is now part of the v18 development baseline.
- Remaining manual gate: validate Obsidian desktop and Android, including light/dark themes, narrow panes and mobile controls.

## Phase 6 progress — writing-first cleanup

- Completed: the writing-first prune retired Media Gallery, the calendar/study-feed integration and the Companion/sync subsystem from source, generated runtime, styles, settings and regression registration. Translation, Social Post Cards, Fictional Chats and every core writing module remain registered; `tests/v18-module-cleanup.test.cjs` guards both sides of that boundary.
- Completed: settings routes removed together with the retired modules were restored without their deleted bridge calls (`v9Explorer`, `v10Tools`), and stale calendar/companion CSS, homepage widget defaults, hot-reload state and network disclosures were cleaned up.
- Completed: Smart Typography now respects CommonMark fence boundaries, including fences inside blockquotes and mismatched closing markers, so automatic substitutions never rewrite fenced code. Regression coverage lives in `tests/v13-typing-dashes-backspace.test.cjs`.
- Verified on the consolidated cleanup branch: GitHub Actions `Full validation` passed, including reproducible build, committed artifact verification, syntax/bundle/regression checks, CSS lint, metadata and bilingual documentation checks, and the three-file package smoke test. The cleanup suite now contains 190 regression files; generated `main.js` and `styles.css` are synchronized.

## v18 work sequence

### Phase 1 — complete the audit before feature expansion
- Map every caller of variant and snapshot APIs.
- Trace settings defaults, migration, settings UI, commands, context menus, editor extensions, and module gates.
- Check source-to-bundle ordering and identify duplicate or obsolete handlers.
- Review current regression tests and add focused tests for uncovered failure modes.
- Preserve old settings and note content; no destructive migration.

### Phase 2 — harden writing variants
- Improve the review-to-variant path and make original text preservation explicit.
- Make alternative generation/parsing resilient to provider formatting, Markdown, and malformed output.
- Ensure editor commands and side-panel actions are discoverable, configurable, and disabled cleanly when the module is off.
- Keep preview/edit/commit distinct; never replace source text before an explicit save/commit action.
- Add regression coverage for Unicode offsets, escaped delimiters, nested Markdown, stale selections, and provider output.

### Phase 3 — harden snapshots and recovery
- Audit autosnapshot cadence, duplicate suppression, retention, rename/delete handling, and concurrent operations.
- Improve snapshot comparison and restore previews without exposing or overwriting attachment files.
- Ensure every destructive restore has a recoverable pre-restore snapshot when configured.
- Keep all data local; do not transmit note content or snapshot metadata to external services.

### Phase 4 — settings, commands, and usability
- Consolidate settings for variants and snapshots into clear, searchable categories.
- Expose independent toggles for commands, automatic behavior, confirmation, and retention.
- Provide contextual commands in the editor and side panel without adding intrusive ribbon controls.
- Keep Portuguese and English strings synchronized and preserve compact mobile layouts.

### Phase 5 — validation and release
- Run syntax, source audits, bundle checks, CSS checks, and the complete regression suite.
- Verify generated `main.js` and `styles.css` against their source manifests.
- Review diffs for accidental data/settings changes and external code/dependencies.
- Require successful GitHub Actions before preparing release metadata.
- Do not mark v18 stable until the full workflow is green.

## Non-goals and invariants

- Do not restart or modify the published 17.8.0 release.
- Do not introduce Grammarly or copy third-party plugin implementation code.
- Do not change existing command IDs or silently rewrite saved settings.
- Do not add cloud storage or transmit note contents.
- Do not merge or publish directly to `main` during feature development.
