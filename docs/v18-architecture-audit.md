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
