'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/editor/smart-insert.js','utf8');
const context=vm.createContext({console,String,Number,Array,Map,Set,Math,Object,Date,RegExp,Promise,
 writerUi:(pt,en)=>en,Modal:class{},Setting:class{},Notice:class{},Menu:class{},setTimeout:()=>0,clearTimeout:()=>{}});
const api=vm.runInContext(source+'\n({writerV6StoryBlockText,WriterV6SmartInsert})',context);

test('story quick inserts produce native Basic block syntax',()=>{
 const block=api.writerV6StoryBlockText;
 assert.match(block('scene',{title:'Chapter 1',pov:'Ana',value:'Opening.'}),/^```scene-card\ntitle: Chapter 1\npov: Ana\n---\nOpening\.\n```$/);
 assert.match(block('voice',{character:'Ana',value:'Hello'}),/^```character-voice\nname: Ana\n---\nHello\n```$/);
 assert.match(block('beats',{title:'Act I',value:'Opening | A\nTurn | B'}),/^```beat-sheet\ntitle: Act I\n---\nOpening \| A\nTurn \| B\n```$/);
 assert.match(block('note',{title:'Scene review',value:'Check'}),/^```editor-note\ntitle: Scene review\nstatus: Pending\n---\nCheck\n```$/);
 assert.match(block('dialogue',{title:'Talk',character:'Ana',value:'Hi'}),/^~~~chat\ntitle: Talk\n< \| Ana \| Hi\n~~~$/);
 assert.equal(block('unknown',{}),'');
});

test('story quick inserts are registered as Basic commands',()=>{
 const commands=new Map();
 const plugin={app:{workspace:{getActiveFile:()=>null,on:()=>({})}},addCommand:command=>commands.set(command.id,command),registerEvent:()=>{},settings:{}};
 new api.WriterV6SmartInsert(plugin).register();
 for(const id of ['v6-story-scene','v6-story-voice','v6-story-beats','v6-story-note','v6-story-dialogue'])
  assert.ok(commands.has(id),id);
});

test('scene inspector edits ordinary scene frontmatter safely',async()=>{
 class TFile{constructor(path){this.path=path;this.extension='md';}}
 const story=fs.readFileSync('src/projects/story-studio.js','utf8');
 const ctx=vm.createContext({console,String,Number,Array,Map,Set,Object,Date,RegExp,Promise,Math,
  TFile,Notice:class{},Modal:class{},Setting:class{},writerUi:(pt,en)=>en,require:()=>({}),setTimeout:()=>0,clearTimeout:()=>{}});
 const api=vm.runInContext(story+'\n({writerV17SceneSet,writerV17SceneInspector})',ctx);
 const file=new TFile('Book/Scene.md');
 const front={pov:'Ana',plotlines:['A']};
 const plugin={app:{
  metadataCache:{getFileCache:()=>({frontmatter:front})},
  fileManager:{processFrontMatter:async(f,fn)=>{assert.equal(f,file);fn(front);}}
 }};
 await api.writerV17SceneSet(plugin,file,'plotlines','A, B',true);
 assert.equal(JSON.stringify(front.plotlines),JSON.stringify(['A','B']));
 await api.writerV17SceneSet(plugin,file,'pov','',false);
 assert.equal('pov' in front,false);
 const inputs=[];
 const element=(tag,options={})=>({tag,...options});
 const row=()=>({createEl(tag,options={}){
  if(tag==='input'){const input={value:'',addEventListener(){}};inputs.push(input);return input;}
  return element(tag,options);
 }});
 const panel={createEl:(tag,options={})=>element(tag,options),createDiv:()=>row()};
 api.writerV17SceneInspector({plugin},panel,file);
 assert.ok(inputs.length>=8,'scene fields are rendered');
});
