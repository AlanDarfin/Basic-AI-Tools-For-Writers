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

'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/integrations/integrations-107.js','utf8');
const names=['databases','zotero','study','calendar','story-graph','editor','speech','media'];
function harness({idle=true,throwAt=null}={}){
 const ready=[],idleTasks=new Map(),timers=new Map(),cleanups=[],registered=[];
 let seq=0;
 const callbacks=Object.fromEntries(names.map(name=>['writerV107'+({
  databases:'Db',zotero:'Zotero',study:'Study',calendar:'Calendar','story-graph':'Graph',editor:'Editor',speech:'Speech',media:'Media'
 }[name])+'Register',plugin=>{
  registered.push(name);
  if(name===throwAt)throw Error('isolated '+name);
 }]));
 const context={
  console:{info(){},warn(){},error(){}},
  writerUi:(_pt,en)=>en,Setting:class{},Notice:class{},
  ...callbacks,
  setTimeout:fn=>{const id=++seq;timers.set(id,fn);return id;},
  clearTimeout:id=>timers.delete(id)
 };
 if(idle){
  context.requestIdleCallback=fn=>{const id=++seq;idleTasks.set(id,fn);return id;};
  context.cancelIdleCallback=id=>idleTasks.delete(id);
 }
 const register=vm.runInNewContext(source+';writerV107RegisterAfterStartup',{...context});
 const plugin={app:{workspace:{onLayoutReady:fn=>ready.push(fn)}},settings:{},register:fn=>cleanups.push(fn)};
 const flushIdle=()=>{while(idleTasks.size){const [id,fn]=idleTasks.entries().next().value;idleTasks.delete(id);fn({timeRemaining:()=>10});}};
 const flushTimers=()=>{while(timers.size){const [id,fn]=timers.entries().next().value;timers.delete(id);fn();}};
 return {register,plugin,ready,idleTasks,timers,cleanups,registered,flushIdle,flushTimers};
}
test('optional integrations register one at a time during idle periods',()=>{
 const h=harness();h.register(h.plugin);h.ready[0]();
 assert.deepEqual(h.registered,[]);assert.equal(h.idleTasks.size,1);
 const [id,first]=h.idleTasks.entries().next().value;h.idleTasks.delete(id);first();
 assert.deepEqual(h.registered,['databases']);assert.equal(h.idleTasks.size,1);
 h.flushIdle();assert.deepEqual(h.registered,names);assert.equal(h.plugin._writerV107Registered,true);
 h.cleanups[0]();
});
test('unload cancels pending idle work and stale callbacks cannot register modules',()=>{
 const h=harness();h.register(h.plugin);h.ready[0]();
 const [id,stale]=h.idleTasks.entries().next().value;
 h.cleanups[0]();assert.equal(h.idleTasks.size,0);stale();
 assert.deepEqual(h.registered,[]);
 h.register(h.plugin);h.ready[1]();h.flushIdle();
 assert.deepEqual(h.registered,names);h.cleanups[1]();
});
test('timer fallback preserves ordered incremental registration',()=>{
 const h=harness({idle:false});h.register(h.plugin);h.ready[0]();
 assert.equal(h.timers.size,1);h.flushTimers();
 assert.deepEqual(h.registered,names);assert.equal(h.plugin._writerV107Registered,true);
 h.cleanups[0]();
});
test('a failed optional module does not prevent later modules from registering',()=>{
 const h=harness({throwAt:'study'});h.register(h.plugin);h.ready[0]();h.flushIdle();
 assert.deepEqual(h.registered,names);assert.deepEqual(Array.from(h.plugin._writerV107Failures),['study']);
 h.cleanups[0]();
});
test('repeated layout-ready callbacks do not create duplicate queues',()=>{
 const h=harness();h.register(h.plugin);h.ready[0]();h.ready[0]();
 assert.equal(h.idleTasks.size,1);h.flushIdle();assert.deepEqual(h.registered,names);
 h.register(h.plugin);assert.equal(h.ready.length,1);h.cleanups[0]();
});
