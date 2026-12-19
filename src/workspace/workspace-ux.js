'use strict';
/* Basic AI 5.1 — safe writing presets, settings finder and local shortcut audit. */
const WRITER_WORKSPACE_DEFAULTS={lastPreset:'',saved:[],undo:null};
const WRITER_WORKSPACE_FIELDS={
 'keyshots':['enabled','shortcuts','preset'],
 'easyTyping':['enabled','tabOut','smartPaste','smartBackspace','autoCapitalize','cjkSpacing','regexEnabled'],
 'smartTypography':['enabled','curlyQuotes','dashes','ellipsis','arrows','comparisons','fractions'],
 'extendedSyntax':['enabled','livePreview','spoiler','coloredHighlight'],
 'pandocSyntax':['enabled','fancyLists','definitionLists','outline'],
 'autoGrammar':['enabled'],
 'writerV4Extras.typewriter':['enabled','focusMode']
};
const WRITER_WORKSPACE_PRESETS={
 novel:{labelPt:'Romance',labelEn:'Novel',values:{keyshots:{enabled:true},easyTyping:{enabled:true,tabOut:true,smartPaste:true,autoCapitalize:false},smartTypography:{enabled:true,curlyQuotes:true,dashes:true,ellipsis:true},autoGrammar:{enabled:false},'writerV4Extras.typewriter':{enabled:true,focusMode:false}}},
 study:{labelPt:'Estudos',labelEn:'Study',values:{keyshots:{enabled:false},easyTyping:{enabled:true,smartPaste:true,autoCapitalize:false},smartTypography:{enabled:false},extendedSyntax:{enabled:true},pandocSyntax:{enabled:true},'writerV4Extras.typewriter':{enabled:false}}},
 review:{labelPt:'Revisão',labelEn:'Revision',values:{keyshots:{enabled:false},easyTyping:{enabled:true,autoCapitalize:false},smartTypography:{enabled:false},autoGrammar:{enabled:true},'writerV4Extras.typewriter':{enabled:false}}},
 markdown:{labelPt:'Markdown técnico',labelEn:'Technical Markdown',values:{keyshots:{enabled:true,shortcuts:false},easyTyping:{enabled:true,tabOut:true,smartPaste:false,regexEnabled:false},smartTypography:{enabled:false},extendedSyntax:{enabled:true,livePreview:true},pandocSyntax:{enabled:true},autoGrammar:{enabled:false},'writerV4Extras.typewriter':{enabled:false}}}
};
function writerWorkspaceTarget(settings,name){
 let target=settings;
 for(const part of name.split('.')){target=target?.[part];if(!target||typeof target!=='object')return null;}
 return target;
}
function writerWorkspaceCapture(settings){
 const values={};
 for(const [name,keys] of Object.entries(WRITER_WORKSPACE_FIELDS)){
  const obj=writerWorkspaceTarget(settings,name);if(!obj)continue;
  const copy={};
  for(const key of keys)if(typeof obj[key]==='boolean'||typeof obj[key]==='string')copy[key]=obj[key];
  if(Object.keys(copy).length)values[name]=copy;
 }
 return values;
}
function writerWorkspaceApplyValues(settings,values){
 const changed=[];
 for(const [name,fields] of Object.entries(values||{})){
  if(!Object.hasOwn(WRITER_WORKSPACE_FIELDS,name)||!fields||typeof fields!=='object')continue;
  const target=writerWorkspaceTarget(settings,name);
  if(!target)continue;
  for(const [key,value] of Object.entries(fields)){
   if(!WRITER_WORKSPACE_FIELDS[name].includes(key))continue;
   if(key==='preset'&&(!['vscode','jetbrains','none'].includes(value)))continue;
   if(key!=='preset'&&typeof value!=='boolean')continue;
   changed.push({target,key,had:Object.hasOwn(target,key),previous:target[key],value});
   target[key]=value;
  }
 }
 return ()=>{
  for(const {target,key,had,previous,value} of changed)if(target[key]===value){
   if(had)target[key]=previous;else delete target[key];
  }
 };
}
function writerWorkspaceMerge(settings){
 const prev=settings.workspaceProfiles,valid=prev&&typeof prev==='object'&&!Array.isArray(prev)?prev:{};
 const cfg=settings.workspaceProfiles={...WRITER_WORKSPACE_DEFAULTS,...valid};
 cfg.saved=Array.isArray(cfg.saved)?cfg.saved.filter(item=>item&&typeof item.name==='string'&&item.name.length<=60&&item.name.trim()&&typeof item.values==='object').slice(0,10).map(item=>({name:item.name,values:item.values})):[];
 cfg.lastPreset=typeof cfg.lastPreset==='string'?cfg.lastPreset.slice(0,60):'';
 if(!cfg.undo||typeof cfg.undo!=='object'||Array.isArray(cfg.undo))cfg.undo=null;
 return cfg;
}
function writerWorkspaceSearchNormalize(value){
 return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
}
const WRITER_WORKSPACE_HINTS={
 general:'geral idioma linguagem general language',
 modules:'modulos visibilidade ocultar esconder show hide toggles',
 diagnostics:'diagnostico conflito atalhos teclas keymap hotkeys problems conflicts performance',
 workspaceProfiles:'perfil modo escrita romance estudo revisão tecnico focus profile preset novel study revision markdown',
 keyshots:'teclado linhas duplicar mover cursor atalho editor',
 extendedSyntax:'sublinhado spoiler highlight sobrescrito subscrito syntax underline',
 pandocSyntax:'pandoc exportacao docx pdf epub html listas',
 typing:'easy typing smart typography digitar tipografia aspas apostrofos reticencias travessao guillemets fractions regex tab backspace colagem paste snippets espaco',
 easyTyping:'digitar substituicao regex tab backspace colagem paste snippets espaco',
 smartTypography:'tipografia aspas apostrofos reticencias travessao frações guillemets',
 review:'languagetool corretor gramatica automático',
 snapshots:'versoes backup restaurar snapshot',
 dictionary:'dicionario definicoes entrada local significado sinonimos antonimos ignorar acentos word lookup definitions accents',
 translation:'tradutor idiomas origem destino arquivo selecao translation language source target selection',
 providers:'api chave credenciais conexao endpoint ollama openai gemini anthropic custom key connection',
 models:'modelos catalogo modelos disponiveis model catalog',
 assistant:'chat assistente modelo temperatura anexo assistant model attachments',
 tts:'voz leitura audio voz alta'
};
function writerWorkspaceSearchSections(sections,query){
 const q=writerWorkspaceSearchNormalize(query);
 if(!q)return [];
 const terms=q.split(/\s+/).filter(Boolean);
 return sections.filter(([id,label])=>{
  const hay=writerWorkspaceSearchNormalize(id+' '+label+' '+(WRITER_WORKSPACE_HINTS[id]||''));
  return terms.every(t=>hay.includes(t));
 }).slice(0,12);
}
function writerWorkspaceFilterRows(panel,query){
 const terms=writerV1048SearchWords(query);
 let visible=0;
 for(const row of panel?.querySelectorAll?.('.setting-item')||[]){
  const hay=writerWorkspaceSearchNormalize(row.textContent||'')
   .replace(/\bsubescrito\b/g,'subscrito').replace(/\bsuperescrito\b/g,'sobrescrito');
  row.hidden=Boolean(terms.length&&!terms.every(term=>hay.includes(term)));
  if(!row.hidden)visible++;
 }
 return visible;
}
function writerV1048SearchWords(query){
 return writerWorkspaceSearchNormalize(query)
  .replace(/\bsubescrito\b/g,'subscrito')
  .replace(/\bsuperescrito\b/g,'sobrescrito')
  .split(/\s+/).filter(Boolean);
}
function writerV1048CacheSettingsRows(panel,active,cache){
 if(!panel?.querySelectorAll)return;
 const bucket=[],seen=new Set();
 for(const row of panel.querySelectorAll('.setting-item')){
  const title=String(row.querySelector?.('.setting-item-name')?.textContent||'').trim();
  if(!title||seen.has(title))continue;
  seen.add(title);
  bucket.push({id:active,title,description:String(row.querySelector?.('.setting-item-description')?.textContent||'').trim(),
   focus:title,source:'rendered'});
  if(bucket.length===500)break;
 }
 cache.set(active,bucket);
}
function writerV1048SearchIndex(sections,panel,active,cache){
 writerV1048CacheSettingsRows(panel,active,cache);
 const labels=new Map(sections.map(([id,label])=>[id,label]));
 const all=[],byTitle=new Map();
 const titleKey=(id,title)=>id+'\0'+writerWorkspaceSearchNormalize(title);
 const add=item=>{
  all.push(item);
  const key=titleKey(item.id,item.title);
  if(!byTitle.has(key))byTitle.set(key,item);
 };
 for(const [id,items] of cache)for(const item of items)if(labels.has(id))
  add({...item,section:labels.get(id)});
 // The build-time index contains labels only, never saved values or callbacks.
 // Options remain discoverable before their settings page has been visited.
 if(typeof WRITER_SETTINGS_SEARCH_INDEX!=='undefined')for(const item of WRITER_SETTINGS_SEARCH_INDEX){
  if(!labels.has(item.id))continue;
  if(item.titleEn==='Mobile status bar'&&typeof writerMobileStatusPlatform==='function'&&
   !writerMobileStatusPlatform())continue;
  const title=writerUi(item.titlePt,item.titleEn);
  const keywords=[item.titlePt,item.titleEn,item.descriptionPt,item.descriptionEn,item.keywords].filter(Boolean).join(' ');
  const existing=byTitle.get(titleKey(item.id,title));
  if(existing){existing.keywords=keywords;continue;}
  add({id:item.id,title,section:labels.get(item.id),description:writerUi(item.descriptionPt||'',item.descriptionEn||''),
   keywords,focus:writerUi(item.focusPt||item.titlePt,item.focusEn||item.titleEn),source:'catalog'});
 }
 // The toolbar's built-in format buttons are settings options even when
 // their "Choose and reorder buttons" section has not yet been expanded.
 const toolbar=sections.find(([id,label])=>/formattoolbar|formatting toolbar|barra de formata|format tool/i
  .test(writerWorkspaceSearchNormalize(id+' '+label)));
 if(toolbar&&typeof WRITER_V9_FORMAT_ACTIONS!=='undefined'){
  for(const [action,,pt,en] of WRITER_V9_FORMAT_ACTIONS){
   const title=writerUi(pt,en);
   if(byTitle.has(titleKey(toolbar[0],title)))continue;
   add({id:toolbar[0],section:toolbar[1],title,
    description:writerUi('Ativar, mover, nomear ou trocar o ícone deste botão',
     'Enable, move, rename or change this button’s icon'),
    keywords:pt+' '+en+' '+action+(action==='subscript'?' subescrito subscript':''),
    focus:title,source:'toolbar'});
  }
 }
 // Explicitly index individual Extended Syntax capabilities, not merely
 // the category name. These retain the destination's original toggles.
 const syntax=sections.find(([id,label])=>/extendedsyntax|extended syntax|sintaxe estendida/
  .test(writerWorkspaceSearchNormalize(id+' '+label)));
 if(syntax)for(const [pt,en,aliases] of [
  ['Subscrito','Subscript','subescrito subscript'],
  ['Sobrescrito','Superscript','superescrito superscript'],
  ['Sublinhado','Underline','underline'],
  ['Spoiler','Spoiler','ocultar texto'],
  ['Realce','Highlight','highlight']
 ]){
  const title=writerUi(pt,en);
  if(byTitle.has(titleKey(syntax[0],title)))continue;
  add({id:syntax[0],section:syntax[1],title,
   description:writerUi('Sintaxe Markdown estendida','Extended Markdown syntax'),
   keywords:aliases,focus:title,source:'syntax'});
 }
 return all;
}
function writerV1048SearchOptions(entries,query){
 const terms=writerV1048SearchWords(query);if(!terms.length)return [];
 return entries.map(item=>{
  const title=writerWorkspaceSearchNormalize(item.title).replace(/subescrito/g,'subscrito');
  const combined=writerWorkspaceSearchNormalize(item.title+' '+(item.description||'')+' '+(item.keywords||''));
  if(!terms.every(term=>combined.includes(term)||title.includes(term)))return null;
  const exact=terms.join(' ')===title;
  const score=exact?100:title.startsWith(terms[0])?80:title.includes(terms[0])?60:20;
  return {...item,score};
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title)).slice(0,25);
}
function writerV1048SearchReveal(panel,title,focus=false){
 if(!panel?.querySelectorAll)return false;
 const norm=writerWorkspaceSearchNormalize(title);
 let found=null;
 for(const row of panel.querySelectorAll('.setting-item')){
  const name=String(row.querySelector?.('.setting-item-name')?.textContent||'').trim();
  if(writerWorkspaceSearchNormalize(name)===norm){found=row;break;}
 }
 if(!found){
  // A result may live inside a details section (e.g., toolbar buttons).
  for(const detail of panel.querySelectorAll('details')){
   const summary=String(detail.querySelector?.('summary')?.textContent||'');
   if(writerWorkspaceSearchNormalize(summary).includes(norm)){found=detail;break;}
  }
 }
 if(!found)for(const control of panel.querySelectorAll('input,textarea,select,button')){
  const label=control.getAttribute?.('aria-label')||control.textContent||'';
  if(writerWorkspaceSearchNormalize(label)===norm){found=control;break;}
 }
 if(!found)return false;
 if(found.closest?.('.writer-v13-module-row')?.hidden)
  panel.querySelector?.('[data-settings-clear-module-filters]')?.click();
 for(const previous of panel.querySelectorAll('.writer-v1048-search-target'))
  previous.classList?.remove?.('writer-v1048-search-target');
 found.hidden=false;
 if(found.tagName?.toLowerCase()==='details')found.open=true;
 for(let ancestor=found.parentElement;ancestor&&ancestor!==panel;ancestor=ancestor.parentElement){
  if(ancestor.tagName?.toLowerCase()==='details')ancestor.open=true;
 }
 found.classList?.add?.('writer-v1048-search-target');
 found.scrollIntoView?.({block:'center',behavior:'auto'});
 if(focus){
  const selector='input:not([type="hidden"]):not(:disabled),textarea:not(:disabled),select:not(:disabled),button:not(:disabled),[role="switch"]:not([aria-disabled="true"]),[role="checkbox"]:not([aria-disabled="true"])';
  const control=found.matches?.(selector)?found:found.querySelector?.(selector)||found.querySelector?.('summary');
  control?.focus?.({preventScroll:true});
 }
 return true;
}
/* Group identical options from different sections, without building fake
 * setting buttons: the host/theme can restyle button children unpredictably. */
function writerV1050SearchGroups(entries){
 const groups=[],lookup=new Map();
 for(const entry of entries||[]){
  const key=writerWorkspaceSearchNormalize(entry.title);
  if(!key)continue;
  let group=lookup.get(key);
  if(!group){
   group={title:entry.title,entries:[]};
   groups.push(group);lookup.set(key,group);
  }
  if(!group.entries.some(item=>item.id===entry.id))group.entries.push(entry);
 }
 return groups;
}
function writerV1050SearchTarget(container,entry,activate){
 const category=typeof writerSettingsCategoryLabel==='function'?writerSettingsCategoryLabel(entry.id):'';
 const node=container.createDiv({cls:'writer-v1050-result-target',attr:{
  role:'button',tabindex:'0',
  'aria-label':writerUi('Abrir ','Open ')+entry.title+' · '+(category||entry.section)
 }});
 if(category)node.createSpan({cls:'writer-v1050-result-category',text:category});
 node.createSpan({cls:'writer-v1050-result-target-text',text:entry.section});
 node.addEventListener('click',()=>activate(entry));
 node.addEventListener('keydown',event=>{
  if(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.key!=='Enter'&&event.key!==' ')return;
  event.preventDefault();activate(entry);
 });
 return node;
}
function writerWorkspaceBindSearch(root,sections,onOpen,getPanel,getActive,id='writer-v51-settings-search'){
 const wrap=root.createDiv({cls:'writer-v901-settings-search writer-v1050-settings-search'});
 const field=wrap.createDiv({cls:'writer-v901-search-field'});
 const symbol=field.createSpan({cls:'writer-v901-search-icon',attr:{'aria-hidden':'true'}});
 require('obsidian').setIcon(symbol,'search');
 const input=field.createEl('input',{attr:{id,type:'search',
  placeholder:writerUi('Buscar configurações…','Search settings…'),
  'aria-label':writerUi('Buscar configurações','Search settings'),'aria-controls':id+'-results',
  'aria-keyshortcuts':'ArrowDown ArrowUp Enter Escape',autocomplete:'off'}});
 const clearLabel=writerUi('Limpar busca','Clear search');
 const clear=field.createEl('button',{cls:'writer-settings-search-clear',attr:{type:'button','aria-label':clearLabel,title:clearLabel}});
 require('obsidian').setIcon(clear,'x');
 clear.hidden=true;
 const feedback=wrap.createDiv({cls:'writer-v1050-results',
  attr:{id:id+'-results',role:'region','aria-live':'polite',
   'aria-label':writerUi('Resultados de configurações','Settings results')}});
 feedback.hidden=true;
 const cache=new Map();
 let latest=[],targets=[],jumpSerial=0;
 const dismiss=()=>{input.value='';++jumpSerial;update();};
 const jump=entry=>{
  if(!entry)return;
  dismiss();
  const previous=getActive();
  const serial=++jumpSerial;
  if(entry.id!==previous)onOpen(entry.id);
  const reveal=()=>{
   if(serial!==jumpSerial||entry.id!==getActive()||input.value)return;
   const panel=getPanel();
   if(panel?.isConnected===false)return;
   if(!entry.focus||!writerV1048SearchReveal(panel,entry.focus,true))panel?.focus?.();
  };
  if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>setTimeout(reveal,40));
  else setTimeout(reveal,40);
 };
 const locations=sections.map(([id,title])=>{
  const meta=typeof WRITER_SETTINGS_CATALOG!=='undefined'?WRITER_SETTINGS_CATALOG.find(item=>item.id===id):null;
  return {id,title,section:title,aliases:meta?.keywords||'',keywords:[WRITER_WORKSPACE_HINTS[id],meta?.pt,meta?.en,
   meta?.descriptionPt,meta?.descriptionEn,meta?.keywords].filter(Boolean).join(' '),focus:'',source:'category'};
 });
 const update=(remember=false)=>{
  const q=input.value.trim(),panel=getPanel(),active=getActive();
  feedback.empty();feedback.hidden=!q;
  clear.hidden=!input.value;
  latest=[];targets=[];
  if(!q){
   if(remember)writerV1048CacheSettingsRows(panel,active,cache);
   return;
  }
  const all=writerV1048SearchIndex(sections,panel,active,cache);
  latest=writerV131RankSettings([...all,...locations],q,18);
  const fallback=!latest.length;
  if(fallback)latest=writerWorkspaceSearchSections(sections,q).slice(0,6)
   .map(([id,title])=>({id,title,section:title,focus:''}));
  if(!latest.length){
   feedback.createDiv({cls:'writer-v1050-result-empty',text:writerUi(
    'Nenhuma opção encontrada. Tente outra palavra.','No matching option. Try another word.')});
   return;
  }
  const grouped=writerV1050SearchGroups(latest);
  feedback.createDiv({cls:'writer-v1050-result-count',text:fallback?
   writerUi('Categorias relacionadas','Related categories'):
   writerUi('Configurações: ','Settings: ')+grouped.length+
   (grouped.length!==latest.length?writerUi(' · locais: ',' · locations: ')+latest.length:'')});
  const list=feedback.createDiv({cls:'writer-v1050-result-list',attr:{role:'list'}});
  for(const group of grouped){
   const row=list.createDiv({cls:'writer-v1050-result-group',attr:{role:'listitem'}});
   const category=typeof writerSettingsCategoryLabel==='function'?
    writerSettingsCategoryLabel(group.entries[0]?.id):'';
   row.createDiv({cls:'writer-v1050-result-title',text:group.title+(category?' · '+category:'')});
   const destinations=row.createDiv({cls:'writer-v1050-result-targets'});
   for(const entry of group.entries)targets.push(writerV1050SearchTarget(destinations,entry,jump));
  }
 };
 const unmodified=event=>!(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey);
 const clearAndFocus=()=>{dismiss();input.focus();};
 const escape=event=>{
  event.preventDefault();event.stopPropagation?.();clearAndFocus();
 };
 clear.addEventListener('click',clearAndFocus);
 clear.addEventListener('keydown',event=>{if(unmodified(event)&&event.key==='Escape')escape(event);});
 input.addEventListener('input',()=>{++jumpSerial;update();});
 input.addEventListener('keydown',event=>{
  if(!unmodified(event))return;
  if(event.key==='Escape'&&input.value){escape(event);return;}
  if(event.key==='Enter'&&latest[0]){event.preventDefault();jump(latest[0]);return;}
  if(targets.length&&['ArrowDown','ArrowUp'].includes(event.key)){
   event.preventDefault();targets[event.key==='ArrowDown'?0:targets.length-1].focus();
  }
 });
 feedback.addEventListener('keydown',event=>{
  if(!unmodified(event))return;
  if(event.key==='Escape'){escape(event);return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const current=targets.indexOf(event.target?.closest?.('.writer-v1050-result-target'));
  if(current<0)return;
  const next=event.key==='Home'?0:event.key==='End'?targets.length-1:current+(event.key==='ArrowDown'?1:-1);
  event.preventDefault();(targets[next]||input).focus();
 });
 return {update,input,wrap,dispose:()=>{++jumpSerial;}};
}
function writerWorkspaceNormalizeShortcut(key){
 return String(key||'').toLowerCase().replace(/command|cmd|ctrl|control/g,'mod').replace(/arrow/g,'').split('-').filter(Boolean).sort().join('-');
}
function writerWorkspaceHotkeyAudit(plugin){
 const items=[],status=[],cfg=plugin.settings;
 if(!plugin.app.isMobile&&writerModuleOn(plugin,'keyshots')&&cfg.keyshots?.enabled&&cfg.keyshots.shortcuts){
  for(const [key,action] of writerKeyshotsBindings(cfg.keyshots.preset))items.push({key,action:writerUi('Atalhos do editor: ','Editor shortcuts: ')+action,owner:'basic'});
 }
 if(writerModuleOn(plugin,'easyTyping')&&cfg.easyTyping?.enabled){
  if(cfg.easyTyping.tabOut)items.push({key:'Tab',action:writerUi('Digitação: sair do par (contextual)','Typing: leave pair (context only)'),owner:'basic'});
  if(cfg.easyTyping.smartBackspace)items.push({key:'Backspace',action:writerUi('Digitação: lista vazia (contextual)','Typing: empty list (context only)'),owner:'basic'});
  items.push({key:'Shift-Tab',action:writerUi('Digitação: campo anterior do modelo (contextual)','Typing: previous snippet field (context only)'),owner:'basic'});
 }
 const duplicates=[],seen=new Map();
 for(const item of items){
  const normalized=writerWorkspaceNormalizeShortcut(item.key);
  if(seen.has(normalized))duplicates.push({key:item.key,first:seen.get(normalized),second:item.action,kind:'internal'});
  else seen.set(normalized,item.action);
 }
 // Obsidian does not expose a documented, complete registry of other plugins' CodeMirror keymaps.
 // Only scan hotkeys exposed by an available host API; absence never means "no conflicts".
 const hotkeys=plugin.app.hotkeyManager;
 let hostScanned=false;
 if(hotkeys&&typeof hotkeys.getHotkeys==='function'&&typeof plugin.app.commands?.listCommands==='function'){
  try{
   for(const command of plugin.app.commands.listCommands().slice(0,4000)){
    if(!command?.id||command.id.startsWith(plugin.manifest.id+':'))continue;
    const keys=hotkeys.getHotkeys(command.id);
    if(!Array.isArray(keys))continue;
    hostScanned=true;
    for(const shortcut of keys){
     const mods=Array.isArray(shortcut.modifiers)?shortcut.modifiers.join('-')+'-':'';
     const combo=writerWorkspaceNormalizeShortcut(mods+shortcut.key);
     for(const own of items)if(writerWorkspaceNormalizeShortcut(own.key)===combo)
      duplicates.push({key:own.key,first:own.action,second:command.name||command.id,kind:'host'});
    }
   }
  }catch(error){status.push(writerUi('API de atalhos do aplicativo indisponível','Host hotkey API unavailable'));hostScanned=false;}
 }
 return {items,duplicates,hostScanned,status};
}
class WriterWorkspaceProfiles{
 constructor(plugin){this.plugin=plugin;this.busy=false;this.disposed=false;}
 get cfg(){return this.plugin.settings.workspaceProfiles;}
 async persist(change){
  if(this.busy||this.disposed)return false;
  this.busy=true;this.refreshBusy?.();
  try{
   const rollback=change();
   try{await this.plugin.saveSettings();}catch(error){rollback();throw error;}
   return !this.disposed;
  }finally{this.busy=false;if(!this.disposed)this.refreshBusy?.();}
 }
 async run(action){
  if(this.disposed)return false;
  try{return await action();}
  catch(error){if(!this.disposed)new Notice(writerUi('Não foi possível salvar o perfil. As escolhas anteriores foram mantidas.','Could not save the profile. Previous choices were kept.'));return false;}
 }
 async apply(name,values){
  if(!await this.persist(()=>{
   const cfg=this.cfg,previousUndo=cfg.undo,previousName=cfg.lastPreset;
   const undo=writerWorkspaceCapture(this.plugin.settings),rollback=writerWorkspaceApplyValues(this.plugin.settings,values);
   cfg.undo=undo;cfg.lastPreset=name;
   return ()=>{rollback();if(cfg.undo===undo)cfg.undo=previousUndo;if(cfg.lastPreset===name)cfg.lastPreset=previousName;};
  })||this.disposed)return false;
  this.plugin.writerV4Extras?.updateTypewriterClass?.();
  this.plugin.refreshModuleVisibility?.();
  writerV5RefreshEditors(this.plugin);
  this.refreshSettings?.();
  new Notice(writerUi('Perfil aplicado: ','Applied profile: ')+name);
  return true;
 }
 async undo(){
  if(this.disposed)return false;
  if(!this.cfg.undo)return;
  if(!await this.persist(()=>{
   const cfg=this.cfg,old=cfg.undo,rollback=writerWorkspaceApplyValues(this.plugin.settings,old);cfg.undo=null;
   return ()=>{rollback();if(cfg.undo===null)cfg.undo=old;};
  })||this.disposed)return false;
  this.plugin.writerV4Extras?.updateTypewriterClass?.();writerV5RefreshEditors(this.plugin);
  this.refreshSettings?.();
  new Notice(writerUi('Preferências anteriores restauradas.','Previous preferences restored.'));
  return true;
 }
 async saveCustom(name){
  if(this.busy||this.disposed)return false;
  const title=String(name||'').trim().slice(0,60);
  if(!title)return;
  if(this.cfg.saved.some(item=>item.name.toLowerCase()===title.toLowerCase()))return new Notice(writerUi('Já existe um perfil com esse nome.','A profile with that name already exists.'));
  if(!await this.persist(()=>{
   const cfg=this.cfg,previous=cfg.saved,next=[...previous,{name:title,values:writerWorkspaceCapture(this.plugin.settings)}].slice(-10);
   cfg.saved=next;return ()=>{if(cfg.saved===next)cfg.saved=previous;};
  })||this.disposed)return false;
  this.refreshSettings?.();
  new Notice(writerUi('Perfil salvo: ','Saved profile: ')+title);
  return true;
 }
 async deleteCustom(name){
  if(!await this.persist(()=>{
   const cfg=this.cfg,previous=cfg.saved,next=previous.filter(item=>item.name!==name);
   cfg.saved=next;return ()=>{if(cfg.saved===next)cfg.saved=previous;};
  })||this.disposed)return false;
  this.refreshSettings?.();return true;
 }
 register(){
  this.plugin.register?.(()=>{this.disposed=true;this.refreshSettings=null;this.refreshBusy=null;this.picker?.close?.();this.picker=null;});
  this.plugin.addCommand({id:'v51-choose-workspace-profile',name:writerUi('Perfis de escrita: escolher perfil','Writing profiles: choose preset'),callback:()=>this.openPicker()});
  this.plugin.addCommand({id:'v51-undo-workspace-profile',name:writerUi('Perfis de escrita: desfazer última troca','Writing profiles: undo last change'),checkCallback:checking=>{
   if(this.disposed||this.busy||!this.cfg.undo)return false;
   if(!checking)void this.run(()=>this.undo());
   return true;
  }});
 }
 openPicker(){
  if(this.disposed||this.busy)return;
  const plugin=this.plugin,controller=this;
  class Picker extends FuzzySuggestModal{
   getItems(){return [
    ...Object.entries(WRITER_WORKSPACE_PRESETS).map(([key,p])=>({name:writerUi(p.labelPt,p.labelEn),value:key,values:p.values})),
    ...controller.cfg.saved.map(item=>({name:item.name,value:item.name,values:item.values}))
   ];}
   getItemText(item){return item.name;}
   onChooseItem(item){return controller.run(()=>controller.apply(item.name,item.values));}
  }
  this.picker=new Picker(plugin.app);this.picker.open();
 }
 renderSettings(panel){
  if(this.disposed)return;
  const root=panel.createDiv({cls:'writer-v137-profile-settings'});
  let chosen='',selectedToDelete='';
  const mark=(control,action)=>{(control.buttonEl||control.selectEl)?.setAttribute?.('data-profile-action',action);return control;};
  const render=()=>{
  const active=root.ownerDocument?.activeElement;
  const focus=root.contains?.(active)?active?.getAttribute?.('data-profile-action'):null;
  root.empty();
  root.createEl('h3',{text:writerUi('Perfis rápidos de escrita','Quick writing profiles')});
  root.createEl('p',{text:writerUi('Alterne preferências de edição, não conteúdo. Não altera chaves de API, textos, prompts, snapshots ou dicionários. A última troca pode ser desfeita.','Switch editor preferences, never document content. API keys, prompts, snapshots and dictionaries are untouched. The previous setup can be restored.'),cls:'dictionary-muted'});
  const items=[...Object.entries(WRITER_WORKSPACE_PRESETS).map(([key,p])=>({key,label:writerUi(p.labelPt,p.labelEn),values:p.values})),...this.cfg.saved.map(item=>({key:'custom:'+item.name,label:item.name,values:item.values}))];
  if(!items.some(item=>item.key===chosen))chosen=items.find(item=>item.label===this.cfg.lastPreset)?.key||items[0]?.key;
  const selector=root.createDiv({cls:'writer-v51-profile-actions'});
  new Setting(selector).setName(writerUi('Escolher perfil','Choose profile')).addDropdown(d=>{
   mark(d,'choose');
   for(const item of items)d.addOption(item.key,item.label);
   d.setValue(chosen);
   d.onChange(value=>chosen=value);
  }).addButton(b=>mark(b,'apply').setButtonText(writerUi('Aplicar','Apply')).setCta().onClick(async()=>{
   const item=items.find(x=>x.key===chosen);if(item)await this.run(()=>this.apply(item.label,item.values));
  }));
  new Setting(root).setName(writerUi('Guardar perfil atual','Save current profile'))
   .setDesc(writerUi('Salva somente opções de edição permitidas, até 10 perfis.','Saves only selected editor preferences, up to 10 profiles.'))
   .addButton(b=>mark(b,'save').setButtonText(writerUi('Salvar como…','Save as…')).onClick(()=>{
    if(!this.busy)new TextPrompt(this.plugin.app,writerUi('Nome do perfil','Profile name'),value=>this.run(()=>this.saveCustom(value))).open();
   }));
  if(this.cfg.saved.length){
   if(!this.cfg.saved.some(item=>item.name===selectedToDelete))selectedToDelete=this.cfg.saved[0]?.name||'';
   new Setting(root).setName(writerUi('Excluir perfil salvo','Delete saved profile')).addDropdown(d=>{
    mark(d,'delete-choice');
    for(const item of this.cfg.saved)d.addOption(item.name,item.name);
    d.setValue(selectedToDelete).onChange(v=>selectedToDelete=v);
   }).addButton(b=>mark(b,'delete').setButtonText(writerUi('Excluir','Delete')).onClick(()=>this.run(()=>this.deleteCustom(selectedToDelete))));
  }
  new Setting(root).setName(writerUi('Desfazer última aplicação','Undo last application'))
   .addButton(b=>mark(b,'restore').setButtonText(writerUi('Restaurar','Restore')).setDisabled(!this.cfg.undo).onClick(()=>this.run(()=>this.undo())));
  this.refreshBusy?.();
  if(focus)(root.querySelector?.('[data-profile-action="'+focus+'"]:not(:disabled)')||root.querySelector?.('select:not(:disabled)'))?.focus?.({preventScroll:true});
  };
  this.refreshBusy=()=>{
   if(!this.disposed&&root.isConnected!==false)for(const control of root.querySelectorAll('[data-profile-action]'))
    control.disabled=this.busy||control.getAttribute('data-profile-action')==='restore'&&!this.cfg.undo;
  };
  this.refreshSettings=()=>{if(!this.disposed&&root.isConnected!==false)render();};
  render();
 }
}
function writerWorkspaceRenderHotkeys(plugin,panel){
 panel.createEl('h3',{text:writerUi('Diagnóstico de atalhos','Shortcut diagnostics')});
 const container=panel.createDiv({cls:'writer-v51-hotkey-audit'});
 const render=()=>{
  container.empty();
  const audit=writerWorkspaceHotkeyAudit(plugin);
  container.createEl('p',{text:writerUi('Atalhos monitorados: ','Tracked keys: ')+audit.items.length+' · '+writerUi('Colisões identificadas: ','Detected overlaps: ')+audit.duplicates.length});
  if(audit.duplicates.length){
   for(const issue of audit.duplicates.slice(0,30)){
    const row=container.createDiv({cls:'writer-v51-conflict'});
    row.createEl('strong',{text:issue.key});
    row.createSpan({text:issue.first+' ↔ '+issue.second});
   }
  }else container.createEl('p',{text:writerUi('Nenhuma duplicação detectada entre as combinações verificadas.','No duplicate bindings found among inspected combinations.')});
  container.createEl('p',{text:audit.hostScanned
   ?writerUi('Atalhos de comandos expostos pelo Obsidian também foram comparados.','Exposed Obsidian command hotkeys were inspected.')
   :writerUi('Obsidian não expôs aqui todos os atalhos de outros plugins. O relatório não garante ausência de conflitos.','Obsidian did not expose every other plugin shortcut; a clean report is not a guarantee.')});
  container.createEl('p',{text:writerUi('Combinações contextuais (Tab/Backspace) só atuam quando o editor reconhece uma situação compatível.','Context-dependent Tab/Backspace bindings only act when a matching editor context exists.')});
 };
 render();
 new Setting(panel).setName(writerUi('Rever ou desativar atalhos de edição','Review editor shortcuts')).addButton(b=>b.setButtonText(writerUi('Desativar perfil automático','Disable preset shortcuts')).onClick(async()=>{
  if(plugin.settings.keyshots){plugin.settings.keyshots.shortcuts=false;plugin.settings.keyshots.preset='none';await plugin.saveSettings();render();}
 }));
 new Setting(panel).setName(writerUi('Atualizar diagnóstico','Refresh shortcut audit')).addButton(b=>b.setButtonText(writerUi('Analisar','Scan')).onClick(render));
}
