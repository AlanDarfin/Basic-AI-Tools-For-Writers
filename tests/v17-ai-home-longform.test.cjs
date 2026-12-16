'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('command pickers move with Tab and Shift+Tab like Longform suggest modals',()=>{
 const source=fs.readFileSync('src/workspace/toolbox.js','utf8');
 const start=source.indexOf('function writerV1044PickerStep');
 const end=source.indexOf('function writerV1044FormatCommandFilter',start);
 const ctx=vm.createContext({console,Number,Math});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV1044PickerStep})',ctx);
 assert.equal(api.writerV1044PickerStep('Tab',false,2,5),3);
 assert.equal(api.writerV1044PickerStep('Tab',true,2,5),1);
 assert.equal(api.writerV1044PickerStep('Tab',true,0,5),4);
 assert.equal(api.writerV1044PickerStep('Home',false,3,5),0);
 assert.equal(api.writerV1044PickerStep('End',false,1,5),4);
 assert.match(source,/includes\(key\)/);
});

test('AI activity log is bounded and stores no prompt content',()=>{
 const source=fs.readFileSync('src/writing/core-workflows.js','utf8');
 const start=source.indexOf('function writerV13AILogPush');
 const end=source.indexOf('function writerV13CaptureAISettings',start);
 const ctx=vm.createContext({console,Date,String,Number,Array,Math,Object});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV13AILogPush})',ctx);
 const log=[];
 for(let i=0;i<55;i++)api.writerV13AILogPush(log,{at:'2026-01-01T00:00:00Z',mode:'writing',provider:'openai',status:'ok',chars:i,text:'secret'});
 assert.equal(log.length,50);
 assert.equal('text' in log[0],false);
 assert.equal(log.at(-1).chars,54);
 const template=fs.readFileSync('scripts/templates/legacy-runtime-suffix.js.in','utf8');
 assert.match(template,/logAI\('start'\)/);
 assert.match(template,/logAI\('ok'\)/);
 assert.match(template,/logAI\('error'\)/);
 assert.match(template,/'show-ai-activity'/);
});
