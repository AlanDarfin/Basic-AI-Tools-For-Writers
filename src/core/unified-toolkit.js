'use strict';
/* Basic v12: compatibility-first toolkit integrations.
 * Original code; inspired by Ultimate Toolkit, Visual Kit, Snailkit, dropit,
 * Syncthing Integration/Manager, Obsidian Git and FIT. No upstream code vendored.
 * Native features operate without companion plugins; sensitive transports and
 * cryptographic functions are deliberately NOT emulated.
 */
const WRITER_V12_COMPANIONS=[
 {id:'ahmed-toolkit',name:'Ultimate Toolkit',role:'toolkit',mobile:true},
 {id:'visual-kit',name:'Visual Kit',role:'visual',mobile:false},
 {id:'snailkit',name:'Snailkit',role:'notes',mobile:true},
 {id:'dropit',name:'dropit',role:'transfer',mobile:true},
 {id:'syncthing-integration',name:'Syncthing Integration',role:'sync',mobile:true},
 {id:'syncthing-manager',name:'Syncthing Manager',role:'sync',mobile:true},
 {id:'obsidian-git',name:'Obsidian Git',role:'sync',mobile:true},
 {id:'fit',name:'FIT',role:'sync',mobile:true}
];
const WRITER_V12_SYNC=['none','syncthing-manager','syncthing-integration','obsidian-git','fit'];
function writerV12Config(plugin){
 const original=plugin.settings.v12Toolkit;
 const old=original&&typeof original==='object'&&!Array.isArray(original)?original:{};
 // Settings controls and open menus retain this object between input events.
 // Normalize it in place so another feature read cannot discard their edits.
 const cfg=plugin.settings.v12Toolkit=Object.assign(old,{
  enabled:true,palette:true,imageTools:true,taskNavigator:true,localInbox:true,secureNotes:false,selectionTools:false,
  folderFocus:true,integrations:true,syncProvider:'none',maxTaskFiles:250,
  captureFolder:'Inbox',brainstormFolder:'Basic Brainstorms',openCapturedNote:true,
  ...old
 });
 if(!WRITER_V12_SYNC.includes(cfg.syncProvider))cfg.syncProvider='none';
 cfg.maxTaskFiles=Math.max(25,Math.min(1000,Number(cfg.maxTaskFiles)||250));
 cfg.captureFolder=writerV12CaptureFolder(cfg.captureFolder)||'Inbox';
 cfg.brainstormFolder=writerV12CaptureFolder(cfg.brainstormFolder)||'Basic Brainstorms';
 cfg.openCapturedNote=cfg.openCapturedNote!==false;
 return cfg;
}
function writerV12On(plugin,key){
 const cfg=writerV12Config(plugin);
 return cfg.enabled!==false&&cfg[key]!==false;
}
function writerV12CompanionInstalled(plugin,id){
 return !!plugin.app.plugins?.plugins?.[id];
}
function writerV12Commands(plugin,id){
 const list=plugin.app.commands?.listCommands?.()||Object.values(plugin.app.commands?.commands||{});
 return list.filter(cmd=>typeof cmd.id==='string'&&
  (cmd.id.startsWith(id+':')||cmd.id.startsWith(id+'-')||cmd.id===id)).slice(0,70);
}
function writerV12Item(pt,en,kind,value){
 return {name:writerUi(pt,en),kind,value};
}
function writerV12PaletteItems(){
 const items=[
  writerV12Item('Negrito','Bold','wrap','**'),writerV12Item('Itálico','Italic','wrap','*'),
  writerV12Item('Riscado','Strikethrough','wrap','~~'),writerV12Item('Realce','Highlight','wrap','=='),
  writerV12Item('Código inline','Inline code','wrap','&#96;'),
  writerV12Item('Sobrescrito','Superscript','wrap','<sup>|</sup>'),
  writerV12Item('Subscrito','Subscript','wrap','<sub>|</sub>'),
  writerV12Item('Citação','Quote','line','> '),
  writerV12Item('Lista de marcadores','Bullet list','line','- '),
  writerV12Item('Lista numerada','Numbered list','line','1. '),
  writerV12Item('Lista de tarefas','Task list','line','- [ ] '),
  writerV12Item('Linha divisória','Horizontal rule','insert','\n---\n'),
  writerV12Item('Divisor pontilhado','Dotted divider','insert','\n· · ·\n'),
  writerV12Item('Divisor longo','Long divider','insert','\n━━━━━━━━━━━━\n'),
  writerV12Item('Bloco de código','Code fence','block','code'),
  writerV12Item('Bloco matemático','Math block','block','math'),
  writerV12Item('Tabela básica','Basic table','insert','\n| Coluna 1 | Coluna 2 |\n| --- | --- |\n| Valor | Valor |\n'),
  writerV12Item('Data atual','Today','date','date'),
  writerV12Item('Hora atual','Current time','date','time'),
  writerV12Item('Texto da direita para a esquerda','Right-to-left paragraph','wrap','<div dir="rtl">|</div>')
 ];
 for(let i=1;i<=6;i++)items.push(writerV12Item('Título '+i,'Heading '+i,'line','#'.repeat(i)+' '));
 for(const [key,pt,en] of [
  ['note','Nota','Note'],['tip','Dica','Tip'],['info','Informação','Info'],
  ['warning','Aviso','Warning'],['danger','Perigo','Danger'],
  ['success','Sucesso','Success'],['question','Pergunta','Question'],
  ['quote','Citação','Quote'],['example','Exemplo','Example'],['summary','Resumo','Summary'],
  ['bug','Bug','Bug'],['todo','Tarefa','Todo'],['abstract','Resumo breve','Abstract'],
  ['failure','Falha','Failure'],['important','Importante','Important']
 ])items.push(writerV12Item('Callout: '+writerUi(pt,en),'Callout: '+en,'callout',key));
 items.push(
  writerV12Item('Link interno','Internal wiki link','wrap','[[|]]'),
  writerV12Item('Link externo','External Markdown link','wrap','[|](https://example.com)'),
  writerV12Item('Sublinhado','Underline','wrap','<u>|</u>'),
  writerV12Item('Texto pequeno','Small text','wrap','<small>|</small>'),
  writerV12Item('Tecla de atalho','Keyboard key','wrap','<kbd>|</kbd>'),
  writerV12Item('Abreviação','Abbreviation','wrap','<abbr>|</abbr>'),
  writerV12Item('Comentário oculto','Obsidian comment','wrap','%%|%%'),
  writerV12Item('Detalhes recolhíveis','Collapsible details','wrap','<details><summary>Resumo</summary>|</details>'),
  writerV12Item('Texto centralizado','Centered text','wrap','<div align="center">|</div>'),
  writerV12Item('Texto à direita','Right-aligned text','wrap','<div align="right">|</div>'),
  writerV12Item('Texto à esquerda','Left-aligned text','wrap','<div align="left">|</div>'),
  writerV12Item('Bloco SQL','SQL code fence','insert','\n~~~sql\n\n~~~\n'),
  writerV12Item('Bloco JSON','JSON code fence','insert','\n~~~json\n{}\n~~~\n'),
  writerV12Item('Bloco Python','Python code fence','insert','\n~~~python\n\n~~~\n'),
  writerV12Item('Bloco JavaScript','JavaScript code fence','insert','\n~~~javascript\n\n~~~\n'),
  writerV12Item('Bloco de aviso HTML','HTML notice','wrap','<aside>|</aside>'),
  writerV12Item('Marcador de nota','Footnote marker','insert','[^1]'),
  writerV12Item('Definição de nota de rodapé','Footnote definition','insert','\n[^1]: \n')
 );
 for(const [id,pt,en] of [
  ['goal','Meta','Goal'],['idea','Ideia','Idea'],['remember','Lembrete','Reminder'],
  ['blocker','Bloqueio','Blocker'],['command','Comando','Command'],['config','Configuração','Config']
 ])items.push(writerV12Item('Callout: '+writerUi(pt,en),'Callout: '+en,'callout',id));
 return items;
}
function writerV12Transform(editor,item){
 const selected=editor.getSelection()||'';
 if(item.kind==='wrap'){
  const parts=item.value.split('|');
  const left=parts.length===2?parts[0]:item.value.replace('&#96;','&#96;');
  const right=parts.length===2?parts[1]:left;
  const clean=text=>text.replaceAll('&#96;',String.fromCharCode(96));
  editor.replaceSelection(clean(left)+selected+clean(right));
 }else if(item.kind==='line'){
  editor.replaceSelection((selected||writerUi('Texto','Text')).split('\n').map(line=>item.value+line).join('\n'));
 }else if(item.kind==='insert')editor.replaceSelection(item.value.replaceAll('&#96;',String.fromCharCode(96)));
 else if(item.kind==='date'){
  const now=new Date();
  editor.replaceSelection(item.value==='time'?now.toLocaleTimeString():now.toLocaleDateString());
 }else if(item.kind==='block'){
  const fence=item.value==='math'?'$$':String.fromCharCode(96).repeat(3);
  editor.replaceSelection(fence+'\n'+selected+'\n'+fence);
 }else if(item.kind==='callout'){
  editor.replaceSelection('> [!'+item.value+']\n'+
   (selected||writerUi('Conteúdo','Content')).split('\n').map(x=>'> '+x).join('\n'));
 }
}
function writerV12OpenPalette(plugin,editor){
 if(!writerV12On(plugin,'palette'))return;
 if(!editor){new Notice(writerUi('Abra uma nota no editor.','Open a note in edit mode.'));return;}
 class Palette extends FuzzySuggestModal{
  getItems(){return writerV12PaletteItems();}
  getItemText(item){return item.name;}
  onChooseItem(item){writerV12Transform(editor,item);}
 }
 const modal=new Palette(plugin.app);
 modal.setPlaceholder(writerUi('Pesquisar formatação, callouts e inserções...','Search formatting, callouts and inserts...'));
 modal.open();
}
function writerV12NormalizeEmbeds(source,width){
 let count=0;
 const next=String(source||'').replace(/!\[\[([^\]\r\n]+)\]\]/g,(whole,inside)=>{
  const bits=inside.split('|'),path=bits.shift();
  if(!/\.(png|jpe?g|gif|webp|svg|bmp|avif)(?:#[^\]]*)?$/i.test(path.trim()))return whole;
  const aliases=bits.filter(s=>!/^\d{2,5}(?:x\d{2,5})?$/.test(s.trim()));
  count++;
  return '![['+[path,...aliases,String(width)].join('|')+']]';
 });
 return {next,count};
}
function writerV12NormalizeImageCommand(plugin,editor){
 if(!writerV12On(plugin,'imageTools')||!editor)return;
 const selected=editor.getSelection(),before=editor.getValue();
 if(!selected){new Notice(writerUi('Selecione um trecho contendo imagens incorporadas.','Select a passage containing embedded images.'));return;}
 const modal=new Modal(plugin.app);
 modal.titleEl.setText(writerUi('Padronizar largura das imagens','Normalize image widths'));
 modal.contentEl.createEl('p',{text:writerUi(
  'Somente imagens ![[arquivo.png]] da seleção. Visualize a quantidade e confirme antes de editar.',
  'Only ![[file.png]] images in the selection. Review the count before changing Markdown.')});
 const range=modal.contentEl.createEl('input',{attr:{type:'number',min:'80',max:'2400',value:'480','aria-label':'Width in pixels'}});
 const preview=modal.contentEl.createEl('p');
 const render=()=>{const width=Math.round(Number(range.value)||0),res=writerV12NormalizeEmbeds(selected,width);
  preview.setText((width>=80&&width<=2400?res.count:0)+' '+writerUi('imagens para alterar','images to change'));};
 range.addEventListener('input',render);render();
 new Setting(modal.contentEl).addButton(b=>b.setButtonText(writerUi('Aplicar','Apply')).setCta().onClick(()=>{
  const width=Math.round(Number(range.value));
  if(width<80||width>2400){new Notice(writerUi('Use 80–2400 px.','Use 80–2400 px.'));return;}
  const res=writerV12NormalizeEmbeds(selected,width);
  if(!res.count)return;
  if(editor.getValue()!==before||editor.getSelection()!==selected){
   new Notice(writerUi('A seleção mudou; operação cancelada.','The selection changed; operation cancelled.'));return;
  }
  editor.replaceSelection(res.next);modal.close();
 }));
 modal.open();
}
function writerV12Lightbox(plugin,original){
 if(!writerV12On(plugin,'imageTools'))return;
 const modal=new Modal(plugin.app);
 modal.titleEl.setText(writerUi('Visualizador de imagem','Image viewer'));
 const wrapper=modal.contentEl.createDiv();
 wrapper.style.cssText='overflow:auto;max-height:70vh;text-align:center;';
 const img=wrapper.createEl('img',{attr:{src:original.currentSrc||original.src,alt:original.alt||''}});
 img.style.cssText='max-width:100%;height:auto;object-fit:contain;';
 let width=100,rotate=0;
 const apply=()=>{img.style.width=width+'%';img.style.transform='rotate('+rotate+'deg)';};
 const controls=modal.contentEl.createDiv({cls:'modal-button-container'});
 for(const [label,delta,action] of [['−',-15,'size'],['+',15,'size'],['↻',90,'rotate'],['↺',0,'reset']]){
  controls.createEl('button',{text:label,attr:{type:'button'}}).addEventListener('click',()=>{
   if(action==='size')width=Math.max(25,Math.min(200,width+delta));
   else if(action==='rotate')rotate=(rotate+delta)%360;
   else {width=100;rotate=0;}
   apply();
  });
 }
 modal.contentEl.createEl('p',{cls:'setting-item-description',text:writerUi(
  'Ajustes apenas no visualizador. Para gravar uma largura no Markdown, use a opção de normalização.',
  'Viewer-only adjustments. Use the width normalization command to persist sizes in Markdown.')});
 modal.open();
}
function writerV12RegisterImageViewer(plugin){
 if(!writerV12On(plugin,'imageTools'))return;
 plugin.registerMarkdownPostProcessor((root)=>{
  if(!writerV12On(plugin,'imageTools'))return;
  for(const img of root.querySelectorAll('img:not([data-basic-v12-image])')){
   img.dataset.basicV12Image='true';
   img.setAttribute('title',writerUi('Toque para ampliar','Tap to enlarge'));
   img.addEventListener('click',event=>{
    if(!writerV12On(plugin,'imageTools'))return;
    if(typeof writerCompanionEnabled==='function'&&writerCompanionEnabled(plugin,'ahmed-toolkit')&&plugin.app.plugins.plugins['ahmed-toolkit']?.settings?.enableImageControl===true)return;
    event.preventDefault();event.stopPropagation();
    writerV12Lightbox(plugin,img);
   });
  }
 });
}
function writerV12TaskLines(source){
 // One parser for every vault task surface: the dashboard scanner already
 // excludes frontmatter, fences and comments and understands numbered lists.
 return writerV1391TaskScan(source).tasks.slice(0,150)
  .map(task=>({done:task.done,text:task.text.slice(0,350)}));
}
async function writerV12OpenTasks(plugin){
 if(typeof writerV12TaskWorkbench==='function')return writerV12TaskWorkbench(plugin);
 if(!writerV12On(plugin,'taskNavigator'))return;
 const modal=new Modal(plugin.app);
 modal.titleEl.setText(writerUi('Tarefas do cofre','Vault tasks'));
 const status=modal.contentEl.createEl('p',{text:writerUi('Lendo tarefas locais...','Reading local tasks...')});
 const host=modal.contentEl.createDiv();modal.open();
 const files=plugin.app.vault.getMarkdownFiles().slice(0,writerV12Config(plugin).maxTaskFiles);
 const results=[];
 try{
  for(let i=0;i<files.length;i+=10){
   const group=files.slice(i,i+10);
   const rows=await Promise.all(group.map(async file=>({file,content:await plugin.app.vault.cachedRead(file).catch(()=>null)})));
   if(!modal.contentEl.isConnected)return;
   for(const row of rows)if(row.content!==null)
    for(const task of writerV12TaskLines(row.content))results.push({file:row.file,...task});
  }
  results.sort((a,b)=>Number(a.done)-Number(b.done));
  status.setText(results.length+' '+writerUi('tarefas em','tasks across')+' '+files.length+' '+writerUi('notas (somente leitura)','notes (read-only)'));
  if(!results.length)host.createEl('p',{text:writerUi('Nenhuma tarefa encontrada.','No tasks found.')});
  for(const task of results.slice(0,150)){
   const line=host.createEl('button',{cls:'clickable-icon',attr:{type:'button',style:'display:block;text-align:left;width:100%;height:auto;white-space:normal;padding:8px;'}});
   line.setText((task.done?'☑ ':'☐ ')+task.text+' — '+task.file.basename);
   line.addEventListener('click',()=>{modal.close();void plugin.app.workspace.getLeaf(false).openFile(task.file);});
  }
 }catch(error){status.setText(writerUi('Não foi possível ler as tarefas: ','Could not scan tasks: ')+String(error.message||error));}
}
function writerV12SafeName(name){
 return String(name||'').trim().replace(/[\\/:*?"<>|#\[\]\x00-\x1f]/g,' ').replace(/\s+/g,' ').trim().slice(0,70)||'Captured';
}
function writerV12CaptureFolder(value){
 if(typeof value!=='string')return null;
 const path=value.trim();
 if(path==='/')return path;
 const clean=path.replace(/\/+$/,'');
 if(path.length>180||/[\\:*?"<>|\x00-\x1f]/.test(path)||
  (path&&clean.split('/').some(part=>!part.trim()||part.trim()==='.'||part.trim()==='..')))return null;
 return clean;
}
async function writerV12CreateNote(plugin,folder,title,body,options={}){
 const vault=plugin.app.vault;
 // Check every segment so nested destinations work and a concurrent creator can win safely.
 let parent='';
 for(const part of folder==='/'?[]:folder.split('/')){
  parent=parent?parent+'/'+part:part;
  if(!vault.getAbstractFileByPath(parent)){
   try{await vault.createFolder(parent);}
   catch(error){if(!(vault.getAbstractFileByPath(parent) instanceof TFolder))throw error;}
  }
  if(!(vault.getAbstractFileByPath(parent) instanceof TFolder))
   throw Error(writerUi('O destino contém um arquivo: ','A file occupies the destination: ')+parent);
 }
 const now=new Date();
 const date=now.toISOString().slice(0,16).replace('T',' ').replace(':','-');
 const base=(parent?parent+'/':'')+date+' '+writerV12SafeName(title);
 for(let number=1;number<=1000;number++){
  const path=base+(number>1?' '+number:'')+'.md';
  if(vault.getAbstractFileByPath(path))continue;
  let file;
  try{file=await vault.create(path,String(body??''));}
  catch(error){if(!vault.getAbstractFileByPath(path))throw error;continue;}
  if(options.open!==false)await plugin.app.workspace.getLeaf(false).openFile(file);
  return file;
 }
 throw Error(writerUi('Não foi possível encontrar um nome de arquivo livre.','Could not find an available filename.'));
}
function writerV12Capture(plugin,brainstorm){
 if(!writerV12On(plugin,'localInbox'))return;
 const cfg=writerV12Config(plugin),folder=brainstorm?cfg.brainstormFolder:cfg.captureFolder;
 const untitled=brainstorm?writerUi('Sessão de ideias','Brainstorm'):writerUi('Captura','Capture');
 const modal=new Modal(plugin.app);
 modal.titleEl.setText(brainstorm?writerUi('Nova chuva de ideias','New brainstorm'):writerUi('Captura rápida','Quick capture'));
 const form=modal.contentEl.createEl('form',{cls:'writer-capture-form'});
 const titleLabel=form.createEl('label',{text:writerUi('Título (opcional)','Title (optional)')});
 const title=titleLabel.createEl('input',{attr:{type:'text',placeholder:untitled,maxlength:'70'}});
 const bodyLabel=form.createEl('label',{text:writerUi('Conteúdo','Content')});
 const body=bodyLabel.createEl('textarea',{attr:{rows:'7',required:''}});
 const destination=folder==='/'?writerUi('Raiz do cofre','Vault root'):folder;
 form.createEl('p',{cls:'setting-item-description',text:writerUi('Destino: ','Destination: ')+destination});
 const submit=form.createEl('button',{cls:'mod-cta',text:writerUi('Criar nota','Create note'),attr:{
  type:'submit','aria-keyshortcuts':'Control+Enter Meta+Enter'
 }});
 let busy=false;
 const save=async()=>{
  if(busy)return;
  const content=body.value.trim();
  if(!content){new Notice(writerUi('Adicione algum conteúdo.','Enter some content.'));body.focus();return;}
  const heading=writerV12SafeName(title.value.trim()||untitled);
  const text=brainstorm?'# '+heading+'\n\n## '+writerUi('Ideias','Ideas')+'\n\n'+content+
   '\n\n## '+writerUi('Próximas ações','Next actions')+'\n\n- [ ] \n':'# '+heading+'\n\n'+content+'\n';
  busy=title.disabled=body.disabled=submit.disabled=true;
  let file;
  try{
   file=await writerV12CreateNote(plugin,folder,heading,text,{open:false});
  }catch(error){
   busy=title.disabled=body.disabled=submit.disabled=false;
   new Notice(writerUi('Não foi possível criar a nota: ','Could not create the note: ')+String(error.message||error));
   return;
  }
  const stillOpen=modal.contentEl.isConnected;
  if(stillOpen)modal.close();
  new Notice(writerUi('Nota criada: ','Created note: ')+file.path);
  if(stillOpen&&cfg.openCapturedNote){
   try{await plugin.app.workspace.getLeaf(false).openFile(file);}
   catch(error){new Notice(writerUi('A nota foi criada, mas não pôde ser aberta: ','The note was created but could not be opened: ')+file.path);}
  }
 };
 form.addEventListener('submit',event=>{event.preventDefault();void Promise.resolve(save()).catch(e=>console.warn('[Basic] settings save failed:',e));});
 form.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)&&!event.altKey&&!event.shiftKey&&!event.isComposing&&event.keyCode!==229){
   event.preventDefault();event.stopPropagation();void Promise.resolve(save()).catch(e=>console.warn('[Basic] settings save failed:',e));
  }
 });
 modal.open();
}
function writerV12ActiveFolder(plugin){
 const file=plugin.app.workspace.getActiveFile?.();
 const parent=file?.parent;
 return parent&&parent.path!=='/'?parent.path:'';
}
function writerV12FocusRefresh(plugin){
 const vault=plugin.app.vault;
 let focus=writerV12On(plugin,'folderFocus')?(plugin._writerV12FolderFocus||''):'';
 const target=plugin._writerV12FolderFocusFolder||vault?.getAbstractFileByPath?.(focus);
 // Keep the same folder after a rename; a removed/replaced folder ends the session.
 if(focus&&typeof TFolder==='function'&&target instanceof TFolder&&target.path&&target.path!=='/'&&vault?.getAbstractFileByPath?.(target.path)===target){
  focus=target.path;plugin._writerV12FolderFocusFolder=target;
 }else if(focus)focus='';
 plugin._writerV12FolderFocus=focus;
 if(!focus)plugin._writerV12FolderFocusFolder=null;
 const roots=plugin._writerV12FocusRoots||(plugin._writerV12FocusRoots=new Set());
 const active=new Set((plugin.app.workspace.getLeavesOfType?.('file-explorer')||[]).map(leaf=>leaf.view?.containerEl).filter(Boolean));
 for(const root of active)roots.add(root);
 for(const root of roots){
  const current=active.has(root)?focus:'';
  for(const el of root.querySelectorAll('.nav-file, .nav-folder')){
   const title=el.querySelector(':scope > .nav-file-title, :scope > .nav-folder-title');
   const path=el.getAttribute('data-path')||title?.getAttribute('data-path')||'';
   // Blank/custom rows and ancestors remain visible. No file or icon is changed.
   const keep=!current||!path||path==='/'||path===current||path.startsWith(current+'/')||current.startsWith(path+'/');
   if(!keep&&el.dataset.writerV12Hidden!=='1'){
    el.dataset.writerV12Hidden='1';
    el.dataset.writerV12Display=el.style.getPropertyValue('display');
    el.dataset.writerV12DisplayPriority=el.style.getPropertyPriority('display');
    el.style.setProperty('display','none',el.dataset.writerV12DisplayPriority);
   }else if(keep&&el.dataset.writerV12Hidden==='1'){
    // Restore only our hide; a later native styling change belongs to its owner.
    if(el.style.getPropertyValue('display')==='none'&&el.style.getPropertyPriority('display')===(el.dataset.writerV12DisplayPriority||'')){
     if(el.dataset.writerV12Display)el.style.setProperty('display',el.dataset.writerV12Display,el.dataset.writerV12DisplayPriority||'');
     else el.style.removeProperty('display');
    }
    delete el.dataset.writerV12Hidden;delete el.dataset.writerV12Display;delete el.dataset.writerV12DisplayPriority;
   }
  }
  let bar=root.querySelector('.writer-folder-focus-bar');
  if(!current){bar?.remove();if(!active.has(root))roots.delete(root);continue;}
  if(!bar){
   bar=root.createDiv({cls:'writer-folder-focus-bar',attr:{role:'group','aria-label':writerUi('Foco temporário em pasta','Temporary folder focus')}});
   bar.createSpan({cls:'writer-folder-focus-path'});
   const reset=bar.createEl('button',{cls:'writer-folder-focus-reset',attr:{type:'button'}});
   reset.addEventListener('click',()=>writerV12FolderFocus(plugin,true));
   const files=root.querySelector('.nav-files-container');
   if(files?.parentElement)files.parentElement.insertBefore(bar,files);
  }
  const path=bar.querySelector('.writer-folder-focus-path'),reset=bar.querySelector('.writer-folder-focus-reset');
  if(path.textContent!==current)path.setText(current);
  path.setAttribute('title',current);
  const label=writerUi('Mostrar todas','Show all');
  if(reset.textContent!==label)reset.setText(label);
  reset.setAttribute('aria-label',writerUi('Mostrar todas as pastas','Show all folders'));
 }
}
function writerV12FolderFocus(plugin,clear,folder){
 if(!clear&&!writerV12On(plugin,'folderFocus'))return false;
 const vault=plugin.app.vault;
 const target=clear?null:(folder||vault?.getAbstractFileByPath?.(writerV12ActiveFolder(plugin)));
 if(!clear&&!(typeof TFolder==='function'&&target instanceof TFolder&&target.path&&target.path!=='/'&&vault?.getAbstractFileByPath?.(target.path)===target)){
  new Notice(writerUi('Escolha uma pasta existente no explorador ou abra uma nota dentro dela.','Choose an existing explorer folder or open a note inside it.'));return false;
 }
 plugin._writerV12FolderFocus=clear?'':target.path;
 plugin._writerV12FolderFocusFolder=target;
 if(plugin._writerV12FocusSession?.refresh)plugin._writerV12FocusSession.refresh();else writerV12FocusRefresh(plugin);
 new Notice(clear?writerUi('Explorador completo restaurado.','Full explorer restored.'):
  writerUi('Foco temporário: ','Temporary folder focus: ')+target.path);
 return true;
}
function writerV12RegisterFocus(plugin){
 if(plugin._writerV12FocusSession)return;
 plugin._writerV12FolderFocus='';plugin._writerV12FolderFocusFolder=null;
 const workspace=plugin.app.workspace,vault=plugin.app.vault,observers=new Map(),events=[];
 let stopped=false,scheduled=false,wasFocused=false;
 const hasFocus=()=>writerV12On(plugin,'folderFocus')&&Boolean(plugin._writerV12FolderFocus);
 const schedule=()=>{
  if(stopped||scheduled||!plugin._writerV12FolderFocus)return;
  scheduled=true;Promise.resolve().then(()=>{scheduled=false;if(!stopped)run();});
 };
 const run=()=>{
  if(stopped)return;
  // Idle explorer events must not scan every row. When focus is cleared, one
  // final cleanup pass restores only Basic-owned hidden display + breadcrumbs.
  if(!hasFocus()&&!wasFocused)return;
  writerV12FocusRefresh(plugin);wasFocused=hasFocus();
  const roots=new Set((workspace.getLeavesOfType?.('file-explorer')||[]).map(leaf=>leaf.view?.containerEl).filter(Boolean));
  for(const [root,observer] of observers)if(!roots.has(root)){observer.disconnect();observers.delete(root);}
  for(const root of roots){
   if(observers.has(root))continue;
   const Observer=root.ownerDocument?.defaultView?.MutationObserver||(typeof MutationObserver!=='undefined'?MutationObserver:null);
   if(!Observer)continue;
   const files=root.querySelector('.nav-files-container')||root;
   const observer=new Observer(records=>{
    // The inline breadcrumb is outside the observed file list; its own text does
    // not produce a render loop. Only native rows and their paths are observed.
    if(records.some(record=>record.type==='attributes'||!record.target?.closest?.('.writer-folder-focus-bar')))schedule();
   });
   observer.observe(files,{childList:true,subtree:true,attributes:true,attributeFilter:['data-path']});
   observers.set(root,observer);
  }
 };
 const listen=(emitter,event,callback)=>{
  if(typeof emitter?.on!=='function')return;
  const ref=emitter.on(event,callback);events.push({emitter,ref});plugin.registerEvent?.(ref);
 };
 listen(workspace,'layout-change',run);
 listen(workspace,'file-menu',(menu,file)=>{
  if(stopped||!writerV12On(plugin,'folderFocus')||!(typeof TFolder==='function'&&file instanceof TFolder)||!file.path||file.path==='/'||vault?.getAbstractFileByPath?.(file.path)!==file)return;
  menu.addItem(item=>item.setTitle(writerUi('Focar nesta pasta','Focus this folder')).setIcon('focus').onClick(()=>writerV12FolderFocus(plugin,false,file)));
 });
 listen(vault,'rename',()=>run());
 listen(vault,'delete',file=>{
  const focused=plugin._writerV12FolderFocus;
  if(focused&&typeof TFolder==='function'&&file instanceof TFolder&&(focused===file.path||focused.startsWith(file.path+'/'))){
   plugin._writerV12FolderFocus='';plugin._writerV12FolderFocusFolder=null;
  }
  run();
 });
 const stop=()=>{
  if(stopped)return;stopped=true;
  for(const observer of observers.values())observer.disconnect();observers.clear();
  for(const {emitter,ref} of events)emitter.offref?.(ref);
  plugin._writerV12FolderFocus='';plugin._writerV12FolderFocusFolder=null;
  writerV12FocusRefresh(plugin);plugin._writerV12FocusRoots?.clear();
 };
 plugin._writerV12FocusSession={refresh:run,stop};plugin.register(stop);
 workspace.onLayoutReady?.(()=>{if(!stopped)run();});
}
function writerV12ConflictViewer(plugin){
 const files=plugin.app.vault.getFiles().filter(file=>/\.sync-conflict-/i.test(file.name)).slice(0,100);
 const modal=new Modal(plugin.app);
 modal.titleEl.setText(writerUi('Conflitos Syncthing · somente leitura','Syncthing conflicts · read-only'));
 modal.contentEl.createEl('p',{text:files.length+' '+writerUi('arquivos de conflito encontrados. Nenhum será apagado ou mesclado.','conflict files found. None will be deleted or merged.')});
 for(const file of files){
  const button=modal.contentEl.createEl('button',{text:file.path,attr:{type:'button',style:'display:block;width:100%;text-align:left;margin:6px 0;'}});
  button.addEventListener('click',async()=>{
   if(file.extension!=='md'&&file.extension!=='txt'){new Notice(writerUi('Abra o arquivo manualmente para comparar.','Open the file manually to compare.'));return;}
   const child=new Modal(plugin.app);
   child.titleEl.setText(file.name);
   const originalPath=file.path.replace(/\.sync-conflict-[^.]+(?=\.[^.]+$)/i,'');
   const original=plugin.app.vault.getAbstractFileByPath(originalPath);
   const max=50000;
   for(const [name,source] of [[writerUi('Conflito','Conflict'),file],[writerUi('Original','Original'),original]]){
    child.contentEl.createEl('h4',{text:name});
    const data=source?.extension===file.extension?await plugin.app.vault.cachedRead(source).catch(()=>null):null;
    const pre=child.contentEl.createEl('pre',{text:data===null?writerUi('Não encontrado','Not found'):data.slice(0,max)});
    pre.style.cssText='white-space:pre-wrap;max-height:25vh;overflow:auto;';
   }
   child.contentEl.createEl('p',{text:writerUi('Compare e resolva manualmente; Basic não altera os arquivos de conflito.','Compare and resolve manually; Basic does not change conflict files.')});
   child.open();
  });
 }
 modal.open();
}

function writerV12BasicTools(plugin,modal){
 const all=plugin.app.commands?.listCommands?.()||Object.values(plugin.app.commands?.commands||{});
 const prefix=(plugin.manifest?.id||'basic-ai-tool-for-writers')+':';
 const actions=[
  ['v107-local-tts-selection','TTS: ler seleção','TTS: read selection'],
  ['v107-local-tts-panel','TTS: abrir controles','TTS: open controls'],
  ['v8-inline-ai-generate','IA: sugerir continuação','AI: suggest continuation'],
  ['v9-toggle-format-toolbar','Alternar barra de formatação','Toggle formatting toolbar']
 ];
 const available=actions.map(([id,pt,en])=>({
  command:all.find(c=>c.id===prefix+id),name:writerUi(pt,en)
 })).filter(a=>a.command);
 if(!available.length)return;
 modal.contentEl.createEl('h4',{text:writerUi('Recursos já presentes no Basic','Existing Basic tools')});
 const tools=modal.contentEl.createDiv();
 for(const action of available)
  tools.createEl('button',{text:action.name,attr:{type:'button',style:'margin:3px;'}})
   .addEventListener('click',()=>plugin.app.commands.executeCommandById(action.command.id));
}

function writerV12OpenIntegrationHub(plugin,role){
 if(role==='sync'&&typeof writerCompanionOpen==='function')return writerCompanionOpen(plugin,'sync');
}
function writerV12Templates(plugin,editor){
 if(!editor)return;
 const templates=[
  {name:writerUi('Cena de romance','Fiction scene'),text:'# Cena: \n\n## Objetivo\n\n## Conflito\n\n## Desenvolvimento\n\n## Desfecho\n\n'},
  {name:writerUi('Personagem','Character'),text:'# Personagem: \n\n## Motivação\n\n## Personalidade\n\n## Relações\n\n## Arco\n\n'},
  {name:writerUi('Pesquisa','Research'),text:'# Pesquisa: \n\n## Pergunta\n\n## Fontes\n\n## Evidências\n\n## Conclusões\n\n'},
  {name:writerUi('Reunião','Meeting'),text:'# Reunião\n\n## Participantes\n\n## Pauta\n\n## Decisões\n\n## Ações\n\n- [ ] \n'},
  {name:writerUi('Planejamento semanal','Weekly plan'),text:'# Semana\n\n## Prioridades\n\n## Calendário\n\n## Tarefas\n\n- [ ] \n'},
  {name:writerUi('Resumo de estudo','Study summary'),text:'# Resumo\n\n## Conceitos\n\n## Questões\n\n## Próxima revisão\n\n'}
 ];
 class Picker extends FuzzySuggestModal{
  getItems(){return templates;}
  getItemText(item){return item.name;}
  onChooseItem(item){editor.replaceSelection(item.text);}
 }
 const picker=new Picker(plugin.app);
 picker.setPlaceholder(writerUi('Escolha um modelo local (não usa IA)','Choose a local template (no AI request)'));
 picker.open();
}
function writerV12Register(plugin){
 if(typeof writerCompanionRegister==='function')writerCompanionRegister(plugin);
 writerV12Config(plugin);
 const command=(id,pt,en,callback)=>plugin.addCommand({id,name:writerUi(pt,en),callback});
 command('v12-sync-center','Sincronização: abrir central','Sync: open center',()=>writerV12OpenIntegrationHub(plugin,'sync'));
 command('v12-tasks','Tarefas: localizar em notas','Tasks: find in notes',()=>void writerV12OpenTasks(plugin));
 command('v12-capture','Captura: guardar na Inbox local','Capture: save to local inbox',()=>writerV12Capture(plugin,false));
 command('v12-brainstorm','Ideias: criar brainstorm local','Ideas: create local brainstorm',()=>writerV12Capture(plugin,true));
 command('v12-folder-focus','Explorador: focar pasta da nota','Explorer: focus current folder',()=>writerV12FolderFocus(plugin,false));
 command('v12-folder-focus-reset','Explorador: mostrar todas as pastas','Explorer: show all folders',()=>writerV12FolderFocus(plugin,true));
 plugin.addCommand({id:'v12-format-palette',name:writerUi('Formatar: paleta unificada','Format: unified palette'),
  editorCallback:editor=>writerV12OpenPalette(plugin,editor)});
 plugin.addCommand({id:'v12-normalize-images',name:writerUi('Imagens: padronizar largura na seleção','Images: normalize widths in selection'),
  editorCallback:editor=>writerV12NormalizeImageCommand(plugin,editor)});
 plugin.addCommand({id:'v12-template-picker',name:writerUi('Modelos: inserir estrutura pronta','Templates: insert local outline'),
  editorCallback:editor=>writerV12Templates(plugin,editor)});
 writerV12RegisterImageViewer(plugin);
 writerV12RegisterFocus(plugin);
}
function writerV12Settings(plugin,panel){
 const cfg=writerV12Config(plugin);
 panel.createEl('h3',{text:writerUi('Ações rápidas e utilitários','Quick actions and utilities')});
 panel.createEl('p',{cls:'setting-item-description',text:writerUi(
  'Aproveita a formatação, o TTS, o explorador, os Spaces e a IA já presentes. Sincronização externa e criptografia não são duplicadas.',
  'Reuses existing formatting, TTS, explorer, Spaces and AI. External sync and encryption engines are not duplicated.')});
 for(const [key,pt,en] of [
  ['enabled','Ativar ações rápidas e utilitários','Enable quick actions and utilities'],
  ['palette','Paleta de formatação','Formatting palette'],
  ['imageTools','Visualizador e tamanhos de imagens','Image viewer and sizing'],
  ['taskNavigator','Navegação de tarefas','Task navigation'],
  ['localInbox','Captura e brainstorm locais','Local capture and brainstorm'],
  ['folderFocus','Foco temporário por pasta','Temporary folder focus'],
  ['integrations','Central de integrações externas','External integration center']
 ])new Setting(panel).setName(writerUi(pt,en)).addToggle(t=>t.setValue(cfg[key]!==false)
  .onChange(async val=>{cfg[key]=val;await plugin.saveSettings();if(plugin._writerV12FocusSession?.refresh)plugin._writerV12FocusSession.refresh();else writerV12FocusRefresh(plugin);}));
 new Setting(panel).setName(writerUi('Limite de notas na busca por tarefas','Task scan note limit'))
  .addSlider(s=>s.setLimits(25,1000,25).setValue(cfg.maxTaskFiles).setDynamicTooltip()
   .onChange(async val=>{cfg.maxTaskFiles=val;await plugin.saveSettings();}));
 new Setting(panel).setName(writerUi('Central de sincronização','Synchronization center'))
  .addButton(b=>b.setButtonText(writerUi('Abrir','Open')).onClick(()=>writerV12OpenIntegrationHub(plugin,'sync')));
}
