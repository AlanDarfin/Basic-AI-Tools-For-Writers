'use strict';
/* Basic AI v4 RC — opt-in module visibility, persisted independently of data. */
const WRITER_MODULES=[
 ['dictionary','Dicionário e definições','Dictionary & definitions','Consultas locais/online, sinônimos e antônimos.','Local/online lookup, synonyms and antonyms.'],
 ['translation','Tradutor','Translator','Oculta tradução do menu, da seleção e do painel.','Hides translation in sidebar and selection menus.'],
 ['chat','Assistente de escrita','Writing assistant','Oculta o chat e ações que abrem o assistente.','Hides chat and assistant shortcuts.'],
 ['review','Revisão e LanguageTool','Review & LanguageTool','Oculta revisão gramatical, estilo e leitor beta.','Hides grammar, style and beta reader.'],
 ['projects','Livros e projetos','Books and projects','Oculta o painel e os atalhos de projetos.','Hides project pane and shortcuts.'],
 ['writingWidgets','Widgets e blocos interativos','Widgets & interactive blocks','Colunas, progresso, campos YAML e widgets.','Columns, progress, YAML fields and widgets.'],
 ['timelineBlocks','Timelines em Markdown','Markdown timelines','Cronologias verticais e horizontais, temas, imagens e filtros.','Vertical and horizontal timelines, themes, images and filters.'],
 ['zoteroIntegration','Integração de citações Zotero','Zotero quote integration','Destaques de notas importadas como citações.','Imported-note highlights as quotes.'],
 ['styleMate','Estilos de leitura','Reading styles','Tipografia e largura personalizadas por nota.','Scoped note typography and width.'],
 ['sessionNotes','Rascunhos de sessão','Session drafts','Rascunhos temporários em memória.','Ephemeral in-memory drafts.'],
 ['virtualContent','Conteúdo dinâmico','Dynamic content','Markdown por pasta, tag ou propriedade e navegação automática de capítulos.','Markdown by folder, tag or property and automatic chapter navigation.'],
 ['bookNavigation','Navegação de capítulos','Chapter navigation','Capítulos e subcapítulos na ordem do índice do projeto.','Chapter and subchapter navigation following the project index.'],
 ['tools','Ferramentas de escrita','Writing tools','Oculta a barra lateral complementar.','Hides supplementary tools pane.'],
 ['imageCaptions','Legendas de imagens','Image captions','Descrições breves em imagens Markdown.','Short descriptions below Markdown images.'],
 ['fictionalChats','Conversas fictícias','Fictional chats','Mensagens em balões com avatares opcionais.','Chat bubbles with optional avatars.'],
 ['calendar','Calendário e eventos','Calendar and events','Agenda local de eventos em notas Markdown.','Local calendar events stored in Markdown notes.'],
 ['study','Estudos e revisão espaçada','Study and spaced repetition','Baralhos e cartões locais com revisão programada.','Local decks and scheduled flashcards.'],
 ['smartSpaces','Spaces locais','Local Spaces','Coleções virtuais por pasta, tag e propriedades com listas, quadros e tabelas.','Virtual collections from folders, tags and properties with list, board and table views.'],
 ['formatToolbar','Barra de formatação','Formatting toolbar','Ações de Markdown no editor; desligada por padrão no celular.','Markdown actions in editor; off by default on mobile.'],
 ['soundscapes','Música e ambiente','Music and ambience','Rádio e música local com controle inferior e widget na homepage (PC).','Radio and local music with status bar controls and a homepage widget (desktop).'],
 ['nativeExplorer','Explorador nativo avançado','Enhanced native explorer','Ícones, cores e visões de pastas sem substituir o painel padrão.','Icons, colors and folder views without replacing the original panel.'],
 ['writingHome','Página inicial de escrita','Writing homepage','Busca, favoritos, rascunhos e projetos.','Search, favorites, drafts and projects.'],
 ['socialBlocks','Posts e respostas','Posts and threaded replies','Posts fictícios em Markdown.','Local fictional social threads.'],
 ['mediaGallery','Galeria de mídias','Media gallery','Galeria local para imagens, vídeos, PDFs e áudio.','Local galleries for images, videos, PDFs and audio.'],
 ['inlineAI','Sugestões de IA inline','Inline AI suggestions','Continuações de texto com IA, desativadas por padrão.','AI text continuations, off by default.'],
 ['complements','Autocomplete','Autocomplete','Oculta sugestões locais e busca de termos.','Hides local word suggestions and indexing controls.'],
 ['variants','Variantes','Writing variants','Oculta comparações e variantes de frases.','Hides writing variants.'],
 ['diff','Diff e perfis','Diff & profiles','Oculta revisão seletiva.','Hides selective review.'],
 ['snapshots','Histórico de versões','Version history','Oculta atalhos de snapshots; não apaga backups.','Hides snapshot shortcuts; never deletes backups.'],
 ['tts','Leitura em voz alta','Read aloud','Oculta o leitor e seus controles.','Hides speech controls.'],
 ['unicode','Unicode','Unicode','Oculta o seletor de símbolos.','Hides symbol picker.'],
 ['templates','Templates e sumário','Templates & table of contents','Oculta modelos e sumários.','Hides templates and table of contents.'],
 ['mentions','Menções','Mentions','Oculta menções de notas.','Hides note mentions.'],
 ['comments','Comentários','Comments','Oculta os comentários dos projetos; mantém seus dados.','Hides project comments; keeps existing data.'],
 ['wordwise','Ações de escrita com IA','AI writing actions','Oculta ações de escrita com IA e seus menus.','Hides AI writing actions.'],
 ['typewriter','Foco e sons de digitação','Focus & typing sounds','Modo máquina de escrever, foco e sons opcionais do teclado.','Typewriter mode, focus and optional typing sounds.'],
 ['cursorMemory','Lembrar posição do cursor','Remember cursor position','Salva e restaura posição, seleção e rolagem por nota.','Saves and restores cursor, selection and scroll per note.'],
 ['keyshots','Atalhos do editor','Editor shortcuts','Navegação e transformação de linhas por atalhos no PC.','Desktop keyboard navigation and line actions.'],
 ['extendedSyntax','Formatação de texto','Text formatting','Formatação Markdown com delimitadores estendidos.','Extra Markdown delimiters and rendering.'],
 ['pandocSyntax','Listas e blocos avançados','Advanced lists and blocks','Listas especiais, exemplos, definições e blocos.','Fancy lists, examples, definitions and blocks.'],
 ['easyTyping','Digitação assistida','Typing assistance','Digitação e edição rápida, colagem e Backspace inteligentes.','Typing helpers, smart paste and Backspace.'],
 ['smartTypography','Tipografia automática','Automatic typography','Aspas curvas, travessões, reticências e símbolos tipográficos.','Curly quotes, dashes, ellipses and smart symbols.'],
 ['ruby','Anotações de pronúncia','Pronunciation annotations','Texto pequeno acima das palavras usando a sintaxe Ruby.','Small pronunciation guides above words using Ruby syntax.'],
 ['timestamps','Datas e horários localizados','Localized dates and times','Exibição localizada de marcadores de tempo.','Localized timestamp markup rendering.'],
 ['ratings','Avaliações interativas','Interactive ratings','Símbolos editáveis no Live Preview.','Interactive symbols in Live Preview.'],
 ['discordSyntax','Subtexto e spoilers','Subtext and spoilers','Subtexto -# e extensão de spoilers.','-# subtext and extended spoilers.'],
 ['linter','Revisão de formatação','Formatting review','Prévia e formatação manual com cópia de recuperação.','Previewed manual formatting with recovery copy.'],
 ['readingTime','Tempo de leitura','Reading time','Estimativa de leitura da nota e seleção.','Reading estimates for notes and selections.']
];
const WRITER_MODULE_DEFAULTS=Object.fromEntries(WRITER_MODULES.map(([id])=>[id,id!=='smartSpaces']));
function writerMergeModules(settings){
 const existing=settings.visibleModules;
 settings.visibleModules={...WRITER_MODULE_DEFAULTS,...(existing&&typeof existing==='object'&&!Array.isArray(existing)?existing:{})};
 for(const id of Object.keys(WRITER_MODULE_DEFAULTS))settings.visibleModules[id]=settings.visibleModules[id]!==false;
 return settings.visibleModules;
}
function writerModuleOn(plugin,id){return plugin?.settings?.visibleModules?.[id]!==false;}
function writerVisibleTabs(plugin,definitions){
 return definitions.filter(([id])=>writerModuleOn(plugin,id));
}
const writerModuleWrites=new WeakMap();
function writerQueueModuleWrite(plugin,save){
 const pending=writerModuleWrites.get(plugin);
 const operation=(pending?pending.then(save,save):save()).finally(()=>{
  if(writerModuleWrites.get(plugin)===operation)writerModuleWrites.delete(plugin);
 });
 writerModuleWrites.set(plugin,operation);
 return operation;
}
function writerSaveModuleChoices(plugin,choices,completeSetup=false){
 return writerQueueModuleWrite(plugin,async()=>{
  if(plugin._writerQuickStartStopped)return false;
  const settings=plugin.settings,previous=settings.visibleModules,previousStart=settings.quickStart;
  const next={...previous};
  for(const [id] of WRITER_MODULES)if(typeof choices?.[id]==='boolean')next[id]=choices[id];
  settings.visibleModules=next;
  const complete={version:1,status:'complete'};
  if(completeSetup)settings.quickStart=complete;
  try{await plugin.saveSettings();}
  catch(error){
   if(settings.visibleModules===next)settings.visibleModules=previous;
   if(completeSetup&&settings.quickStart===complete)settings.quickStart=previousStart;
   throw error;
  }
  if(plugin._writerQuickStartStopped)return false;
  if(completeSetup)plugin.writerV4Extras?.resetTypewriterHighlights?.();
  plugin.refreshModuleVisibility?.();
  return true;
 });
}
function writerModuleSearchTerms(query){return writerV13SearchText(query).split(/\s+/).filter(Boolean);}
function writerDiagnostics(plugin){
 const app=plugin.app,settings=plugin.settings,checks=[];
 const count=app.vault.getMarkdownFiles?.().length??0;
 checks.push([writerUi('Versão do plugin','Plugin version'),String(plugin.manifest?.version||'?')]);
 checks.push([writerUi('Plataforma','Platform'),app.isMobile?writerUi('Android/iOS (móvel)','Mobile'):writerUi('Desktop','Desktop')]);
 checks.push([writerUi('Notas Markdown','Markdown notes'),String(count)]);
 checks.push([writerUi('Módulos visíveis','Visible modules'),Object.keys(WRITER_MODULE_DEFAULTS).filter(id=>writerModuleOn(plugin,id)).length+'/'+Object.keys(WRITER_MODULE_DEFAULTS).length]);
 checks.push(['LanguageTool',writerModuleOn(plugin,'review')
  ?(settings.reviewEngine==='external'?
    (typeof writerLanguageToolState==='function'&&writerLanguageToolState(plugin).canCheck?
     writerUi('Plugin externo ativo; preferências próprias','External plugin active; independent preferences'):
     writerUi('Plugin externo indisponível ou integração desativada','External plugin unavailable or bridge disabled')):
    settings.autoGrammar?.enabled===false?writerUi('Manual','Manual'):writerUi('Automático quando Revisão está aberta','Automatic while Review is open'))
  :writerUi('Oculto','Hidden')]);
 const endpoint=String(settings.reviewEngine==='external'?
  (typeof writerLanguageToolActive==='function'&&typeof writerLanguageToolOptions==='function'?
    (()=>{const active=writerLanguageToolActive(plugin);return writerLanguageToolOptions(active.descriptor,active.instance)?.serverUrl||'';})():
    typeof writerLanguageToolInstalled==='function'?writerLanguageToolInstalled(plugin)?.settings?.options?.serverUrl||'':''):
  settings.reviewEndpoint||'');
 let safeEndpoint=writerUi('Não configurado','Not configured');
 try{const url=new URL(endpoint);safeEndpoint=url.protocol==='https:'||settings.reviewEngine==='external'&&url.protocol==='http:'?
  url.origin:writerUi('URL não HTTPS','Non-HTTPS URL');}catch(_){}
 checks.push([settings.reviewEngine==='external'?writerUi('Servidor do plugin LanguageTool','LanguageTool plugin server'):
  writerUi('Servidor LanguageTool','LanguageTool server'),safeEndpoint]);
 checks.push([writerUi('Provedores de IA','AI providers'),Object.entries(settings.aiKeys||{}).filter(([_,v])=>Boolean(v)).length+writerUi(' com chave configurada',' configured keys')]);
 const nativeSpeech=typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance!=='undefined';
 checks.push(['TTS',!writerModuleOn(plugin,'tts')?writerUi('Oculto','Hidden'):
  nativeSpeech?writerUi('API Web Speech disponível','Web Speech API exposed'):writerUi('API Web Speech indisponível','Web Speech API unavailable')]);
 checks.push([writerUi('Snapshots','Snapshots'),settings.snapshots?.enabled===false?writerUi('Desativados','Disabled'):writerUi('Ativos','Active')]);
 return checks;
}
function writerRenderModuleSettings(plugin,panel){
 panel.createEl('p',{text:writerUi('Personalize os recursos que aparecem nas abas, menus e atalhos. Suas preferências e seus dados ficam salvos quando um recurso é desativado.','Choose the features shown in tabs, menus and shortcuts. Turning off a feature keeps its settings and data.'),cls:'dictionary-muted'});
 const controls=panel.createDiv({cls:'writer-v13-module-controls'});
 const label=writerUi('Buscar recurso…','Find a feature…');
 const filter=controls.createEl('input',{cls:'writer-v13-module-filter',attr:{type:'search',placeholder:label,'aria-label':label}});
 filter.value=plugin.writerModuleFilterQuery||'';
 const state=controls.createEl('select',{attr:{'aria-label':writerUi('Filtrar por estado do recurso','Filter by feature status')}});
 for(const [id,pt,en] of [['all','Todos os recursos','All features'],['enabled','Só ativos','Enabled only'],['disabled','Só inativos','Disabled only']]){
  state.createEl('option',{text:writerUi(pt,en),attr:{value:id}});
 }
 state.value=plugin.writerModuleFilterState||'all';
 const reset=controls.createEl('button',{text:writerUi('Limpar filtros','Clear filters'),attr:{type:'button','data-settings-clear-module-filters':''}});
 const status=panel.createEl('p',{cls:'dictionary-muted',attr:{role:'status'}});
 const rows=[];
 for(const [id,pt,en,descPt,descEn] of WRITER_MODULES){
  const row=panel.createDiv({cls:'writer-v13-module-row'});
  rows.push({id,row,search:writerV13SearchText([id,pt,en,descPt,descEn].join(' '))});
  let saving=false;
  new Setting(row).setName(writerUi(pt,en)).setDesc(writerUi(descPt,descEn))
   .addToggle(t=>t.setValue(writerModuleOn(plugin,id)).onChange(async value=>{
    if(saving)return;
    saving=true;
    t.setDisabled?.(true);
    try{await writerSaveModuleChoices(plugin,{[id]:value});}
    catch(error){
     if(!plugin._writerQuickStartStopped)new Notice(writerUi('Não foi possível salvar a alteração do recurso.','Could not save the feature change.'));
     console.error('[Basic] Feature settings:',error);
    }
    finally{
     saving=false;
     if(!plugin._writerQuickStartStopped&&row.isConnected!==false){
      const hadFocus=row.contains?.(row.ownerDocument?.activeElement);
      t.setValue(writerModuleOn(plugin,id));
      t.setDisabled?.(false);
      update();
      if(hadFocus&&row.hidden)state.focus?.();
     }
    }
   }));
 }
 const update=()=>{
  plugin.writerModuleFilterQuery=filter.value;
  plugin.writerModuleFilterState=state.value;
  const terms=writerModuleSearchTerms(filter.value);
  let shown=0,enabledCount=0;
  for(const {id,row,search} of rows){
   const enabled=writerModuleOn(plugin,id);
   if(enabled)enabledCount++;
   const statusMatches=state.value==='all'||(state.value==='enabled'&&enabled)||(state.value==='disabled'&&!enabled);
   row.hidden=!statusMatches||!terms.every(term=>search.includes(term));
   if(!row.hidden)shown++;
  }
  const disabledCount=rows.length-enabledCount;
  status.setText(writerUi(
   `${enabledCount} ativos · ${disabledCount} inativos · ${shown} exibidos`,
   `${enabledCount} enabled · ${disabledCount} disabled · ${shown} shown`));
  reset.disabled=!filter.value&&state.value==='all';
 };
 reset.addEventListener('click',()=>{
  filter.value='';state.value='all';update();filter.focus?.();
 });
 filter.addEventListener('input',update);
 state.addEventListener('change',update);
 update();
}
function writerRenderDiagnostics(plugin,panel){
 panel.createEl('h3',{text:writerUi('Diagnóstico','Diagnostics')});
 panel.createEl('p',{text:writerUi('Informações locais sem revelar chaves de API. O diagnóstico não envia dados para serviços externos.','Local status without revealing API keys. Diagnostics do not send requests to external services.'),cls:'dictionary-muted'});
 const table=panel.createDiv({cls:'writer-diagnostics'});
 for(const [label,value] of writerDiagnostics(plugin)){
  const row=table.createDiv({cls:'writer-diagnostic-item'});
  row.createSpan({text:label,cls:'writer-diagnostic-label'});
  row.createSpan({text:value,cls:'writer-diagnostic-value'});
 }
 new Setting(panel).setName(writerUi('Atualizar informações','Refresh information'))
  .addButton(b=>b.setButtonText(writerUi('Atualizar','Refresh')).onClick(()=>{
   table.empty();
   for(const [label,value] of writerDiagnostics(plugin)){
    const row=table.createDiv({cls:'writer-diagnostic-item'});
    row.createSpan({text:label,cls:'writer-diagnostic-label'});
    row.createSpan({text:value,cls:'writer-diagnostic-value'});
   }
  }));
 new Setting(panel).setName(writerUi('Recuperar dicionário da v1','Recover v1 dictionary'))
  .setDesc(writerUi('Procure a nota Markdown de dicionário nas configurações do plugin antigo.',
   'Find the Markdown dictionary note in the older plugin’s settings.'))
  .addButton(button=>button.setButtonText(writerUi('Procurar nota','Find note'))
   .onClick(()=>writerV106LegacyDictionaryInspector(plugin)));
}
