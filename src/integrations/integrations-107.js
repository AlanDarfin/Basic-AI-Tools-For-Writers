'use strict';
/* v10.7.1: Optional integrations must never block core activation.
 * Register one optional module per idle turn after the workspace is ready. */
function writerV107Register(plugin){
 if(plugin._writerV107Registered)return;
 if(plugin.settings?.v107AdvancedEnabled===false){
  console.info('[Basic AI] 10.7 advanced integrations disabled (compatibility mode)');
  return;
 }
 const steps=[
  ['databases',typeof writerV107DbRegister==='function'?writerV107DbRegister:null],
  ['zotero',typeof writerV107ZoteroRegister==='function'?writerV107ZoteroRegister:null],
  ['study',typeof writerV107StudyRegister==='function'?writerV107StudyRegister:null],
  ['calendar',typeof writerV107CalendarRegister==='function'?writerV107CalendarRegister:null],
  ['story-graph',typeof writerV107GraphRegister==='function'?writerV107GraphRegister:null],
  ['editor',typeof writerV107EditorRegister==='function'?writerV107EditorRegister:null],
  ['speech',typeof writerV107SpeechRegister==='function'?writerV107SpeechRegister:null],
  ['media',typeof writerV107MediaRegister==='function'?writerV107MediaRegister:null]
 ];
 let index=0,handle=null;
 const session=plugin._writerV107StartupQueued;
 const current=()=>plugin._writerV107StartupQueued===session&&session?.cancelled!==true;
 const cancelPending=()=>{
  const pending=handle;
  if(pending===null)return;
  handle=null;
  if(pending.kind==='idle'&&typeof cancelIdleCallback==='function')cancelIdleCallback(pending.id);
  if(pending.kind==='timer'&&typeof clearTimeout==='function')clearTimeout(pending.id);
 };
 const runStep=()=>{
  if(!current()||index>=steps.length)return;
  const [name,register]=steps[index++];
  if(!register)console.warn('[Basic AI] Optional 10.7 module missing:',name);
  else try{register(plugin);}
  catch(error){
   console.error('[Basic AI] Optional 10.7 module failed:',name,error);
   if(!plugin._writerV107Failures)plugin._writerV107Failures=[];
   plugin._writerV107Failures.push(name);
  }
  scheduleNext();
 };
 const scheduleNext=()=>{
  if(!current()||handle!==null)return;
  if(index>=steps.length){plugin._writerV107Registered=true;return;}
  const pending={kind:null,id:null};
  handle=pending;
  const run=()=>{
   if(handle===pending)handle=null;
   if(!current())return;
   runStep();
  };
  if(typeof requestIdleCallback==='function'){
   try{
    pending.kind='idle';
    pending.id=requestIdleCallback(run,{timeout:1200});
    return;
   }catch(error){console.warn('[Basic AI] Idle scheduling unavailable; using timer fallback.',error);}
  }
  if(typeof setTimeout==='function'){
   try{
    pending.kind='timer';
    pending.id=setTimeout(run,0);
    return;
   }catch(error){console.warn('[Basic AI] Timer scheduling unavailable; registering synchronously.',error);}
  }
  if(handle===pending)handle=null;
  runStep();
 };
 plugin._writerV107CancelPending=cancelPending;
 scheduleNext();
}
function writerV107RegisterAfterStartup(plugin){
 if(plugin._writerV107StartupQueued||plugin._writerV107Registered)return;
 const session={cancelled:false,started:false};
 plugin._writerV107StartupQueued=session;
 const cancelPending=plugin._writerV107CancelPending;
 plugin.register?.(()=>{
  session.cancelled=true;
  cancelPending?.();
  if(plugin._writerV107StartupQueued===session)delete plugin._writerV107StartupQueued;
  if(plugin._writerV107CancelPending===cancelPending)delete plugin._writerV107CancelPending;
 });
 const schedule=()=>{
  if(plugin._writerV107StartupQueued!==session||session.cancelled||session.started)return;
  session.started=true;
  try{writerV107Register(plugin);}
  catch(error){console.error('[Basic AI] 10.7 startup was isolated:',error);}
 };
 // Core registrations and layout restoration finish before optional integrations.
 try{
  const ready=plugin.app?.workspace?.onLayoutReady;
  if(typeof ready==='function')ready.call(plugin.app.workspace,schedule);
  else schedule();
 }catch(error){
  console.warn('[Basic AI] Deferred registration unavailable:',error);
  schedule();
 }
}
function writerV107CompatibilitySettings(plugin,panel){
 new Setting(panel).setName(writerUi('Carregar recursos avançados','Load advanced features'))
  .setDesc(writerUi('Desative para iniciar apenas com as funções estáveis anteriores. Reinicie o Obsidian para aplicar. As configurações das funções não são apagadas.','Turn off to start only the previous stable features. Restart Obsidian to apply. Existing settings are preserved.'))
  .addToggle(toggle=>toggle.setValue(plugin.settings?.v107AdvancedEnabled!==false).onChange(async value=>{
   plugin.settings.v107AdvancedEnabled=value;
   await plugin.saveSettings();
   new Notice(writerUi('Reinicie o Obsidian para aplicar a mudança.','Restart Obsidian to apply this change.'));
  }));
}
function writerV107Settings(plugin,panel){
 writerV107CompatibilitySettings(plugin,panel);
 for(const [name,render] of [
  ['databases',typeof writerV107DbSettings==='function'?writerV107DbSettings:null],
  ['zotero',typeof writerV107ZoteroSettings==='function'?writerV107ZoteroSettings:null],
  ['study',typeof writerV107StudySettings==='function'?writerV107StudySettings:null],
  ['calendar',typeof writerV107CalendarSettings==='function'?writerV107CalendarSettings:null],
  ['story-graph',typeof writerV107GraphSettings==='function'?writerV107GraphSettings:null],
  ['editor',typeof writerV107EditorSettings==='function'?writerV107EditorSettings:null],
  ['speech',typeof writerV107SpeechSettings==='function'?writerV107SpeechSettings:null],
  ['media',typeof writerV107MediaSettings==='function'?writerV107MediaSettings:null]
 ]){
  if(!render)continue;
  try{render(plugin,panel);}
  catch(error){console.error('[Basic AI] Optional 10.7 settings isolated:',name,error);}
 }
}
