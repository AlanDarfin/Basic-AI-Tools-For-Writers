'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const core=fs.readFileSync('src/core/unified-toolkit.js','utf8');
const suffix=fs.readFileSync('scripts/templates/legacy-runtime-suffix.js.in','utf8');
const bundle=fs.readFileSync('main.js','utf8');
test('companion polling and integration observers are not started by editor command registration',()=>{
 const start=core.indexOf('function writerV12Register(plugin){');
 const end=core.indexOf('\nfunction writerV12Settings(',start);
 assert.ok(start>=0&&end>start);
 assert.doesNotMatch(core.slice(start,end),/writerCompanionRegister\s*\(/);
});
test('companion bridge starts in the layout-ready workspace phase and remains unload guarded',()=>{
 const start=suffix.indexOf('const registerWorkspaceFeatures=()=>{');
 const end=suffix.indexOf("startupMark('workspace-registrations');",start);
 assert.ok(start>=0&&end>start);
 const phase=suffix.slice(start,end);
 assert.match(phase,/\['companion-bridge',\(\)=>\{if\(typeof writerCompanionRegister==='function'\)writerCompanionRegister\(this\);\}\]/);
 assert.match(phase,/if\(this\._writerStartupCancelled\)return/);
 assert.ok(phase.indexOf("['companion-bridge'")<phase.indexOf("['home'"));
 assert.match(suffix,/workspace\.onLayoutReady\(registerWorkspaceFeatures\)/);
});
test('generated bundle contains the same deferred companion registration contract',()=>{
 const start=bundle.indexOf('function writerV12Register(plugin)');
 const end=bundle.indexOf('\nfunction writerV12Settings(',start);
 assert.ok(start>=0&&end>start);
 assert.doesNotMatch(bundle.slice(start,end),/writerCompanionRegister\s*\(/);
 assert.match(bundle,/\['companion-bridge',\(\)=>\{if\(typeof writerCompanionRegister==='function'\)writerCompanionRegister\(this\);\}\]/);
});
