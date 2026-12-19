# Authored legacy build inputs

The prefix and suffix contain the legacy runtime outside the ordered module region; the prefix's project placeholder is filled from `projects.js`. The legacy CSS prefix precedes the ordered styles manifest. These inputs are authoritative, not copies to regenerate from shipped files. Edit them when changing legacy runtime or CSS. `npm run build` reconstructs `main.js` and `styles.css` from these inputs, modules and Visual Kit without reading existing distributables. CI deletes generated files before rebuilding and compares against the committed output.
