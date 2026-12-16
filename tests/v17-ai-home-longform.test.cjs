'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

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
