'use strict';
/* First-run choices only change feature availability; existing vaults opt in. */
const WRITER_QUICK_START_PRESETS={
 essentials:['dictionary','translation','chat','review','snapshots','templates','cursorMemory','easyTyping','smartTypography','writingHome'],
 books:['dictionary','translation','chat','review','projects','writingHome','writingWidgets','bookNavigation','virtualContent','comments','snapshots','templates','cursorMemory','easyTyping','smartTypography','complements'],
 study:['dictionary','translation','review','study','calendar','writingHome','readingTime','tts','zoteroIntegration','styleMate','snapshots','templates','cursorMemory','easyTyping','extendedSyntax','pandocSyntax']
};
function writerQuickStartChoices(settings,preset='custom'){
 const enabled=WRITER_QUICK_START_PRESETS[preset];
 return Object.fromEntries(WRITER_MODULES.map(([id])=>[id,enabled?enabled.includes(id):settings.visibleModules?.[id]!==false]));
}
function writerQuickStartApply(plugin,choices){
 return writerSaveModuleChoices(plugin,choices,true);
}
function writerQuickStartDefer(plugin){
 return writerQueueModuleWrite(plugin,async()=>{
  if(plugin._writerQuickStartStopped||plugin.settings.quickStart)return;
  const settings=plugin.settings,deferred={version:1,status:'deferred'};
  settings.quickStart=deferred;
  try{await plugin.saveSettings();}
  catch(error){
   if(settings.quickStart===deferred)delete settings.quickStart;
   if(!plugin._writerQuickStartStopped)new Notice(writerUi('Não foi possível adiar a configuração inicial.','Could not defer Quick start.'));
   console.error('[Basic] Quick start preferences:',error);
  }
 });
}
function writerQuickStartOpen(plugin,initial=false){
 if(plugin._writerQuickStartStopped)return null;
 if(plugin._writerQuickStartModal?.modalEl?.isConnected)return plugin._writerQuickStartModal;
 const modal=new Modal(plugin.app);plugin._writerQuickStartModal=modal;
 modal.modalEl.addClass('writer-v137-quick-start-modal');
 modal.setTitle(writerUi('Configuração inicial','Quick start'));
 const initialPreset=initial?'essentials':'custom';
 let current=writerQuickStartChoices(plugin.settings);
 let choices=writerQuickStartChoices(plugin.settings,initialPreset),finished=false,busy=false,closed=false;
 const active=()=>!closed&&!plugin._writerQuickStartStopped;
 const close=modal.close.bind(modal);modal.close=()=>{if(!busy||finished||plugin._writerQuickStartStopped)close();};
 modal.onOpen=()=>{
  const root=modal.contentEl;root.addClass('writer-v137-quick-start');
  root.createEl('p',{text:writerUi('Escolha os recursos que você quer usar. As opções desligadas ficam ocultas nos menus; suas configurações e dados continuam disponíveis.','Choose the features you want to use. Features you turn off are hidden from menus; their settings and data remain available.')});
  const controls=root.createDiv({cls:'writer-v137-quick-start-controls'});
  const select=controls.createEl('select',{attr:{'aria-label':writerUi('Ponto de partida','Starting point')}});
  for(const [id,pt,en] of [['essentials','Essencial','Essentials'],['books','Escrita de livros','Book writing'],['study','Estudo','Study'],['custom','Personalizado','Custom']]){
   const option=select.createEl('option',{text:writerUi(pt,en)});option.value=id;
  }
  select.value=initialPreset;
  const label=writerUi('Buscar recurso…','Find a feature…');
  const filter=controls.createEl('input',{attr:{type:'search','aria-label':label,placeholder:label}});
  const preview=controls.createEl('select',{attr:{'aria-label':writerUi('Filtrar prévia','Filter preview')}});
  for(const [id,pt,en] of [['all','Todos os recursos','All features'],['changed','Só alterações','Changes only']]){
   const option=preview.createEl('option',{text:writerUi(pt,en)});option.value=id;
  }
  preview.value='all';
  const status=root.createEl('p',{cls:'writer-v137-quick-start-status',attr:{role:'status','aria-live':'polite'}});
  const list=root.createDiv({cls:'writer-v137-quick-start-list'}),rows=[];
  const update=()=>{
   const terms=writerModuleSearchTerms(filter.value);
   let shown=0,selected=0,enable=0,disable=0;
   for(const {id,row,search} of rows){
    const enabled=choices[id],changed=enabled!==current[id];
    if(enabled)selected++;
    if(changed){if(enabled)enable++;else disable++;}
    row.hidden=(preview.value==='changed'&&!changed)||!terms.every(term=>search.includes(term));
    if(!row.hidden)shown++;
   }
   status.setText(writerUi(
    `${selected} selecionados · ${enable} a ativar · ${disable} a desativar · ${shown} exibidos`,
    `${selected} selected · ${enable} to enable · ${disable} to disable · ${shown} shown`));
   reset.disabled=busy||enable+disable===0;
  };
  const syncChoices=()=>{
   for(const {id,toggle} of rows)toggle.setValue(choices[id]);
   update();
  };
  for(const [id,pt,en,descriptionPt,descriptionEn] of WRITER_MODULES){
   const setting=new Setting(list).setName(writerUi(pt,en)).setDesc(writerUi(descriptionPt,descriptionEn));
   const row=setting.settingEl,search=writerV13SearchText([id,pt,en,descriptionPt,descriptionEn].join(' '));
   setting.addToggle(toggle=>{
    rows.push({id,row,search,toggle});
    toggle.setValue(choices[id]).onChange(value=>{
     if(busy)return;
     const hadFocus=row.contains?.(row.ownerDocument?.activeElement);
     choices[id]=value;select.value='custom';update();
     if(hadFocus&&row.hidden)preview.focus?.();
    });
   });
  }
  writerSettingsLabelControls(list);
  select.addEventListener('change',()=>{
   if(select.value!=='custom')choices=writerQuickStartChoices(plugin.settings,select.value);
   syncChoices();
  });
  filter.addEventListener('input',update);
  preview.addEventListener('change',update);
  root.createEl('p',{cls:'writer-v137-quick-start-note',text:writerUi('Você pode mudar essas escolhas em Geral → Recursos. Conexões de IA são configuradas separadamente; esta tela não envia texto nem testa serviços.','You can change these choices in General → Features. AI connections are configured separately; this screen does not send text or test services.')});
  const footer=root.createDiv({cls:'writer-v137-quick-start-footer'});
  const reset=footer.createEl('button',{text:writerUi('Usar escolhas atuais','Use current choices'),attr:{type:'button'}});
  reset.addEventListener('click',()=>{
   current=writerQuickStartChoices(plugin.settings);
   choices={...current};select.value='custom';preview.value='all';syncChoices();select.focus?.();
  });
  const later=footer.createEl('button',{text:initial?writerUi('Configurar depois','Set up later'):writerUi('Cancelar','Cancel'),attr:{type:'button'}});
  later.addEventListener('click',()=>{if(!busy)modal.close();});
  const apply=footer.createEl('button',{cls:'mod-cta',text:writerUi('Aplicar escolhas','Apply choices'),attr:{type:'button'}});
  const setBusy=value=>{
   busy=value;
   for(const control of [select,filter,preview,later,apply])control.disabled=value;
   for(const {toggle} of rows)toggle.setDisabled?.(value);
   update();
  };
  apply.addEventListener('click',async()=>{
   if(busy||!active())return;setBusy(true);
   try{const applied=await writerQuickStartApply(plugin,choices);if(!active()||applied===false)return;finished=true;modal.close();plugin.writerSettingsTab?.display?.();}
   catch(error){if(active())new Notice(String(error?.message||error));}
   finally{if(active())setBusy(false);}
  });
  update();
 };
 modal.onClose=()=>{
  closed=true;
  if(plugin._writerQuickStartModal===modal)plugin._writerQuickStartModal=null;
  if(initial&&!finished&&!plugin._writerQuickStartStopped)void writerQuickStartDefer(plugin);
  modal.contentEl.empty();
 };
 modal.open();return modal;
}
function writerQuickStartRegister(plugin,firstInstall){
 plugin._writerQuickStartStopped=false;
 plugin.addCommand({id:'v137-quick-start',name:writerUi('Configuração inicial: abrir','Quick start: open'),callback:()=>writerQuickStartOpen(plugin)});
 let stopped=false;
 plugin.register?.(()=>{stopped=true;plugin._writerQuickStartStopped=true;plugin._writerQuickStartModal?.close();});
 if(!firstInstall)return;
 const open=()=>{if(!stopped&&!plugin.settings.quickStart)writerQuickStartOpen(plugin,true);};
 if(typeof plugin.app.workspace.onLayoutReady==='function')plugin.app.workspace.onLayoutReady(open);
 else open();
}
