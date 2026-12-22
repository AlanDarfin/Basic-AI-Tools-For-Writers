'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('internal-link autocomplete only visits matching prefix candidates after its index is built',async()=>{
 const source=fs.readFileSync('src/writing/complements.js','utf8');
 const context=vm.createContext({
  EditorSuggest:class{constructor(app){this.app=app;}},
  WRITER_V3_DEFAULTS:{complements:{}},
  writerUi:(pt,en)=>en,
  console,Map,Set,WeakMap,Date,String,Number,Array,Math,Promise,setTimeout
 });
 vm.runInContext(source+'\nthis.WriterComplements=WriterComplements;',context);
 let basenameReads=0,enumerations=0;
 const files=Array.from({length:300},(_,index)=>{
  const name=index===0?'Alpha Draft':index===1?'Alpha Final':index===2?'My Alpha Notes':'Other Note '+index;
  return {path:'notes/'+name+'.md',extension:'md',get basename(){basenameReads++;return name;}};
 });
 const plugin={
  settings:{complements:{enabled:true,currentFile:false,vault:false,dictionaries:false,internalLinks:true,
   frontmatter:false,excludedFolders:'',caseSensitive:false,matchMiddle:false,maxResults:20}},
  app:{vault:{getMarkdownFiles:()=>{enumerations++;return files;}}}
 };
 const index=new context.WriterComplements(plugin);
 // Isolate the link-prefix path from the separate initial vault vocabulary build.
 index.ready=true;index.dirty=false;
 const initial=await index.getSuggestions({query:'alpha'});
 assert.deepEqual(Array.from(initial,x=>x.word),[],'first-time link indexing does not block the suggestion request');
 assert.equal(enumerations,1);
 await index.linkBuilding;
 const first=await index.getSuggestions({query:'alpha'});
 assert.deepEqual(Array.from(first,x=>x.word),['Alpha Draft','Alpha Final']);
 basenameReads=0;
 const second=await index.getSuggestions({query:'alpha'});
 assert.deepEqual(Array.from(second,x=>x.word),['Alpha Draft','Alpha Final']);
 assert.ok(basenameReads<=2,'the cached prefix bucket should not inspect unrelated filenames');
 assert.equal(enumerations,1,'the vault is not re-enumerated before the ten-second refresh');
});

test('internal-link prefix index preserves middle matching and refreshes for case and exclusions',async()=>{
 const source=fs.readFileSync('src/writing/complements.js','utf8');
 const context=vm.createContext({
  EditorSuggest:class{constructor(app){this.app=app;}},
  WRITER_V3_DEFAULTS:{complements:{}},
  writerUi:(pt,en)=>en,
  console,Map,Set,WeakMap,Date,String,Number,Array,Math,Promise
 });
 vm.runInContext(source+'\nthis.WriterComplements=WriterComplements;',context);
 const files=[
  {path:'notes/Alpha.md',basename:'Alpha',extension:'md'},
  {path:'archive/Alpha Old.md',basename:'Alpha Old',extension:'md'},
  {path:'notes/My Alpha.md',basename:'My Alpha',extension:'md'}
 ];
 let enumerations=0;
 const plugin={settings:{complements:{enabled:true,currentFile:false,vault:false,dictionaries:false,internalLinks:true,
  frontmatter:false,excludedFolders:'archive',caseSensitive:false,matchMiddle:false,maxResults:20}},
  app:{vault:{getMarkdownFiles:()=>{enumerations++;return files;}}}};
 const index=new context.WriterComplements(plugin);
 await index.getSuggestions({query:'alpha'});
 await index.linkBuilding;
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha']);
 plugin.settings.complements.matchMiddle=true;
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha','My Alpha']);
 plugin.settings.complements.caseSensitive=true;
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),[]);
 plugin.settings.complements.caseSensitive=false;
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha','My Alpha']);
 // Exclusion changes are checked per query; no vault re-enumeration is needed.
 plugin.settings.complements.matchMiddle=false;
 plugin.settings.complements.excludedFolders='notes';
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),[],'newly excluded notes disappear immediately');
 plugin.settings.complements.excludedFolders='archive';
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),['Alpha'],'currently matching cached notes respond to exclusion changes');
 // A refresh in progress must not leak a folder excluded after the index was built.
 index.linkListAt=0;
 plugin.settings.complements.excludedFolders='notes;archive';
 assert.deepEqual(Array.from(await index.getSuggestions({query:'alpha'}),x=>x.word),[],'new exclusions apply while a refreshed index is still building');
 await index.linkBuilding;
});

test('invalidated asynchronous link-index generations cannot overwrite the replacement',async()=>{
 const source=fs.readFileSync('src/writing/complements.js','utf8');
 const context=vm.createContext({
  EditorSuggest:class{constructor(app){this.app=app;}},
  WRITER_V3_DEFAULTS:{complements:{}},writerUi:(pt,en)=>en,
  console,Map,Set,WeakMap,Date,String,Number,Array,Math,Promise,setTimeout
 });
 vm.runInContext(source+'\nthis.WriterComplements=WriterComplements;',context);
 let enumerations=0;
 const files=Array.from({length:250},(_,i)=>({path:'notes/Alpha '+i+'.md',basename:'Alpha '+i,extension:'md'}));
 const plugin={settings:{complements:{enabled:true,currentFile:false,vault:false,dictionaries:false,internalLinks:true,
  frontmatter:false,excludedFolders:'',caseSensitive:false,matchMiddle:false,maxResults:30}},
  app:{vault:{getMarkdownFiles:()=>{enumerations++;return files;}}}};
 const index=new context.WriterComplements(plugin);
 index.ready=true;index.dirty=false;
 await index.getSuggestions({query:'alpha'});
 const stale=index.linkBuilding;
 assert.ok(stale,'initial index build should be running');
 index.markDirty({links:true});
 index.dirty=false; // isolate link-index invalidation from the separate vault vocabulary rebuild.
 await index.getSuggestions({query:'alpha'});
 const current=index.linkBuilding;
 assert.ok(current&&current!==stale,'invalidation should start a new generation');
 await Promise.all([stale,current]);
 assert.equal(enumerations,2);
 assert.equal(index.linkList.length,250,'only the replacement generation should publish a complete index');
 assert.equal(index.linkListKey,'0');
});


test('ordinary note edits invalidate vocabulary without rebuilding internal-link names',async()=>{
 const source=fs.readFileSync('src/writing/complements.js','utf8');
 const context=vm.createContext({EditorSuggest:class{constructor(app){this.app=app;}},WRITER_V3_DEFAULTS:{complements:{}},
  writerUi:(pt,en)=>en,console,Map,Set,WeakMap,Date,String,Number,Array,Math,Promise,setTimeout});
 vm.runInContext(source+'\nthis.WriterComplements=WriterComplements;',context);
 const files=[{path:'Notes/Alpha.md',basename:'Alpha',extension:'md'}];let scans=0;
 const plugin={settings:{complements:{enabled:true,currentFile:false,vault:false,dictionaries:false,internalLinks:true,
  frontmatter:false,excludedFolders:'',caseSensitive:false,matchMiddle:false,maxResults:8}},
  app:{vault:{getMarkdownFiles:()=>{scans++;return files;}}}};
 const index=new context.WriterComplements(plugin);index.ready=true;index.dirty=false;
 await index.getSuggestions({query:'alpha'});await index.linkBuilding;
 assert.equal(scans,1);
 const cached=index.linkList;
 index.fileTermCache.set(files[0].path,{mtime:1,size:1,terms:new Map()});
 index.markDirty({filePath:files[0].path});
 assert.equal(index.fileTermCache.has(files[0].path),false);
 assert.strictEqual(index.linkList,cached,'editing note text preserves the basename index');
 assert.equal(index.linkBuilding,null);
 await index.getSuggestions({query:'alpha'});
 assert.equal(scans,1,'ordinary edits do not trigger another vault-wide link scan');
});

test('editing one note incrementally rebuilds only that file vocabulary',async()=>{
 const source=fs.readFileSync('src/writing/complements.js','utf8');
 const context=vm.createContext({
  EditorSuggest:class{constructor(app){this.app=app;}},
  WRITER_V3_DEFAULTS:{complements:{}},writerMaskMarkdown:value=>String(value),writerUi:(pt,en)=>en,
  console,Map,Set,WeakMap,Date,String,Number,Array,Math,Promise,setTimeout,clearTimeout
 });
 vm.runInNewContext(source+'\\nthis.WriterComplements=WriterComplements;',context);
 const files=[
  {path:'A.md',basename:'A',extension:'md',stat:{mtime:1,size:12}},
  {path:'B.md',basename:'B',extension:'md',stat:{mtime:1,size:13}}
 ];
 const text=new Map([['A.md','alpha oldword'],['B.md','beta otherword']]),reads=[];
 let scans=0;
 const plugin={settings:{complements:{enabled:true,vault:true,dictionaries:false,currentFile:false,internalLinks:false,
  excludedFolders:'',caseSensitive:false,indexLimit:12000,fileLimit:120000}},
  app:{vault:{getMarkdownFiles:()=>{scans++;return files;},getAbstractFileByPath:path=>files.find(file=>file.path===path),
   cachedRead:async file=>{reads.push(file.path);return text.get(file.path);}}}};
 const index=new context.WriterComplements(plugin);
 await index.rebuild();
 assert.equal(scans,1);assert.deepEqual(reads,['A.md','B.md']);
 assert.ok(index.vaultTerms.has('oldword'));
 text.set('A.md','alpha newword');files[0].stat={mtime:2,size:13};
 index.markDirty({filePath:'A.md'});
 await index.rebuild();
 assert.equal(scans,1,'a note edit must not enumerate the vault again');
 assert.deepEqual(reads,['A.md','B.md','A.md'],'only the changed note is read again');
 assert.ok(index.vaultTerms.has('newword'));
 assert.equal(index.vaultTerms.has('oldword'),false);
});
