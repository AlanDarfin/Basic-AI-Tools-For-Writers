'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function createIndex(files,settings){
 const source=fs.readFileSync('src/writing/complements.js','utf8');
 const context=vm.createContext({
  EditorSuggest:class{constructor(app){this.app=app;}},
  WRITER_V3_DEFAULTS:{complements:{}},
  writerUi:(pt,en)=>en,
  console,Map,Set,WeakMap,Date,String,Number,Array,Math,Promise
 });
 vm.runInContext(source+'\nthis.WriterComplements=WriterComplements;',context);
 let enumerations=0;
 const plugin={
  settings:{complements:{enabled:true,currentFile:false,vault:false,dictionaries:false,internalLinks:true,
   frontmatter:false,excludedFolders:'',caseSensitive:false,matchMiddle:false,maxResults:20,...settings}},
  app:{vault:{getMarkdownFiles:()=>{enumerations++;return files;}}}
 };
 const index=new context.WriterComplements(plugin);
 index.ready=true;index.dirty=false;
 return {index,plugin,enumerations:()=>enumerations};
}

test('internal-link suggestions inspect only the matching prefix bucket after indexing',async()=>{
 let basenameReads=0;
 const files=Array.from({length:300},(_,index)=>{
  const name=index===0?'Alpha Draft':index===1?'Alpha Final':index===2?'My Alpha Notes':'Other Note '+index;
  return {path:'notes/'+name+'.md',extension:'md',get basename(){basenameReads++;return name;}};
 });
 const h=createIndex(files);
 const first=await h.index.getSuggestions({query:'alpha'});
 assert.deepEqual(Array.from(first,x=>x.word),['Alpha Draft','Alpha Final']);
 assert.equal(h.enumerations(),1);
 basenameReads=0;
 const second=await h.index.getSuggestions({query:'alpha'});
 assert.deepEqual(Array.from(second,x=>x.word),['Alpha Draft','Alpha Final']);
 assert.ok(basenameReads<=2,'unrelated filenames must not be inspected per keystroke');
 assert.equal(h.enumerations(),1,'the index should be reused inside its refresh window');
});

test('middle matching remains available without weakening prefix matching',async()=>{
 const files=[
  {path:'notes/Alpha.md',basename:'Alpha',extension:'md'},
  {path:'notes/My Alpha.md',basename:'My Alpha',extension:'md'}
 ];
 const h=createIndex(files);
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha']);
 h.plugin.settings.complements.matchMiddle=true;
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha','My Alpha']);
 h.plugin.settings.complements.matchMiddle=false;
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha']);
});

test('case sensitivity and exclusion changes rebuild the link index safely',async()=>{
 const files=[
  {path:'notes/Alpha.md',basename:'Alpha',extension:'md'},
  {path:'archive/Alpha Old.md',basename:'Alpha Old',extension:'md'},
  {path:'notes/My Alpha.md',basename:'My Alpha',extension:'md'}
 ];
 const h=createIndex(files,{excludedFolders:'archive'});
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha']);
 assert.equal(h.enumerations(),1);
 h.plugin.settings.complements.caseSensitive=true;
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),[]);
 assert.equal(h.enumerations(),2);
 h.plugin.settings.complements.caseSensitive=false;
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha']);
 assert.equal(h.enumerations(),3);
 h.plugin.settings.complements.excludedFolders='notes,archive';
 assert.deepEqual(Array.from(await h.index.getSuggestions({query:'alpha'}),x=>x.word),[]);
 assert.equal(h.enumerations(),4);
});
