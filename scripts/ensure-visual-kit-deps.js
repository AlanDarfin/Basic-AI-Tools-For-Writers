#!/usr/bin/env node
'use strict';
/* Make a plain `npm test` self-contained on a fresh checkout.
   Tests that read the bundled Visual Kit or the vendored parser need the
   vendored development dependencies and a compiled `.basic-bundle.js`.
   Already-prepared checkouts (for example after `npm run build` or CI)
   skip straight to the suite. Failures here degrade to a warning; the
   tests themselves remain the source of truth. */
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const vendor=path.join(root,'vendor','visual-kit');
const has=relative=>fs.existsSync(path.join(vendor,relative));
function run(command,args){
 const result=spawnSync(command,args,{cwd:root,stdio:'inherit'});
 return result.status===0&&!result.error;
}
function main(){
 const modulesReady=['typescript','jsdom','esbuild'].every(m=>has('node_modules/'+m));
 const bundleReady=has('.basic-bundle.js');
 if(modulesReady&&bundleReady){console.log('Visual Kit test prerequisites already present.');return;}
 if(!modulesReady){
  console.log('Installing pinned Visual Kit test dependencies…');
  if(!run(process.platform==='win32'?'npm.cmd':'npm',['ci','--prefix','vendor/visual-kit','--include=dev','--ignore-scripts','--no-audit','--no-fund'])){
   console.warn('[Basic] Could not install Visual Kit test dependencies; running tests anyway.');
   return;
  }
 }
 if(!bundleReady){
  console.log('Compiling Visual Kit test bundle…');
  if(!run(process.execPath,[path.join('scripts','compile-visual-kit.js')]))
   console.warn('[Basic] Could not compile Visual Kit test bundle; running tests anyway.');
 }
}
main();
