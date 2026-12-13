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
 let setTextCalls=0;
 const host={
  dataset:{},
  empty(){empties++;nodes.length=0;},
  createEl(tag,{text}={}){
   const node={tag,textContent:String(text||''),setText(value){setTextCalls++;this.textContent=String(value);}};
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
 const initial=original.textContent;
 tick();
 assert.equal(nodes.length,1,'still one <time> node after a tick');
 assert.equal(nodes[0],original,'the same node is reused');
 assert.equal(typeof initial,'string');
 assert.equal(empties,0,'no accumulated empty() rebuilds');
});

test('external grammar polling skips state and leaf work while the engine is inactive',()=>{
 let active=false,stateCalls=0,leafScans=0,interval=null,stop=null;
 const toggles=[];
 const context=vm.createContext({
  console,JSON,Set,Object,Array,String,Number,Date,Math,
  document:{body:{classList:{toggle:(name,on)=>toggles.push([name,on]),remove:()=>{}}}},
  VIEW:'offline-dictionary-view',
  setInterval:fn=>{interval=fn;return 1;},clearInterval:()=>{},
  writerLanguageToolEnabled:()=>active,
  writerLanguageToolState:()=>{stateCalls++;return {installed:true,enabled:true,canCheck:true,canConfigure:false,version:'1',automatic:null,commands:{}};}
 });
 const source=read('src/integrations/grammar-companion.js');
 vm.runInContext(source.slice(source.indexOf('function writerLanguageToolRegister'))+'\n({writerLanguageToolRegister})',context);
 const plugin={settings:{reviewEngine:'grammar'},app:{workspace:{getLeavesOfType:()=>{leafScans++;return [];}}},
  registerInterval:()=>{},register:fn=>{stop=fn;}};
 const api=context.writerLanguageToolRegister(plugin);
 assert.equal(stateCalls,0);
 assert.equal(leafScans,0);
 assert.deepEqual(toggles,[['writer-grammar-external-compat',false]]);
 active=true;plugin.settings.reviewEngine='external';
 api.refresh();
 assert.equal(stateCalls,1);
 assert.equal(leafScans,1);
 stop();
});

test('companion catalog is rebuilt only when a source array is replaced',()=>{
 const first=[{id:'a',actions:[{id:'a:check'}]}];
 const context=vm.createContext({console,Array,String,Object,
  WRITER_COMPANION_TOOLKIT_SPECS:first,WRITER_COMPANION_NOTES:[],WRITER_COMPANION_SYNC:[],WRITER_COMPANION_GRAMMAR:[]});
 const source=read('src/integrations/companion-bridge.js');
 const start=source.indexOf('let writerCompanionCatalogSources');
 vm.runInContext(source.slice(start,source.indexOf('function writerCompanionConfig',start))+'\n({writerCompanionCatalog})',context);
 const initial=context.writerCompanionCatalog();
 assert.equal(initial.length,1);
 assert.equal(initial[0].actions[0].command,'a:check');
 assert.equal(context.writerCompanionCatalog(),initial,'reuses the same normalized catalog');
 const replacement=[{id:'b',actions:[{id:'b:check'}]}];
 context.WRITER_COMPANION_TOOLKIT_SPECS=replacement;
 const updated=context.writerCompanionCatalog();
 assert.notEqual(updated,initial);
 assert.equal(updated[0].id,'b');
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

test('clock and countdown skip setText calls when rendered content is unchanged',()=>{
 function render(options){
  let tick=null;
  let setTextCalls=0;
  let created=0;
  let currentTime=Date.now();
  class FakeDate extends Date{
   constructor(...args){super(...(args.length?args:[currentTime]));}
   static now(){return currentTime;}
  }
  const host={dataset:{},createEl(tag,{text}={}){created++;return {textContent:String(text||''),setText(value){setTextCalls++;this.textContent=String(value);}};}};
  const context=vm.createContext({Date:FakeDate,Math,String,Number,console,WeakMap,Map,Set,Array,
   writerUi:(_pt,en)=>en,writerV92BlockOptions:()=>options,
   setInterval:fn=>{tick=fn;return 1;},clearInterval:()=>{},require:()=>({MarkdownRenderChild:class{onunload(){}}})});
  vm.runInContext(slice('src/blocks/interactive-widgets.js','function writerV92RenderWidget','function writerV92MetaKey'),context);
  context.writerV92RenderWidget({settings:{}},'', {createDiv:()=>host},{addChild:()=>{}});
  return {tick:()=>tick(),calls:()=>setTextCalls,created:()=>created};
 }
 const clock=render({type:'clock',format:'pt-BR',hideseconds:'true'});
 assert.equal(clock.calls(),0,'initial render uses createEl, not setText');
 clock.tick();clock.tick();
 assert.equal(clock.calls(),0,'unchanged minute produces no DOM writes');
 const countdown=render({type:'countdown',date:new Date(Date.now()+3*86400000+60000).toISOString()});
 assert.equal(countdown.calls(),1,'initial render writes once');
 countdown.tick();countdown.tick();
 assert.equal(countdown.calls(),1,'unchanged remaining interval produces no DOM writes');
});

test('homepage today widget selects a bounded newest set without sorting the whole day',()=>{
 const source=fs.readFileSync('src/workspace/writing-home.js','utf8');
 const start=source.indexOf('function writerV16HomeTodayFiles(');
 const end=source.indexOf('function writerV8HomeStats',start);
 assert.ok(start>=0&&end>start);
 const context=vm.createContext({Date,Number,Math,Array});
 vm.runInContext(source.slice(start,end),context);
 let mtimeReads=0;
 const midnight=new Date(2026,11,9).getTime();
 const files=Array.from({length:5000},(_,i)=>{
  const file={path:'Note-'+i+'.md'};
  Object.defineProperty(file,'stat',{get(){return {get mtime(){mtimeReads++;return midnight+(i%2?i:-86400000);}};}});
  return file;
 });
 const result=context.writerV16HomeTodayFiles(files,midnight,24);
 assert.equal(result.length,24);
 assert.deepEqual(Array.from(result,file=>file.path),Array.from({length:24},(_,i)=>'Note-'+(4999-i*2)+'.md'));
 assert.equal(mtimeReads,5000,'each candidate timestamp should be read exactly once');
});

test('progress redraw skips identical DOM attribute and style writes',()=>{
 let sync=null,textWrites=0,attributeWrites=0,styleWrites=0,assignedWidth='';
 const name={textContent:'',setText(value){textWrites++;this.textContent=String(value);}};
 const bar={attrs:{role:'progressbar','aria-valuemin':'0','aria-valuemax':'100'},
  getAttribute(key){return this.attrs[key]||null;},setAttribute(key,value){attributeWrites++;this.attrs[key]=String(value);}};
 const fill={style:{get width(){return assignedWidth;},set width(value){styleWrites++;assignedWidth=value;}}};
 bar.createDiv=()=>fill;
 const controls={createEl(){return {addEventListener(){}};}};
 const host={dataset:{},createEl(){return name;},createDiv(options={}){if(options.cls==='writer-v92-progress-track')return bar;if(options.cls==='writer-v92-progress-controls')return controls;return {createEl(){}};},addEventListener(type,callback){if(type==='writer-widget-sync')sync=callback;}};
 const context=vm.createContext({console,String,Number,Math,Array,Map,Set,writerUi:(pt,en)=>en,
  writerV92BlockOptions:()=>({id:'p',kind:'value',name:'Progress'}),
  writerV92StoredValue:()=>0,writerV92ProgressData:()=>({percent:50,value:5,min:0,max:10}),
  writerV92Clamp:x=>x,writerV92UpdateWidgetValue:()=>{}});
 vm.runInContext(slice('src/blocks/interactive-widgets.js','function writerV92RenderProgress','function writerV92RenderColumns'),context);
 context.writerV92RenderProgress({settings:{}},'', {createDiv:()=>host},{});
 const baselineText=textWrites,baselineAttributes=attributeWrites,baselineStyle=styleWrites;
 sync();sync();
 assert.equal(textWrites,baselineText,'unchanged title produces no text writes');
 assert.equal(attributeWrites,baselineAttributes,'unchanged ARIA values produce no attribute writes');
 assert.equal(styleWrites,baselineStyle,'unchanged width produces no style writes');
});

test('writing variants rebuild on document changes but not viewport scrolling',()=>{
 let parseCalls=0,ViewClass=null;
 const context=vm.createContext({console,Array,String,Number,Set,Map,Date,Math,
  writerUi:(_pt,en)=>en,
  writerParseVariants:()=>{parseCalls++;return [];},
  ViewPlugin:{fromClass:cls=>{ViewClass=cls;return cls;}},
  Decoration:{none:[],mark:()=>({range:()=>({})}),set:()=>[]}});
 const api=vm.runInContext(read('src/writing/variants.js')+'\n({WriterVariants})',context);
 const plugin={settings:{variants:{enabled:true,decorate:true}}};
 const make=new api.WriterVariants(plugin); // instance only used to reach editorExtension
 make.editorExtension();
 assert.ok(ViewClass);
 const view={state:{doc:{toString:()=>''}},dom:{addEventListener(){},removeEventListener(){}}};
 const instance=new ViewClass(view);
 const baseline=parseCalls;
 instance.update({viewportChanged:true,docChanged:false});
 assert.equal(parseCalls,baseline,'scrolling does not rescan the full document');
 instance.update({viewportChanged:false,docChanged:true});
 assert.equal(parseCalls,baseline+1,'document edits rescan once');
});

test('draft recovery skips dual rewrites when serialized output is unchanged',async()=>{
 const writes=[];
 const adapter={exists:async()=>false,read:async()=>'',mkdir:async()=>{},write:async(path,value)=>{writes.push([path,value]);}};
 const plugin={settings:{v11Studio:{recoveryEnabled:true}},manifest:{id:'test',dir:'plugins/test'},
  _writerV11Drafts:new Map(),app:{vault:{configDir:'.obsidian',adapter}}};
 const context=vm.createContext({console,JSON,Date,Map,Set,Array,String,Number,Math,Promise,Error,WeakMap,
  writerUi:(_pt,en)=>en,setTimeout:()=>1,clearTimeout:()=>{}});
 const api=vm.runInContext(read('src/persistence/draft-recovery.js')+'\n({WriterV134DraftRecovery})',context);
 const recovery=new api.WriterV134DraftRecovery(plugin);
 await recovery.ready;
 recovery.capture('Book/A.md','a','b');await recovery.flush();
 const baseline=writes.length;
 assert.ok(baseline>=1,'initial changed output is persisted');
 recovery.capture('Book/B.md','x','x');await recovery.flush();
 assert.equal(writes.length,baseline,'revision advances but unchanged serialization performs zero writes');
});

test('reading progress returns before DOM scans when disabled and nothing was rendered',()=>{
 let scans=0;
 const view={requestAnimationFrame(callback){callback();return 1;},cancelAnimationFrame(){}};
 const workspace={containerEl:{ownerDocument:{defaultView:view}},getLeavesOfType(){scans++;return [];},on(){return {};},onLayoutReady(){}};
 const plugin={settings:{v101Suite:{enabled:false,readingProgress:true}},app:{workspace},register(){},registerEvent(){},registerDomEvent(){}};
 const context=vm.createContext({console,Set,Map,Math,Array,String,Number,Date,WeakMap,writerUi:(pt,en)=>en,setTimeout:()=>1,clearTimeout:()=>{}});
 const api=vm.runInContext(slice('src/core/enhancements.js','function writerV101ReadingProgressRegister','function writerV101RegisterEnhancements')+'\n({writerV101ReadingProgressRegister})',context);
 api.writerV101ReadingProgressRegister(plugin);plugin.writerV101ReadingProgressRefresh();
 assert.equal(scans,0,'idle disabled reading progress scans no panes');
});

test('calendar ignores unrelated vault events and uses the newest reload result',async()=>{
 let loads=0,timer=null;
 const handlers={};
 const app={vault:{on:(event,callback)=>{handlers[event]=callback;return {event};}}};
 const plugin={app,settings:{}};
 const context=vm.createContext({console,Date,Math,String,Number,Array,Map,Set,Object,Promise,RegExp,Error,
  ItemView:class{},Modal:class{},WRITER_V83_CAL_VIEW:'writer-calendar',writerV83DateOf:x=>x,
  setTimeout:callback=>{timer=callback;return 1;},clearTimeout:()=>{timer=null;}});
 const api=vm.runInContext(read('src/workspace/writing-calendar.js')+'\n({WriterV83CalendarView})',context);
 context.writerV83CalEvents=async()=>{loads++;return [];};
 const view=new api.WriterV83CalendarView({},plugin);
 view.app=app;view.render=()=>{};view.registerEvent=()=>{};
 await view.onOpen();
 assert.equal(loads,1);
 handlers.modify({path:'Notes/Chapter.md',extension:'md'});
 handlers.create({path:'Notes/New.md',extension:'md'});
 handlers.rename({path:'Notes/New.md',extension:'md'},'Notes/Old.md');
 assert.equal(loads,1,'unrelated events do not rescan event files');
 assert.equal(timer,null);
 handlers.modify({path:'Writing Calendar/2026-12-12-event.md',extension:'md'});
 assert.ok(timer,'event files schedule a reload');
 timer();await Promise.resolve();
 assert.equal(loads,2);
 handlers.rename({path:'Notes/New.md',extension:'md'},'Writing Calendar/Old.md');
 assert.ok(timer,'rename into the calendar folder schedules a reload');
 timer();await Promise.resolve();
 assert.equal(loads,3);
});

test('task workbench filters a precomputed search key on every query keystroke',()=>{
 const source=read('src/writing/task-workbench.js');
 assert.match(source,/searchable:\(entry\.text\+' '\+file\.path\)\.toLocaleLowerCase\(\)/);
 const renderStart=source.indexOf('const render=()=>');
 const renderEnd=source.indexOf('const refresh=async()=>');
 const render=source.slice(renderStart,renderEnd);
 assert.match(render,/row\.searchable\.includes\(term\)/);
 assert.doesNotMatch(render,/\(row\.entry\.text\+' '\+row\.file\.path\)\.toLocaleLowerCase\(\)/);
});

test('calendar labels reuse Intl.DateTimeFormat instances for identical options',()=>{
 let created=0;
 class FakeFormatter{
  constructor(locale,format){created++;this.locale=locale;this.options=format;}
  format(){return 'label';}
 }
 const context=vm.createContext({console,Date,String,JSON,Map,Intl:{DateTimeFormat:FakeFormatter},writerUi:(_pt,en)=>en});
 const source=read('src/workspace/calendar-studio.js');
 const start=source.indexOf('const WRITER_V9_CALENDAR_FORMATTERS');
 const end=source.indexOf('function writerV9CalendarWeek',start);
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV9CalendarLabel})',context);
 assert.equal(api.writerV9CalendarLabel('2026-12-12',{weekday:'short'}),'label');
 assert.equal(api.writerV9CalendarLabel('2026-12-13',{weekday:'short'}),'label');
 assert.equal(api.writerV9CalendarLabel('2026-12-13',{weekday:'short'}),'label');
 assert.equal(created,1,'one formatter per locale/options combination');
 api.writerV9CalendarLabel('2026-12-13',{day:'numeric',month:'short'});
 assert.equal(created,2,'different options create a second formatter');
});

test('reading estimates reuse the same source and configuration',()=>{
 let counts=0;
 const context=vm.createContext({console,String,Math,Array,RegExp,
  writerV6ReadingCount:()=>{counts++;return 120;}});
 const source=read('src/editor/reading.js');
 const slice=source.slice(source.indexOf('function writerV6ReadingCount'),source.indexOf('function writerV6TimestampTokens'));
 const api=vm.runInContext(slice+'\n({writerV6ReadingEstimateCached})',context);
 context.writerV6ReadingCount=()=>{counts++;return 120;};
 const first=api.writerV6ReadingEstimateCached('Chapter text',{wpm:230});
 assert.equal(JSON.stringify(first),JSON.stringify({words:120,seconds:31,minutes:1}));
 assert.equal(JSON.stringify(api.writerV6ReadingEstimateCached('Chapter text',{wpm:230})),JSON.stringify(first));
 assert.equal(counts,1,'unchanged source and options reuse the result');
 api.writerV6ReadingEstimateCached('Chapter text',{wpm:300});
 assert.equal(counts,2,'a changed WPM recomputes');
 api.writerV6ReadingEstimateCached('Other chapter text',{wpm:300});
 assert.equal(counts,3,'a changed source recomputes');
});
