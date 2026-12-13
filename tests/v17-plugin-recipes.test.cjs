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

test('formatting palette filters only Basic formatting and transform commands',()=>{
 const toolbox=fs.readFileSync('src/workspace/toolbox.js','utf8');
 const start=toolbox.indexOf('function writerV1044FormatCommandFilter');
 const end=toolbox.indexOf('function writerV1044CommandPicker',start);
 assert.ok(start>=0&&end>start);
 const context=vm.createContext({console,String});
 const api=vm.runInContext(toolbox.slice(start,end)+'\n({writerV1044FormatCommandFilter})',context);
 const plugin={manifest:{id:'basic-ai-tool-for-writers'}};
 const filter=command=>api.writerV1044FormatCommandFilter(plugin,command);
 assert.equal(filter({id:'basic-ai-tool-for-writers:v9-format-bold'}),true);
 assert.equal(filter({id:'basic-ai-tool-for-writers:v107-dedupe'}),true);
 assert.equal(filter({id:'basic-ai-tool-for-writers:v17-formatting-palette'}),true);
 assert.equal(filter({id:'other-plugin:v9-format-bold'}),false);
 assert.equal(filter({id:'basic-ai-tool-for-writers:v8-open-writing-home'}),false);
 assert.match(source,/id:'v17-formatting-palette'/);
});

test('home open modes use an explicit leaf instead of reusing an existing tab',async()=>{
 const home=fs.readFileSync('src/workspace/writing-home.js','utf8');
 const start=home.indexOf('async function writerV8HomeOpenIn');
 const end=home.indexOf('function writerV8RegisterHome',start);
 assert.ok(start>=0&&end>start);
 const context=vm.createContext({console,Promise,WRITER_V8_HOME_VIEW:'writer-home'});
 const api=vm.runInContext(home.slice(start,end)+'\n({writerV8HomeOpenIn})',context);
 const calls=[];
 const leaf={setViewState:async state=>{calls.push(state);}};
 const workspace={getLeaf:mode=>{calls.push(mode);return leaf;}};
 assert.equal(await api.writerV8HomeOpenIn(workspace,'tab'),leaf);
 assert.deepEqual(calls[0],'tab');
 assert.equal(JSON.stringify(calls[1]),JSON.stringify({type:'writer-home',active:true}));
 await api.writerV8HomeOpenIn(workspace,'replace');
 assert.equal(calls[2],false,'replace mode uses the current split leaf');
 assert.match(home,/id:'home-open-new-tab'/);
 assert.match(home,/id:'home-replace-current-tab'/);
});
