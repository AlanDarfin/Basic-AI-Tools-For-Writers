# Basic 18 — validation checkpoint

Baseline: published `17.8.0` on `main`. Release candidate: `18.0.0` on `feat/v18-writing-variants-snapshots` (PR #218). Release metadata is staged on the PR branch only; `main` remains at `17.8.0` until review and merge.

## Automated validation

- GitHub Actions [run #1613](https://github.com/AlanDarfin/Basic-AI-Tools-For-Writers/actions/runs/50692372791): **success**.
- Reproducible dependency install and build: passed.
- Generated artifact rebuild and synchronization (`main.js`, styles and settings search index): passed.
- Full syntax, bundle and regression checks: passed.
- Regression suite: **200 passed / 0 failed** (200 files).
- Community CSS lint, metadata and bilingual documentation checks: passed.
- Three-file package smoke test and installable PR artifact: passed.

## V18 implementation

- AI variants parser: explicit separators, named/list output, legacy sentence-per-line output, multiline prose, Markdown lists and fenced code. Malformed fences, control syntax, duplicate candidates and the original text are rejected.
- Review bridge: preserves the original text, validates UTF-16 offsets and refuses stale selections or unsafe delimiters.
- Controls: editor commands and sidebar respect the Variants module toggle; `variants.aiEnabled` independently disables AI generation while keeping local variant editing available.
- Snapshots: explicit successful saves mark the autosnapshot cadence; restore confirmation includes a read-only preview and accurately describes whether a backup will be created. Existing attachments are not overwritten.
- Documentation and What's New cards synchronized in English and Brazilian Portuguese.

## Changes made during CI audit

The first V18 CI run exposed missing finalization of the last parser candidate and unsupported legacy/plain-text output. The parser and regression coverage were corrected. A subsequent test expectation was corrected to include the valid closing Markdown fence. The final run #1613 passed in full.

## Compatibility and release gate

- No existing settings keys were renamed, no command IDs changed and no note content was rewritten.
- New `variants.aiEnabled` setting defaults to `true`; existing configurations retain AI variant generation.
- No dependencies were added.
- `main.js` parser implementation is synchronized byte-for-byte with `src/writing/variants.js`.
- `manifest.json`, `package.json`, `package-lock.json`, `versions.json`, changelog and bilingual READMEs are staged as `18.0.0` on this PR branch.
- `main` remains on the published `17.8.0` release. No tag or public release has been created.

## Manual validation still required

Before merging/tagging the stable release, verify Obsidian desktop and Android: light/dark themes, 1280×720 and narrow splits, restore preview/confirmation, AI providers, LanguageTool-to-variant flow, keyboard navigation, touch targets and mobile layout. Automated tests do not replace actually opening the plugin in Obsidian.
