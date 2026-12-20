'use strict';
/* Independent bridge to the installed plugin. No LanguageTool source is bundled. */
const WRITER_LT_ACTIONS=[
 {id:'check',pt:'Verificar nota ou seleção',en:'Check note or selection',command:'languagetool:check',requiresEditor:true,effect:'network',module:'review'},
 {id:'clear',pt:'Limpar sugestões',en:'Clear suggestions',command:'languagetool:clear',requiresEditor:true,effect:'inspect',module:'review'},
 {id:'next',pt:'Próxima sugestão',en:'Next suggestion',command:'languagetool:next',requiresEditor:true,effect:'inspect',module:'review'},
 {id:'toggle-auto-check',pt:'Alternar verificação automática',en:'Toggle automatic checking',command:'languagetool:toggle-auto-check',effect:'setting',module:'review'}
];
const WRITER_COMPANION_GRAMMAR=[{
 id:'languagetool',name:'LanguageTool',repository:'https://github.com/wrenger/obsidian-languagetool',
 revision:'0d663b6c713ee88eeee35cc128a23c0277c72a69',version:'1.6.0',minAppVersion:'1.13.6',
 license:'AGPL-3.0',mobile:true,settingsTabId:'languagetool',settingsKey:'options',actions:WRITER_LT_ACTIONS
},{
 id:'language-tool',name:'Language Tool Advanced',repository:'https://github.com/DuckTapeKiller/language-tool-advanced',
 version:'1.0.3',minAppVersion:'1.13.6',license:'MIT',mobile:false,settingsTabId:'language-tool',settingsKey:'options',
 actions:[
  {id:'check',pt:'Verificar nota ou seleção',en:'Check note or selection',command:'language-tool:check',requiresEditor:true,effect:'network',module:'review'},
  {id:'clear',pt:'Limpar sugestões',en:'Clear suggestions',command:'language-tool:clear',requiresEditor:true,effect:'inspect',module:'review'},
  {id:'next',pt:'Próxima sugestão',en:'Next suggestion',command:'language-tool:next',requiresEditor:true,effect:'inspect',module:'review'},
  {id:'toggle-auto-check',pt:'Alternar verificação automática',en:'Toggle automatic checking',command:'language-tool:toggle-auto-check',effect:'setting',module:'review'}
 ]
},{
 id:'obsidian-languagetool-plugin',name:'LanguageTool Integration',repository:'https://github.com/Clemens-E/obsidian-languagetool-plugin',
 version:'0.5.0',minAppVersion:'1.8.10',license:'MIT',mobile:true,settingsTabId:'obsidian-languagetool-plugin',settingsKey:'',
 actions:[
  {id:'check',pt:'Verificar nota ou seleção',en:'Check note or selection',command:'obsidian-languagetool-plugin:ltcheck-text',requiresEditor:true,effect:'network',module:'review'},
  {id:'clear',pt:'Limpar sugestões',en:'Clear suggestions',command:'obsidian-languagetool-plugin:ltclear',requiresEditor:true,effect:'inspect',module:'review'},
  {id:'next',pt:'Próxima sugestão',en:'Next suggestion',command:'obsidian-languagetool-plugin:ltjump-to-next-suggestion',requiresEditor:true,effect:'inspect',module:'review'},
  {id:'toggle-auto-check',pt:'Alternar verificação automática',en:'Toggle automatic checking',command:'obsidian-languagetool-plugin:ltautocheck-text',effect:'setting',module:'review'}
 ]
}];
function writerLanguageToolDescriptor(id){return WRITER_COMPANION_GRAMMAR.find(item=>item.id===id)||WRITER_COMPANION_GRAMMAR[0];}
function writerLanguageToolPlugin(plugin,id){return plugin.app?.plugins?.plugins?.[id]||null;}
function writerLanguageToolPreferredId(plugin){
 const chosen=String(plugin.settings?.reviewExternalTool||'');
 if(chosen&&writerLanguageToolDescriptor(chosen).id===chosen&&writerLanguageToolPlugin(plugin,chosen))return chosen;
 return WRITER_COMPANION_GRAMMAR.find(item=>writerLanguageToolPlugin(plugin,item.id))?.id||'languagetool';
}
function writerLanguageToolActive(plugin){const id=writerLanguageToolPreferredId(plugin);return {id,descriptor:writerLanguageToolDescriptor(id),instance:writerLanguageToolPlugin(plugin,id)};}
function writerLanguageToolOptions(descriptor,instance){return descriptor?.settingsKey==='options'?instance?.settings?.options:instance?.settings;}
function writerLanguageToolCanConfigure(descriptor,instance){
 if(!writerLanguageToolOptions(descriptor,instance))return false;
 return typeof instance?.settings?.update==='function'||descriptor?.settingsKey!== 'options'&&typeof instance?.saveSettings==='function';
}
async function writerLanguageToolSave(descriptor,instance,patch){
 if(typeof instance?.settings?.update==='function')return instance.settings.update(patch);
 if(descriptor?.settingsKey!== 'options'&&typeof instance?.saveSettings==='function'){Object.assign(instance.settings,patch);return instance.saveSettings();}
 throw Error('External settings unavailable');
}
function writerLanguageToolInstalled(plugin){return writerLanguageToolPlugin(plugin,'languagetool');}
function writerLanguageToolEnabled(plugin){
 if(!writerModuleOn(plugin,'review'))return false;
 const id=writerLanguageToolPreferredId(plugin);
 if(typeof writerCompanionEnabled==='function')return writerCompanionEnabled(plugin,id);
 return plugin.settings?.v12Toolkit?.enabled!==false&&plugin.settings?.v12Toolkit?.integrations!==false&&
  plugin.settings?.companionCompatibility?.enabledById?.[id]!==false&&!!writerLanguageToolPlugin(plugin,id);
}
function writerLanguageToolState(plugin){
 const {id,descriptor,instance}=writerLanguageToolActive(plugin),enabled=!!instance&&writerLanguageToolEnabled(plugin);
 const options=writerLanguageToolOptions(descriptor,instance),commands=plugin.app?.commands?.commands||{};
 return {id,name:descriptor.name,descriptor,instance,installed:!!instance,enabled,
  canCheck:enabled&&typeof instance?.runDetection==='function',
  canConfigure:enabled&&writerLanguageToolCanConfigure(descriptor,instance),
  automatic:typeof options?.shouldAutoCheck==='boolean'?options.shouldAutoCheck:null,
  language:typeof options?.staticLanguage==='string'?options.staticLanguage:null,
  version:String(instance?.manifest?.version||descriptor.version||''),
  commands:Object.fromEntries(descriptor.actions.map(action=>[action.id,enabled&&!!commands[action.command]]))};
}
function writerLanguageToolEditor(plugin,file){
 if(!file?.path)return null;
 const workspace=plugin.app.workspace,leaves=workspace.getLeavesOfType?.('markdown')||[];
 const recent=workspace.getMostRecentLeaf?.(),active=workspace.activeLeaf;
 const leaf=[active,recent,...leaves].find(item=>item?.view?.file?.path===file.path&&item.view.editor?.cm);
 if(!leaf)return null;
 // runDetection reads the active note's frontmatter; commands also use its editor.
 // Restore the chosen note before either call, including when Basic has focus.
 if(workspace.activeLeaf!==leaf){
  try{workspace.setActiveLeaf?.(leaf,{focus:true});}catch(_){return null;}
 }
 if(workspace.activeLeaf!==leaf||workspace.getActiveFile?.()?.path!==file.path||!leaf.view?.editor?.cm)return null;
 return {leaf,editor:leaf.view.editor,cm:leaf.view.editor.cm};
}
function writerLanguageToolCommand(plugin,command,file){
 const state=writerLanguageToolState(plugin),action=state.descriptor.actions.find(item=>item.id===command);
 if(!action||!state.commands[command])return false;
 if(action.requiresEditor&&!writerLanguageToolEditor(plugin,file||plugin.app.workspace.getActiveFile?.())){
  new Notice(writerUi('Abra a nota no editor para usar esta ação do LanguageTool.','Open the note in an editor to use this LanguageTool action.'));return false;
 }
 try{return !!plugin.app.commands.executeCommandById(action.command);}catch(_){return false;}
}
async function writerLanguageToolReview(plugin,file,view){
 if(!writerLanguageToolEnabled(plugin)||plugin.settings.reviewEngine!=='external'||view?.activeTab!=='review'||
  view.reviewMode?.value!=='grammar'||!file?.path||view.reviewFilePath!==file.path||view.reviewBusy)return false;
 const path=file.path,state=writerLanguageToolState(plugin);
 const instance=writerLanguageToolPlugin(plugin,state.id);
 if(typeof instance?.runDetection!=='function'){view.updateReviewEngineUI?.();return false;}
 const context=writerLanguageToolEditor(plugin,file);
 if(!context){view.reviewStatus?.setText(writerUi('Abra esta nota no editor para usar o corretor externo.','Open the note in an editor to use the external checker.'));return false;}
 const token=view.reviewToken=(view.reviewToken||0)+1;
 const document=context.cm.state?.doc;
 const current=()=>view.reviewToken===token&&writerLanguageToolEnabled(plugin)&&
  writerLanguageToolActive(plugin).instance===instance&&plugin.settings.reviewEngine==='external'&&
  view.reviewMode?.value==='grammar'&&view.activeTab==='review'&&view.reviewFilePath===path;
 const editorUnchanged=()=>context.leaf.view?.file?.path===path&&context.leaf.view?.editor?.cm===context.cm&&
  context.cm.state?.doc===document;
 const changed=()=>view.reviewStatus?.setText(writerUi('O editor mudou durante a verificação. Verifique novamente para atualizar as sugestões.',
  'The editor changed during the check. Check again for updated suggestions.'));
 view.reviewBusy=true;
 writerLanguageToolStatusState(view,'checking');
 view.reviewStatus?.setText(writerUi('Verificando pelo LanguageTool externo…','Checking with external LanguageTool…'));
 try{
  const found=await instance.runDetection(context.cm);
  if(!current())return false;
  if(!editorUnchanged()){changed();return false;}
  // Upstream returns true for some handled failures as well as findings.
  // Completion cannot certify successful transport; its own notices explain errors.
  view.reviewStatus?.setText(found===false?writerUi('Nenhuma sugestão do LanguageTool para este texto.',
   'No LanguageTool suggestions for this text.'):writerUi('Solicitação encerrada. Confira os sublinhados e os avisos do LanguageTool no editor.',
   'Request finished. Check the editor underlines and LanguageTool notices.'));
  writerLanguageToolStatusState(view,'done');
  return true;
 }catch(_){
  if(current()){
   if(!editorUnchanged())changed();
   else view.reviewStatus?.setText(writerUi('O LanguageTool externo não concluiu a verificação. Confira as configurações e os avisos dele.',
    'External LanguageTool could not finish the check. Review its settings and notices.'));
   writerLanguageToolStatusState(view,'error');
  }
  return false;
 }finally{if(view.reviewToken===token)view.reviewBusy=false;}
}
async function writerLanguageToolUpdate(plugin,key,value){
 const state=writerLanguageToolState(plugin);
 if(!state.canConfigure)throw Error(writerUi('Configuração externa indisponível.','External settings unavailable.'));
 const options=writerLanguageToolOptions(state.descriptor,state.instance);
 const booleans=['shouldAutoCheck','pickyMode','longCheckNotification'];
 if(booleans.includes(key)){if(typeof value!=='boolean'||typeof options[key]!=='boolean')throw Error('Invalid LanguageTool option');}
 else if(key==='staticLanguage'){
  if(typeof options.staticLanguage!=='string'||typeof value!=='string'||(value!==''&&!/^[a-z]{2,3}(?:-[A-Za-z]{2,4})?$/.test(value)))throw Error('Invalid LanguageTool language');
 }else throw Error('Unsupported LanguageTool option');
 // Prefer the plugin's serialized updater; never replace its settings object.
 await writerLanguageToolSave(state.descriptor,state.instance,{[key]:value});
}
function writerLanguageToolSettings(plugin,panel){
 const root=panel.createDiv({cls:'writer-grammar-external-settings'}),state=writerLanguageToolState(plugin);
 root.createEl('h4',{text:writerUi('Corretor externo: ','External checker: ')+(state.name||'LanguageTool')});
 root.createEl('p',{cls:'setting-item-description',attr:{role:'status'},text:!state.installed?
  writerUi('Não instalado ou desativado. O corretor integrado funciona sem este plugin.','Not installed or disabled. The built-in checker works without this plugin.'):
  !state.enabled?writerUi('A integração está desativada em Recursos ou Integrações. O plugin externo mantém seu próprio funcionamento.',
   'The bridge is disabled in Features or Integrations. The external plugin keeps its own behavior.'):
  writerUi('Plugin ativo','Plugin active')+(state.version?' · '+state.version:'')});
 root.createEl('p',{cls:'setting-item-description',text:writerUi(
  'O idioma, a conta, o dicionário e a verificação automática do plugin externo são independentes dos do Basic. Propriedades lt-language, lt-autoCheck e lt-picky da nota podem substituir as preferências dele.',
  'The external plugin’s language, account, dictionary and automatic checking are independent of Basic. Note properties lt-language, lt-autoCheck and lt-picky can override its preferences.')});
 const available=WRITER_COMPANION_GRAMMAR.filter(item=>writerLanguageToolPlugin(plugin,item.id));
 if(available.length)new Setting(root).setName(writerUi('Plugin preferido','Preferred plugin'))
  .setDesc(writerUi('Escolha qual integração externa o Basic controla neste modo.','Choose which external integration Basic controls in this mode.'))
  .addDropdown(dropdown=>{
   dropdown.addOption('',writerUi('Detectar automaticamente','Detect automatically'));
   for(const item of available)dropdown.addOption(item.id,item.name+' · '+item.version);
   dropdown.setValue(String(plugin.settings.reviewExternalTool||'')).onChange(async value=>{
    plugin.settings.reviewExternalTool=value;await plugin.saveSettings();
    for(const leaf of plugin.app.workspace.getLeavesOfType?.(typeof VIEW==='string'?VIEW:'offline-dictionary-view')||[])leaf.view?.updateReviewEngineUI?.();
   });
  });
 new Setting(root).setName(writerUi('Configuração completa do plugin','Full plugin settings'))
  .addButton(button=>button.setButtonText(writerUi('Abrir configurações','Open settings')).setDisabled(!state.installed).onClick(()=>{
   const active=writerLanguageToolActive(plugin);if(!active.instance)return;
   plugin.app.setting?.open?.();plugin.app.setting?.openTabById?.(active.descriptor.settingsTabId);
  }));
 if(!state.canConfigure)return root;
 const feedback=root.createEl('p',{cls:'writer-grammar-feedback',attr:{role:'status','aria-live':'polite'}});
 const persist=async(control,key,value)=>{
  control.setDisabled(true);
  try{await writerLanguageToolUpdate(plugin,key,value);feedback.setText(writerUi('Preferência salva no LanguageTool.','Preference saved in LanguageTool.'));}
  catch(_){
   const current=writerLanguageToolActive(plugin),saved=writerLanguageToolOptions(current.descriptor,current.instance)?.[key];
   if(typeof saved===typeof value)control.setValue(saved);
   feedback.setText(writerUi('Não foi possível salvar a preferência no LanguageTool.','Could not save the preference in LanguageTool.'));
  }
  finally{control.setDisabled(!writerLanguageToolState(plugin).canConfigure);}
 };
 for(const [key,pt,en,descPt,descEn] of [
  ['shouldAutoCheck','Verificação automática externa','External automatic checking',
   'Este plugin pode verificar mesmo com o painel do Basic fechado. Desligar a integração não desliga essa preferência.',
   'This plugin can check while the Basic pane is closed. Disabling the bridge does not turn off this preference.'],
  ['pickyMode','Revisão rigorosa externa','External picky mode','Inclui sugestões adicionais de estilo.','Include additional style suggestions.'],
  ['longCheckNotification','Avisar sobre verificações longas','Notify about long checks',
   'Útil quando o indicador da barra de status não está visível.','Useful when the status bar indicator is not visible.']
 ]){
  if(typeof writerLanguageToolOptions(state.descriptor,state.instance)[key]!=='boolean')continue;
  new Setting(root).setName(writerUi(pt,en)).setDesc(writerUi(descPt,descEn))
   .addToggle(control=>control.setValue(writerLanguageToolOptions(state.descriptor,state.instance)[key])
    .onChange(value=>persist(control,key,value)));
 }
 if(typeof writerLanguageToolOptions(state.descriptor,state.instance).staticLanguage==='string')new Setting(root).setName(writerUi('Idioma do plugin externo','External plugin language'))
  .addDropdown(control=>{
   const languages=[['',writerUi('Detecção automática','Automatic detection')],['pt-BR','Português (Brasil)'],['pt-PT','Português (Portugal)'],
    ['en-US','English (US)'],['en-GB','English (UK)'],['es','Español'],['fr','Français'],['de-DE','Deutsch']];
   const current=writerLanguageToolOptions(state.descriptor,state.instance).staticLanguage||'';
   for(const [value,label] of languages)control.addOption(value,label);
   if(!languages.some(([value])=>value===current))control.addOption(current,current);
   control.setValue(current).onChange(value=>persist(control,'staticLanguage',value));
  });
 return root;
}
function writerLanguageToolMark(element,key,value){
 if(!element)return;
 if(element.dataset)element.dataset[key]=value;
 else if(typeof element.setAttribute==='function')element.setAttribute('data-'+key,value);
}
function writerLanguageToolStatusState(view,value){
 writerLanguageToolMark(view?.reviewStatus,'state',value);
}
function writerLanguageToolPanel(view){
 const plugin=view.plugin,state=writerLanguageToolState(plugin);
 const info=view.reviewResults.createDiv({cls:'writer-review-external'});
 writerLanguageToolMark(info,'state',state.enabled?'ready':'unavailable');
 const heading=info.createDiv({cls:'writer-review-external-heading'});
 heading.createEl('h4',{text:writerUi('Corretor externo: ','External checker: ')+(state.name||'LanguageTool')});
 const badge=heading.createSpan({cls:'writer-review-external-badge',text:state.enabled?
  writerUi('Ativo','Active'):writerUi('Indisponível','Unavailable')});
 writerLanguageToolMark(badge,'state',state.enabled?'ready':'unavailable');
 info.createEl('p',{text:state.enabled?writerUi(
  'O plugin externo controla os sublinhados e as sugestões no editor. O Basic usa o idioma e a conta dele neste modo.',
  'The external plugin controls editor underlines and suggestions. Basic uses its language and account in this mode.'):
  writerUi('Ative o LanguageTool e sua integração. O Basic não envia verificações enquanto o corretor externo estiver selecionado.',
   'Enable LanguageTool and its bridge. Basic does not send checks while the external checker is selected.')});
 const actions=info.createDiv({cls:'writer-tools-v3-actions'});
 const more=info.createEl('details',{cls:'writer-review-external-more'});
 more.createEl('summary',{text:writerUi('Mais ações','More actions')});
 const moreActions=more.createDiv({cls:'writer-tools-v3-actions'});
 const button=(target,pt,en,enabled,callback,primary=false)=>{
  const element=target.createEl('button',{text:writerUi(pt,en)});element.disabled=!enabled;
  if(primary)element.addClass('mod-cta');
  element.addEventListener('click',callback);return element;
 };
 for(const action of state.descriptor.actions.filter(item=>item.requiresEditor)){
  button(actions,action.pt,action.en,state.commands[action.id],()=>{
   const file=view.reviewFilePath?plugin.app.vault.getAbstractFileByPath?.(view.reviewFilePath):plugin.app.workspace.getActiveFile?.();
   if(!file||!writerLanguageToolCommand(plugin,action.id,file)){
    view.reviewStatus.setText(writerUi('Ação indisponível para a nota atual.','Action unavailable for the current note.'));
    writerLanguageToolStatusState(view,'error');
    return;
   }
   const message=action.id==='check'
    ?['Solicitação enviada ao LanguageTool. As sugestões aparecem junto ao texto.','Request sent to LanguageTool. Suggestions appear beside the text.']
    :action.id==='next'
     ?['Próxima ocorrência selecionada no editor.','Next occurrence selected in the editor.']
     :['Sugestões externas limpas do editor.','External suggestions cleared from the editor.'];
   view.reviewStatus.setText(writerUi(message[0],message[1]));
   writerLanguageToolStatusState(view,action.id==='check'?'requested':'done');
  },action.id==='check');
 }
 const automaticLabel=automatic=>automatic?['Desativar verificação automática externa','Turn off external automatic checking']:
  ['Ativar verificação automática externa','Turn on external automatic checking'];
 const canSetAutomatic=state.canConfigure&&state.automatic!==null;
 if(canSetAutomatic){
  const toggle=button(moreActions,...automaticLabel(state.automatic),true,async()=>{
   if(toggle.disabled)return;
   toggle.disabled=true;
   try{
    const automatic=writerLanguageToolState(plugin).automatic;
    if(automatic===null)throw Error('External automatic checking unavailable');
    await writerLanguageToolUpdate(plugin,'shouldAutoCheck',!automatic);
   }catch(_){new Notice(writerUi('Não foi possível salvar a verificação automática no LanguageTool.',
    'Could not save automatic checking in LanguageTool.'));}
   finally{
    const current=writerLanguageToolState(plugin);
    toggle.disabled=!current.canConfigure||current.automatic===null;
    if(current.automatic!==null)toggle.setText(writerUi(...automaticLabel(current.automatic)));
   }
  });
 }else{
  button(moreActions,'Alternar verificação automática','Toggle automatic checking',state.commands['toggle-auto-check'],()=>{
   if(!writerLanguageToolCommand(plugin,'toggle-auto-check'))view.reviewStatus.setText(writerUi(
    'A verificação automática externa está indisponível.','External automatic checking is unavailable.'));
  });
 }
 button(moreActions,'Configurar LanguageTool','LanguageTool settings',state.installed,()=>{
  plugin.app.setting?.open?.();plugin.app.setting?.openTabById?.(state.descriptor.settingsTabId);
 });
 view.reviewStatus.setText(state.canCheck?writerUi('Controles do LanguageTool externo disponíveis.','External LanguageTool controls are ready.'):
  writerUi('LanguageTool externo indisponível ou integração desativada.','External LanguageTool unavailable or bridge disabled.'));
}
function writerLanguageToolRegister(plugin){
 if(typeof document==='undefined')return;
 const bodies=new Set();let previous='',pendingRefresh=false,stopped=false,wasActive=false;
 const refresh=()=>{
  if(stopped)return;
  const enabled=writerLanguageToolEnabled(plugin)&&plugin.settings?.reviewEngine==='external';
  const body=document.body;if(body){body.classList.toggle('writer-grammar-external-compat',enabled);bodies.add(body);}
  // Nothing can change in Basic's review pane unless the external engine is
  // actually selected. Skip the command fingerprint and leaf scan while idle,
  // but still run once when the bridge is turned off to cancel a busy review.
  if(!enabled&&!wasActive){previous='[]';pendingRefresh=false;return;}
  wasActive=enabled;
  const state=writerLanguageToolState(plugin);
  const fingerprint=JSON.stringify([state.id,state.installed,state.enabled,state.canCheck,state.canConfigure,state.version,state.automatic,state.commands]);
  if(fingerprint===previous&&!pendingRefresh)return;previous=fingerprint;pendingRefresh=false;
  for(const leaf of plugin.app.workspace.getLeavesOfType?.(typeof VIEW==='string'?VIEW:'offline-dictionary-view')||[]){
   const view=leaf.view;
   if(view?.activeTab==='review'&&view.reviewMode?.value==='grammar'&&plugin.settings.reviewEngine==='external'){
    if(view.reviewBusy&&state.enabled){pendingRefresh=true;continue;}
    if(view.reviewBusy)view.cancelReview?.();
    view.updateReviewEngineUI?.();
   }
  }
 };
 refresh();const timer=setInterval(refresh,1500);plugin.registerInterval?.(timer);
 const stop=()=>{stopped=true;clearInterval(timer);for(const body of bodies)body.classList.remove('writer-grammar-external-compat');bodies.clear();};
 plugin.register?.(stop);return {refresh,stop};
}
