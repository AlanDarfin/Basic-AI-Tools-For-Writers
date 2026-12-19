'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const css=fs.readFileSync('styles.css','utf8');
const main=fs.readFileSync('main.js','utf8');
test('Obsidian community CSS warnings are absent',()=>{
 assert.doesNotMatch(css,/:has\s*\(/);
 assert.doesNotMatch(css,/!important\b/);
 assert.doesNotMatch(css,/text-decoration-(?:line|style|color|thickness)\s*:/);
 assert.doesNotMatch(css,/text-decoration\s*:\s*underline\s+dotted/);
 assert.doesNotMatch(css,/column-gap\s*:/);
});
test('compact mobile layout uses runtime classes',()=>{
 assert.match(css,/\.setting-item\.writer-setting-toggle/);
 assert.match(css,/\.setting-item\.writer-setting-textarea/);
 assert.match(main,/function writerMarkCompactSettings\(/);
 assert.match(main,/writerMarkCompactSettings\(panel\)/);
});
test('release metadata is synchronized without v prefix',()=>{
 const m=require('../manifest.json'),p=require('../package.json'),v=require('../versions.json');
 assert.doesNotMatch(m.version,/^v/);
 assert.equal(p.version,m.version);
 assert.equal(v[m.version],m.minAppVersion);
});

test('community review CSS compatibility preserves supported fallbacks',()=>{
 assert.ok(!css.includes('text-justify:'));
 assert.ok(!css.includes('.writer-v91-mini-video webview'));
 assert.ok(css.includes('.writer-v91-mini-video .writer-v91-mini-webview'));
 assert.ok(main.includes("web.className='writer-v91-mini-webview'"));
 assert.ok(css.includes('@supports (color:color-mix('));
 assert.ok(css.includes('@supports (height:1dvh)'));
 assert.ok(css.includes('text-indent:5%;text-align:justify;hyphens:auto'));
});
