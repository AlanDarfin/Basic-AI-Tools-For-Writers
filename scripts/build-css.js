#!/usr/bin/env node
'use strict';
// Keep source styles modular while shipping Obsidian's single styles.css.
const fs=require('node:fs');
const {pruneDuplicateDeclarations}=require('./css-v13-dedupe.js');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const cssPath=path.join(root,'styles.css');
const {sections}=require('./css-manifest.js');
const begin='/* BEGIN V8 MODULAR STYLES */';
const end='/* END V8 MODULAR STYLES */';
const original=fs.readFileSync(path.join(root,'scripts/templates/legacy-styles.css.in'),'utf8').trimEnd();
const append=sections.map(name=>fs.readFileSync(path.join(root,'src/styles',name),'utf8').trimEnd()).join('\n\n');
const generated=original+'\n\n'+begin+'\n'+append+'\n'+end+'\n';
const {css:expected}=pruneDuplicateDeclarations(generated);
if(process.argv.includes('--check')){
 if(!fs.existsSync(cssPath)||fs.readFileSync(cssPath,'utf8')!==expected){console.error('styles.css is out of sync. Run npm run build:css');process.exitCode=1;}
 else console.log('styles.css matches its modular sources.');
}else{
 fs.writeFileSync(cssPath,expected);
 console.log('Built Obsidian styles.css from '+sections.length+' ordered style modules.');
}
