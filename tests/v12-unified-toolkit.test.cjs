'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const text=fs.readFileSync(path.join(__dirname,'../src/core/unified-toolkit.js'),'utf8');
const tasks=fs.readFileSync(path.join(__dirname,'../src/writing/task-workbench.js'),'utf8');
class Folder{}
const context={writerUi:(pt,en)=>en,console,TFolder:Folder};
vm.runInNewContext(tasks+'\n'+text+'\nglobalThis.v12={writerV12Config,writerV12SafeName,writerV12CreateNote,writerV12Capture,writerV12NormalizeEmbeds,writerV12TaskLines,writerV12Commands,writerV12CompanionInstalled,writerV12Register,writerV12PaletteItems,WRITER_V12_COMPANIONS};',context,{filename:'unified-toolkit.js'});
const v=context.v12;

test('v12 bridges all eight requested projects without copying upstream engines',()=>{
 assert.equal(v.WRITER_V12_COMPANIONS.length,8);
 assert.ok(v.writerV12PaletteItems().length>=60,'Expected 60+ formatting actions');
 const ids=Array.from(v.WRITER_V12_COMPANIONS,x=>x.id);
 for(const expected of ['ahmed-toolkit','visual-kit','snailkit','dropit','syncthing-integration','syncthing-manager','obsidian-git','fit'])
  assert.ok(ids.includes(expected),expected);
});
test('settings normalize sync providers and scan limits',()=>{
 const plugin={settings:{v12Toolkit:{syncProvider:'unsupported',maxTaskFiles:20000}}};
 const cfg=v.writerV12Config(plugin);
 assert.equal(cfg.syncProvider,'none');
 assert.equal(cfg.maxTaskFiles,1000);
 assert.equal(cfg.enabled,true);
 assert.equal(plugin.settings.v12Toolkit,cfg);
});
test('image width normalization edits only selected wiki-image embeds',()=>{
 const source='![[assets/photo.png|120]] and ![[icons/pic.webp|alt text|320]]\n[[Other.md]] and ![[book.pdf]]';
 const {next,count}=v.writerV12NormalizeEmbeds(source,480);
 assert.equal(count,2);
 assert.match(next,/\!\[\[assets\/photo\.png\|480\]\]/);
 assert.match(next,/\!\[\[icons\/pic\.webp\|alt text\|480\]\]/);
 assert.match(next,/\[\[Other\.md\]\] and !\[\[book\.pdf\]\]/);
 assert.equal(v.writerV12NormalizeEmbeds(source,480).next,next);
});
test('task navigator parses checkboxes without modifying source',()=>{
 const input='# Sample\n- [ ] Write scene #writing\n* [x] Done\n- [X] Reviewed\n- other list\n';
 const tasks=v.writerV12TaskLines(input);
 assert.equal(tasks.length,3);
 assert.equal(tasks[0].done,false);
 assert.equal(tasks[1].done,true);
 assert.equal(tasks[2].text,'Reviewed');
 assert.equal(input.includes('- [ ] Write scene'),true);
 const modern='---\ntitle: Notes\n---\n- [ ] Real\n```\n- [ ] In code\n```\n1. [ ] Numbered\n<!-- - [ ] Comment -->\n';
 assert.equal(JSON.stringify(v.writerV12TaskLines(modern)),JSON.stringify([
  {done:false,text:'Real'},{done:false,text:'Numbered'}
 ]));
});
test('safe filenames cannot escape the inbox',()=>{
 assert.equal(v.writerV12SafeName('../../something<>:##'), '.. .. something');
 assert.equal(v.writerV12SafeName(''), 'Captured');
});
test('capture creates nested folders and increments a taken filename without overwriting it',async()=>{
 const files=new Map(),folders=[];
 let competingPath;
 const vault={getAbstractFileByPath:path=>files.get(path),
  createFolder:async path=>{folders.push(path);files.set(path,new Folder());},
  create:async(path,body)=>{
   if(!competingPath){competingPath=path;files.set(path,{body:'Existing'});throw Error('Already exists');}
   const file={path,body};files.set(path,file);return file;
  }};
 const file=await v.writerV12CreateNote({app:{vault}},'Work/Ideas','First draft','New draft',{open:false});
 assert.deepEqual(folders,['Work','Work/Ideas']);
 assert.match(file.path,/^Work\/Ideas\/.+ First draft 2\.md$/);
 assert.equal(files.get(competingPath).body,'Existing');
 assert.equal(file.body,'New draft');
 await assert.rejects(v.writerV12CreateNote({app:{vault}},competingPath,'Another','Text'),/occupies the destination/);
});
test('capture guards duplicate submissions and keeps the saved note when opening fails',async()=>{
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.value='';}
  createEl(tag){const child=new Element(tag);this.children.push(child);return child;}
  setText(){}
  addEventListener(event,listener){this.listeners[event]=listener;}
 }
 let modal,resolve,creates=0,opens=0;
 const notices=[];
 context.Modal=class{
  constructor(){modal=this;this.contentEl=new Element('content');this.titleEl=new Element('title');}
  open(){this.contentEl.isConnected=true;}
  close(){this.contentEl.isConnected=false;}
 };
 context.Notice=class{constructor(text){notices.push(text);}};
 const plugin={settings:{v12Toolkit:{brainstormFolder:'/'}},app:{
  vault:{getAbstractFileByPath:()=>null,create:(path,body)=>{
   creates++;return new Promise(done=>{resolve=()=>done({path,body});});
  }},
  workspace:{getLeaf:()=>({openFile:()=>{opens++;throw Error('Workspace unavailable');}})}
 }};
 v.writerV12Capture(plugin,true);
 const form=modal.contentEl.children[0],body=form.children[1].children[0];
 body.value='Explore the world';
 form.listeners.keydown({key:'Enter',ctrlKey:true,preventDefault(){},stopPropagation(){}});
 form.listeners.submit({preventDefault(){}});
 assert.equal(creates,1);
 assert.equal(body.disabled,true);
 resolve();
 await new Promise(done=>setImmediate(done));
 assert.equal(modal.contentEl.isConnected,false);
 assert.equal(opens,1);
 assert.match(notices[0],/^Created note: .+ Brainstorm\.md$/);
 assert.match(notices[1],/created but could not be opened/);
 plugin.settings.v12Toolkit.openCapturedNote=false;
 v.writerV12Capture(plugin,true);
 const nextForm=modal.contentEl.children[0];
 nextForm.children[1].children[0].value='Another idea';
 nextForm.listeners.submit({preventDefault(){}});
 resolve();
 await new Promise(done=>setImmediate(done));
 assert.equal(creates,2);
 assert.equal(opens,1);
});
test('command discovery is scoped to the installed companion',()=>{
 const plugin={app:{plugins:{plugins:{fit:{}}},commands:{listCommands:()=>[
  {id:'fit:sync',name:'Sync'}, {id:'obsidian-git:push',name:'Push'},
  {id:'fit-pull',name:'Pull'}, {id:'my-fit:fake',name:'Other'}
 ]}}};
 assert.equal(v.writerV12CompanionInstalled(plugin,'fit'),true);
 assert.equal(v.writerV12CompanionInstalled(plugin,'obsidian-git'),false);
 assert.equal(v.writerV12Commands(plugin,'fit').length,2);
 assert.equal(v.writerV12Commands(plugin,'obsidian-git').length,1);
});
test('registration never starts a sync transport or accesses the network',()=>{
 const registered=[],events=[];
 const plugin={
  settings:{},app:{plugins:{plugins:{}},workspace:{onLayoutReady:()=>{},on:event=>({event})}},
  addCommand:c=>registered.push(c.id),
  registerMarkdownPostProcessor:()=>{},
  registerEvent:x=>events.push(x),
  register:()=>{}
 };
 v.writerV12Register(plugin);
 assert.ok(registered.includes('v12-sync-center'));
 assert.ok(registered.includes('v12-format-palette'));
 assert.ok(registered.includes('v12-capture'));
 assert.ok(registered.includes('v12-tasks'));
 assert.ok(!registered.includes('v12-integrations'));
 assert.equal(registered.length,9);
 assert.deepEqual(events.map(ref=>ref.event).sort(),['file-menu','layout-change']);
 assert.equal(plugin.settings.v12Toolkit.syncProvider,'none');
});
