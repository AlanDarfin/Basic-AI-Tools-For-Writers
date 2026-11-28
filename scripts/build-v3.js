#!/usr/bin/env node
'use strict';
/* Rebuild / verify the standalone Obsidian main.js. */
const fs=require('node:fs');
const path=require('node:path');
const {entries}=require('./js-manifest.js');
const {begin,readLegacyDictionary,readModule}=require('./js-bundle.js');
const {inlineProjects}=require('./sync-projects.js');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const mainPath=path.join(root,'main.js');
const prefix=read('scripts/templates/legacy-runtime-prefix.js.in');
const suffix=read('scripts/templates/legacy-runtime-suffix.js.in');
const projectMarker='// BASIC PROJECTS SOURCE\n';
if(prefix.split(projectMarker).length!==2)throw Error('Missing or duplicate project source marker');
const head=prefix.replace(projectMarker,()=>inlineProjects(read('projects.js')));
const dictionary=readLegacyDictionary(read);
// Advanced optional integrations stay in the same positions in the bundle.
// Their activation is deferred by the 10.7 compatibility switch.
const modules=entries.map(entry=>readModule(entry,read).content).join('');
const builtVisualKit='vendor/visual-kit/.basic-bundle.js';
if(!fs.existsSync(path.join(root,builtVisualKit)))throw Error('Visual Kit is not compiled. Run npm run build.');
const visualKit=read(builtVisualKit).trimEnd();
const expected=head+dictionary+begin+modules+visualKit+'\n'+suffix;
if(process.argv.includes('--check')){
 if(!fs.existsSync(mainPath)||expected!==read('main.js')){console.error('main.js sources are outdated. Run node scripts/build-v3.js');process.exitCode=1;}
 else console.log('Ordered sources and bundled main.js are synchronized.');
}else{
 fs.writeFileSync(mainPath,expected);
 console.log('Rebuilt '+entries.length+' ordered modules and the legacy dictionary into main.js.');
}
