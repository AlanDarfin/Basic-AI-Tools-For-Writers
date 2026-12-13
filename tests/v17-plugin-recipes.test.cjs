'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/editor/editor-pro.js','utf8');
function transforms(){
 const start=source.indexOf('function writerV107TextTransform');
 const end=source.indexOf('function writerV107ReplacePreview',start);
 assert.ok(start>=0&&end>start);
 const context=vm.createContext({console,String,Number,Array,Set,Math,RegExp,writerUi:(pt,en)=>pt});
 return vm.runInContext(source.slice(start,end)+'\n({writerV107TextTransform})',context);
}
test('line transforms are pure, bounded and deterministic',()=>{
 const api=transforms(),run=api.writerV107TextTransform;
 assert.equal(run('dedupe','a\nb\na\n\nc'),'a\nb\n\nc');
 assert.equal(run('trim','a  \n b \t'),'a\n b');
 assert.equal(run('compress','a   b\t\tc'),'a b c');
 assert.equal(run('split','Um. Dois! Três?'),'Um.\nDois!\nTrês?');
 assert.equal(run('merge','a\nb\n\nc\nd'),'a b\n\nc d');
 assert.match(run('list-to-table','- a | b\n- c | d'),/^\| Coluna 1 \| Coluna 2 \|/);
 assert.match(run('list-to-table','- a | b\n- c | d'),/\| c \| d \|$/);
 assert.equal(run('table-to-list','| a | b |\n|---|---|\n| c | d |'),'- a | b\n- c | d');
 assert.equal(run('dedupe','a'.repeat(1000001)),'a'.repeat(1000001),'oversized text is left untouched');
});
test('text transforms register as editor commands and only write changed text',()=>{
 const commands=new Map();
 const context=vm.createContext({console,String,Number,Array,Set,Map,Object,RegExp,Math,
  Modal:class{},Setting:class{},Notice:class{},writerUi:(pt,en)=>en,require:()=>({})});
 const api=vm.runInContext(source+'\n({writerV107EditorRegister})',context);
 const plugin={settings:{v107Editor:{}},addCommand:command=>commands.set(command.id,command),register:()=>{},registerEditorExtension:()=>{}};
 api.writerV107EditorRegister(plugin);
 for(const id of ['v107-dedupe','v107-trim','v107-compress','v107-split','v107-merge','v107-list-to-table','v107-table-to-list'])
  assert.ok(commands.has(id),id);
 const writes=[];
 const editor={getSelection:()=>'',getValue:()=>'a\nb\na',lastLine:()=>2,getLine:()=>'',
  replaceSelection:value=>writes.push(value),replaceRange:(value)=>writes.push(value)};
 assert.equal(commands.get('v107-dedupe').editorCheckCallback(false,editor),true);
 assert.deepEqual(writes,['a\nb']);
 editor.getValue=()=>'a\nb';
 assert.equal(commands.get('v107-dedupe').editorCheckCallback(false,editor),false);
 assert.equal(writes.length,1,'unchanged text is not written');
});
