'use strict';
/* v9.1 Flexplorer-style organization atop the existing native explorer.
 * Own state; no private Obsidian patching, no duplicated file sidebar. */
const WRITER_V91_FLEX_SORTS=[
 ['native','Padrão do Obsidian','Obsidian default'],
 ['name','Nome A–Z','Name A–Z'],
 ['name-desc','Nome Z–A','Name Z–A'],
 ['modified','Modificação recente','Recently modified'],
 ['created','Criação recente','Recently created'],
 ['custom','Ordem personalizada','Custom order'],
 ['number','Número no título','Number in title'],
 ['property','Propriedade YAML','YAML property'],
 ['folders-first','Pastas primeiro','Folders first']
];
function writerV91FlexMerge(settings){
 const raw=settings.v91Flex&&typeof settings.v91Flex==='object'?settings.v91Flex:{};
 const cfg=settings.v91Flex={enabled:true,showHidden:false,dragReorder:true,mobileReorder:true,
  perSpaceSorting:true,perSpacePins:true,yamlSorting:false,sortSpecCompat:true,
  nativeSortIntegration:true,dragRequiresAlt:false,globalSortMode:'',
  pinEnabled:true,hideEnabled:true,sortEnabled:true,defaultSortProperty:'sort_order',
  patterns:'',pinned:[],hidden:[],folders:{},...raw};
 cfg.enabled=cfg.enabled!==false;cfg.showHidden=cfg.showHidden===true;
 cfg.dragReorder=cfg.dragReorder!==false;
 cfg.nativeSortIntegration=cfg.nativeSortIntegration!==false;
 cfg.dragRequiresAlt=cfg.dragRequiresAlt===true;
 cfg.globalSortMode=WRITER_V91_FLEX_SORTS.some(row=>row[0]===cfg.globalSortMode)?cfg.globalSortMode:'';
 for(const key of ['mobileReorder','perSpaceSorting','perSpacePins','pinEnabled','hideEnabled','sortEnabled'])cfg[key]=cfg[key]!==false;
 cfg.yamlSorting=cfg.yamlSorting===true;cfg.sortSpecCompat=cfg.sortSpecCompat!==false;
 cfg.defaultSortProperty=String(cfg.defaultSortProperty||'sort_order').replace(/[^\w-]/g,'').slice(0,60)||'sort_order';
 cfg.patterns=String(cfg.patterns||'').slice(0,3000);
 for(const field of ['pinned','hidden'])
  cfg[field]=Array.isArray(cfg[field])?[...new Set(cfg[field].filter(s=>typeof s==='string'&&s.length<600))].slice(0,3000):[];
 cfg.folders=cfg.folders&&typeof cfg.folders==='object'&&!Array.isArray(cfg.folders)?cfg.folders:{};
 const output={};
 for(const [path,folder] of Object.entries(cfg.folders).slice(0,3000)){
  if(typeof path!=='string'||path.length>600||!folder||typeof folder!=='object')continue;
  const sort=WRITER_V91_FLEX_SORTS.some(row=>row[0]===folder.sort)?folder.sort:'native';
  const order=Array.isArray(folder.order)?[...new Set(folder.order.filter(v=>typeof v==='string'&&v.length<300))].slice(0,3000):[];
  output[path==='/'?'':path]={sort,order,property:String(folder.property||'').replace(/[^\w-]/g,'').slice(0,60),foldersFirst:folder.foldersFirst===true};
 }
 cfg.folders=output;
 return cfg;
}
function writerV91FlexGlob(glob){
 let s=String(glob||'').trim(),source='';
 if(!s||s.length>250)return null;
 const anchor=s.startsWith('/');if(anchor)s=s.slice(1);
 const slash=s.includes('/');
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(ch==='*'){
   if(s[i+1]==='*'){
    i++;
    if(s[i+1]==='/'){source+='(?:[^/]+/)*';i++;}
    else source+='.*';
   }else source+='[^/]*';
  }else if(ch==='?')source+='[^/]';
  else source+='\\^$.|+()[]{}'.includes(ch)?'\\'+ch:ch;
 }
 try{return new RegExp('^'+(!anchor&&!slash?'(?:[^/]*/)*':'')+source+'$','i');}catch(_){return null;}
}
function writerV91FlexPatterns(cfg){
 return cfg.patterns.split(/\r?\n/).map(writerV91FlexGlob).filter(Boolean).slice(0,40);
}
/* A folder Space has a visual root. Keep the ancestor DOM shells so that
 * Obsidian's native explorer can still render the nested folder and its children. */
function writerV1202SpaceScope(plugin,path){
 const space=typeof writerV9215ActiveSpace==='function'?writerV9215ActiveSpace(plugin):null;
 const root=String(space?.folder||'').replace(/^\/+|\/+$/g,'');
 if(!root||!path)return 'global';
 if(path===root)return 'root';
 if(path.startsWith(root+'/'))return 'descendant';
 if(root.startsWith(path+'/'))return 'ancestor';
 return 'excluded';
}
function writerV91FlexIsHidden(cfg,path,patterns,plugin){
 if(!path)return false;
 if(typeof writerV9215SpaceHidden==='function'&&writerV9215SpaceHidden(plugin,path))return true;
 if(cfg.hideEnabled===false)return false;
 const blocked=(cfg.hidden||[]).some(rule=>path===rule||path.startsWith(rule.replace(/\/$/,'')+'/'));
 return blocked||(patterns||[]).some(re=>re.test(path));
}
function writerV1202SpaceVisibility(plugin,cfg,path,patterns){
 const scope=writerV1202SpaceScope(plugin,path);
 const rule=cfg.enabled&&writerV91FlexIsHidden(cfg,path,patterns,plugin);
 // A hidden ancestor must remain mounted; its title is visually suppressed.
 const hidden=scope==='excluded'||(scope!=='ancestor'&&rule&&!cfg.showHidden);
 return {scope,hidden,rule};
}
function writerV1202SpaceExpand(plugin,view,root){
 if(!root||!view)return;
 const parts=root.split('/'),paths=parts.map((_,i)=>parts.slice(0,i+1).join('/'));
 for(const path of paths){
  const items=view.fileItems;
  const item=items?.[path]||items?.get?.(path);
  if(!item||typeof item.setCollapsed!=='function')continue;
  try{item.setCollapsed(false);}catch(_){}
 }
}
function writerV91FlexNodePath(node,view){
 if(!node)return '';
 const mapFile=view?.files?.get?.(node);
 if(mapFile?.path)return mapFile.path;
 const raw=node.getAttribute?.('data-path')||
  node.querySelector?.(':scope > .nav-file-title[data-path], :scope > .nav-folder-title[data-path], :scope > .tree-item-self[data-path], .nav-file-title[data-path], .nav-folder-title[data-path]')?.getAttribute('data-path');
 if(raw)return raw;
 const title=node.querySelector?.('.nav-file-title, .nav-folder-title, .tree-item-self');
 const path=title?.getAttribute?.('data-path')||title?.querySelector?.('[data-path]')?.getAttribute('data-path');
 if(path)return path;
 if(view?.fileItems)for(const [name,item] of Object.entries(view.fileItems)){
  if(item?.el===node)return item.file?.path||name;
 }
 return '';
}
function writerV1043RootKey(path){return !path||path==='/'?'':String(path);}
function writerV104FlexNativeSort(plugin,folder,items){
 if(!Array.isArray(items)||!folder)return items;
 const dir=writerV1043RootKey(folder.path);
 const cfg=plugin.settings.v91Flex,record=writerV93FlexRecord(plugin,dir);
 if(!cfg.enabled||cfg.sortEnabled===false||record.sort==='native'&&cfg.pinEnabled===false)return items;
 const rows=items.map((source,index)=>{
  const file=source?.file||source;
  return {source,file,index,path:file?.path||'',name:file?.name||'',
   pinned:writerV93FlexPinned(plugin,file?.path||'')};
 });
 if(rows.some(row=>!row.file?.name))return items;
 if(record.sort==='native'&&!rows.some(row=>row.pinned))return items;
 const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
 writerV16FlexSortRows(plugin,rows,record,collator);
 return rows.map(row=>row.source);
}
/* Supports a small, explicit subset of the Custom Sorting YAML syntax. */
function writerV93FlexParseSortSpec(raw){
 if(typeof raw!=='string'||!raw.trim())return null;
 const record={sort:'native',order:[],property:'',foldersFirst:false};
 let recognized=false;
 for(const source of raw.split(/\r?\n/).slice(0,100)){
  const line=source.trim();
  if(!line||line.startsWith('#'))continue;
  if(/^folders-first$/i.test(line)){record.foldersFirst=true;recognized=true;continue;}
  const meta=/^by-metadata:\s*([\w-]{1,60})$/i.exec(line);
  if(meta){record.sort='property';record.property=meta[1];recognized=true;continue;}
  const group=/^(?:group|match-(prefix|suffix|contains|exact)):\s*(.+)$/i.exec(line);
  if(group){
   const value=group[2].trim();
   if(!value||value.length>150||/[\x00-\x1f]/.test(value))continue;
   const kind=group[1].toLowerCase();
   record.order.push(kind==='prefix'?value+'*':kind==='suffix'?'*'+value:kind==='contains'?'*'+value+'*':value);
   recognized=true;continue;
  }
  const command=/^order-(asc|desc):\s*(.+)$/i.exec(line);
  if(!command)continue;
  const direction=command[1],value=command[2].trim(),lower=value.toLowerCase();
  if(['a-z','name','alphabetical'].includes(lower)){
   record.sort=direction==='desc'?'name-desc':'name';recognized=true;
  }else if(['number','numeric','\\d+'].includes(lower)){
   record.sort=direction==='desc'?'number-desc':'number';recognized=true;
  }else if(['modified','created'].includes(lower)){
   if(direction==='desc'){record.sort=lower;recognized=true;}
  }else if(lower.startsWith('by-metadata:')){
   const key=lower.slice('by-metadata:'.length).trim();
   if(/^[\w-]{1,60}$/.test(key)){record.sort=direction==='desc'?'property-desc':'property';record.property=key;recognized=true;}
  }else if(!/[:\x00-\x1f]/.test(value)&&value.length<=250){
   record.order.push(value);recognized=true;
  }
 }
 if(record.order.length)record.sort='custom';
 return recognized?record:null;
}
function writerV93FlexRecord(plugin,dir){
 dir=writerV1043RootKey(dir);
 const cfg=plugin.settings.v91Flex;
 const space=cfg.perSpaceSorting&&typeof writerV9215ActiveSpace==='function'?writerV9215ActiveSpace(plugin):null;
 const saved=space?.folderSorts?.[dir]||cfg.folders[dir]||
  (!dir?(space?.folderSorts?.['/']||cfg.folders['/']):null);
 if(cfg.globalSortMode){
  const mode=cfg.globalSortMode;
  return {...(saved||{sort:'native',order:[],property:'',foldersFirst:false}),
   sort:mode,foldersFirst:mode==='folders-first'};
 }
 if(saved)return saved;
 if(!cfg.yamlSorting)return {sort:'native',order:[],property:'',foldersFirst:false};
 const folder=plugin.app.vault.getAbstractFileByPath(dir);
 const note=folder&&typeof writerV92FolderNote==='function'?writerV92FolderNote(plugin.app,folder):null;
 const fm=note&&plugin.app.metadataCache?.getFileCache?.(note)?.frontmatter||{};
 const basic=WRITER_V91_FLEX_SORTS.some(row=>row[0]===fm.basic_sort)||Array.isArray(fm.basic_sort_order);
 if(!basic&&cfg.sortSpecCompat){
  const parsed=writerV93FlexParseSortSpec(fm['sorting-spec']);
  if(parsed)return parsed;
 }
 const sort=WRITER_V91_FLEX_SORTS.some(row=>row[0]===fm.basic_sort)?fm.basic_sort:'native';
 return {sort,order:Array.isArray(fm.basic_sort_order)?fm.basic_sort_order.slice(0,1000):[],
  property:String(fm.basic_sort_field||'').replace(/[^\w-]/g,'').slice(0,60),
  foldersFirst:fm.basic_folders_first===true};
}
function writerV93FlexPinned(plugin,path){
 const cfg=plugin.settings.v91Flex;
 if(cfg.pinEnabled===false)return false;
 const space=cfg.perSpacePins&&typeof writerV9215ActiveSpace==='function'?writerV9215ActiveSpace(plugin):null;
 return space?Boolean(space.pinnedPaths?.includes(path)):cfg.pinned.includes(path);
}
function writerV93FlexOrderIndex(name,order){
 const index=order.findIndex(p=>p===name||(/[?*]/.test(p)&&writerV91FlexGlob(p)?.test(name)));
 return index<0?Number.MAX_SAFE_INTEGER:index;
}
function writerV93FlexNumber(name){
 const match=/\d+(?:[.,]\d+)*/.exec(String(name||''));
 return match?Number(match[0].replace(',','.')):Number.POSITIVE_INFINITY;
}
function writerV93FlexMeta(plugin,row,key){
 const file=row.file?.extension==='md'?row.file:
  (typeof writerV92FolderNote==='function'?writerV92FolderNote(plugin.app,row.file):null);
 return file?plugin.app.metadataCache?.getFileCache?.(file)?.frontmatter?.[key]??'':'';
}
// Cache sort keys only for one synchronous sort; later metadata edits and
// Space changes are observed on the next invocation.
function writerV16FlexSortRows(plugin,rows,record,collator){
 const keys=new Map(),mode=record.sort;
 const read=mode==='custom'?row=>writerV93FlexOrderIndex(row.name,record.order||[]):
  mode==='number'||mode==='number-desc'?row=>writerV93FlexNumber(row.name):
  mode==='property'||mode==='property-desc'?row=>writerV93FlexMeta(plugin,row,record.property||plugin.settings.v91Flex.defaultSortProperty):null;
 const key=read?row=>{
  if(!keys.has(row))keys.set(row,read(row));
  return keys.get(row);
 }:null;
 return rows.sort((a,b)=>writerV93FlexCompare(plugin,a,b,record,collator,key));
}
function writerV93FlexCompare(plugin,a,b,record,collator,keyFor=null){
 if(a.pinned!==b.pinned)return a.pinned?-1:1;
 if(record.foldersFirst){
  const af=a.file?.children!==undefined,bf=b.file?.children!==undefined;
  if(af!==bf)return af?-1:1;
 }
 const mode=record.sort;
 if(mode==='native')return a.index-b.index;
 if(mode==='custom'){
  const ia=keyFor?keyFor(a):writerV93FlexOrderIndex(a.name,record.order||[]),ib=keyFor?keyFor(b):writerV93FlexOrderIndex(b.name,record.order||[]);
  return ia!==ib?ia-ib:a.index-b.index;
 }
 if(mode==='number'||mode==='number-desc'){
  const na=keyFor?keyFor(a):writerV93FlexNumber(a.name),nb=keyFor?keyFor(b):writerV93FlexNumber(b.name);
  if(na!==nb)return mode==='number-desc'?nb-na:na-nb;
 }
 if(mode==='folders-first'){
  const af=a.file?.children!==undefined,bf=b.file?.children!==undefined;
  if(af!==bf)return af?-1:1;
 }
 if(mode==='property'||mode==='property-desc'){
  const key=record.property||plugin.settings.v91Flex.defaultSortProperty;
  const av=keyFor?keyFor(a):writerV93FlexMeta(plugin,a,key),bv=keyFor?keyFor(b):writerV93FlexMeta(plugin,b,key);
  if(av!==''&&bv!==''&&Number.isFinite(Number(av))&&Number.isFinite(Number(bv))&&Number(av)!==Number(bv))
   return (Number(av)-Number(bv))*(mode==='property-desc'?-1:1);
  const delta=collator.compare(String(av),String(bv));if(delta)return mode==='property-desc'?-delta:delta;
 }
 if(mode==='modified'||mode==='created'){
  const prop=mode==='modified'?'mtime':'ctime';
  const delta=(b.file?.stat?.[prop]||0)-(a.file?.stat?.[prop]||0);if(delta)return delta;
 }
 const delta=collator.compare(a.name,b.name);
 return ['name-desc','number-desc','property-desc'].includes(mode)?-delta:delta;
}

/* Mobile manual ordering is an explicit, temporary editing state.
 * Do not add two buttons to every file row during ordinary browsing. */
function writerV1047MobileReorderVisible(plugin){
 return plugin?.app?.isMobile===true&&
  plugin.settings?.v91Flex?.enabled!==false&&
  plugin.settings?.v91Flex?.mobileReorder!==false&&
  plugin.writerV91FlexMobileSortActive===true;
}
function writerV1047ToggleMobileReorder(plugin,requested){
 const enabled=plugin?.settings?.v91Flex?.mobileReorder!==false;
 const next=enabled&&(typeof requested==='boolean'?requested:!plugin.writerV91FlexMobileSortActive);
 plugin.writerV91FlexMobileSortActive=next;
 if(!next){
  for(const leaf of plugin.app?.workspace?.getLeavesOfType?.('file-explorer')||[]){
   leaf.view?.containerEl?.querySelectorAll?.('.writer-v93-reorder-actions')
    ?.forEach?.(element=>element.remove?.());
  }
 }
 plugin.writerV91FlexRefresh?.();
 return next;
}

function writerV16FlexConceal(node,hidden){
 const data=node.dataset,style=node.style;
 if(hidden){
  if(data.writerFlexConcealed!=='true'){
   data.writerFlexPreviousVisibility=style.getPropertyValue('display');
   data.writerFlexPreviousVisibilityPriority=style.getPropertyPriority('display');
   data.writerFlexConcealed='true';
  }
  style.setProperty('display','none','important');
 }else if(data.writerFlexConcealed==='true'){
  if(style.getPropertyValue('display')==='none'&&style.getPropertyPriority('display')==='important'){
   if(data.writerFlexPreviousVisibility)style.setProperty('display',data.writerFlexPreviousVisibility,data.writerFlexPreviousVisibilityPriority||'');
   else style.removeProperty('display');
  }
  delete data.writerFlexConcealed;delete data.writerFlexPreviousVisibility;delete data.writerFlexPreviousVisibilityPriority;
 }
}
function writerV16FlexDraggable(title,enabled,path){
 const data=title.dataset;
 if(enabled){
  if(!data.writerFlexPath)data.writerFlexPreviousDraggable=title.getAttribute('draggable')??'';
  title.draggable=true;data.writerFlexPath=path;
 }else if(data.writerFlexPath){
  if(title.draggable===true){
   if(data.writerFlexPreviousDraggable)title.setAttribute('draggable',data.writerFlexPreviousDraggable);
   else title.removeAttribute('draggable');
  }
  delete data.writerFlexPath;delete data.writerFlexPreviousDraggable;
 }
}
function writerV91FlexSortGroup(plugin,container,patterns,nativePatched=false,view=plugin.app.workspace.getLeavesOfType?.('file-explorer')?.[0]?.view){
 const cfg=plugin.settings.v91Flex,children=Array.from(container.children).filter(node=>
  node.classList?.contains('nav-file')||node.classList?.contains('nav-folder')||node.classList?.contains('tree-item'));
 if(!children.length)return;
 const parentNode=container.closest('.nav-folder');
 const dir=parentNode?writerV91FlexNodePath(parentNode,view):'';
 const folder=writerV93FlexRecord(plugin,dir);
 const rows=children.map((node,index)=>{
  const path=writerV91FlexNodePath(node,view);
  const file=plugin.app.vault.getAbstractFileByPath(path),pinned=writerV93FlexPinned(plugin,path);
  const title=node.querySelector('.nav-file-title, .nav-folder-title');
  const visibility=writerV1202SpaceVisibility(plugin,cfg,path,patterns);
  const isHidden=visibility.rule;
  const conceal=visibility.hidden;
  node.classList.toggle('writer-v1202-space-ancestor',visibility.scope==='ancestor');
  node.classList.toggle('writer-v1202-space-root',visibility.scope==='root');
  node.classList.toggle('writer-v91-flex-hidden',conceal);
  // Native file explorer styles may override simple CSS classes, so also set
  // a scoped inline display value. Never touch vault contents or file paths.
  writerV16FlexConceal(node,conceal);
  node.classList.toggle('writer-v91-flex-revealed',Boolean(cfg.enabled&&isHidden&&cfg.showHidden&&visibility.scope!=='excluded'));
  node.classList.toggle('writer-v91-flex-pinned',Boolean(cfg.enabled&&pinned));
  if(title){
   title.classList?.toggle?.('writer-v1047-reorder-title',
    cfg.enabled&&folder.sort==='custom'&&writerV1047MobileReorderVisible(plugin));
   if(!cfg.enabled||folder.sort!=='custom'||!writerV1047MobileReorderVisible(plugin))
    title.querySelector(':scope > .writer-v93-reorder-actions')?.remove();
   if(!cfg.enabled||cfg.sortEnabled===false||folder.sort!=='custom'||!cfg.dragReorder)writerV16FlexDraggable(title,false);
   const prior=title.querySelector(':scope > .writer-v91-flex-indicator');
   const wanted=cfg.enabled&&pinned;
   if(prior&&!wanted)prior.remove();
   if(wanted&&!prior){
    const icon=title.ownerDocument.createElement('span');icon.className='writer-v91-flex-indicator';
    icon.setAttribute('aria-hidden','true');require('obsidian').setIcon(icon,'pin');title.appendChild(icon);
   }
  }
  return {node,path,file,title,index,name:file?.name||path.split('/').pop()||'',pinned};
 });
 if(!cfg.enabled||cfg.sortEnabled===false||(folder.sort==='native'&&!rows.some(row=>row.pinned))){
  if(container.dataset.writerFlexOrderHost==='1'){
   container.style.display=container.dataset.writerFlexPreviousDisplay||'';
   container.style.flexDirection=container.dataset.writerFlexPreviousDirection||'';
   delete container.dataset.writerFlexOrderHost;
   delete container.dataset.writerFlexPreviousDisplay;
   delete container.dataset.writerFlexPreviousDirection;
  }
  for(const row of rows)if(row.node.dataset.writerFlexOrdered==='1'){
   row.node.style.removeProperty('order');delete row.node.dataset.writerFlexOrdered;
  }
  return;
 }
 const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
 writerV16FlexSortRows(plugin,rows,folder,collator);
 // With a native sorted list, do not impose a second CSS order on its DOM.
 // The CSS fallback is retained for Obsidian versions without this method.
 if(nativePatched){
  if(container.dataset.writerFlexOrderHost==='1'){
   container.style.display=container.dataset.writerFlexPreviousDisplay||'';
   container.style.flexDirection=container.dataset.writerFlexPreviousDirection||'';
   delete container.dataset.writerFlexOrderHost;
   delete container.dataset.writerFlexPreviousDisplay;
   delete container.dataset.writerFlexPreviousDirection;
  }
  for(const row of rows)if(row.node.dataset.writerFlexOrdered==='1'){
   row.node.style.removeProperty('order');delete row.node.dataset.writerFlexOrdered;
  }
 }else{
  if(!container.dataset.writerFlexOrderHost){
   container.dataset.writerFlexOrderHost='1';
   container.dataset.writerFlexPreviousDisplay=container.style.display||'';
   container.dataset.writerFlexPreviousDirection=container.style.flexDirection||'';
  }
  container.style.display='flex';
  container.style.flexDirection='column';
  rows.forEach((row,index)=>{row.node.style.order=String(index);row.node.dataset.writerFlexOrdered='1';});
 }
 if(folder.sort==='custom'&&writerV1047MobileReorderVisible(plugin)){
  rows.forEach((row,index)=>{
   const title=row.title;if(!title)return;
   const prev=rows[index-1]?.path||'',next=rows[index+1]?.path||'';
   let actions=title.querySelector(':scope > .writer-v93-reorder-actions');
   if(actions?.dataset.prev===prev&&actions?.dataset.next===next)return;
   actions?.remove();
   actions=title.ownerDocument.createElement('span');
   actions.className='writer-v93-reorder-actions';
   actions.dataset.prev=prev;actions.dataset.next=next;
   for(const [target,position,icon,pt,en] of [
    [prev,'before','arrow-up','Mover para cima','Move earlier'],
    [next,'after','arrow-down','Mover para baixo','Move later']
   ]){
    const button=title.ownerDocument.createElement('button');
    button.type='button';button.className='writer-v93-reorder-action';
    button.disabled=!target;button.setAttribute('aria-label',writerUi(pt,en)+': '+row.name);
    require('obsidian').setIcon(button,icon);
    button.addEventListener('click',event=>{
     event.preventDefault();event.stopPropagation();
     if(target)writerV91FlexReorder(plugin,row.path,target,position);
    });
    actions.appendChild(button);
   }
   title.appendChild(actions);
  });
 }
 if(folder.sort==='custom'&&cfg.dragReorder){
  for(const row of rows){
   const title=row.title;if(!title)continue;
   writerV16FlexDraggable(title,true,row.path);
  }
 }
}
function writerV91FlexFolderPath(file){
 return writerV1043RootKey(file?.parent?.path);
}
function writerV93FlexStore(plugin,dir){
 dir=writerV1043RootKey(dir);
 const cfg=plugin.settings.v91Flex,space=cfg.perSpaceSorting?writerV9215ActiveSpace(plugin):null;
 if(space){space.folderSorts=space.folderSorts||{};return space.folderSorts;}
 return cfg.folders;
}
function writerV91FlexReorder(plugin,path,target,direction){
 const cfg=plugin.settings.v91Flex;
 const file=plugin.app.vault.getAbstractFileByPath(path);
 const other=plugin.app.vault.getAbstractFileByPath(target);
 if(!file||!other||file.parent?.path!==other.parent?.path||path===target)return;
 const dir=writerV91FlexFolderPath(file),parent=file.parent;
 const store=writerV93FlexStore(plugin,dir);
 const record=store[dir]||{sort:'custom',order:[]};
 // Start from the order currently visible to the user, not the vault's
 // physical children array (which may have a different creation order).
 const view=plugin.app.workspace?.getLeavesOfType?.('file-explorer')?.[0]?.view;
 let visible=[];
 try{visible=(view?.getSortedFolderItems?.(parent)||[]).map(item=>item?.file?.name||item?.name).filter(Boolean);}catch(_){}
 const available=(parent?.children||[]).map(f=>f.name);
 const existing=new Set(available);
 const initial=[...new Set([...visible.filter(n=>existing.has(n)),...available])];
 const order=[...new Set([...(record.order||[]).filter(n=>existing.has(n)),...initial])];
 const from=order.indexOf(file.name),to=order.indexOf(other.name);
 if(from<0||to<0)return;
 order.splice(from,1);
 const targetIndex=order.indexOf(other.name);
 order.splice(targetIndex+(direction==='after'?1:0),0,file.name);
 store[dir]={...record,sort:'custom',order};
 void Promise.resolve(plugin.saveSettings()).catch(e=>console.warn('[Basic] settings save failed:',e));plugin.writerV91FlexRefresh?.();
}
function writerV91FlexSetSort(plugin,folder,sort){
 const key=writerV1043RootKey(folder?.path),store=writerV93FlexStore(plugin,key);
 const record={...(store[key]||writerV93FlexRecord(plugin,key))};
 record.sort=sort;
 if(sort==='custom'&&!record.order.length)
  record.order=(folder?.children||[]).map(f=>f.name);
 store[key]=record;void Promise.resolve(plugin.saveSettings()).catch(e=>console.warn('[Basic] settings save failed:',e));plugin.writerV91FlexRefresh?.();
}
function writerV93FlexSortModal(plugin,folder){
 const cfg=plugin.settings.v91Flex,key=writerV1043RootKey(folder?.path);
 const store=writerV93FlexStore(plugin,key),existing=writerV93FlexRecord(plugin,key);
 const model={sort:existing.sort||'native',property:existing.property||cfg.defaultSortProperty,
  order:[...(existing.order||[])],foldersFirst:existing.foldersFirst===true};
 const modal=new Modal(plugin.app);
 modal.onOpen=()=>{
  modal.setTitle(writerUi('Ordenação: ','Sorting: ')+(folder?.name||writerUi('Cofre','Vault')));
  const root=modal.contentEl;
  new Setting(root).setName(writerUi('Modo de ordenação','Sorting mode')).addDropdown(drop=>{
   for(const [id,pt,en] of WRITER_V91_FLEX_SORTS)drop.addOption(id,writerUi(pt,en));
   drop.setValue(model.sort).onChange(v=>{model.sort=v;});
  });
  new Setting(root).setName(writerUi('Propriedade YAML para ordenar','YAML property to sort'))
   .addText(text=>text.setValue(model.property).onChange(value=>{model.property=value.replace(/[^\w-]/g,'').slice(0,60);}));
  new Setting(root).setName(writerUi('Pastas primeiro (nesta pasta)','Folders first (this folder)'))
   .addToggle(t=>t.setValue(model.foldersFirst).onChange(value=>{model.foldersFirst=value;}));
  new Setting(root).setName(writerUi('Ordem manual e padrões','Manual order and patterns'))
   .setDesc(writerUi('Um nome por linha; aceita * e ?. Os demais itens ficam no fim.','One name per line; accepts * and ?. Unlisted items stay last.'))
   .addTextArea(text=>text.setValue(model.order.join('\n')).onChange(value=>{
    model.order=value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,1000);
   }));
  new Setting(root).addButton(button=>button.setButtonText(writerUi('Aplicar','Apply')).setCta().onClick(async()=>{
   if(model.sort==='custom'&&!model.order.length)
    model.order=(folder?.children||plugin.app.vault.getRoot?.()?.children||[]).map(x=>x.name);
   store[key]={sort:model.sort,property:model.property,order:model.order,foldersFirst:model.foldersFirst};
   await plugin.saveSettings();plugin.writerV91FlexRefresh?.();modal.close();
  })).addButton(button=>button.setButtonText(writerUi('Cancelar','Cancel')).onClick(()=>modal.close()));
 };
 modal.open();
}

/* Keep the original Obsidian sorting control. Extend its menu, rather than
 * adding a second toolbar button or file context-menu entries. */
function writerV1043IsSortButton(event){
 const button=event?.target?.closest?.('.nav-action-button');
 if(!button||!button.closest?.('[data-type="file-explorer"]'))return false;
 const label=String(button.getAttribute('aria-label')||button.getAttribute('title')||'').toLowerCase();
 return /sort|orden|ordem|tri|排序|sortier/.test(label)||
  Boolean(button.querySelector('.lucide-arrow-up-narrow-wide,.lucide-arrow-down-wide-narrow'));
}
function writerV1043OpenNativeSortMenu(plugin){
 const view=plugin.app.workspace?.getLeavesOfType?.('file-explorer')?.[0]?.view;
 const elements=view?.containerEl?.querySelectorAll?.('.nav-action-button')||[];
 for(const button of elements){
  if(writerV1043IsSortButton({target:button})){
   button.click?.();return true;
  }
 }
 new Notice(writerUi('Abra o explorador e toque no botão nativo de ordenação.','Open File Explorer and use its native sorting button.'));
 return false;
}
function writerV1043GlobalSortingMenu(plugin,menu){
 const cfg=plugin.settings.v91Flex;
 if(!cfg.enabled||cfg.sortEnabled===false)return;
 if(cfg.globalSortMode&&cfg.globalSortMode!=='native'){
  for(const item of menu.items||[])if(item?.checked===true)item.setChecked?.(false);
 }
 const set=async mode=>{
  cfg.globalSortMode=mode;
  await plugin.saveSettings();
  plugin.writerV91FlexRefresh?.();
 };
 menu.addSeparator?.();
 if(plugin.app?.isMobile&&cfg.mobileReorder!==false){
  menu.addItem(item=>{
   item.setTitle(writerUi('Reorganizar itens no celular (Basic)','Reorder items on mobile (Basic)'))
    .setIcon('move-vertical');
   item.setChecked?.(writerV1047MobileReorderVisible(plugin));
   item.onClick(()=>writerV1047ToggleMobileReorder(plugin));
  });
  menu.addSeparator?.();
 }
 for(const [mode,pt,en,icon] of [
  ['custom','Ordenação manual (Basic)','Manual sorting (Basic)','list-ordered'],
  ['number','Número no título (Basic)','Number in title (Basic)','list-ordered'],
  ['property','Propriedade YAML (Basic)','YAML property (Basic)','list-filter'],
  ['folders-first','Pastas primeiro (Basic)','Folders first (Basic)','folder-tree']
 ]){
  menu.addItem(item=>{
   item.setTitle(writerUi(pt,en)).setIcon(icon);
   item.setChecked?.(cfg.globalSortMode===mode);
   item.onClick(()=>void set(mode));
  });
 }
 menu.addSeparator?.();
  menu.addItem(item=>{
   item.setTitle(writerUi('Revelar arquivos ocultos','Reveal hidden files')).setIcon(cfg.showHidden?'eye-off':'eye');
   item.setChecked?.(cfg.showHidden===true);
   item.onClick(()=>{cfg.showHidden=!cfg.showHidden;void Promise.resolve(plugin.saveSettings().then(()=>plugin.writerV91FlexRefresh?.())).catch(e=>console.warn('[Basic] settings save failed:',e));});
  });
  menu.addItem(item=>item.setTitle(writerUi('Restaurar ordem nativa em todas as pastas','Restore native order in all folders'))
  .setIcon('rotate-ccw').onClick(()=>void set('native')));
}
const writerV16FlexSessions=new WeakMap();
function writerV91FlexRegister(plugin){
 if(writerV16FlexSessions.has(plugin))return;
 const session={active:true};
 writerV16FlexSessions.set(plugin,session);
 const cfg=plugin.settings.v91Flex;
 // Never carry editing mode between Obsidian sessions or after plugin reload.
 plugin.writerV91FlexMobileSortActive=false;
 const toggleMobile=()=>session.active&&writerV1047ToggleMobileReorder(plugin);
 plugin.writerV91FlexToggleMobileReorder=toggleMobile;
 plugin.addCommand?.({
  id:'v1047-toggle-explorer-mobile-reorder',
  name:writerUi('Explorador: ativar ou desativar reorganização móvel','Explorer: toggle mobile reorder mode'),
  callback:toggleMobile
 });
 let timer=null,observer=null,lastDrag='',dropNode=null;
 const patched=new Map(),sortSetters=new Map();
 const active=()=>session.active&&cfg.enabled&&writerModuleOn(plugin,'nativeExplorer');
 const patchView=view=>{
  if(!session.active||!view||!cfg.nativeSortIntegration)return false;
  let owner=view;
  while(owner&&!Object.prototype.hasOwnProperty.call(owner,'getSortedFolderItems'))
   owner=Object.getPrototypeOf(owner);
  if(!owner||typeof owner.getSortedFolderItems!=='function')return false;
  if(!patched.has(owner)){
   const previous=owner.getSortedFolderItems;
   const dispose=writerV16PatchMethod(owner,'getSortedFolderItems',(original,self,args)=>{
    const result=original.apply(self,args);
    return active()&&cfg.nativeSortIntegration?writerV104FlexNativeSort(plugin,args[0],result):result;
   });
   if(owner.getSortedFolderItems===previous)return false;
   patched.set(owner,dispose);
  }
  let setOwner=view;
  while(setOwner&&!Object.prototype.hasOwnProperty.call(setOwner,'setSortOrder'))
   setOwner=Object.getPrototypeOf(setOwner);
  if(setOwner&&typeof setOwner.setSortOrder==='function'&&!sortSetters.has(setOwner)){
   const previous=setOwner.setSortOrder;
   const dispose=writerV16PatchMethod(setOwner,'setSortOrder',(original,self,args)=>{
    const result=original.apply(self,args);
    if(active()&&cfg.nativeSortIntegration&&cfg.globalSortMode!=='native'){
     cfg.globalSortMode='native';
     void Promise.resolve(plugin.saveSettings()).catch(e=>console.warn('[Basic] settings save failed:',e));
     plugin.writerV91FlexRefresh?.();
    }
    return result;
   });
   if(setOwner.setSortOrder!==previous)sortSetters.set(setOwner,dispose);
  }
  return true;
 };
 const disposeMenu=typeof Menu!=='undefined'&&Menu?.prototype
  ?writerV16PatchMethod(Menu.prototype,'showAtMouseEvent',(original,menu,args)=>{
   if(active()&&writerV1043IsSortButton(args[0]))writerV1043GlobalSortingMenu(plugin,menu);
   return original.apply(menu,args);
  }):()=>{};

 const scan=()=>{
  if(!session.active)return;
  const patterns=writerV91FlexPatterns(cfg);
  for(const leaf of plugin.app.workspace.getLeavesOfType?.('file-explorer')||[]){
   const host=leaf.view?.containerEl;if(!host)continue;
   host.classList?.toggle?.('writer-v1047-mobile-reorder-on',writerV1047MobileReorderVisible(plugin));
   const space=typeof writerV9215ActiveSpace==='function'?writerV9215ActiveSpace(plugin):null;
   const rootPath=String(space?.folder||'').replace(/^\/+|\/+$/g,'');
   host.classList.toggle('writer-v1202-space-scoped',Boolean(rootPath));
   if(rootPath){
    const key=(space?.id||'')+':'+rootPath;
    if(leaf.view._writerV1202SpaceRoot!==key){
     leaf.view._writerV1202SpaceRoot=key;
     writerV1202SpaceExpand(plugin,leaf.view,rootPath);
    }
   }else leaf.view._writerV1202SpaceRoot='';
   const nativePatched=patchView(leaf.view);
   const groups=host.querySelectorAll('.nav-files-container, .nav-folder-children, .nav-files-container > div');
   for(const group of groups)writerV91FlexSortGroup(plugin,group,patterns,nativePatched,leaf.view);
   // Sync items even if their native wrapper differs from older Obsidian DOM.
   for(const node of host.querySelectorAll('.nav-file, .nav-folder, .tree-item')){
    const path=writerV91FlexNodePath(node,leaf.view);
    if(!path)continue;
    const visibility=writerV1202SpaceVisibility(plugin,cfg,path,patterns);
    const hidden=visibility.hidden;
    node.classList.toggle('writer-v1202-space-ancestor',visibility.scope==='ancestor');
    node.classList.toggle('writer-v1202-space-root',visibility.scope==='root');
    node.classList.toggle('writer-v91-flex-hidden',hidden);
    node.classList.toggle('writer-v91-flex-revealed',cfg.enabled&&!hidden&&visibility.rule&&visibility.scope!=='excluded');
    writerV16FlexConceal(node,hidden);
   }
  }
 };
 let generation=0,needsSort=false;
 const schedule=(sort,delay)=>{
  if(!session.active)return;
  needsSort=needsSort||sort;
  clearTimeout(timer);
  const current=++generation;
  timer=setTimeout(()=>{
   if(!session.active||current!==generation)return;
   timer=null;
   const sortNow=needsSort;needsSort=false;
   scan();
   if(sortNow&&session.active)for(const leaf of plugin.app.workspace.getLeavesOfType?.('file-explorer')||[]){
    if(active()&&cfg.nativeSortIntegration)try{leaf.view?.sort?.();}catch(_){}
   }
  },delay);
 };
 const refresh=()=>schedule(true,100);
 const refreshDom=()=>schedule(false,90);
 plugin.writerV91FlexRefresh=refresh;
 const menu=(menu,file)=>{
  if(!active()||!(file instanceof TFile||file instanceof TFolder))return;
  const path=file.path;
  menu.addSeparator?.();
  const scopedPins=cfg.perSpacePins?writerV9215ActiveSpace(plugin):null;
  const pins=scopedPins?scopedPins.pinnedPaths:cfg.pinned;
  if(cfg.pinEnabled!==false)menu.addItem(item=>item.setTitle(pins.includes(path)?
   writerUi(scopedPins?'Desafixar neste Space':'Desafixar no explorador',scopedPins?'Unpin in this Space':'Unpin in explorer'):
   writerUi(scopedPins?'Fixar neste Space':'Fixar no explorador',scopedPins?'Pin in this Space':'Pin in explorer'))
   .setIcon('pin').onClick(async()=>{
    const next=pins.includes(path)?pins.filter(p=>p!==path):[...pins,path];
    if(scopedPins)scopedPins.pinnedPaths=next;else cfg.pinned=next;
    await plugin.saveSettings();refresh();plugin.writerV9SpacesRefresh?.();
   }));
  const space=typeof writerV9215ActiveSpace==='function'?writerV9215ActiveSpace(plugin):null;
  if(space){
   const local=Array.isArray(space.hiddenPaths)?space.hiddenPaths:[];
   const own=local.includes(path);
   menu.addItem(item=>item.setTitle(own?
    writerUi('Reexibir neste Space','Show in this Space'):
    writerUi('Ocultar neste Space','Hide in this Space'))
    .setIcon(own?'eye':'eye-off').onClick(async()=>{
     space.hiddenPaths=own?local.filter(entry=>entry!==path):[...new Set([...local,path])];
     await plugin.saveSettings();refresh();plugin.writerV9SpacesRefresh?.();
    }));
  }
  const hidden=cfg.hidden;
  if(cfg.hideEnabled!==false)menu.addItem(item=>item.setTitle(hidden.includes(path)?
   writerUi('Reexibir no explorador','Unhide in explorer'):
   writerUi('Ocultar no explorador','Hide in explorer'))
   .setIcon('eye-off').onClick(async()=>{
    const next=hidden.includes(path)?hidden.filter(p=>p!==path):[...hidden,path];
    cfg.hidden=next;
    await plugin.saveSettings();refresh();plugin.writerV9SpacesRefresh?.();
   }));

 };
 plugin.registerEvent(plugin.app.workspace.on('file-menu',menu));
 plugin.registerEvent(plugin.app.workspace.on('layout-change',refresh));
 plugin.registerEvent(plugin.app.vault.on('create',refresh));
 plugin.registerEvent(plugin.app.vault.on('delete',file=>{
  if(!session.active)return;
  const old=file.path;cfg.pinned=cfg.pinned.filter(path=>path!==old&&!path.startsWith(old+'/'));
  cfg.hidden=cfg.hidden.filter(path=>path!==old&&!path.startsWith(old+'/'));
  for(const space of plugin.settings.v9Spaces?.spaces||[]){
   space.hiddenPaths=space.hiddenPaths.filter(path=>path!==old&&!path.startsWith(old+'/'));
   space.pinnedPaths=(space.pinnedPaths||[]).filter(path=>path!==old&&!path.startsWith(old+'/'));
   for(const key of Object.keys(space.folderSorts||{}))if(key===old||key.startsWith(old+'/'))delete space.folderSorts[key];
  }
  for(const key of Object.keys(cfg.folders))if(key===old||key.startsWith(old+'/'))delete cfg.folders[key];
  void Promise.resolve(plugin.saveSettings()).catch(e=>console.warn('[Basic] settings save failed:',e));refresh();
 }));
 plugin.registerEvent(plugin.app.vault.on('rename',(file,old)=>{
  if(!session.active)return;
  const swap=p=>p===old||p.startsWith(old+'/')?file.path+p.slice(old.length):p;
  cfg.pinned=cfg.pinned.map(swap);cfg.hidden=cfg.hidden.map(swap);
  for(const space of plugin.settings.v9Spaces?.spaces||[]){
   space.folder=swap(space.folder||'');
   space.includePaths=(space.includePaths||[]).map(swap);
   space.hiddenPaths=space.hiddenPaths.map(swap);
   space.pinnedPaths=(space.pinnedPaths||[]).map(swap);
   space.folderSorts=Object.fromEntries(Object.entries(space.folderSorts||{}).map(([key,v])=>[swap(key),v]));
  }
  cfg.folders=Object.fromEntries(Object.entries(cfg.folders).map(([key,v])=>[swap(key),v]));
  if(file.parent&&writerV1043RootKey(file.parent.path)===writerV1043RootKey(old.split('/').slice(0,-1).join('/'))){
   const folderKey=writerV1043RootKey(file.parent.path);
   const record=cfg.folders[folderKey];
   if(record)record.order=record.order.map(name=>name===old.split('/').pop()?file.name:name);
   for(const space of plugin.settings.v9Spaces?.spaces||[]){
    const local=space.folderSorts?.[folderKey];
    if(local)local.order=local.order.map(name=>name===old.split('/').pop()?file.name:name);
   }
  }
  void Promise.resolve(plugin.saveSettings()).catch(e=>console.warn('[Basic] settings save failed:',e));refresh();
 }));
 plugin.registerEvent(plugin.app.vault.on('modify',refresh));
 // Keep native drag-and-drop untouched except for Alt+drag between items
 // in a folder explicitly configured for custom sorting.
 const container=plugin.app.workspace.containerEl;
 const start=event=>{
  if(!active()||cfg.sortEnabled===false||!cfg.dragReorder||cfg.dragRequiresAlt&&!event.altKey)return;
  const node=event.target?.closest?.('.nav-file, .nav-folder, .tree-item');
  const path=node&&writerV91FlexNodePath(node,plugin.app.workspace.getLeavesOfType?.('file-explorer')?.[0]?.view);
  const file=plugin.app.vault.getAbstractFileByPath(path||'');
  if(!file||writerV93FlexRecord(plugin,writerV91FlexFolderPath(file))?.sort!=='custom')return;
  lastDrag=path;event.dataTransfer?.setData('text/x-writer-flexplorer',path);
  if(event.dataTransfer)event.dataTransfer.effectAllowed='move';
  event.stopImmediatePropagation?.();event.stopPropagation();
 };
 const over=event=>{
  if(!session.active||!lastDrag)return;
  const node=event.target?.closest?.('.nav-file, .nav-folder');
  const target=node&&writerV91FlexNodePath(node,plugin.app.workspace.getLeavesOfType?.('file-explorer')?.[0]?.view);
  const a=plugin.app.vault.getAbstractFileByPath(lastDrag),b=plugin.app.vault.getAbstractFileByPath(target||'');
  if(dropNode&&dropNode!==node){delete dropNode.dataset.writerFlexDrop;dropNode=null;}
  if(a&&b&&a.parent?.path===b.parent?.path){
   event.preventDefault();event.stopImmediatePropagation?.();event.stopPropagation();
   const rect=node.getBoundingClientRect?.();
   dropNode=node;
   node.dataset.writerFlexDrop=rect&&event.clientY>rect.top+rect.height/2?'after':'before';
  }
 };
 const drop=event=>{
  if(!session.active||!lastDrag)return;
  const node=event.target?.closest?.('.nav-file, .nav-folder');
  const target=node&&writerV91FlexNodePath(node,plugin.app.workspace.getLeavesOfType?.('file-explorer')?.[0]?.view),source=lastDrag;
  const side=dropNode?.dataset.writerFlexDrop==='after'?'after':'before';
  lastDrag='';if(dropNode){delete dropNode.dataset.writerFlexDrop;dropNode=null;}
  if(!target||target===source)return;
  const a=plugin.app.vault.getAbstractFileByPath(source),b=plugin.app.vault.getAbstractFileByPath(target);
  if(!a||!b||a.parent?.path!==b.parent?.path)return;
  event.preventDefault();event.stopImmediatePropagation?.();event.stopPropagation();
  writerV91FlexReorder(plugin,source,target,side);
 };
 const end=()=>{lastDrag='';if(dropNode){delete dropNode.dataset.writerFlexDrop;dropNode=null;}};
 plugin.registerDomEvent?.(container,'dragstart',start,true);
 plugin.registerDomEvent?.(container,'dragover',over,true);
 plugin.registerDomEvent?.(container,'drop',drop,true);
 plugin.registerDomEvent?.(container,'dragend',end,true);
 const attach=()=>{
  if(!session.active)return;
  observer?.disconnect();if(typeof MutationObserver==='undefined'){refresh();return;}
  const next=new MutationObserver(records=>{
   if(session.active&&observer===next&&records.some(record=>record.addedNodes.length||record.removedNodes.length))refreshDom();
  });
  observer=next;
  for(const leaf of plugin.app.workspace.getLeavesOfType?.('file-explorer')||[]){
   if(leaf.view?.containerEl)observer.observe(leaf.view.containerEl,{childList:true,subtree:true});
  }
  refresh();
 };
 plugin.app.workspace.onLayoutReady?.(attach);
 plugin.registerEvent(plugin.app.workspace.on('layout-change',attach));
 plugin.addCommand({id:'v103-manual-sort-active-folder',name:writerUi('Explorador: ativar ordenação manual nesta pasta','Explorer: enable manual sorting in this folder'),callback:()=>{
  const folder=plugin.app.workspace.getActiveFile?.()?.parent||plugin.app.vault.getRoot?.();
  if(folder)writerV91FlexSetSort(plugin,folder,'custom');
 }});
 plugin.addCommand({id:'v103-manual-sort-reset',name:writerUi('Explorador: redefinir ordem manual nesta pasta','Explorer: reset manual order in this folder'),callback:async()=>{
  const folder=plugin.app.workspace.getActiveFile?.()?.parent||plugin.app.vault.getRoot?.();
  if(!folder)return;
  const key=folder.path||'',store=writerV93FlexStore(plugin,key);
  const record={...(store[key]||writerV93FlexRecord(plugin,key))};
  record.order=[];record.sort='native';store[key]=record;
  await plugin.saveSettings();refresh();
 }});
 plugin.addCommand({id:'v103-manual-sort-toggle-drag',name:writerUi('Explorador: ativar ou desativar arraste manual','Explorer: toggle manual dragging'),callback:async()=>{
  cfg.dragReorder=!cfg.dragReorder;await plugin.saveSettings();
  new Notice(writerUi(cfg.dragReorder?'Arraste manual ativado.':'Arraste manual desativado.',cfg.dragReorder?'Manual dragging enabled.':'Manual dragging disabled.'));
 }});
 plugin.addCommand({id:'v91-flex-show-hidden',name:writerUi('Explorador: mostrar ou ocultar arquivos escondidos','Explorer: toggle hidden files'),callback:async()=>{
  cfg.showHidden=!cfg.showHidden;await plugin.saveSettings();refresh();
 }});
 plugin.register?.(()=>{
  if(!session.active)return;
  session.active=false;
  if(writerV16FlexSessions.get(plugin)===session)writerV16FlexSessions.delete(plugin);
  ++generation;clearTimeout(timer);timer=null;needsSort=false;
  observer?.disconnect();observer=null;end();
  for(const dispose of sortSetters.values())dispose();
  for(const dispose of patched.values())dispose();
  disposeMenu();
  patched.clear();sortSetters.clear();
  for(const leaf of plugin.app.workspace.getLeavesOfType?.('file-explorer')||[]){
   const host=leaf.view?.containerEl;if(!host)continue;
   host.classList?.remove?.('writer-v1047-mobile-reorder-on','writer-v1202-space-scoped');
   delete leaf.view._writerV1202SpaceRoot;
   for(const node of host.querySelectorAll('.writer-v1202-space-ancestor, .writer-v1202-space-root, .writer-v91-flex-hidden, .writer-v91-flex-revealed, .writer-v91-flex-pinned, [data-writer-flex-concealed="true"]')){
    node.classList.remove('writer-v1202-space-ancestor','writer-v1202-space-root','writer-v91-flex-hidden','writer-v91-flex-revealed','writer-v91-flex-pinned');
    writerV16FlexConceal(node,false);
   }
   host.querySelectorAll?.('.writer-v91-flex-indicator')?.forEach?.(node=>node.remove?.());
   for(const title of host.querySelectorAll('[data-writer-flex-path]'))writerV16FlexDraggable(title,false);
   host.querySelectorAll?.('.writer-v93-reorder-actions')?.forEach?.(node=>node.remove?.());
   host.querySelectorAll?.('.writer-v1047-reorder-title')?.forEach?.(node=>node.classList?.remove?.('writer-v1047-reorder-title'));
   for(const container of host.querySelectorAll('[data-writer-flex-order-host="1"]')){
    container.style.display=container.dataset.writerFlexPreviousDisplay||'';
    container.style.flexDirection=container.dataset.writerFlexPreviousDirection||'';
    delete container.dataset.writerFlexOrderHost;
    delete container.dataset.writerFlexPreviousDisplay;
    delete container.dataset.writerFlexPreviousDirection;
   }
   for(const node of host.querySelectorAll('[data-writer-flex-ordered="1"]')){
    node.style.removeProperty('order');delete node.dataset.writerFlexOrdered;
   }
  }
  if(plugin.writerV91FlexRefresh===refresh)plugin.writerV91FlexRefresh=null;
  if(plugin.writerV91FlexToggleMobileReorder===toggleMobile)plugin.writerV91FlexToggleMobileReorder=null;
  plugin.writerV91FlexMobileSortActive=false;
 });
}
function writerV91FlexSettings(plugin,panel){
 const cfg=plugin.settings.v91Flex;
 panel.createEl('h3',{text:writerUi('Apresentação de pastas e arquivos','Folder and file presentation')});
 panel.createEl('p',{cls:'dictionary-muted',text:writerUi(
  'Use o botão nativo Ordenar, no topo do explorador, para aplicar uma ordem a todas as pastas. Use arrastar para escolher a ordem manual; o menu de contexto mantém os comandos de fixar e ocultar.',
  'Use Obsidian’s native Sort button to choose an order for all folders. Drag to arrange items in manual mode; file context menus retain pin and hide actions.'
 )});
 for(const [key,pt,en] of [
  ['enabled','Ativar organização avançada','Enable enhanced organization'],
  ['sortEnabled','Ativar ordenação avançada','Enable advanced sorting'],
  ['pinEnabled','Ativar itens fixados','Enable pinned items'],
  ['hideEnabled','Ativar ocultação de arquivos','Enable file hiding'],
  ['showHidden','Exibir itens ocultos','Show hidden items'],
  ['dragReorder','Arrastar para reordenar manualmente','Drag to reorder manually'],
  ['dragRequiresAlt','Exigir Alt ao arrastar (opcional)','Require Alt while dragging (optional)'],
  ['nativeSortIntegration','Integrar ordenação nativa do explorador','Use native Explorer sorting integration'],
  ['mobileReorder','Setas de ordenação no celular','Mobile sorting arrows'],
  ['perSpaceSorting','Ordenação independente por Space','Independent sorting per Space'],
  ['perSpacePins','Itens fixados independentes por Space','Independent pins per Space'],
  ['yamlSorting','Regras YAML da Folder Note','Folder Note YAML sorting rules'],
  ['sortSpecCompat','Compatibilidade com sorting-spec (regras ampliadas)','sorting-spec compatibility (simple rules)']
 ]){
  new Setting(panel).setName(writerUi(pt,en)).addToggle(t=>t.setValue(cfg[key]).onChange(async v=>{
   cfg[key]=v;await plugin.saveSettings();plugin.writerV91FlexRefresh?.();
  }));
 }
 panel.createEl('p',{cls:'dictionary-muted',text:writerUi('Com regras YAML ativadas, Basic interpreta basic_sort e um subconjunto do sorting-spec: A–Z/Z–A, números, pastas primeiro, metadados e padrões manuais.','With YAML sorting enabled, Basic supports basic_sort and a subset of sorting-spec: alphabetical order, numbers, folders first, metadata and manual patterns.')});
 new Setting(panel).setName(writerUi('Propriedade YAML padrão','Default YAML sorting property'))
  .addText(t=>t.setValue(cfg.defaultSortProperty).onChange(async value=>{
   cfg.defaultSortProperty=value.replace(/[^\w-]/g,'').slice(0,60)||'sort_order';
   await plugin.saveSettings();plugin.writerV91FlexRefresh?.();
  }));
 new Setting(panel).setName(writerUi('Ordem global no explorador','Global Explorer sorting'))
  .setDesc(writerUi('Use o botão nativo de ordenação no topo do explorador. Escolhas nele valem para a raiz e todas as subpastas, incluindo modo manual do Basic.',
   'Use Obsidian’s sorting button at the top of the File Explorer. Selecting a mode there applies it to the vault root and all subfolders, including Basic manual sorting.'));
 new Setting(panel).setName(writerUi('Padrões de ocultação','Hide patterns'))
  .setDesc(writerUi('Um padrão por linha; suporta * e **. Apenas oculta na interface, não exclui arquivos.','One glob per line; supports * and **. Only hides in Explorer, never deletes files.'))
  .addTextArea(t=>{t.inputEl.rows=4;t.setPlaceholder('Templates/**\n*.bak').setValue(cfg.patterns)
   .onChange(async value=>{cfg.patterns=value.slice(0,3000);await plugin.saveSettings();plugin.writerV91FlexRefresh?.();});});
}
