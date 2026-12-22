'use strict';
/* Local vault utilities: Obsidian trash management, reading summary and Zotero citations. */
const WRITER_V10_TRASH_VIEW='writer-trash-explorer';
function writerV10VaultSetIcon(element,name){
 const setIconFromObsidian=require('obsidian').setIcon;
 if(typeof setIconFromObsidian==='function')setIconFromObsidian(element,name);
 else element.textContent='•';
}
async function writerV10TrashList(plugin,max=400){
 const adapter=plugin.app.vault.adapter;
 if(!await adapter.exists('.trash'))return [];
 const found=[],pending=['.trash'];
 while(pending.length&&found.length<max){
  const path=pending.shift();
  let listing;
  try{listing=await adapter.list(path);}catch(error){console.warn('[Basic AI] Trash list:',path,error);continue;}
  for(const file of listing.files||[])if(file.startsWith('.trash/')&&found.length<max)found.push(file);
  for(const folder of listing.folders||[])if(folder.startsWith('.trash/')&&folder.split('/').length<14&&pending.length<500)pending.push(folder);
 }
 return found.sort((a,b)=>a.localeCompare(b));
}
async function writerV10TrashFolders(plugin){
 const adapter=plugin.app.vault.adapter;
 if(!await adapter.exists('.trash'))return [];
 try{
  const listing=await adapter.list('.trash');
  return (listing.folders||[]).filter(p=>p.startsWith('.trash/')&&p!=='.trash').sort((a,b)=>a.localeCompare(b));
 }catch(error){console.warn('[Basic AI] Trash folders:',error);return [];}
}
async function writerV10TrashDeleteFolder(plugin,path){
 if(!path.startsWith('.trash/')||path.slice(7).split('/').some(x=>!x||x==='.'||x==='..'||x.includes('\\')||x.includes('\0')))throw Error('Invalid trash folder');
 await plugin.app.vault.adapter.rmdir(path,true);
}
async function writerV10TrashRestore(plugin,path){
 if(!path.startsWith('.trash/')||path.slice(7).split('/').some(segment=>!segment||segment==='.'||segment==='..'||segment.includes('\\')||segment.includes('\0')))throw Error('Invalid trash path');
 const adapter=plugin.app.vault.adapter,destination=path.slice('.trash/'.length);
 if(!destination||destination.startsWith('.trash/'))throw Error('Invalid destination');
 if(await adapter.exists(destination))throw Error(writerUi('Já existe um arquivo com esse nome.','A file with this name already exists.'));
 const segments=destination.split('/');segments.pop();
 let dir='';
 for(const segment of segments){dir=dir?dir+'/'+segment:segment;if(!await adapter.exists(dir))await adapter.mkdir(dir);}
 await adapter.rename(path,destination);
 return destination;
}
async function writerV10TrashPermanentlyDelete(plugin,path){
 if(!path.startsWith('.trash/')||path.slice(7).split('/').some(segment=>!segment||segment==='.'||segment==='..'||segment.includes('\\')||segment.includes('\0')))throw Error('Invalid trash path');
 await plugin.app.vault.adapter.remove(path);
}
function writerV10Confirm(plugin,title,description,action){
 const modal=new Modal(plugin.app);modal.setTitle(title);
 modal.onOpen=()=>{
  modal.contentEl.createEl('p',{text:description});
  const buttons=modal.contentEl.createDiv({cls:'writer-v10-discovery-actions'});
  buttons.createEl('button',{text:writerUi('Cancelar','Cancel')}).addEventListener('click',()=>modal.close());
  const ok=buttons.createEl('button',{text:writerUi('Excluir definitivamente','Delete permanently'),cls:'mod-warning'});
  ok.addEventListener('click',async()=>{ok.disabled=true;try{await action();modal.close();}catch(error){new Notice(String(error.message||error));ok.disabled=false;}});
 };
 modal.open();
}
async function writerV10TrashEmpty(plugin){
 let count=0;
 for(let pass=0;pass<10;pass++){
  const files=await writerV10TrashList(plugin,1000);
  if(!files.length){
   const folders=await writerV10TrashFolders(plugin);
   for(const path of folders)await writerV10TrashDeleteFolder(plugin,path);
   return count+folders.length;
  }
  for(const path of files){await writerV10TrashPermanentlyDelete(plugin,path);count++;}
 }
 throw Error(writerUi('A operação atingiu o limite de segurança de 10 mil arquivos.','Reached the 10,000-file safety limit.'));
}
function writerV10TrashRows(plugin,host,limit=40){
 host.empty();host.createEl('p',{cls:'writer-v8-home-muted',text:writerUi('Carregando lixeira interna…','Loading Obsidian trash…')});
 void Promise.all([writerV10TrashList(plugin),writerV10TrashFolders(plugin)]).then(([files,folders])=>{
  if(!host.isConnected)return;
  host.empty();
  host.createEl('p',{cls:'writer-v8-home-muted',text:files.length+' '+writerUi('arquivos','files')+' · '+folders.length+' '+writerUi('pastas','folders')});
  if(!files.length&&!folders.length)return;
  for(const path of [...folders.map(path=>({path,isFolder:true})),...files.map(path=>({path,isFolder:false}))].slice(0,limit).map(x=>x)){ 
   const isFolder=path.isFolder,entry=path.path;
   const row=host.createDiv({cls:'writer-v10-discovery-row'});
   row.createEl('span',{text:entry.slice(7)+(isFolder?'/':''),cls:'writer-v10-trash-path'});
   const actions=row.createDiv({cls:'writer-v10-discovery-actions'});
   const restore=actions.createEl('button',{attr:{title:writerUi('Restaurar','Restore'),'aria-label':writerUi('Restaurar','Restore')}});writerV10VaultSetIcon(restore,'undo-2');
   restore.addEventListener('click',async()=>{
    restore.disabled=true;
    try{const dest=await writerV10TrashRestore(plugin,entry);new Notice(writerUi('Restaurado: ','Restored: ')+dest);writerV10TrashRows(plugin,host,limit);}
    catch(error){new Notice(String(error.message||error));restore.disabled=false;}
   });
   const erase=actions.createEl('button',{attr:{title:writerUi('Excluir definitivamente','Delete permanently'),'aria-label':writerUi('Excluir definitivamente','Delete permanently')}});writerV10VaultSetIcon(erase,'trash-2');
   erase.addEventListener('click',()=>writerV10Confirm(plugin,writerUi('Excluir arquivo?','Delete file?'),entry,async()=>{
    if(isFolder)await writerV10TrashDeleteFolder(plugin,entry);
    else await writerV10TrashPermanentlyDelete(plugin,entry);
    writerV10TrashRows(plugin,host,limit);
   }));
  }
  if(files.length+folders.length>limit)host.createEl('small',{text:writerUi('Mais itens disponíveis · use Mostrar mais.','More items available · choose Show more.')});
 }).catch(error=>{if(host.isConnected)host.setText(writerUi('Não foi possível acessar a lixeira interna.','Could not read Obsidian trash.'));console.warn('[Basic AI] Trash:',error);});
}
class WriterV10TrashView extends ItemView{
 constructor(leaf,plugin){super(leaf);this.plugin=plugin;}
 getViewType(){return WRITER_V10_TRASH_VIEW;}
 getDisplayText(){return writerUi('Lixeira','Trash explorer');}
 getIcon(){return 'trash-2';}
 async onOpen(){this.refresh();}
 refresh(){
  this.contentEl.empty();this.contentEl.addClass('writer-v10-discovery-pane');
  const top=this.contentEl.createDiv({cls:'writer-v10-discovery-top'});
  top.createEl('h3',{text:writerUi('Lixeira do Obsidian','Obsidian trash')});
  const refresh=top.createEl('button',{attr:{'aria-label':writerUi('Atualizar','Refresh')}});writerV10VaultSetIcon(refresh,'refresh-cw');refresh.addEventListener('click',()=>this.refresh());
  this.contentEl.createEl('p',{cls:'writer-v8-home-muted',text:writerUi('A restauração usa o caminho preservado na lixeira; o Obsidian pode descartar as pastas originais.','Restore uses the path preserved in trash; Obsidian may discard original parent folders.')});
  const actions=this.contentEl.createDiv({cls:'writer-v10-discovery-actions'});
  actions.createEl('button',{text:writerUi('Esvaziar lixeira…','Empty trash…')}).addEventListener('click',()=>writerV10Confirm(this.plugin,writerUi('Esvaziar lixeira?','Empty trash?'),writerUi('Esta ação não pode ser desfeita.','This action cannot be undone.'),async()=>{
   const count=await writerV10TrashEmpty(this.plugin);new Notice(count+' '+writerUi('arquivos apagados.','files deleted.'));this.refresh();
  }));
  writerV10TrashRows(this.plugin,this.contentEl.createDiv(),400);
 }
}
function writerV10DiscoveryCurrentFile(plugin){
 const active=plugin.app.workspace.getActiveFile?.();
 if(active instanceof TFile&&active.extension==='md')return active;
 const recent=plugin.settings?.v8Finish?.homeRecent||[];
 for(const path of recent){const file=plugin.app.vault.getAbstractFileByPath(path);if(file instanceof TFile&&file.extension==='md')return file;}
 return null;
}
function writerV10RenderTrashWidget(view,parent){
 const plugin=view.plugin,host=view.card(parent,'trash','Lixeira','Trash');
 host.addClass('writer-v10-trash-widget');
 const tools=host.createDiv({cls:'writer-v10-trash-widget-tools'});
 const refresh=tools.createEl('button',{attr:{type:'button','aria-label':writerUi('Atualizar lixeira','Refresh trash')}});
 writerV10VaultSetIcon(refresh,'refresh-cw');
 const empty=tools.createEl('button',{text:writerUi('Esvaziar…','Empty…'),attr:{type:'button'}});
 empty.addEventListener('click',()=>writerV10Confirm(plugin,writerUi('Esvaziar lixeira?','Empty trash?'),
  writerUi('Os arquivos serão excluídos permanentemente.','Files will be permanently deleted.'),async()=>{
   await writerV10TrashEmpty(plugin);render();
  }));
 const content=host.createDiv({cls:'writer-v10-trash-widget-rows'});
 const expand=host.createEl('button',{cls:'writer-v10-trash-expand',text:writerUi('Mostrar mais','Show more'),attr:{type:'button'}});
 let limit=5;
 const render=()=>{writerV10TrashRows(plugin,content,limit);expand.setText(limit===5?writerUi('Mostrar mais','Show more'):writerUi('Mostrar menos','Show less'));};
 expand.addEventListener('click',()=>{limit=limit===5?100:5;render();});
 refresh.addEventListener('click',render);
 render();
}
function writerV10RenderReadingWidget(view,parent){
 const host=view.card(parent,'reading','Leitura da nota','Note reading');
 const file=writerV10DiscoveryCurrentFile(view.plugin);
 if(!(file instanceof TFile)){host.createEl('p',{text:writerUi('Abra uma nota para visualizar o resumo.','Open a note for reading statistics.')});return;}
 const detail=host.createDiv({cls:'writer-v10-reading-stats'});
 void view.app.vault.cachedRead(file).then(content=>{
  if(!detail.isConnected)return;
  const words=(content.match(/[\p{L}\p{N}]+/gu)||[]).length;
  const headings=(content.match(/^#{1,6} /gm)||[]).length;
  const minutes=Math.max(1,Math.ceil(words/220));
  detail.createEl('strong',{text:file.basename});
  detail.createEl('p',{text:words+' '+writerUi('palavras','words')+' · '+headings+' '+writerUi('títulos','headings')+' · ~'+minutes+' min'});
 }).catch(()=>{if(detail.isConnected)detail.setText(writerUi('Não foi possível ler esta nota.','Could not read this note.'));});
}
function writerV10RenderZoteroWidget(view,parent,markdownFiles=view.app.vault.getMarkdownFiles?.()||[]){
 const host=view.card(parent,'zotero','Biblioteca Zotero','Zotero library');
 const files=markdownFiles.filter(file=>typeof writerV92ZoteroIsSource==='function'&&writerV92ZoteroIsSource(view.plugin,file));
 host.createEl('p',{text:files.length+' '+writerUi('notas importadas','imported notes')});
 const cite=host.createEl('button',{text:writerUi('Inserir citação…','Insert citation…')});
 cite.addEventListener('click',()=>writerV10ZoteroPicker(view.plugin));
 for(const file of files.slice(0,4)){
  const button=host.createEl('button',{cls:'writer-v10-discovery-open',text:file.basename});
  button.addEventListener('click',()=>void view.app.workspace.getLeaf('tab').openFile(file));
 }
 host.createEl('small',{cls:'writer-v8-home-muted',text:writerUi('Fontes: notas importadas e arquivo BibTeX opcional do cofre.','Sources: imported notes and an optional vault BibTeX file.')});
}
function writerV10ZoteroRef(plugin,file){
 const front=plugin.app.metadataCache?.getFileCache?.(file)?.frontmatter||{};
 const key=String(front.citekey||front.citationKey||front['citation-key']||front.bibtexKey||'').trim().replace(/^@/,'').slice(0,100);
 const title=String(front.title||file.basename).slice(0,160);
 const creator=front.author||front.creators||front.creator||'';
 const author=Array.isArray(creator)?creator.map(p=>typeof p==='string'?p:[p?.lastName,p?.firstName].filter(Boolean).join(', ')).filter(Boolean).join('; '):String(creator);
 return {file,key,title,author:author.slice(0,150),doi:String(front.DOI||front.doi||'').slice(0,100)};
}
function writerV10ZoteroPicker(plugin){
 let references=writerV10ZoteroImportedReferences(plugin);
 const modal=new Modal(plugin.app);modal.setTitle(writerUi('Inserir citação Zotero','Insert Zotero citation'));
 modal.onOpen=()=>{
  const root=modal.contentEl;root.empty();
  root.createEl('p',{cls:'setting-item-description',text:writerUi('Pesquise nas notas importadas e no arquivo BibTeX configurado no Basic.','Search imported notes and the BibTeX file configured in Basic.')});
  const search=root.createEl('input',{attr:{type:'search',placeholder:writerUi('Título, autor, DOI ou citekey…','Title, author, DOI or citekey…'),'aria-label':writerUi('Buscar referências','Search references')}});
  const status=root.createEl('p',{attr:{role:'status'}});
  const results=root.createDiv({cls:'writer-v10-zotero-picker'});
  const draw=()=>{
   results.empty();const query=search.value.trim().toLocaleLowerCase();
   const filtered=references.filter(ref=>[ref.key,ref.title,ref.author,ref.doi].some(value=>value.toLocaleLowerCase().includes(query))).slice(0,40);
   if(!filtered.length){results.createEl('p',{text:writerUi('Nenhuma referência encontrada.','No reference found.')});return;}
   for(const ref of filtered){
    const button=results.createEl('button',{cls:'writer-v10-discovery-open',attr:{type:'button'}});
    button.createSpan({text:ref.title});button.createEl('small',{text:[ref.author,ref.year,ref.key?'@'+ref.key:'',ref.doi].filter(Boolean).join(' · ')});
    button.addEventListener('click',()=>{
     const view=plugin.app.workspace.getActiveViewOfType?.(require('obsidian').MarkdownView);
     if(!view?.editor||!view?.file){new Notice(writerUi('Abra uma nota editável antes de citar.','Open an editable note to insert a citation.'));return;}
     const citation=WRITER_ZOTERO_CITEKEY.test(ref.key)?'[@'+ref.key+']':plugin.app.fileManager.generateMarkdownLink(ref.file,view.file.path);
     view.editor.replaceSelection(citation);modal.close();
    });
   }
  };
  search.addEventListener('input',draw);draw();
  if(plugin.settings.v92Research?.zoteroBibFile){
   void writerV10ZoteroReferences(plugin,references).then(result=>{
    if(!results.isConnected)return;
    references=result.references;draw();
    if(result.unavailable)status.setText(writerV10ZoteroBibUnavailable());
   });
  }
 };
 modal.open();
}
function writerV10ZoteroImportedReferences(plugin){
 if(typeof writerV92ZoteroIsSource!=='function')return [];
 const references=[];
 for(const file of plugin.app.vault.getMarkdownFiles?.()||[]){
  if(!writerV92ZoteroIsSource(plugin,file))continue;
  references.push(writerV10ZoteroRef(plugin,file));
  if(references.length===500)break;
 }
 return references;
}
async function writerV10ZoteroReferences(plugin,imported=writerV10ZoteroImportedReferences(plugin)){
 try{
  const entries=await writerV92ZoteroBibReferences(plugin),references=[...imported];
  const keys=new Set(imported.map(ref=>ref.key));
  for(const entry of entries){
   if(keys.has(entry.key))continue;
   keys.add(entry.key);references.push(entry);
  }
  return {references,unavailable:false};
 }catch(_){return {references:imported,unavailable:true};}
}
function writerV10ZoteroBibUnavailable(){
 return writerUi('Não foi possível ler o BibTeX. Confira o caminho no cofre e o limite de 3 MB.',
  'Could not read BibTeX. Check the vault path and the 3 MB limit.');
}
async function writerV10ZoteroBibliography(plugin,source,el,ctx){
 if(!plugin.settings.v92Research?.enabled||!writerModuleOn(plugin,'zoteroIntegration'))return;
 let options;
 try{options=parseYaml(source)??{};}catch(_){options=null;}
 if(!options||typeof options!=='object'||Array.isArray(options)){
  el.createEl('p',{text:writerUi('Opções inválidas no bloco de bibliografia.','Invalid bibliography block options.')});return;
 }
 const value=options.keys??options.citekeys??'';
 const keys=new Set((Array.isArray(value)?value:String(value).split(/[\s,]+/)).map(v=>String(v).trim().replace(/^@/,'')).filter(Boolean));
 const {references,unavailable}=await writerV10ZoteroReferences(plugin);
 if(unavailable)el.createEl('p',{text:writerV10ZoteroBibUnavailable()});
 let rows=references;
 if(keys.size){
  const byKey=new Map();
  for(const ref of references){if(keys.has(ref.key)&&!byKey.has(ref.key))byKey.set(ref.key,ref);}
  rows=Array.from(keys,key=>byKey.get(key)).filter(Boolean);
 }
 rows=rows.slice(0,150);
 if(!rows.length){el.createEl('p',{text:writerUi('Nenhuma referência encontrada.','No reference found.')});return;}
 const list=el.createEl('ol');
 for(const ref of rows){
  const row=list.createEl('li');
  const title=[ref.author,ref.title,ref.year].filter(Boolean).join(' · ');
  if(ref.file){
   const path=ref.file.path;
   const link=row.createEl('a',{text:title,attr:{href:path,'data-href':path,class:'internal-link'}});
   link.addEventListener('click',event=>{event.preventDefault();void plugin.app.workspace.openLinkText(path,ctx?.sourcePath||'',event.ctrlKey||event.metaKey||event.shiftKey);});
  }else row.createSpan({text:title});
  if(ref.key)row.createEl('small',{text:' @'+ref.key});
 }
}
function writerV10VaultUtilitiesRegister(plugin){
 plugin.registerView?.(WRITER_V10_TRASH_VIEW,leaf=>new WriterV10TrashView(leaf,plugin));
 // Close legacy trash panes restored by older workspaces; the Home widget is the supported entry point.
 plugin.app.workspace.onLayoutReady?.(()=>{
  for(const leaf of plugin.app.workspace.getLeavesOfType?.(WRITER_V10_TRASH_VIEW)||[]){
   try{leaf.detach();}catch(error){console.warn('[Basic AI] close legacy trash pane:',error);}
  }
 });
 plugin.addCommand({id:'v10-zotero-insert-citation',name:writerUi('Zotero: inserir citação local','Zotero: insert local citation'),callback:()=>writerV10ZoteroPicker(plugin)});
}
