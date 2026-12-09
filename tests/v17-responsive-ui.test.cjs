'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const read=file=>fs.readFileSync(file,'utf8');
const slice=(file,from,to)=>{
 const source=read(file);
 return source.slice(source.indexOf(from),to?source.indexOf(to,source.indexOf(from)):undefined);
};

test('markdown view paths are resolved once per editor and refreshed on layout changes',()=>{
 const context=vm.createContext({WeakMap,Date,Math,String,Number,console,writerModuleOn:()=>true});
 vm.runInContext(read('src/core/foundation.js'),context);
 let scans=0;
 const view={};
 const leaf={view:{editor:{cm:view},file:{path:'Book/A.md'}}};
 const app={workspace:{getLeavesOfType:()=>{scans++;return [leaf];}}};
 assert.equal(context.writerMarkdownViewPath(app,view),'Book/A.md');
 assert.equal(scans,1);
 assert.equal(context.writerMarkdownViewFile(app,view),leaf.view.file);
 assert.equal(context.writerMarkdownViewPath(app,view),'Book/A.md');
 assert.equal(scans,1,'each transaction reuses the cached leaf lookup');
 context.writerMarkdownViewPathsReset(app);
 assert.equal(context.writerMarkdownViewPath(app,view),'Book/A.md');
 assert.equal(scans,2,'a layout/file event refreshes the association');
});

test('automatic BookNav fallback reuses one vault enumeration for both passes',async()=>{
 class TFile{constructor(path,parent){this.path=path;this.parent=parent;this.basename=path.split('/').pop().replace(/\.md$/,'');this.extension='md';}}
 class TFolder{constructor(path){this.path=path;this.name=path;}}
 const folder=new TFolder('book');
 const book=new TFile('book/Book.md',folder);
 const source=new TFile('book/A.md',folder);
 const files=[book,source];
 let scans=0;
 const app={vault:{
  getMarkdownFiles:()=>{scans++;return files;},
  getAbstractFileByPath:path=>files.find(file=>file.path===path),
  cachedRead:async()=>'---\nlongform:\n  scenes: []\n---'
 }};
 const context=vm.createContext({TFile,TFolder,console,Set,Map,Array,Number,String,Math,Date,
  lfFlattenScenes:x=>x,
  lfPath:(...parts)=>parts.filter(Boolean).join('/'),
  longformIndex:file=>file===book?{format:'scenes',file,meta:{},scenes:[]}:null,
  parseYaml:()=>({longform:{scenes:[{path:source.path,title:'A'}]}})
 });
 vm.runInContext(slice('src/projects/longform-navigation.js','function writerBookNavFindSceneFile','function writerBookNavButtons'),context);
 const match=await context.writerBookNavFindProjectAsync(app,source.path,'');
 assert.equal(match?.index?.file,book);
 assert.equal(scans,1,'the metadata pass and YAML fallback share the same file list');
});

test('clock widget updates its existing time element instead of rebuilding the subtree',()=>{
 let tick=null,cleared=0;
 let empties=0;
 const nodes=[];
 const host={
  dataset:{},
  empty(){empties++;nodes.length=0;},
  createEl(tag,{text}){
   const node={tag,text,setText(value){this.text=value;},textContent:value=>{}};
   nodes.push(node);return node;
  }
 };
 const el={createDiv:()=>host};
 const context=vm.createContext({
  Date,Math,String,Number,console,WeakMap,Map,Set,Array,
  writerUi:(_pt,en)=>en,
  writerV92BlockOptions:()=>({type:'clock',format:'pt-BR'}),
  setInterval:fn=>{tick=fn;return 1;},
  clearInterval:()=>{cleared++;},
  require:()=>({MarkdownRenderChild:class{onunload(){}}})
 });
 vm.runInContext(slice('src/blocks/interactive-widgets.js','function writerV92RenderWidget','function writerV92MetaKey'),context);
 const ctx={addChild:()=>{}};
 context.writerV92RenderWidget({settings:{}},'type: clock',el,ctx);
 assert.equal(nodes.length,1);
 const original=nodes[0];
 const initial=original.text;
 tick();
 assert.equal(nodes.length,1,'still one <time> node after a tick');
 assert.equal(nodes[0],original,'the same node is reused');
 assert.equal(typeof initial,'string');
 assert.equal(empties,0,'no accumulated empty() rebuilds');
});

test('live numbering resolves the file through the shared view cache',()=>{
 const source=read('src/editor/numbering-extensions.js');
 const context=vm.createContext({
  Number,Math,String,Array,Set,Map,Date,console,
  writerUi:(pt,en)=>pt,
  writerV1011NumberHeadings:()=>[{line:0,number:'1',title:'Start'}],
  writerV1011NumberCfg:()=>({enabled:true,virtual:true,captions:true,scheme:'hierarchical'}),
  writerV1011NumberDisabled:()=>false,
  writerMarkdownViewFile:()=>({path:'Book/A.md',extension:'md'})
 });
 vm.runInContext(source+'\n({writerV111NumberLineSpecs})',context);
 const view={dom:{closest:()=>({})},state:{doc:{toString:()=>'# Start',lines:1}}};
 const plugin={settings:{v111Number:{livePreview:true}},app:{workspace:{getLeavesOfType:()=>{throw Error('leaf scan should not be needed');}}}};
 assert.equal(context.writerV111NumberLineSpecs(plugin,view).length,1);
});
