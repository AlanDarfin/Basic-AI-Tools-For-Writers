'use strict';
/* v6 beta 2: original hierarchical Longform navigation informed by BookNav and Note Chain behavior. */
const WRITER_BOOKNAV_DEFAULTS={enabled:true,showMain:true,showSub:true,auto:false};
function writerBookNavMerge(settings){
 const old=settings.bookNavigation;
 settings.bookNavigation={...WRITER_BOOKNAV_DEFAULTS,...(old&&typeof old==='object'&&!Array.isArray(old)?old:{})};
 return settings.bookNavigation;
}
function writerBookNavSceneBasename(title){
 return String(title||'').trim().replace(/\.md$/i,'').split('/').pop();
}
function writerBookNavFindSceneFile(index,entry,app,getNestedCandidates){
 const parent=index.file.parent?.path||'';
 const folder=String(index.meta?.sceneFolder||'/').replace(/^\/+|\/+$/g,'');
 const title=String(entry?.title||'').trim();
 if(!title)return null;
 const names=[entry?.path,entry?.file,title].filter(x=>typeof x==='string'&&x.trim());
 const candidatePaths=[];
 for(const name of names){
  const base=name.replace(/\\/g,'/').replace(/\.md$/i,'');
  for(const prefix of [[parent,folder],[parent],[]]){
   candidatePaths.push(lfPath(...prefix,base+'.md'));
   candidatePaths.push(lfPath(...prefix,base));
  }
 }
 for(const path of new Set(candidatePaths)){
  const found=app.vault.getAbstractFileByPath(path);
  if(found instanceof TFile&&found.extension==='md')return found;
 }
 // A Longform scene can live in a nested folder. Search *inside this project*
 // only, and only when the basename is unambiguous, never across other books.
 const projectRoot=parent?parent+'/':'';
 const basename=writerBookNavSceneBasename(title);
 const candidates=getNestedCandidates?getNestedCandidates(basename):app.vault.getMarkdownFiles();
 let match=null;
 for(const file of candidates){
  const path=file.path;
  if(!getNestedCandidates&&(!path.startsWith(projectRoot)||file.basename!==basename))continue;
  if(!(app.vault.getAbstractFileByPath(path) instanceof TFile))continue;
  if(match)return null;
  match=file;
 }
 return match;
}
function writerBookNavFlatten(index,app){
 if(!index||index.format!=='scenes')return [];
 const entries=lfFlattenScenes(index.scenes),out=[];
 let byBasename;
 const getNestedCandidates=basename=>{
  if(!byBasename){
   byBasename=new Map();
   const names=new Set(entries.map(entry=>writerBookNavSceneBasename(entry.title)));
   const parent=index.file.parent?.path||'',root=parent?parent+'/':'';
   for(const file of app.vault.getMarkdownFiles()){
    if(!file.path.startsWith(root))continue;
    const name=file.basename;
    if(!names.has(name))continue;
    const candidates=byBasename.get(name);
    if(candidates)candidates.push(file);
    else byBasename.set(name,[file]);
   }
  }
  return byBasename.get(basename)||[];
 };
 for(let i=0;i<entries.length;i++){
  const file=writerBookNavFindSceneFile(index,entries[i],app,getNestedCandidates);
  const level=Math.max(0,Math.floor(Number(entries[i].indent)||0));
  // Entries lacking a valid note still determine hierarchy and placement but
  // should never produce a navigation button to an invented or missing file.
  out.push({title:entries[i].title,indent:level,file,path:file?.path||null,index:i});
 }
 return out;
}
function writerBookNavTargets(entries,currentPath){
 const current=entries.findIndex(x=>x.path===currentPath);
 if(current<0)return null;
 const node=entries[current],level=node.indent;
 const roots=entries.map((x,i)=>({...x,i})).filter(x=>x.indent===0);
 const rootPos=roots.findLastIndex(x=>x.i<=current);
 if(rootPos<0)return null;
 const root=roots[rootPos],nextRoot=roots.slice(rootPos+1).find(x=>x.path);
 const prevRootPos=roots.findLastIndex((x,i)=>i<rootPos&&x.path),prevRoot=roots[prevRootPos];
 let parent=null;
 if(level>0)for(let j=current-1;j>=root.i;j--)if(entries[j].indent<level){parent=entries[j];break;}
 const previousMain=level>0?(parent?.path?parent:prevRoot):prevRoot;
 const nextMain=nextRoot;
 const siblingRangeStart=parent?entries.indexOf(parent)+1:root.i+1;
 const limit=roots[rootPos+1]?.i??entries.length;
 let previousSub=null,nextSub=null;
 if(level===0){
  // A chapter offers its first direct subchapter independently of the next main chapter.
  nextSub=entries.slice(current+1,limit).find(x=>x.indent===1&&x.path)||null;
  if(prevRoot){
   const prevEnd=roots[prevRootPos+1].i;
   previousSub=entries.slice(prevRoot.i+1,prevEnd).filter(x=>x.indent===1&&x.path).pop()||null;
  }
 }else{
  const targetDepth=level,upper=entries.findIndex((x,j)=>j>current&&x.indent<targetDepth);
  const end=upper>=0?upper:entries.length;
  const inFamily=entries.map((x,i)=>({...x,i})).filter(x=>x.i>=siblingRangeStart&&x.i<end&&x.indent===targetDepth&&x.path);
  previousSub=inFamily.filter(x=>x.i<current).pop()||null;
  nextSub=inFamily.find(x=>x.i>current)||null;
  // If this note has subchapters, descend when no next sibling exists.
  if(!nextSub){
   const childEnd=entries.findIndex((x,i)=>i>current&&x.indent<=level);
   nextSub=entries.slice(current+1,childEnd<0?entries.length:childEnd).find(x=>x.indent===level+1&&x.path)||null;
  }
 }
 const same=node.path;
 const cleaned=x=>x?.path&&x.path!==same?{path:x.path,title:x.title,indent:x.indent}:null;
 return {current:{path:node.path,title:node.title,indent:level},previousMain:cleaned(previousMain),nextMain:cleaned(nextMain),previousSub:cleaned(previousSub),nextSub:cleaned(nextSub)};
}
function writerBookNavFindProject(app,sourcePath,selectedIndex,knownIndexes){
 const file=app.vault.getAbstractFileByPath(sourcePath);
 if(!(file instanceof TFile)||file.extension!=='md')return null;
 const indexes=knownIndexes||app.vault.getMarkdownFiles().map(x=>longformIndex(x,app)).filter(Boolean);
 const matches=[];
 for(const index of indexes){
  const items=writerBookNavFlatten(index,app);
  if(items.some(x=>x.path===sourcePath))matches.push({index,items});
 }
 if(!matches.length)return null;
 return matches.find(x=>x.index.file.path===selectedIndex)||matches[0];
}
async function writerBookNavFindProjectAsync(app,sourcePath,selectedIndex){
 const sourceFile=app.vault.getAbstractFileByPath(sourcePath);
 if(!(sourceFile instanceof TFile)||sourceFile.extension!=='md')return null;
 // One vault enumeration serves both the metadata fast path and the YAML
 // fallback; a stale index there used to trigger a second full-vault map.
 const indexes=app.vault.getMarkdownFiles().map(file=>longformIndex(file,app)).filter(Boolean);
 const direct=writerBookNavFindProject(app,sourcePath,selectedIndex,indexes);
 if(direct)return direct;
 indexes.sort((a,b)=>Number(b.file.path===selectedIndex)-Number(a.file.path===selectedIndex));
 for(const index of indexes){
  // Obsidian's metadata cache may contain the Longform header but omit or
  // temporarily lag behind its nested scenes. The Projects sidebar already
  // handles this by reading the original YAML, so navigation does too.
  let actual=index;
  try{
   const text=await app.vault.cachedRead(index.file);
   const front=/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
   const parsed=front?parseYaml(front[1]):null;
   if(parsed?.longform&&typeof parsed.longform==='object'&&Array.isArray(parsed.longform.scenes)){
    actual={...index,meta:{...index.meta,...parsed.longform},scenes:parsed.longform.scenes};
   }
  }catch(error){console.warn('[Basic AI] Longform index fallback:',error);}
  const items=writerBookNavFlatten(actual,app);
  if(items.some(item=>item.path===sourcePath))return {index:actual,items};
 }
 return null;
}
function writerBookNavButtons(targets,options){
 const out=[];
 if(options.showMain!==false){
  if(targets.previousMain)out.push({direction:'previous',kind:'main',target:targets.previousMain});
  if(targets.nextMain)out.push({direction:'next',kind:'main',target:targets.nextMain});
 }
 if(options.showSub!==false){
  if(targets.previousSub)out.push({direction:'previous',kind:'sub',target:targets.previousSub});
  if(targets.nextSub)out.push({direction:'next',kind:'sub',target:targets.nextSub});
 }
 return out;
}

function writerBookNavParseManual(source){
 const raw=String(source||'').trim();
 if(!raw)return null;
 let data;
 try{data=parseYaml(raw);}catch(_){return null;}
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 if(String(data.mode||'').toLowerCase()!=='manual'&&!('previous' in data)&&!('next' in data))return null;
 const allowed=value=>typeof value==='string'?value.slice(0,500).trim():'';
 return {previous:allowed(data.previous||data.before),next:allowed(data.next||data.after)};
}
function writerBookNavResolveManual(app,sourcePath,value){
 let link=String(value||'').trim();
 if(link.startsWith('![['))link=link.slice(3);else if(link.startsWith('[['))link=link.slice(2);
 if(link.endsWith(']]'))link=link.slice(0,-2);
 link=link.split('|')[0].split('#')[0].trim();
 if(!link||link.includes('\0'))return null;
 const file=app.metadataCache?.getFirstLinkpathDest?.(link,sourcePath)||
  app.vault.getAbstractFileByPath(link.endsWith('.md')?link:link+'.md');
 if(!(file instanceof TFile)||file.extension!=='md')return null;
 return {path:file.path,title:file.basename,indent:0};
}
function writerBookNavManualButtons(app,sourcePath,data){
 const out=[];
 for(const [field,direction] of [['previous','previous'],['next','next']]){
  const target=writerBookNavResolveManual(app,sourcePath,data?.[field]);
  if(target&&target.path!==sourcePath)out.push({direction,kind:'main',target});
 }
 return out;
}
function writerBookNavRenderButtons(container,app,buttons,{manual=false,automatic=false}={}){
 if(!buttons.length)return false;
 const label=manual?writerUi('Navegação manual','Manual navigation'):writerUi('Navegação entre capítulos','Chapter navigation');
 const root=container.createDiv({cls:'writer-v6-booknav'+(automatic?' writer-v6-booknav-auto':'')+(manual?' writer-v6-booknav-manual':'')});
 root.setAttribute('role','navigation');
 root.setAttribute('aria-label',label);
 const heading=root.createDiv({cls:'writer-v6-booknav-heading'});
 heading.createSpan({cls:'writer-v6-booknav-heading-text',text:label});
 const list=root.createDiv({cls:'writer-v6-booknav-list'});
 for(const button of buttons){
  const directionLabel=manual?writerUi(button.direction==='previous'?'Nota anterior':'Próxima nota',button.direction==='previous'?'Previous note':'Next note'):
   button.kind==='main'?
   writerUi(button.direction==='previous'?'Capítulo anterior':'Próximo capítulo',button.direction==='previous'?'Previous chapter':'Next chapter'):
   writerUi(button.direction==='previous'?'Subcapítulo anterior':'Próximo subcapítulo',button.direction==='previous'?'Previous subchapter':'Next subchapter');
  const item=list.createEl('button',{cls:'writer-v6-booknav-item writer-v6-booknav-'+button.direction+' writer-v6-booknav-'+button.kind,
   attr:{type:'button','aria-label':directionLabel+': '+button.target.title,title:directionLabel+': '+button.target.title}});
  item.createSpan({cls:'writer-v6-booknav-arrow',text:button.direction==='previous'?'‹':'›'});
  const content=item.createSpan({cls:'writer-v6-booknav-text'});
  content.createSpan({cls:'writer-v6-booknav-label',text:directionLabel});
  content.createSpan({cls:'writer-v6-booknav-title',text:button.target.title});
  item.addEventListener('click',()=>{
   const file=app.vault.getAbstractFileByPath(button.target.path);
   if(file instanceof TFile)void app.workspace.getLeaf(false).openFile(file);
   else new Notice(writerUi('Nota não encontrada no cofre.','Note not found in vault.'));
  });
 }
 return true;
}

function writerBookNavAutoAllowed(plugin,match,currentPath=''){
 if(!match||!plugin.settings.bookNavigation?.enabled||!writerModuleOn(plugin,'bookNavigation'))return false;
 // A matching virtual BookNav rule owns its placement: avoid a second footer.
 if(currentPath&&typeof writerV912HasBookNavRule==='function'&&writerV912HasBookNavRule(plugin,currentPath))return false;
 const pref=plugin.settings.projectsData?.[match.index.file.path]?.writingSettings?.navigation||'inherit';
 const virtual=plugin.settings.v912Virtual;
 const dynamic=virtual?.enabled===true&&virtual?.autoBookNav===true&&writerModuleOn(plugin,'virtualContent');
 return pref==='on'||(pref!=='off'&&(plugin.settings.bookNavigation.auto===true||dynamic));
}
function writerBookNavHasSourceBlock(text){
 const source=String(text||'');
 if(!/^ {0,3}(?:\x60{3,}|~{3,})[ \t]*longform-nav(?:[ \t\r]|$)/mi.test(source))return false;
 const lines=source.split(/\r?\n/);
 const frontmatterEnd=/^---[ \t]*$/.test(lines[0])?lines.findIndex((line,index)=>index>0&&/^(?:---|\.\.\.)[ \t]*$/.test(line)):-1;
 for(const {fenceInfo} of writerV8TopLevelMarkdown(lines.slice(frontmatterEnd+1))){
  if(/^longform-nav(?:[ \t]|$)/i.test(fenceInfo||''))return true;
 }
 return false;
}
class WriterBookNavWidget extends (typeof WriterV6WidgetType!=='undefined'?WriterV6WidgetType:class{}){
 constructor(plugin,buttons){super();this.plugin=plugin;this.buttons=buttons;}
 eq(other){
  return other instanceof WriterBookNavWidget&&other.buttons.length===this.buttons.length&&this.buttons.every((button,index)=>{
   const next=other.buttons[index];
   return button.direction===next.direction&&button.kind===next.kind&&button.target?.path===next.target?.path&&button.target?.title===next.target?.title;
  });
 }
 toDOM(view){
  const root=view.dom.ownerDocument.createElement('div');
  writerBookNavRenderButtons(root,this.plugin.app,this.buttons,{automatic:true});
  return root;
 }
 ignoreEvent(){return false;}
}
function writerBookNavRender(container,app,sourcePath,options,resolvedMatch){
 const match=resolvedMatch||writerBookNavFindProject(app,sourcePath,options?.projectPath);
 if(!match)return false;
 const targets=writerBookNavTargets(match.items,sourcePath);
 if(!targets)return false;
 const buttons=writerBookNavButtons(targets,options||{});
 if(!buttons.length)return false;
 return writerBookNavRenderButtons(container,app,buttons);
}
class WriterBookNavigation{
 constructor(plugin){this.plugin=plugin;this.revision=0;}
 get cfg(){return this.plugin.settings.bookNavigation;}
 register(){
  const plugin=this.plugin;
  plugin.registerMarkdownCodeBlockProcessor?.('longform-nav',async (source,el,ctx)=>{
   if(this.cfg.enabled!==true||!writerModuleOn(plugin,'bookNavigation'))return;
   const manual=writerBookNavParseManual(source);
   if(manual){
    if(!writerBookNavRenderButtons(el,plugin.app,writerBookNavManualButtons(plugin.app,ctx.sourcePath,manual),{manual:true}))
     el.createEl('span',{cls:'writer-v6-booknav-empty',text:writerUi('Selecione notas válidas para anterior e próximo.','Choose valid previous and next notes.')});
    return;
   }
   const options={...this.cfg,projectPath:plugin.settings.lastLongformProject};
   const match=await writerBookNavFindProjectAsync(plugin.app,ctx.sourcePath,options.projectPath);
   if(!writerBookNavRender(el,plugin.app,ctx.sourcePath,options,match))
    el.createEl('span',{cls:'writer-v6-booknav-empty',text:writerUi('Esta nota não está na ordem de cenas do Longform. Use o modo manual para notas avulsas.','This note is not in a Longform scene order. Use manual mode for standalone notes.')});
  });
  plugin.addCommand({id:'v6-insert-manual-navigation',name:writerUi('Navegação: escolher anterior e próximo manualmente','Navigation: manually choose previous and next notes'),editorCallback:editor=>this.insertManual(editor)});
  plugin.addCommand({id:'v6-jump-to-chapter',name:writerUi('Longform: ir para capítulo','Longform: jump to chapter'),callback:()=>this.jumpToChapter()});
  this.registerAutomatic();
  plugin.addCommand({id:'v6-insert-longform-navigation',name:writerUi('Longform: inserir navegação entre capítulos','Longform: insert chapter navigation'),editorCallback:editor=>{
   editor.replaceSelection('\n'+'~~~longform-nav'+'\n'+'~~~'+'\n');
  }});
 }
 async chooseNote(title){
  const app=this.plugin.app;
  const options=[null,...app.vault.getMarkdownFiles()];
  return await new Promise(resolve=>{
   let chosen=false;
   class Picker extends FuzzySuggestModal{
    constructor(){super(app);this.setPlaceholder(title);}
    getItems(){return options;}
    getItemText(file){return file?file.path:writerUi('Nenhuma nota','No note');}
    onChooseItem(file){chosen=true;resolve(file);}
    onClose(){if(!chosen)resolve(undefined);}
   }
   new Picker().open();
  });
 }
 async insertManual(editor){
  const snapshot=editor.getValue(),from=editor.getCursor('from'),to=editor.getCursor('to');
  const previous=await this.chooseNote(writerUi('Selecione a nota anterior','Choose previous note'));
  if(previous===undefined)return;
  const next=await this.chooseNote(writerUi('Selecione a próxima nota','Choose next note'));
  if(next===undefined)return;
  if(editor.getValue()!==snapshot)return void new Notice(writerUi('A nota mudou. Insira a navegação novamente.','The note changed. Please retry insertion.'));
  const path=f=>f?'[['+f.path.replace(/\.md$/i,'')+']]':'';
  const source='\n~~~longform-nav\nmode: manual\nprevious: '+JSON.stringify(path(previous))+'\nnext: '+JSON.stringify(path(next))+'\n~~~\n';
  editor.replaceRange(source,from,to);
 }
 async jumpToChapter(){
  const active=this.plugin.app.workspace.getActiveFile();
  if(!(active instanceof TFile))return void new Notice(writerUi('Abra um capítulo Markdown.','Open a Markdown chapter.'));
  const match=await writerBookNavFindProjectAsync(this.plugin.app,active.path,this.plugin.settings.lastLongformProject);
  if(!match)return void new Notice(writerUi('Capítulo fora de um projeto Longform.','Chapter is outside a Longform project.'));
  const files=match.items.filter(x=>x.file&&x.path);
  const app=this.plugin.app;
  class Picker extends FuzzySuggestModal{
   constructor(){super(app);this.setPlaceholder(writerUi('Pesquisar capítulo ou subcapítulo','Search chapter or subchapter'));}
   getItems(){return files;}
   getItemText(item){return '  '.repeat(Math.min(item.indent,5))+item.title;}
   onChooseItem(item){void app.workspace.getLeaf(false).openFile(item.file);}
  }
  new Picker().open();
 }
 registerAutomatic(){
  const plugin=this.plugin,owner=this;
  const {StateEffect,StateField}=require('@codemirror/state');
  const {EditorView}=require('@codemirror/view');
  const effect=StateEffect.define(),setButtons=StateEffect.define();
  const instances=new Set(),timers=new Set();let closed=false;
  const editorPath=view=>typeof writerMarkdownViewPath==='function'?writerMarkdownViewPath(plugin.app,view):
   (plugin.app.workspace.getLeavesOfType('markdown')||[]).find(leaf=>leaf.view?.editor?.cm===view)?.view?.file?.path||'';
  const navigationField=StateField.define({
   create:()=>null,
   update(value,tr){
    let data=value?.data;
    for(const item of tr.effects){
     if(item.is(effect))data=null;
     else if(item.is(setButtons))data=item.value;
    }
    if(closed||!owner.cfg.enabled||!writerModuleOn(plugin,'bookNavigation')||
     writerBookNavHasSourceBlock(tr.newDoc.toString())||!data?.buttons?.length||editorPath(data.view)!==data.path)return null;
    if(value?.data===data&&!tr.docChanged)return value;
    return {data,decorations:Decoration.set([
     Decoration.widget({widget:new WriterBookNavWidget(plugin,data.buttons),side:1,block:true}).range(tr.newDoc.length)
    ])};
   },
   // Block widgets affect document layout and must be supplied directly by a
   // StateField; ViewPlugin decoration providers may only supply inline ones.
   provide:field=>EditorView.decorations.from(field,value=>value?.decorations||Decoration.none)
  });
  const refreshEditors=()=>{
   if(closed)return;
   owner.revision++;
   for(const leaf of plugin.app.workspace.getLeavesOfType('markdown')||[]){
    try{leaf.view?.editor?.cm?.dispatch({effects:effect.of(null)});}catch(_){}
   }
   void updatePreview();
  };
  const later=delay=>{
   if(closed)return;
   const timer=setTimeout(()=>{
    timers.delete(timer);
    if(typeof writerMarkdownViewPathsReset==='function')writerMarkdownViewPathsReset(plugin.app);
    refreshEditors();
   },delay);timers.add(timer);
  };
  const updatePreview=async()=>{
   const revision=owner.revision;
   for(const leaf of plugin.app.workspace.getLeavesOfType('markdown')||[]){
    if(closed||revision!==owner.revision)return;
    try{
     const view=leaf.view,file=view?.file;
     const path=file?.path;
     const root=view?.previewMode?.containerEl?.querySelector?.('.markdown-preview-sizer');
     if(!root)continue;
     root.querySelectorAll('.writer-v6-booknav-preview-auto').forEach(x=>x.remove());
     if(!(file instanceof TFile)||!owner.cfg.enabled)continue;
     const current=()=>!closed&&revision===owner.revision&&root.isConnected&&view.file===file&&file.path===path;
     const match=await writerBookNavFindProjectAsync(plugin.app,path,plugin.settings.lastLongformProject);
     if(!current()||!writerBookNavAutoAllowed(plugin,match,path))continue;
     const editing=view?.editor?.getValue?.();
     const noteText=typeof editing==='string'?editing:await plugin.app.vault.cachedRead(file);
     if(!current()||writerBookNavHasSourceBlock(noteText))continue;
     const targets=writerBookNavTargets(match.items,path);
     const buttons=targets?writerBookNavButtons(targets,owner.cfg):[];
     if(!buttons.length)continue;
     const holder=root.createDiv({cls:'writer-v6-booknav-preview-auto'});
     writerBookNavRenderButtons(holder,plugin.app,buttons,{automatic:true});
    }catch(error){
     if(!closed&&revision===owner.revision)console.warn('[Basic AI] Automatic navigation preview:',error);
    }
   }
  };
  const lookup=ViewPlugin.fromClass(class{
   constructor(view){this.view=view;this.key='';this.doc=null;this.path='';this.serial=0;this.destroyed=false;instances.add(this);this.rebuild();}
   send(data,serial){
    // CodeMirror forbids dispatch during ViewPlugin.update. Both clears and
    // lookup results enter the field in a later microtask.
    void Promise.resolve().then(()=>{
     if(closed||this.destroyed||serial!==this.serial)return;
     try{this.view.dispatch({effects:setButtons.of(data)});}catch(_){}
    });
   }
   rebuild(){
    if(closed||this.destroyed)return;
    const path=editorPath(this.view),doc=this.view.state.doc,source=doc.toString();
    if(!path||!owner.cfg.enabled||!writerModuleOn(plugin,'bookNavigation')||writerBookNavHasSourceBlock(source)){
     this.key='';this.doc=doc;this.path=path;this.send(null,++this.serial);return;
    }
    const key=path+'|'+String(owner.cfg.auto)+'|'+String(owner.revision)+'|'+String(plugin.settings.lastLongformProject||'');
    if(key===this.key&&doc===this.doc)return;
    const changedPath=path!==this.path,serial=++this.serial;
    this.key=key;this.doc=doc;this.path=path;
    if(changedPath)this.send(null,serial);
    void writerBookNavFindProjectAsync(plugin.app,path,plugin.settings.lastLongformProject).then(match=>{
     if(closed||this.destroyed||serial!==this.serial||this.view.state.doc!==doc||editorPath(this.view)!==path)return;
     if(!owner.cfg.enabled||!writerModuleOn(plugin,'bookNavigation')||writerBookNavHasSourceBlock(this.view.state.doc.toString())){
      this.send(null,serial);return;
     }
     const targets=match&&writerBookNavAutoAllowed(plugin,match,path)?writerBookNavTargets(match.items,path):null;
     this.send({path,view:this.view,buttons:targets?writerBookNavButtons(targets,owner.cfg):[]},serial);
    }).catch(e=>console.warn('[Basic AI] Automatic navigation:',e));
   }
   update(update){
    if(update.docChanged||update.transactions.some(tr=>tr.effects.some(e=>e.is(effect))))this.rebuild();
   }
   destroy(){this.destroyed=true;this.serial++;instances.delete(this);}
  });
  plugin.registerEditorExtension([navigationField,lookup]);
  plugin.register?.(()=>{
   closed=true;
   for(const timer of timers)clearTimeout(timer);timers.clear();
   for(const instance of [...instances]){
    instance.destroy();
    try{instance.view.dispatch({effects:setButtons.of(null)});}catch(_){}
   }
   for(const leaf of plugin.app.workspace.getLeavesOfType('markdown')||[])
    leaf.view?.previewMode?.containerEl?.querySelectorAll?.('.writer-v6-booknav-preview-auto').forEach(node=>node.remove());
  });
  for(const name of ['file-open','layout-change','active-leaf-change']){
   plugin.registerEvent(plugin.app.workspace.on(name,()=>later(120)));
  }
  if(typeof plugin.app.metadataCache?.on==='function')plugin.registerEvent(plugin.app.metadataCache.on('changed',()=>later(150)));
  plugin.registerEvent(plugin.app.vault.on('rename',()=>later(150)));
  plugin.registerEvent(plugin.app.vault.on('modify',file=>{
   if(file?.extension==='md'&&file.path===plugin.settings.lastLongformProject)later(150);
  }));
  later(220);
  this.refreshAutomatic=refreshEditors;
 }
 renderSettings(panel){
  const root=panel.createDiv({cls:'writer-v6-settings-clean'});
  const section=root.createDiv({cls:'writer-v6-settings-section'});
  section.createEl('h3',{text:writerUi('Navegação Longform','Longform navigation')});
  section.createEl('p',{cls:'dictionary-muted',text:writerUi('Use ~~~longform-nav para navegação manual ou ative Conteúdo virtual para navegar automaticamente entre capítulos e subcapítulos, sem editar as notas.','Use ~~~longform-nav for manual navigation or enable Virtual Content to show automatic chapter and subchapter navigation without editing notes.')});
  for(const [key,pt,en] of [['enabled','Ativar navegação','Enable navigation'],['showMain','Exibir capítulos principais','Show main chapters'],['showSub','Exibir subcapítulos','Show subchapters'],['auto','Adicionar automaticamente ao fim das notas','Automatically add to note ends']])
   new Setting(section).setName(writerUi(pt,en)).addToggle(toggle=>toggle.setValue(this.cfg[key]!==false).onChange(async value=>{this.cfg[key]=value;await this.plugin.saveSettings();this.refreshAutomatic?.();}));
 }
}
