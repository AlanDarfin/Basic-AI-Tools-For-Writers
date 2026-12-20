# Basic 18 — validation checkpoint

Baseline: published `17.8.0` on `main`. Work branch: `feat/v18-writing-variants-snapshots`. No version metadata was changed; `manifest.json`, `package.json` and `versions.json` still report `17.8.0`.

## Automated checks observed

- `npm run build`: succeeded; settings search index, `main.js` and `styles.css` regenerated from their ordered sources.
- `npm run check`: exit 0, including source checks, runtime load plan, bundle/CSS synchronization, CSS/JS audits and the full regression suite.
- Regression suite: **200 passed / 0 failed** (200 files).
- GitHub Actions on [PR #218](https://github.com/AlanDarfin/Basic-AI-Tools-For-Writers/pull/218): **Full validation pass** in 50s (run 50690929851). PR is open and mergeable.

New coverage added in this phase:

- `tests/v18-variants-parser.test.cjs`: explicit AI separators, multiline Markdown, provider preambles, malformed fences, duplicate/original candidates and limits.
- `tests/v18-variant-review.test.cjs`: UTF-16 review offsets, stale selections, control/escaped delimiters, original-text preservation, module-toggle gating, AI toggle and sidebar discoverability.
- `tests/v18-snapshot-restore-preview.test.cjs`: saved-version preview and accurate backup notice.
- `tests/v13-snapshots-safety.test.cjs`: autosnapshot suppression after an explicit save and normal cadence otherwise.
- `tests/v13-settings-discovery.test.cjs`: What's New cards remain synchronized between catalog and renderer.

## Change audit

- Settings: one new key, `variants.aiEnabled`, defaulting to `true`. It never rewrites saved values, rename stable command IDs or change Markdown syntax. Existing settings without the key keep AI variants enabled.
- Variants: new parser is used only by `aiAlternatives`; edits still go through `writerSafeReplace` and require an explicit save/commit. Disabled modules cannot edit notes through editor commands or sidebar actions.
- Snapshots: cadence is marked only after a successful save; restore previews are read-only and attachment restore still skips existing files. No snapshot data leaves the vault.
- Dependencies: none added. `npm run build` uses the repository's pinned Visual Kit lockfile under `vendor/visual-kit/`.
- Generated artifacts: `main.js`, `styles.css` and `src/settings/settings-search-index.js` are build products and are committed in sync with their sources.
- Release metadata: `manifest.json`, `package.json` version, `versions.json`, `CHANGELOG.md` and README release notes were not bumped or rewritten.

## Still outstanding before a stable v18

- GitHub Actions on an open v18 pull request.
- Real Obsidian desktop (1280×720 and narrow splits) and Android checks, light/dark themes, and mobile layout review.
- The remaining recovery edge cases and release notes for the new toggles.

Do not tag v18 or prepare release metadata until the full workflow is green.
