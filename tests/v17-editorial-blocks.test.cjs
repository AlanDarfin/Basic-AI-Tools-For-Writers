'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('src/editor/context-toolbar.js','utf8');
const start=source.indexOf('function writerV9Format(');
const end=source.indexOf('\n/* Unified editor context menu.',start);
assert.ok(start>=0&&end>start,'writerV9Format source must exist');
const context=vm.createContext({writerUi:pt=>pt,WRITER_V9_EXTENDED_ACTIONS:{}});
const api=vm.runInContext(source.slice(start,end)+'\n({writerV9Format})',context);

function format(action,selection=''){
 let result='';
 const editor={getSelection:()=>selection,replaceSelection:value=>{result=value;},focus:()=>{}};
 assert.equal(api.writerV9Format(editor,action),true);
 return result;
}

test('editorial block actions are discoverable in the formatting catalog',()=>{
 for(const id of ['scene-break','epigraph','letter','verse']){
  assert.ok(source.includes("'"+id+"'")||source.includes('"'+id+'"'),id+' must be registered');
 }
});

test('scene break inserts a clean Markdown divider',()=>{
 assert.equal(format('scene-break'),'\n\n* * *\n\n');
});

test('epigraph preserves multiline selection and adds attribution',()=>{
 assert.equal(format('epigraph','First line\nSecond line'),'> First line\n> Second line\n> — Autoria\n');
});

test('letter template includes sender, recipient, date and body',()=>{
 assert.equal(format('letter','Dear friend'), '**Remetente:** [ ]\n\n**Destinatário:** [ ]\n\n**Data:** [ ]\n\nDear friend\n');
});

test('verse formatting preserves line boundaries with Markdown hard breaks',()=>{
 assert.equal(format('verse','First line\nSecond line  \nThird line'),'First line  \nSecond line  \nThird line  \n');
});
