'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/workspace/writing-home.js','utf8');
class Element {
 constructor(tag='div',opts={},parent=null){
  this.tag=tag;this.cls=opts.cls||'';this.text=opts.text||'';this.children=[];
  this.attrs=opts.attr||{};this.parent=parent;this.listeners={};this.value='';this.hidden=false;
  this.classList={toggle:(name,on)=>{
   const set=new Set(this.cls.split(/\s+/).filter(Boolean));
   if(on)set.add(name);else set.delete(name);
   this.cls=[...set].join(' ');
  }};
 }
 createEl(tag,opts={}){const c=new Element(tag,opts,this);this.children.push(c);return c;}
 createDiv(opts){return this.createEl('div',opts);}
 createSpan(opts){return this.createEl('span',opts);}
 addClass(cls){this.cls+=' '+cls;}
 addEventListener(type,handler){(this.listeners[type]??=[]).push(handler);}
 emit(type,fields={}){const event={key:'',target:this,preventDefault(){this.prevented=true;},...fields};
  for(const fn of this.listeners[type]||[])fn(event);return event;}
 setText(text){this.text=text;}
 setAttribute(key,value){this.attrs[key]=value;}
 scrollIntoView(){this.wasScrolled=true;}
 empty(){this.children=[];}
}
class TFile {constructor(path){this.path=path;this.basename=path.split('/').pop().replace(/\.md$/,'');this.extension='md';}}
class ItemView {}
function fixture(){
 const timers=new Map();
 let nextTimer=0;
 const View=vm.runInNewContext(source+'\nWriterV8HomeView',{
  ItemView,TFile,writerUi:pt=>pt,writerModuleOn:()=>true,
  writerV8HomeValidURL:()=>'',writerV8HomeOpenURL:async()=>{},console,
  require:()=>({setIcon:()=>{}}),clearInterval,
  setTimeout:callback=>{const id=++nextTimer;timers.set(id,callback);return id;},
  clearTimeout:id=>timers.delete(id),
 });
 let files=[new TFile('Journal/Sem título.md'),new TFile('Book/Sem título.md'),new TFile('Book/Semanário.md')];
 let vaultReads=0;
 const opened=[];
 const leaf={openFile:file=>opened.push(file.path)};
 const plugin={settings:{v8Finish:{homeOrder:['continue','recent'],homeFavorites:[]}},app:{
  vault:{getMarkdownFiles:()=>{vaultReads++;return files;},getAbstractFileByPath:path=>files.find(file=>file.path===path)},
  workspace:{activeLeaf:leaf,getLeaf:()=>{throw Error('Homepage must not open a new tab');}},
  metadataCache:{getFileCache:()=>({})}
 }};
 const view=Object.create(View.prototype);view.app=plugin.app;view.plugin=plugin;view.leaf=leaf;
 view.saveSoon=()=>{};
 const root=new Element('div');view.renderSearch(root);
 const card=root.children[0],input=card.children.find(el=>el.tag==='input');
 const results=card.children.find(el=>el.cls.includes('writer-v901-home-search-results'));
 const status=card.children.find(el=>el.cls.includes('writer-v901-home-search-status'));
 return {opened,card,input,results,status,view,timers,get vaultReads(){return vaultReads;},
  replaceFiles:paths=>{files=paths.map(path=>new TFile(path));},
  flushSearch:()=>{for(const callback of [...timers.values()])callback();}};
}
test('homepage title is above full-width search and search remains above actions and widgets',()=>{
 const begin=source.indexOf('this.renderSearch(top);');
 const hero=source.indexOf("const hero=this.contentEl.createDiv({cls:'writer-v8-home-hero'})");
 const buttons=source.indexOf("const commands=this.contentEl.createDiv({cls:'writer-v8-home-quick-actions'");
 const widgets=source.indexOf("const toolbar=this.contentEl.createDiv({cls:'writer-v903-widgets-toolbar'})");
 assert.ok(hero>=0&&hero<begin&&begin<buttons&&buttons<widgets);
 const css=fs.readFileSync('styles.css','utf8');
 assert.match(css,/writer-v8-home-search-region/);
 assert.match(css,/writer-v901-home-result\.is-selected/);
 assert.match(css,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(css,/@container \(min-width:1000px\)/);
 assert.match(css,/@container \(max-width:560px\)/);
});
test('search shows full paths to distinguish equally named notes',()=>{
 const f=fixture();f.input.value='sem';f.input.emit('input');
 f.flushSearch();
 assert.equal(f.results.children.length,3);
 const names=f.results.children.map(row=>row.children[0].children[1].children[0].text);
 const paths=f.results.children.map(row=>row.children[0].children[1].children[1].text);
 assert.ok(names.includes('Sem título'));
 assert.ok(paths.includes('Journal/Sem título.md')&&paths.includes('Book/Sem título.md'));
 assert.match(f.status.text,/Enter para abrir/);
 assert.equal(f.results.children[0].attrs['aria-current'],'true');
});
test('arrow keys wrap the selected match and Enter opens exactly that note',()=>{
 const f=fixture();f.input.value='sem';f.input.emit('input');
 f.flushSearch();
 const firstPath=f.status.text;
 assert.equal(f.input.emit('keydown',{key:'ArrowDown'}).prevented,true);
 assert.notEqual(f.status.text,firstPath);
 assert.equal(f.results.children[1].attrs['aria-current'],'true');
 assert.equal(f.input.emit('keydown',{key:'Enter'}).prevented,true);
 assert.equal(f.opened.length,1);
 assert.ok(f.status.text.includes(f.opened[0]));
 assert.equal(f.input.emit('keydown',{key:'ArrowUp'}).prevented,true);
 assert.equal(f.results.children[0].attrs['aria-current'],'true');
 assert.equal(f.input.emit('keydown',{key:'Escape'}).prevented,true);
 assert.equal(f.input.value,'');assert.equal(f.results.hidden,true);
});
test('favorite buttons remain available and do not open notes',()=>{
 const f=fixture();f.input.value='sem';f.input.emit('input');
 f.flushSearch();
 const star=f.results.children[0].children[1];
 star.emit('click');
 assert.equal(f.opened.length,0);
 assert.equal(f.results.children.length,3);
 assert.equal(f.results.children[0].children[1].attrs['aria-pressed'],'true');
});
test('only the latest typed query scans the current vault, and Enter can flush it immediately',()=>{
 const f=fixture();
 f.input.value='se';f.input.emit('input');
 f.input.value='chapter';f.input.emit('input');
 assert.equal(f.vaultReads,0);
 assert.equal(f.timers.size,1);
 assert.equal(f.results.hidden,true);
 f.replaceFiles(['Book/New chapter.md']);
 assert.equal(f.input.emit('keydown',{key:'Enter'}).prevented,true);
 assert.deepEqual(f.opened,['Book/New chapter.md']);
 assert.equal(f.vaultReads,1);
 assert.equal(f.timers.size,0);
});
test('IME confirmation never flushes a pending search or opens a matched note',()=>{
 const f=fixture();
 f.input.value='sem';f.input.emit('input');
 for(const composition of [{isComposing:true},{keyCode:229}]){
  assert.equal(f.input.emit('keydown',{key:'Enter',...composition}).prevented,undefined);
 }
 assert.equal(f.vaultReads,0);
 f.flushSearch();
 assert.equal(f.input.emit('keydown',{key:'Enter',isComposing:true}).prevented,undefined);
 assert.equal(f.opened.length,0);
});
test('slash mode and closing the panel cancel pending vault work',async()=>{
 const f=fixture();
 f.input.value='sem';f.input.emit('input');
 f.input.value='/paper';f.input.emit('input');
 assert.equal(f.timers.size,0);
 assert.match(f.status.text,/pesquisar na web/);
 f.input.value='sem';f.input.emit('input');
 assert.equal(f.timers.size,1);
 await f.view.onClose();
 f.flushSearch();
 assert.equal(f.timers.size,0);
 assert.equal(f.vaultReads,0);
});
test('Continue writing reopens the latest available Markdown note in the same tab',()=>{
 const f=fixture(),root=new Element();
 f.view.plugin.settings.v8Finish.homeRecent=['Missing.md','Book/Sem título.md','Journal/Sem título.md'];
 f.view.renderContinue(root);
 const card=root.children[0],resume=card.children.find(el=>el.cls.includes('writer-v161-home-resume'));
 const button=resume.children[0];
 assert.equal(resume.hidden,false);
 assert.equal(button.attrs['aria-label'],'Retomar nota: Book/Sem título.md');
 assert.deepEqual(card.children.filter(el=>el.tag==='button').map(el=>el.text),['Abrir estrutura do livro','Abrir quadro de cenas']);
 button.emit('click');
 assert.deepEqual(f.opened,['Book/Sem título.md']);
 f.replaceFiles(['Journal/Sem título.md']);
 f.view.homeResumeRefresh();
 assert.equal(button.attrs['aria-label'],'Retomar nota: Journal/Sem título.md');
 f.replaceFiles([]);
 f.view.homeResumeRefresh();
 assert.equal(resume.hidden,true);
 assert.equal(f.vaultReads,0,'resuming does not enumerate the vault');
});
test('recent-note command skips the active note and follows folder moves and deletions',async()=>{
 const callbacks=new Map(),commands=new Map();
 let saves=0,opens=0,refreshes=0;
 const active=new TFile('Draft/Chapter.md'),previous=new TFile('Draft/Arc/Scene.md'),unrelated=new TFile('Draft archive/Keep.md');
 const files=[active,previous,unrelated];
 const on=(name,fn)=>{callbacks.set(name,fn);};
 const workspace={on,activeLeaf:{view:{file:active}},getLeavesOfType:()=>[{view:{homeResumeRefresh:()=>refreshes++}}],
  getLeaf:reuse=>{assert.equal(reuse,false);return {openFile:async file=>{assert.equal(file,previous);opens++;}};}};
 const plugin={app:{workspace,vault:{on,getAbstractFileByPath:path=>files.find(file=>file.path===path)}},
  settings:{v8Finish:{homeRecent:['Missing.md',active.path,previous.path,unrelated.path],homeFavorites:[previous.path,unrelated.path,'Novel/Arc/Scene.md']}},
  registerEvent(){},addCommand:command=>commands.set(command.id,command),saveSettings:async()=>{saves++;}};
 const register=vm.runInNewContext(source+'\nwriterV8RegisterHome',{ItemView,TFile,writerUi:pt=>pt,writerModuleOn:()=>true,console});
 register(plugin);
 const command=commands.get('home-reopen-recent-note').checkCallback;
 assert.equal(command(true),true);
 assert.equal(opens,0);
 assert.equal(command(false),true);
 assert.equal(opens,1);
 const rename=callbacks.get('rename');
 rename({path:'Novel'},'Draft');
 assert.equal(saves,1);
 assert.equal(refreshes,0,'the folder event arrives before the child paths are indexed');
 const oldActivePath=active.path,oldPreviousPath=previous.path;
 active.path='Novel/Chapter.md';rename(active,oldActivePath);
 previous.path='Novel/Arc/Scene.md';rename(previous,oldPreviousPath);
 assert.deepEqual(Array.from(plugin.settings.v8Finish.homeRecent),['Missing.md',active.path,previous.path,unrelated.path]);
 assert.deepEqual(Array.from(plugin.settings.v8Finish.homeFavorites),[previous.path,unrelated.path]);
 assert.equal(saves,1);
 callbacks.get('delete')({path:'Novel'});
 files.splice(0,2);
 assert.deepEqual(Array.from(plugin.settings.v8Finish.homeRecent),['Missing.md',unrelated.path]);
 assert.deepEqual(Array.from(plugin.settings.v8Finish.homeFavorites),[unrelated.path]);
 assert.equal(saves,2);
 assert.equal(refreshes,3);
 workspace.activeLeaf.view.file=unrelated;
 assert.equal(command(true),false);
});
