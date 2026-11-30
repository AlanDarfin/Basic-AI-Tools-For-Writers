'use strict';
/* Session drafts stay in the view until the writer explicitly saves a copy. */
const WRITER_V92_SESSION_VIEW='writer-session-draft';
function writerV92SessionMerge(settings){
 const old=settings.v92Session&&typeof settings.v92Session==='object'&&!Array.isArray(settings.v92Session)?settings.v92Session:{};
 const cfg=settings.v92Session={enabled:true,saveFolder:'Session Notes',openAfterSave:true,...old};
 cfg.enabled=cfg.enabled!==false;
 cfg.openAfterSave=cfg.openAfterSave!==false;
 cfg.saveFolder=typeof cfg.saveFolder==='string'?cfg.saveFolder.slice(0,180):'Session Notes';
 return cfg;
}
function writerV92SessionOn(plugin){
 return plugin.settings.v92Session.enabled&&writerModuleOn(plugin,'sessionNotes');
}
async function writerV92OpenSession(plugin){
 if(!writerV92SessionOn(plugin))return;
 try{
  const leaf=plugin.app.workspace.getLeaf('tab');
  await leaf.setViewState({type:WRITER_V92_SESSION_VIEW,active:true});
  await plugin.app.workspace.revealLeaf?.(leaf);
 }catch(error){
  new Notice(writerUi('Não foi possível abrir o rascunho. ','Could not open the draft. ')+String(error?.message||error));
 }
}
async function writerV92SaveDraft(vault,folder,text){
 const date=new Date().toISOString().replace(/[:.]/g,'-');
 const parts=folder.trim().replace(/\\/g,'/').split('/').filter(Boolean);
 if(parts.some(part=>part==='.'||part==='..'||/[:*?"<>|\x00-\x1f]/.test(part)))
  throw Error(writerUi('Escolha uma pasta válida no cofre.','Choose a valid vault folder.'));
 let parent='';
 for(const part of parts){
  parent=parent?parent+'/'+part:part;
  const existing=vault.getAbstractFileByPath(parent);
  if(existing instanceof TFolder)continue;
  if(existing)throw Error(writerUi('Um arquivo ocupa o caminho da pasta.','A file already occupies the folder path.')+' '+parent);
  try{await vault.createFolder(parent);}
  catch(error){if(!(vault.getAbstractFileByPath(parent) instanceof TFolder))throw error;}
 }
 const base=(parent?parent+'/':'')+'Session-'+date;
 for(let number=1;number<=1000;number++){
  const path=base+(number===1?'':'-'+number)+'.md';
  if(vault.getAbstractFileByPath(path))continue;
  try{return await vault.create(path,text);}
  catch(error){if(!vault.getAbstractFileByPath(path))throw error;}
 }
 throw Error(writerUi('Não foi possível encontrar um nome de nota livre.','Could not find an available note name.'));
}
class WriterV92SessionView extends ItemView{
 constructor(leaf,plugin){
  super(leaf);
  this.plugin=plugin;
  this.draft='';
  this.savedDraft=null;
  this.busy=false;
  this.discardConfirmed=false;
  this.status='';
  this.refreshDraft=null;
  this.registerEvent(this.app.vault.on('delete',file=>{
   if(this.savedDraft?.file!==file)return;
   this.savedDraft=null;
   if(!this.busy)this.status='';
   this.refreshDraft?.();
  }));
 }
 getViewType(){return WRITER_V92_SESSION_VIEW;}
 getDisplayText(){return writerUi('Rascunho da sessão','Session draft');}
 getIcon(){return 'notebook-pen';}
 getSavedFile(){
  const file=this.savedDraft?.file;
  return file&&this.app.vault.getAbstractFileByPath(file.path)===file?file:null;
 }
 async openSavedFile(file){
  try{
   const workspace=this.app.workspace;
   const existing=workspace.getLeavesOfType('markdown').find(leaf=>leaf.view?.file===file);
   if(existing)await workspace.revealLeaf(existing);
   else await workspace.getLeaf('tab').openFile(file,{active:true});
   return true;
  }catch(error){
   this.status=writerUi('Rascunho salvo. Não foi possível abrir a nota. ','Draft saved. Could not open the note. ')+String(error?.message||error);
   return false;
  }
 }
 async saveDraft(){
  const draft=this.draft,refresh=this.refreshDraft;
  if(!refresh||this.busy||!draft.trim()||this.getSavedFile()&&this.savedDraft.text===draft)return;
  const {saveFolder,openAfterSave}=this.plugin.settings.v92Session;
  this.busy=true;
  this.discardConfirmed=false;
  this.status=writerUi('Salvando nota…','Saving note…');
  refresh();
  try{
   const file=await writerV92SaveDraft(this.app.vault,saveFolder,draft);
   this.savedDraft={file,text:draft};
   const unchanged=this.draft===draft;
   this.status=unchanged?writerUi('Rascunho salvo.','Draft saved.'):
    writerUi('Versão anterior salva. As alterações mais recentes continuam no rascunho.','Previous version saved. Your latest edits are still in the draft.');
   const active=this.app.workspace.activeLeaf;
   if(unchanged&&openAfterSave&&this.refreshDraft===refresh&&(!active||active===this.leaf)){
    new Notice(writerUi('Rascunho salvo: ','Draft saved: ')+file.path);
    await this.openSavedFile(file);
   }
  }catch(error){
   this.status=writerUi('Não foi possível salvar o rascunho. ','Could not save the draft. ')+String(error?.message||error);
  }finally{
   this.busy=false;
   this.refreshDraft?.();
  }
 }
 async onOpen(){
  const host=this.contentEl;host.empty();host.addClass('writer-v92-session');
  host.createEl('h3',{text:writerUi('Rascunho temporário','Temporary draft')});
  host.createEl('p',{cls:'dictionary-muted',text:writerUi(
   'O texto fica nesta aba até você fechá-la. Salve uma cópia para manter o texto no cofre.',
   'Your text stays in this tab until you close it. Save a copy to keep it in the vault.'
  )});
  const editor=host.createEl('textarea',{attr:{'aria-label':writerUi('Rascunho','Draft'),placeholder:writerUi('Escreva suas ideias…','Write your ideas…')}});
  editor.value=this.draft;
  const status=host.createEl('p',{cls:'dictionary-muted writer-v92-session-status',attr:{role:'status'}});
  const actions=host.createDiv({cls:'writer-v92-session-actions'}),button={type:'button'};
  const save=actions.createEl('button',{text:writerUi('Salvar como nota','Save as note'),cls:'mod-cta',attr:{...button,
   title:writerUi('Salvar como nota (Ctrl/⌘+Enter)','Save as note (Ctrl/⌘+Enter)'),'aria-keyshortcuts':'Control+Enter Meta+Enter'}});
  const open=actions.createEl('button',{text:writerUi('Abrir nota salva','Open saved note'),attr:button});
  const clear=actions.createEl('button',{attr:button});
  const cancel=actions.createEl('button',{text:writerUi('Cancelar descarte','Cancel discard'),attr:button});
  const refresh=this.refreshDraft=()=>{
   const saved=this.getSavedFile(),hasText=Boolean(this.draft.trim()),unchanged=saved&&this.savedDraft.text===this.draft;
   save.disabled=this.busy||!hasText||Boolean(unchanged);
   open.disabled=this.busy||!saved;
   clear.disabled=this.busy||!this.draft;
   clear.setText(this.discardConfirmed?writerUi('Confirmar descarte','Confirm discard'):writerUi('Descartar rascunho','Discard draft'));
   cancel.hidden=!this.discardConfirmed;
   const message=this.discardConfirmed?writerUi('Descartar o texto desta aba?','Discard the text in this tab?'):
    this.status||(unchanged?writerUi('Rascunho salvo.','Draft saved.'):hasText?writerUi('Alterações sem salvar.','Unsaved changes.'):'');
   if(status.textContent!==message)status.setText(message);
  };
  editor.addEventListener('input',()=>{
   this.draft=editor.value;
   this.discardConfirmed=false;
   if(!this.busy)this.status='';
   refresh();
  });
  editor.addEventListener('keydown',event=>{
   if(event.key!=='Enter'||!(event.ctrlKey||event.metaKey)||event.altKey||event.shiftKey||event.isComposing||event.keyCode===229||event.repeat||save.disabled)return;
   event.preventDefault();event.stopPropagation();
   void this.saveDraft();
  });
  save.addEventListener('click',()=>this.saveDraft());
  open.addEventListener('click',async()=>{
   if(this.busy)return;
   const file=this.getSavedFile();
   if(!file){this.status='';refresh();return;}
   this.busy=true;
   this.discardConfirmed=false;
   this.status=writerUi('Abrindo nota salva…','Opening saved note…');
   refresh();
   if(await this.openSavedFile(file))this.status='';
   this.busy=false;
   this.refreshDraft?.();
  });
  clear.addEventListener('click',()=>{
   if(this.busy||!this.draft)return;
   if(!this.discardConfirmed){
    this.discardConfirmed=true;
    refresh();
    return;
   }
   this.draft='';editor.value='';this.discardConfirmed=false;
   this.status=this.getSavedFile()?writerUi('Rascunho descartado. A nota salva continua disponível.','Draft discarded. The saved note is still available.'):
    writerUi('Rascunho descartado.','Draft discarded.');
   refresh();editor.focus();
  });
  cancel.addEventListener('click',()=>{
   this.discardConfirmed=false;
   refresh();clear.focus();
  });
  refresh();
 }
 async onClose(){this.refreshDraft=null;this.contentEl.empty();}
}
function writerV92SessionRegister(plugin){
 plugin.registerView?.(WRITER_V92_SESSION_VIEW,leaf=>new WriterV92SessionView(leaf,plugin));
 plugin.addCommand?.({id:'v92-new-session-draft',name:writerUi('Sessão: criar rascunho temporário','Session: new temporary draft'),checkCallback:checking=>{
  if(!writerV92SessionOn(plugin))return false;
  if(!checking)void writerV92OpenSession(plugin);
  return true;
 }});
}
function writerV92SessionSettings(plugin,panel){
 const cfg=plugin.settings.v92Session;
 panel.createEl('h3',{text:writerUi('Rascunhos de sessão','Session drafts')});
 panel.createEl('p',{cls:'dictionary-muted',text:writerUi(
  'Cada aba guarda um rascunho até ser fechada. Salve uma cópia com o botão ou com Ctrl/⌘+Enter no editor.',
  'Each tab holds a draft until it closes. Save a copy with the button or Ctrl/⌘+Enter in the editor.'
 )});
 let create;
 new Setting(panel).setName(writerUi('Ativar rascunhos temporários','Enable temporary drafts')).addToggle(t=>
  t.setValue(cfg.enabled).onChange(async v=>{cfg.enabled=v;create?.setDisabled(!writerV92SessionOn(plugin));await plugin.saveSettings();}));
 new Setting(panel).setName(writerUi('Pasta para salvar rascunhos','Folder for saved drafts'))
  .setDesc(writerUi('Aceita subpastas. Deixe em branco para salvar na raiz do cofre.','Supports nested folders. Leave blank to save at the vault root.'))
  .addText(t=>
  t.setValue(cfg.saveFolder).onChange(async v=>{cfg.saveFolder=v.slice(0,180);await plugin.saveSettings();}));
 new Setting(panel).setName(writerUi('Abrir nota após salvar um rascunho','Open the note after saving a draft'))
  .addToggle(t=>t.setValue(cfg.openAfterSave).onChange(async v=>{cfg.openAfterSave=v;await plugin.saveSettings();}));
 new Setting(panel).setName(writerUi('Criar rascunho','Create draft')).addButton(button=>{
  create=button;
  button.setButtonText(writerUi('Nova sessão','New session')).setDisabled(!writerV92SessionOn(plugin))
   .onClick(()=>writerV92OpenSession(plugin));
 });
}
