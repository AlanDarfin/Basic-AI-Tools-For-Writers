'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {writerV136BindProjectTabs:bind}=vm.runInNewContext(
 fs.readFileSync('src/core/ui-foundation.js','utf8')+'\n({writerV136BindProjectTabs})');
const {writerV136MarkSettingsHost:markHost}=vm.runInNewContext(
 fs.readFileSync('src/core/ui-foundation.js','utf8')+'\n({writerV136MarkSettingsHost})');
test('compact native settings scope follows Basic and clears when its page is hidden or moved',()=>{
 const host=()=>{const classes=new Set();return {classes,classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)}};};
 const one=host(),two=host();let current=one;
 const tab={containerEl:{closest:()=>current}};
 markHost(tab,true);assert.equal(one.classes.has('writer-v136-settings-host'),true);
 current=two;markHost(tab,true);assert.equal(one.classes.size,0);assert.equal(two.classes.size,1);
 markHost(tab,false);assert.equal(two.classes.size,0);
 current=null;markHost(tab,true);assert.equal(tab.writerV136SettingsHost,null);
});

function tabs(direction='ltr'){
 const handlers={},actions=[];
 const buttons=Array.from({length:5},(_,index)=>({
  index,disabled:index===1,hidden:index===2,focus(){actions.push(['focus',index]);},click(){actions.push(['click',index]);},
  scrollIntoView(options){actions.push(['scroll',index,options.inline]);}
 }));
 const strip={dataset:{},ownerDocument:{defaultView:{getComputedStyle:()=>({direction})}},
  addEventListener(name,callback){assert.equal(handlers[name],undefined);handlers[name]=callback;},
  querySelectorAll(selector){assert.equal(selector,'button[role="tab"]:not(:disabled):not([hidden])');return buttons.filter(button=>!button.disabled&&!button.hidden);}};
 bind(strip);bind(strip);
 const press=(key,index=0,modifiers={})=>{
  let prevented=false;
  handlers.keydown({key,target:{closest:()=>buttons[index]},preventDefault(){prevented=true;},...modifiers});
  return prevented;
 };
 return {strip,buttons,actions,press};
}
test('sidebar keyboard navigation skips hidden and disabled tabs and reveals the activated tab',()=>{
 const h=tabs();assert.equal(h.press('ArrowRight'),true);
 assert.deepEqual(h.actions,[['focus',3],['click',3],['scroll',3,'nearest']]);
 h.actions.length=0;h.press('ArrowLeft');assert.deepEqual(h.actions[1],['click',4]);
 h.actions.length=0;h.press('Home',3);assert.deepEqual(h.actions[1],['click',0]);
 h.actions.length=0;h.press('End');assert.deepEqual(h.actions[1],['click',4]);
});
test('project tabs respect right-to-left order and leave modified or unrelated keys alone',()=>{
 const h=tabs('rtl');h.press('ArrowRight');assert.deepEqual(h.actions[1],['click',4]);
 for(const modifier of [{ctrlKey:true},{altKey:true},{metaKey:true},{shiftKey:true},{isComposing:true},{keyCode:229}])assert.equal(h.press('ArrowLeft',0,modifier),false);
 assert.equal(h.press('Enter'),false);assert.equal(h.press('ArrowDown'),false);
 const before=h.actions.length;assert.equal(h.press('End',99),false);assert.equal(h.actions.length,before);
});

class Element{
 constructor(tag,options={}){
  this.tag=tag;this.cls=options.cls||'';this.attributes={...options.attr};this.children=[];this.events={};this.isConnected=true;
  this.classList={toggle:()=>{}};
 }
 createEl(tag,options){const element=new Element(tag,options);this.children.push(element);return element;}
 createDiv(options){return this.createEl('div',options);}
 empty(){this.children=[];}
 setAttribute(name,value){this.attributes[name]=value;}
 addEventListener(name,callback){this.events[name]=callback;}
 toggleClass(){}
}
function sound(station='lofi',count=0){
 const {WriterV91SoundPlayer}=vm.runInNewContext(fs.readFileSync('src/integrations/soundscapes.js','utf8')+'\n({WriterV91SoundPlayer})',{
  writerUi:(_pt,en)=>en,require:()=>({setIcon:(element,icon)=>{element.icon=icon;}}),console
 });
 const files=Array.from({length:count},(_,index)=>({path:'Music/'+index+'.mp3',basename:'Track '+index,extension:'mp3'}));
 const plugin={settings:{v91Sound:{enabled:true,station,volume:35,musicFolder:'Music',customPlaylists:station==='custom:mix'?
  [{id:'mix',name:'Mix',tracks:[{id:'aaaaaaaaaaa',name:'One'},{id:'bbbbbbbbbbb',name:'Two'}]}]:[]}},
  app:{vault:{getFiles:()=>files}},saveSettings:async()=>{}};
 const player=new WriterV91SoundPlayer(plugin);player.status=new Element('div');player.renderStatus();
 const control=cls=>player.status.children.find(element=>element.cls===cls);
 return {plugin,player,play:control('writer-v136-sound-play'),next:control('writer-v136-sound-next'),mini:control('writer-v136-sound-mini')};
}
test('single-track radio status hides unavailable actions while retaining named playback',()=>{
 const h=sound();assert.equal(h.next.icon,'skip-forward');assert.equal(h.next.hidden,true);assert.equal(h.mini.hidden,true);
 assert.equal(h.play.attributes['aria-label'],'Start radio');assert.equal(h.play.title,'Start radio');
 h.player.guest={isConnected:true};h.player.webUrl='existing guest';h.player.emit();
 assert.equal(h.mini.hidden,false);assert.equal(h.mini.disabled,false);assert.equal(h.play.attributes['aria-label'],'Stop radio');
});
test('local music and custom radio playlists retain their visible next-track action',()=>{
 for(const h of [sound('my-music',2),sound('custom:mix')]){
  assert.equal(h.next.hidden,false);assert.equal(h.next.disabled,false);assert.equal(h.next.icon,'skip-forward');
  let advances=0;h.player.next=()=>{advances++;};h.next.events.click();assert.equal(advances,1);
  h.plugin.settings.v91Sound.enabled=false;h.player.emit();assert.equal(h.play.disabled,true);assert.equal(h.next.disabled,true);
 }
 const one=sound('my-music',1);assert.equal(one.next.hidden,true);assert.equal(one.mini.hidden,true);
});
