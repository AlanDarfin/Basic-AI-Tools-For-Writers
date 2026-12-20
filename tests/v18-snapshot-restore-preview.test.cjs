'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=path=>fs.readFileSync(path,'utf8');

class TFile{constructor(path){this.path=path;this.extension='md';this.basename=path.split('/').pop();}}
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.className='';this.textContent='';this.handlers={};this.classList={add(){},toggle(){}};}
 createEl(tag,opts={}){const child=new Element(tag);child.className=opts.cls||'';child.textContent=opts.text||'';this.children.push(child);return child;}
 createDiv(opts={}){return this.createEl('div',opts);}
 setText(value){this.textContent=value;}
 addClass(){}
 setAttribute(){}
 addEventListener(name,fn){this.handlers[name]=fn;}
 querySelectorAll(){return [];}
 empty(){this.children=[];}
}
class Setting{
 constructor(){Setting.last=this;}
 setClass(){return this;}
 setName(){return this;}
 setDesc(){return this;}
 addToggle(setup){const toggle={setValue(){return this;},onChange(fn){this.change=fn;return this;}};setup(toggle);return this;}
 addButton(setup){const button={setButtonText(){return this;},setCta(){return this;},setWarning(){return this;},onClick(fn){this.click=fn;return this;}};setup(button);return this;}
}
function harness(snapshotBeforeRestore){
 const notices=[],modals=[];
 const sandbox={console,TFile,Notice:class{constructor(message){notices.push(message);}},
  Modal:class{constructor(){this.contentEl=new Element('div');modals.push(this);}
   setTitle(title){this.title=title;}open(){this.onOpen?.();}close(){this.onClose?.();}},
  Setting,writerUi:(_pt,en)=>en,writerCurrentText:async(plugin,file)=>plugin.notes.get(file.path)};
 const src=read('src/persistence/snapshots.js');
 const {WriterSnapshots}=vm.runInNewContext(src+'\n({WriterSnapshots})',sandbox);
 const files=new Map(),folders=new Set(),notes=new Map();
 const adapter={exists:async path=>files.has(path)||folders.has(path),
  mkdir:async path=>folders.add(path),read:async path=>files.get(path),
  write:async(path,value)=>{files.set(path,value);},remove:async path=>files.delete(path)};
 const plugin={notes,saveSettings:async()=>{},app:{vault:{adapter}},settings:{snapshots:{enabled:true,store:'.history',identityMap:{},snapshotBeforeRestore,attachments:false}}};
 const snapshots=new WriterSnapshots(plugin);
 return {snapshots,modals,notices,plugin};
}
const settle=async()=>{for(let i=0;i<10;i++)await new Promise(resolve=>setImmediate(resolve));};
const collectText=element=>[element.textContent,...element.children.flatMap(collectText)].join('\n');

async function openRestoreConfirmation(config){
 const h=harness(config),file=new TFile('Book/Chapter.md');
 h.plugin.notes.set(file.path,'current draft');
 await h.snapshots.create(file,'Saved draft',{content:'Texto salvo importante.'});
 await h.snapshots.showHistory(file);
 await settle();
 const history=h.modals[0];
 const list=history.contentEl.children.find(child=>child.className==='writer-history-list');
 const card=list.children.find(child=>child.className==='writer-history-entry');
 const button=card.children.flatMap(child=>child.children).find(child=>child.textContent==='Restore');
 await button.handlers.click();
 return h.modals.at(-1);
}

test('restore confirmation previews the saved version and states that a backup will be made',async()=>{
 const confirm=await openRestoreConfirmation(true);
 const text=collectText(confirm.contentEl);
 assert.match(text,/Saved version preview: Texto salvo importante\./);
 assert.match(text,/saved automatically before restoring/);
});

test('restore confirmation warns when no automatic backup is configured',async()=>{
 const confirm=await openRestoreConfirmation(false);
 const text=collectText(confirm.contentEl);
 assert.match(text,/No automatic backup will be created before restoring/);
 assert.doesNotMatch(text,/saved automatically before restoring/);
});
