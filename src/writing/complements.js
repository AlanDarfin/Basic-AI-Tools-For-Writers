'use strict';
/* Offline autocomplete inspired by Various Complements. */
class WriterComplements extends EditorSuggest{
 constructor(plugin){super(plugin.app);this.plugin=plugin;this.cache=new Map();this.ready=false;this.building=null;this.dictionaries=new Map();this.dirty=true;this.invalidation=0;this.generation=0;this.maskCache=new WeakMap();this.byPrefix=new Map();this.vaultTerms=new Map();this.saveTimer=null;this.saving=null;this.fileTermCache=new Map();this.linkList=null;this.linkListAt=0;this.linkListKey=null;this.linkListExclusionKey=null;this.linkByPrefix=new Map();this.linkGeneration=0;this.linkBuilding=null;this.linkBuildingKey=null;this.pendingFilePaths=new Set();}
 get options(){return this.plugin.settings.complements||WRITER_V3_DEFAULTS.complements;}
 excludedFolderRules(){
  const folders=String(this.options.excludedFolders||'').split(/[,;\n]/).map(value=>value.trim().toLowerCase()).filter(Boolean);
  return folders.map(folder=>{
   const prefix=folder.replace(/\/+$/,'')+'/';
   return {folder,prefix,nested:'/'+prefix};
  });
 }
 isExcluded(file,rules){
  if(!file||file.extension!=='md')return true;
  const folders=rules??this.excludedFolderRules();
  if(!folders.length)return false;
  const path=file.path.toLowerCase();
  return folders.some(({folder,prefix,nested})=>path===folder||path.startsWith(prefix)||path.includes(nested));
 }
 tokenize(text){
  const m=new Map(),re=/[\p{L}\p{N}][\p{L}\p{N}_’'-]{1,64}/gu;
  let found;while((found=re.exec(text))!==null){
   const word=found[0];if(word.length<2||word.length>64)continue;
   const key=this.options.caseSensitive?word:word.toLocaleLowerCase();
   const prev=m.get(key);if(prev){prev.count++;}else m.set(key,{word,count:1});
   if(m.size>10000)break;
  }
  return m;
 }
 markDirty({links=false,filePath=null}={}){
  this.invalidation++;this.dirty=true;
  if(filePath)this.fileTermCache.delete(filePath);
  // A normal edit can be reindexed from its one changed file. Path changes
  // invalidate both indexes because they can change internal-link targets.
  if(links){
   this.pendingFilePaths.clear();
   this.linkGeneration++;this.linkBuilding=null;this.linkBuildingKey=null;
   this.linkList=null;this.linkListKey=null;this.linkListExclusionKey=null;this.linkByPrefix.clear();
  }else if(filePath)this.pendingFilePaths.add(filePath);
 }
 reset(){this.generation++;this.linkGeneration++;this.linkBuilding=null;this.linkBuildingKey=null;this.dirty=true;this.ready=false;this.cache.clear();this.vaultTerms.clear();this.byPrefix.clear();this.dictionaries.clear();this.fileTermCache.clear();this.pendingFilePaths.clear();this.maskCache=new WeakMap();this.linkList=null;this.linkListKey=null;this.linkListExclusionKey=null;this.linkByPrefix.clear();}
 setVaultVocabulary(cache){
  const vocabulary=new Map(),prefixes=new Map();
  for(const [path,terms] of cache)for(const [key,item] of terms){
   const score=Math.min(20,item.count);
   const first=vocabulary.get(key);
   const entry={path,word:item.word,count:item.count,score};
   if(!first){
    vocabulary.set(key,[entry]);
    for(let size=1;size<=Math.min(3,key.length);size++){
     const prefix=key.slice(0,size),bucket=prefixes.get(prefix)||new Set();
     bucket.add(key);prefixes.set(prefix,bucket);
    }
   }else if(score>first[0].score){first[1]=first[0];first[0]=entry;}
   else if(!first[1]||score>first[1].score)first[1]=entry;
  }
  this.vaultTerms=vocabulary;this.byPrefix=prefixes;
 }
 editorRecord(editor){
  const text=editor.getValue();let record=this.maskCache.get(editor);
  if(!record||record.source!==text){record={source:text};this.maskCache.set(editor,record);}
  return record;
 }
 editorMask(record){
  return record.masked??=(writerMaskMarkdown(record.source));
 }
 isEditableQuery(editor,line,start,query,pos){
  const record=this.editorRecord(editor);
  if(record.masked!==undefined)return record.masked.slice(pos,pos+query.length)===query;
  // A fixed window can start mid-fence, YAML, comment or raw HTML. Only use
  // the line when no syntax in the note can change masking across lines.
  record.multiline??=/^---\r?\n/.test(record.source)||/^[ \t]{0,3}(?:`{3,}|~{3,})|%%|</m.test(record.source);
  const visible=record.multiline?this.editorMask(record).slice(pos,pos+query.length):
   writerMaskMarkdown(line).slice(start,start+query.length);
  return visible===query;
 }
 queueSave(){
  clearTimeout(this.saveTimer);
  this.saveTimer=setTimeout(()=>{void this.flushSave();},500);
 }
 async flushSave(){
  if(this.saveTimer===null)return this.saving;
  clearTimeout(this.saveTimer);this.saveTimer=null;
  this.saving=(this.saving||Promise.resolve()).then(()=>this.plugin.saveSettings())
   .catch(error=>console.warn('[Basic AI] Could not save completion ranking:',error));
  return this.saving;
 }
 async rebuild(){
  if(this.building)return this.building;
  const generation=++this.generation,invalidation=this.invalidation;
  this.building=(async()=>{
   const limit=Math.max(1000,Number(this.options.indexLimit)||12000);
   // A note edit does not require enumerating the vault again. Update only the
   // changed file, then rebuild the bounded in-memory vocabulary from cached terms.
   if(this.ready&&this.options.vault!==false&&this.pendingFilePaths.size){
    const pending=[...this.pendingFilePaths];this.pendingFilePaths.clear();
    const eligible=Math.max(1,this.indexStats.eligible||this.cache.size);
    const perFileQuota=Math.max(8,Math.ceil(limit/eligible));
    let failed=0,partial=0;
    for(const path of pending){
     if(generation!==this.generation)return;
     const file=this.plugin.app.vault.getAbstractFileByPath?.(path);
     if(!file||file.extension!=='md'||this.isExcluded(file)){
      this.cache.delete(path);this.fileTermCache.delete(path);continue;
     }
     try{
      const stamp=file.stat?.mtime,size=file.stat?.size;
      const text=await this.plugin.app.vault.cachedRead(file);
      const cap=Math.max(1000,Number(this.options.fileLimit)||120000);
      const excerpt=text.length>cap?text.slice(0,Math.floor(cap/2))+'\\n'+text.slice(-Math.ceil(cap/2)):text;
      if(text.length>cap)partial++;
      const terms=this.tokenize(writerMaskMarkdown(excerpt));
      if(Number.isFinite(stamp)){
       if(this.fileTermCache.size>=128&&!this.fileTermCache.has(file.path))this.fileTermCache.delete(this.fileTermCache.keys().next().value);
       this.fileTermCache.set(file.path,{mtime:stamp,size,terms});
      }
      this.cache.set(file.path,new Map([...terms].slice(0,perFileQuota)));
     }catch(error){
      failed++;console.warn('[Basic AI] autocomplete index:',file.path,error.message);
     }
    }
    if(generation!==this.generation)return;
    this.setVaultVocabulary(this.cache);
    this.indexStats={...this.indexStats,failed:(this.indexStats.failed||0)+failed,partial:(this.indexStats.partial||0)+partial,indexed:this.cache.size};
    this.ready=true;this.dirty=this.invalidation!==invalidation;
    return;
   }
   this.pendingFilePaths.clear();
   const all=this.options.vault===false?[]:this.plugin.app.vault.getMarkdownFiles();
   // Every eligible Markdown note receives a share of the vocabulary budget.
   // The old implementation stopped after ~94 notes as soon as it hit 12000
   // distinct terms, leaving the rest of a large vault unindexed.
   const exclusions=this.excludedFolderRules();
   const files=all.filter(file=>!this.isExcluded(file,exclusions));
   const next=new Map(),perFileQuota=Math.max(8,Math.ceil(limit/Math.max(1,files.length)));
   let failed=0,partial=0;
   if(this.options.vault!==false){
    for(let i=0;i<files.length;i++){
     const file=files[i];if(generation!==this.generation)return;
     try{
      // Large manuscripts still participate: sample from both the opening
      // and ending. This bounds tokenization work without dropping the note.
      // Reuse unchanged file indexes on successive vault scans. Bound the
      // memory footprint; never trust cache entries without an mtime.
      const stamp=file.stat?.mtime,size=file.stat?.size;
      let stored=this.fileTermCache.get(file.path);
      let terms;
      if(Number.isFinite(stamp)&&stored?.mtime===stamp&&stored.size===size){
       terms=stored.terms;
      }else{
       const text=await this.plugin.app.vault.cachedRead(file);
       const cap=Math.max(1000,Number(this.options.fileLimit)||120000);
       const excerpt=text.length>cap?text.slice(0,Math.floor(cap/2))+'\\n'+text.slice(-Math.ceil(cap/2)):text;
       if(text.length>cap)partial++;
       terms=this.tokenize(writerMaskMarkdown(excerpt));
       if(Number.isFinite(stamp)){
        if(this.fileTermCache.size>=128)this.fileTermCache.delete(this.fileTermCache.keys().next().value);
        this.fileTermCache.set(file.path,{mtime:stamp,size,terms});
       }
      }
      next.set(file.path,new Map([...terms].slice(0,perFileQuota)));
     }catch(error){
      failed++;console.warn('[Basic AI] autocomplete index:',file.path,error.message);
     }
     // Yield to the WebView event loop so large vaults do not monopolize input and paint.
     if(i%20===19)await new Promise(resolve=>setTimeout(resolve,0));
    }
   }
   if(generation!==this.generation)return;
   await this.loadDictionaries(generation);
   if(generation!==this.generation)return;
   this.cache=next;
   this.setVaultVocabulary(next);
   this.indexStats={vaultMarkdown:all.length,eligible:files.length,indexed:next.size,failed,partial};
   this.ready=true;this.dirty=this.invalidation!==invalidation;
  })().finally(()=>{this.building=null;});
  return this.building;
 }
 async loadDictionaries(generation=this.generation){
  const dictionaries=new Map();
  if(!this.options.dictionaries){this.dictionaries=dictionaries;return;}
  let paths=String(this.options.dictionaryPaths||'').split(/[\n,;]/).map(s=>s.trim()).filter(Boolean);
  if(this.options.useLocalDictionary&&this.plugin.settings.dictionaryFileName)paths.push(this.plugin.settings.dictionaryFileName);
  for(const path of new Set(paths)){
   const file=this.plugin.app.vault.getAbstractFileByPath(path);
   if(!(file instanceof TFile)||file.extension!=='md')continue;
   try{
    const text=await this.plugin.app.vault.cachedRead(file);
    if(generation!==this.generation)return;
    for(const line of text.split('\n').slice(0,25000)){
     if(!line.trim()||/^\s*(?:#|---|\x60{3}|%%)/.test(line))continue;
     let parts=line.split(/\s*(?:=>|→|\t)\s*/);
     if(parts.length===1&&line.includes('|'))parts=line.split('|').map(x=>x.trim()).filter(Boolean);
     const label=parts[0].replace(/^[-*]\s+/,'').replace(/^\*\*|\*\*$/g,'').trim();
     if(!label||label.length>100||/[:{}\[\]]/.test(label))continue;
     const insert=(parts[1]||label).trim();
     dictionaries.set(this.options.caseSensitive?label:label.toLocaleLowerCase(),{word:label,insert,source:writerUi('Dicionário','Dictionary'),count:7});
    }
   }catch(e){console.warn('[Basic AI] dictionary:',path,e.message);}
  }
  if(generation===this.generation)this.dictionaries=dictionaries;
 }
 async rebuildLinkIndex(indexKey,exclusions=this.excludedFolderRules()){
  if(this.linkBuilding&&this.linkBuildingKey===indexKey)return this.linkBuilding;
  const generation=++this.linkGeneration;
  this.linkBuildingKey=indexKey;
  this.linkBuilding=(async()=>{
   const all=this.plugin.app.vault.getMarkdownFiles(),list=[],prefixes=new Map();
   for(let i=0;i<all.length;i++){
    if(generation!==this.linkGeneration)return;
    const file=all[i];
    if(!this.isExcluded(file,exclusions)){
     list.push(file);
     const raw=String(file.basename||'');
     const name=indexKey==='1'?raw:raw.toLocaleLowerCase();
     for(let size=1;size<=Math.min(3,name.length);size++){
      const prefix=name.slice(0,size),bucket=prefixes.get(prefix)||[];
      bucket.push(file);prefixes.set(prefix,bucket);
     }
    }
    // Yield before a large vault scan can monopolize the editor WebView.
    if(i%100===99)await new Promise(resolve=>setTimeout(resolve,0));
   }
   if(generation!==this.linkGeneration)return;
   this.linkList=list;this.linkByPrefix=prefixes;this.linkListKey=indexKey;this.linkListExclusionKey=exclusions.map(rule=>rule.folder).join('\u0000');this.linkListAt=Date.now();
  })().finally(()=>{
   if(generation===this.linkGeneration){this.linkBuilding=null;this.linkBuildingKey=null;}
  });
  return this.linkBuilding;
 }
 async getSuggestions(context){
  if(!this.options.enabled)return [];
  const rebuild=()=>this.rebuild().catch(error=>console.warn('[Basic AI] autocomplete index:',error));
  // Never make the first editor suggestion wait for a full-vault scan.
  // Current-note candidates remain available while the vault index builds in the background.
  if(!this.ready||this.dirty)void rebuild();
  const query=String(context.query||''),key=this.options.caseSensitive?query:query.toLocaleLowerCase(),candidates=new Map();
  const add=(word,insert,score,source)=>{
   if(!word||word===query||word.length>128)return;
   const normalized=this.options.caseSensitive?word:word.toLocaleLowerCase();
   const pos=normalized.indexOf(key);
   if(pos!==0&&!(this.options.matchMiddle&&pos>0))return;
   const prior=candidates.get(normalized);
   const usage=Math.min(50,this.options.usage?.[normalized]||0);
   const weight=score+(pos===0?35:0)+usage+(normalized===key?0:1);
   if(!prior||prior.score<weight)candidates.set(normalized,{word,insert,source,score:weight});
  };
  if(this.options.currentFile&&context.editor){
   const record=this.editorRecord(context.editor);
   const caseSensitive=Boolean(this.options.caseSensitive);
   if(!record.terms||record.caseSensitive!==caseSensitive){
    record.caseSensitive=caseSensitive;record.terms=this.tokenize(this.editorMask(record));
   }
   const source=writerUi('Nota atual','Current note');
   for(const item of record.terms.values())add(item.word,item.word,55+Math.min(35,item.count),source);
  }
  if(this.options.vault!==false){
   const all=this.options.matchMiddle||!key;
   const keys=all?this.vaultTerms.keys():this.byPrefix.get(key.slice(0,3))||[];
   const path=context.file?.path,source=writerUi('Cofre','Vault');
   for(const word of keys){
    const [first,second]=this.vaultTerms.get(word);
    const item=first.path===path?second:first;
    if(item)add(item.word,item.word,10+item.score,source);
   }
  }
  if(this.options.dictionaries)for(const item of this.dictionaries.values())add(item.word,item.insert,85,item.source);
  // A suggestion request should not enumerate a large vault for every key.
  // Refresh link names periodically; new files appear within 10 seconds.
  if(this.options.internalLinks){
   const now=Date.now(),exclusions=this.excludedFolderRules();
   const indexKey=this.options.caseSensitive?'1':'0';
   const refresh=!this.linkList||now-this.linkListAt>10000||this.linkListKey!==indexKey;
   if(refresh&&(!this.linkBuilding||this.linkBuildingKey!==indexKey))
    void this.rebuildLinkIndex(indexKey,exclusions).catch(error=>console.warn('[Basic AI] internal-link index:',error));
   const source=writerUi('Link interno','Internal link');
   // Keep the previous complete index until its replacement is ready. On first
   // load, suggestions from the current note and dictionaries remain available.
   const indexed=this.linkList&&this.linkListKey===indexKey;
   const exclusionKey=exclusions.map(rule=>rule.folder).join('\u0000');
   const needsFreshExclusionCheck=this.linkListExclusionKey!==exclusionKey;
   const files=!indexed?[]:this.options.matchMiddle||!key?this.linkList:this.linkByPrefix.get(key.slice(0,3))||[];
   for(const file of files){
    if(needsFreshExclusionCheck&&this.isExcluded(file,exclusions))continue;
    add(file.basename,'[['+file.path.replace(/\.md$/i,'')+']]',28,source);
   }
  }
  if(this.options.frontmatter&&context.file){
   const props=this.plugin.app.metadataCache.getFileCache(context.file)?.frontmatter||{};
   for(const name of Object.keys(props))if(name!=='position')add(name,name,17,writerUi('Propriedade','Property'));
  }
  return [...candidates.values()].sort((a,b)=>b.score-a.score||a.word.localeCompare(b.word,'pt-BR'))
   .slice(0,Math.max(1,Math.min(30,Number(this.options.maxResults)||8)));
 }
 onTrigger(cursor,editor,file){
  if(!writerModuleOn(this.plugin,'complements')||!this.options.enabled||this.options.automatic===false||!file||this.isExcluded(file))return null;
  const line=editor.getLine(cursor.line)||'',before=line.slice(0,cursor.ch);
  const m=/([\p{L}\p{N}][\p{L}\p{N}_’'-]*)$/u.exec(before);
  if(!m||m[1].length<Math.max(1,Number(this.options.minChars)||3))return null;
  const start={line:cursor.line,ch:cursor.ch-m[1].length},end={line:cursor.line,ch:cursor.ch};
  const pos=typeof editor.posToOffset==='function'?editor.posToOffset(start):null;
  if(pos!==null&&!this.isEditableQuery(editor,line,start.ch,m[1],pos))return null;
  if(this.plugin.reviewPopup)this.plugin.closeReviewPopup();
  return {start,end,query:m[1],editor,file};
 }
 renderSuggestion(suggestion,el){
  const row=el.createDiv({cls:'writer-complement-option'});
  row.createSpan({text:suggestion.word});
  row.createSpan({text:suggestion.source,cls:'writer-complement-kind'});
 }
 selectSuggestion(suggestion){
  const ctx=this.context;if(!ctx?.editor)return;
  ctx.editor.replaceRange(suggestion.insert,ctx.start,ctx.end);
  if(this.options.learnRanking){
   const key=this.options.caseSensitive?suggestion.word:suggestion.word.toLocaleLowerCase();
   const usage=this.options.usage||(this.options.usage={});
   usage[key]=Math.min(50,(usage[key]||0)+1);
   if(Object.keys(usage).length>1500)for(const k of Object.keys(usage).slice(0,300))delete usage[k];
   this.queueSave();
  }
 }
 async manual(view=this.plugin.app.workspace.getActiveViewOfType(MarkdownView)){
   if(!writerModuleOn(this.plugin,'complements'))return;
  const editor=view?.editor,file=view?.file;
  if(!editor||!file)return new Notice(writerUi("Abra uma nota Markdown.","Open a Markdown note."));
  const cursor=editor.getCursor(),line=editor.getLine(cursor.line)||'';
  const m=/([\p{L}\p{N}][\p{L}\p{N}_’'-]*)$/u.exec(line.slice(0,cursor.ch));
  if(!m)return new Notice(writerUi("Posicione o cursor após o começo de uma palavra.","Place the cursor after the beginning of a word."));
  const context={query:m[1],start:{line:cursor.line,ch:cursor.ch-m[1].length},end:cursor,editor,file};
  const results=await this.getSuggestions(context);
  if(!results.length)return new Notice(writerUi("Nenhuma sugestão disponível.","No suggestions available."));
  const modal=new Modal(this.plugin.app);modal.onOpen=()=>{
   modal.setTitle(writerUi("Sugestões de escrita","Writing suggestions"));
   const list=modal.contentEl.createDiv({cls:'writer-complement-manual'});
   for(const item of results){
    list.createEl('button',{text:item.word+' · '+item.source}).addEventListener('click',()=>{modal.close();editor.replaceRange(item.insert,context.start,context.end);});
   }
  };modal.open();
 }
}
