'use strict';
/* Opt-in-while-reviewing LanguageTool checks. Manual review remains available. */
const WRITER_AUTO_GRAMMAR_DEFAULTS={enabled:true,delayMs:3500,minIntervalMs:9000,maxWindowChars:12000};
const WRITER_GRAMMAR_ERROR_COOLDOWN=900000;
function writerV101GrammarErrorNotice(state,path,now=Date.now(),cooldown=WRITER_GRAMMAR_ERROR_COOLDOWN){
 if(!state||typeof state!=='object')return false;
 if(state.path===path&&Number(state.until||0)>now)return false;
 state.path=String(path||'');state.until=now+cooldown;return true;
}
function writerV101GrammarErrorReset(state){
 if(!state||typeof state!=='object')return;
 state.path='';state.until=0;
}
function writerV101GrammarSelectionWindow(grammarText,editor,maxChars=16000){
 const selected=editor?.getSelection?.();
 if(typeof selected!=='string'||!selected.trim()||selected.length>maxChars)return null;
 const from=editor.posToOffset?.(editor.getCursor?.('from'));
 if(!Number.isInteger(from)||from<0||from+selected.length>String(grammarText||'').length)return null;
 return {text:String(grammarText).slice(from,from+selected.length),from,to:from+selected.length,partial:false,scoped:true};
}
function writerAutoGrammarSettings(settings){
 const old=settings.autoGrammar&&typeof settings.autoGrammar==='object'&&!Array.isArray(settings.autoGrammar)?settings.autoGrammar:{};
 const cfg=settings.autoGrammar=Object.assign(old,{...WRITER_AUTO_GRAMMAR_DEFAULTS,...old});
 cfg.enabled=cfg.enabled!==false;
 cfg.delayMs=Math.max(2000,Math.min(15000,Number(cfg.delayMs)||3500));
 cfg.minIntervalMs=Math.max(6000,Math.min(30000,Number(cfg.minIntervalMs)||9000));
 cfg.maxWindowChars=Math.max(4000,Math.min(16000,Number(cfg.maxWindowChars)||12000));
 return cfg;
}
const WRITER_GRAMMAR_ENDPOINT='https://api.languagetool.org/v2/check';
function writerGrammarList(value){
 const values=Array.isArray(value)?value:String(value||'').split(/[\s,;]+/);
 const seen=new Set(),rules=[];
 for(const token of values){
  const rule=String(token||'').trim().toUpperCase();
  if(!/^[A-Z][A-Z0-9_:.-]{0,119}$/.test(rule)||seen.has(rule))continue;
  seen.add(rule);rules.push(rule);
 }
 return rules;
}
function writerGrammarLanguages(value){
 const seen=new Set(),languages=[];
 for(const token of String(value||'').split(/[\s,;]+/)){
  const code=token.trim().toLocaleLowerCase('en-US').split(/[-_]/)[0];
  if(!/^[a-z]{2,3}$/.test(code)||seen.has(code))continue;
  seen.add(code);languages.push(code);
 }
 return languages;
}
function writerGrammarFrontmatter(plugin,file){
 const metadata=plugin?.app?.metadataCache?.getFileCache?.(file)?.frontmatter;
 const fm=metadata||file?.frontmatter;
 return fm&&typeof fm==='object'&&!Array.isArray(fm)?fm:null;
}
function writerGrammarTruthy(value){return value===true||value===1||['1','true','yes'].includes(String(value).toLowerCase());}
function writerGrammarFalsy(value){return value===false||value===0||['0','false','no'].includes(String(value).toLowerCase());}
function writerGrammarFileOptions(plugin,file){
 const fm=writerGrammarFrontmatter(plugin,file),options={};if(!fm)return options;
 const first=keys=>{for(const key of keys)if(Object.hasOwn(fm,key)&&fm[key]!=null)return fm[key];return undefined;};
 const language=first(['lt-language','lt_language','language','lang']);
 if(typeof language==='string'&&/^[a-z]{2,3}(?:-[a-z]{2,4})?$/i.test(language.trim().replace('_','-')))
  options.reviewLanguage=language.trim().replace('_','-');
 const picky=first(['lt-picky']);if(picky!==undefined)options.reviewPickyMode=writerGrammarTruthy(picky);
 const auto=first(['lt-autoCheck','lt-autocheck','lt_autoCheck']);
 if(auto!==undefined&&writerGrammarFalsy(auto))options.reviewAutoCheckOverride=false;
 const rules=first(['lt-disabledRules','lt-disabled-rules']);
 if(rules!==undefined)options.reviewDisabledRulesOverride=writerGrammarList(rules);
 const categories=first(['lt-disabledCategories','lt-disabled-categories']);
 if(categories!==undefined)options.reviewDisabledCategoriesOverride=writerGrammarList(categories);
 const dictionary=first(['lt-dictionary']);
 if(dictionary!==undefined)options.reviewDictionaryOverride=(Array.isArray(dictionary)?dictionary:String(dictionary).split(/[\n,]/))
  .map(word=>String(word||'').trim().normalize('NFC')).filter(Boolean);
 const ignore=first(['lt-ignore']);
 const tags=Array.isArray(fm.tags)?fm.tags.map(String):typeof fm.tags==='string'?fm.tags.split(/[\s,]+/):[];
 if((ignore!==undefined&&writerGrammarTruthy(ignore))||tags.some(tag=>tag.trim()==='lt-ignore'))options.reviewIgnored=true;
 return options;
}
function writerGrammarEffectiveSettings(plugin,file){
 const base=plugin?.settings||{},options=writerGrammarFileOptions(plugin,file);
 if(!Object.keys(options).length)return base;
 const effective={...base};
 if(options.reviewLanguage)effective.reviewLanguage=options.reviewLanguage;
 if(typeof options.reviewPickyMode==='boolean')effective.reviewPickyMode=options.reviewPickyMode;
 if(options.reviewDisabledRulesOverride?.length)effective.reviewIgnoreRules=[String(base.reviewIgnoreRules||''),...options.reviewDisabledRulesOverride].filter(Boolean).join(', ');
 if(options.reviewDisabledCategoriesOverride?.length)effective.reviewDisabledCategories=[String(base.reviewDisabledCategories||''),...options.reviewDisabledCategoriesOverride].filter(Boolean).join(', ');
 if(options.reviewDictionaryOverride?.length){
  const words=Array.isArray(base.reviewCustomWords)?base.reviewCustomWords.slice():[];
  effective.reviewCustomWords=[...new Set([...words,...options.reviewDictionaryOverride])].slice(0,2000);
 }
 if(options.reviewAutoCheckOverride===false)effective.reviewAutoCheckOverride=false;
 if(options.reviewIgnored)effective.reviewIgnored=true;
 return effective;
}
function writerGrammarPathExcluded(path,setting){
 const target=String(path||'');
 return String(setting||'').split(/\r?\n/).map(pattern=>pattern.trim()).filter(Boolean).some(pattern=>{
  try{return new RegExp(pattern,'i').test(target);}catch(_){return false;}
 });
}
function writerGrammarEndpoint(value){
 try{
  const url=new URL(String(value||'').trim()||WRITER_GRAMMAR_ENDPOINT);
  if(url.protocol==='https:'&&!url.username&&!url.password)return url.toString();
 }catch(_){}
 return '';
}
function writerGrammarConnectionKey(settings){
 return [settings.reviewEngine||'basic',settings.reviewEndpoint||'',settings.reviewLanguage||'pt-BR',
  settings.reviewApiKey||'',settings.reviewUsername||''].join('\u0000');
}
function writerGrammarCancel(plugin){
 plugin._writerGrammarRequestEpoch=(plugin._writerGrammarRequestEpoch||0)+1;
}
function writerGrammarCancelled(){
 const error=new Error(writerUi('Verificação cancelada.','Grammar check cancelled.'));
 error.name='WriterGrammarCancelled';error.code='WRITER_GRAMMAR_CANCELLED';return error;
}

/* Context-aware Portuguese dialogue hints and conservative mixed-language protection.
 * The checker never rewrites prose; author confirmation is mandatory. */
const WRITER_LITERARY_DICENDI=/^(?:disse|respondeu|perguntou|indagou|afirmou|negou|gritou|murmurou|sussurrou|retrucou|exclamou|observou|comentou|argumentou|confessou|ironizou|bradou|rosnou|reclamou|advertiu|acrescentou|balbuciou|repetiu|insistiu|concordou|protestou|interrompeu|explicou|declarou|resmungou|pediu|falou)$/iu;
const WRITER_LITERARY_ELISIONS={ma:['mais','mas'],ta:['está'],to:['estou'],vamo:['vamos'],pera:['espera'],ce:['você'],num:['não']};
const WRITER_FOREIGN_WORDS=new Set((
 'gotcha hey damn dammit damnit hello bye goodbye sorry thanks thankyou yeah yep nope nah oops ouch wow okay '+
 'whatever dude buddy bro awesome fuck fucking hell shit wtf gosh jeez gotta gonna wanna lemme dunno '+
 "don't doesn't didn't can't cannot won't wouldn't shouldn't couldn't ain't i'm you're we're they're i've i'll it's what's that's y'all "+
 'hola gracias adiós adios perdón perdon mierda bonjour merci salut voilà voila putain merde hallo danke bitte tschüss tschuss ciao grazie prego buongiorno konnichiwa arigato arigatou sayonara'
).split(/\s+/u));
const WRITER_FOREIGN_PHRASES=/\b(?:what the hell|what the fuck|oh my god|i don['’]t know|thank you|shut up|good morning|good night|see you|come on|no way|my bad|damn it|je ne sais pas|au revoir|buenos días|buenas noches)\b/giu;
const WRITER_ENGLISH_CUES=new Set(("the you your you're i'm don't can't won't this that these those what where when why there here they them we're have has was were would should could please thanks thank sorry very really know because gonna wanna fucking fuck hell").split(/\s+/u));
const WRITER_PORTUGUESE_CUES=new Set(("que uma não você tem está meu minha pelo falou disse exclamou respondeu ela ele pode quero aquilo isso com porque agora quando aqui tinha então para mais entre sobre").split(/\s+/u));
function writerForeignReviewMatches(source,matches,settings={}){
 if(settings.reviewMixedLanguageMode===false)return matches;
 const text=String(source||'');
 const spans=[];
 let found;
 WRITER_FOREIGN_PHRASES.lastIndex=0;
 while((found=WRITER_FOREIGN_PHRASES.exec(text))!==null)spans.push({from:found.index,to:found.index+found[0].length});
 const tokenRegex=/[\p{L}]+(?:['’][\p{L}]+)*/gu;
 while((found=tokenRegex.exec(text))!==null){
  if(WRITER_FOREIGN_WORDS.has(found[0].toLocaleLowerCase('en-US')))
   spans.push({from:found.index,to:found.index+found[0].length});
 }
 // A longer English clause requires several strong cues and no Portuguese ones.
 // One common word alone is never enough to suppress a Portuguese correction.
 const chunks=/[^.!?;\r\n]+/g;
 while((found=chunks.exec(text))!==null){
  const words=[...found[0].matchAll(/[\p{L}]+(?:['’][\p{L}]+)*/gu)]
   .map(x=>x[0].toLocaleLowerCase('en-US'));
  const en=words.filter(w=>WRITER_ENGLISH_CUES.has(w)).length;
  const pt=words.filter(w=>WRITER_PORTUGUESE_CUES.has(w)).length;
  if(words.length>=3&&en>=2&&pt===0)
   spans.push({from:found.index,to:found.index+found[0].length});
 }
 return matches.filter(match=>{
  if(!Number.isInteger(match?.offset)||!Number.isInteger(match?.length)||match.length<=0)return true;
  const rule=match.rule||{};
  const issue=[rule.id,rule.issueType,rule.category?.id,rule.description,match.message].join(' ');
  if(!/morfologik|hunspell|spell|misspell|ortogr[aá]f|typos|unknown.word/i.test(issue))return true;
  const from=match.offset,to=from+match.length;
  return !spans.some(span=>from>=span.from&&to<=span.to);
 });
}
function writerLiteraryReviewMatches(source,matches,settings={}){
 const text=String(source||''),remote=writerForeignReviewMatches(text,Array.isArray(matches)?matches:[],settings);
 if(settings.reviewLiteraryMode===false||!(/^(?:pt(?:-|$)|auto$)/i.test(settings.reviewLanguage||'pt-BR')))return remote;
 const lower=value=>value.toLocaleLowerCase('pt-BR');
 const local=[],attributions=[];
 const add=(offset,word,id,title,message,replacements,category='STYLE')=>{
  if(local.length>=100)return;
  local.push({offset,length:word.length,message,shortMessage:title,
   replacements:[...new Set(replacements)].map(value=>({value})),
   rule:{id,description:title,category:{id:category,name:'Escrita literária'}}});
 };
 const contractions=/\b(ma|ta|to|vamo|pera|ce|num)['’](?=$|[\s.,!?;:)\]}])/giu;
 let match;
 while((match=contractions.exec(text))!==null){
  const options=WRITER_LITERARY_ELISIONS[lower(match[1])];
  if(!options)continue;
  const caps=match[1]===match[1].toLocaleUpperCase('pt-BR');
  const titlecase=/^\p{Lu}/u.test(match[1]);
  const variants=options.map(v=>caps?v.toLocaleUpperCase('pt-BR'):titlecase?v[0].toLocaleUpperCase('pt-BR')+v.slice(1):v);
  add(match.index,match[0],'BASIC_LITERARY_APOSTROPHE',
   'Possível contração com apóstrofo',
   'A forma abreviada pode ser intencional na fala. As alternativas dependem do contexto; nenhuma será aplicada automaticamente.',
   variants);
 }
 // Markdown emphasis, blockquotes and leading HTML markup may surround a speech line.
 const lines=/[^\r\n]+/g,verbs=/\s+—\s+([\p{L}]+)\b/giu;
 let line;
 while((line=lines.exec(text))!==null){
  const withoutPrefix=line[0].replace(/^\s*(?:(?:>\s*)|(?:<[^>]+>\s*))*/u,'');
  if(!/^—\s*\S/u.test(withoutPrefix))continue;
  verbs.lastIndex=0;let found;
  while((found=verbs.exec(line[0]))!==null){
   const word=found[1];
   if(!WRITER_LITERARY_DICENDI.test(lower(word)))continue;
   const index=found.index+found[0].lastIndexOf(word),offset=line.index+index;
   if(!line[0].slice(0,index).includes('—'))continue;
   attributions.push({offset,length:word.length,word});
   if(word===lower(word)||word===word.toLocaleUpperCase('pt-BR'))continue;
   add(offset,word,'BASIC_LITERARY_DICENDI',
    'Verbo dicendi após travessão',
    'Após o travessão de atribuição, o verbo dicendi costuma começar com minúscula, inclusive após ? ou !.',
    [lower(word)],'GRAMMAR');
  }
 }
 const valid=remote.filter(match=>{
  const label=[match.rule?.id,match.rule?.description,match.message].join(' ');
  if(!/upper|capital|sentence.start|maiúscul|frase inicia|casing/i.test(label))return true;
  const replacements=(match.replacements||[]).map(r=>r?.value).filter(x=>typeof x==='string');
  return !attributions.some(a=>{
   if(lower(a.word)!==a.word||match.offset>a.offset||match.offset+match.length<a.offset+a.length)return false;
   return replacements.some(value=>lower(value.trim())===a.word&&value.trim()!==a.word);
  });
 });
 return [...valid.filter(m=>!local.some(x=>m.offset<x.offset+x.length&&x.offset<m.offset+m.length)),...local]
  .sort((a,b)=>a.offset-b.offset||a.length-b.length);
}

async function writerGrammarRequest(plugin,text,options={}){
 const settings=writerGrammarEffectiveSettings(plugin,options.file),epoch=plugin._writerGrammarRequestEpoch||0;
 const key=writerGrammarConnectionKey(plugin.settings);
 const current=()=>writerModuleOn(plugin,'review')&&plugin.settings.reviewEngine!=='external'&&
  epoch===(plugin._writerGrammarRequestEpoch||0)&&key===writerGrammarConnectionKey(plugin.settings);
 if(!current())throw writerGrammarCancelled();
 if(settings.reviewIgnored)return [];
 const endpoint=writerGrammarEndpoint(settings.reviewEndpoint);
 if(!endpoint)throw Error(writerUi('Use um endpoint HTTPS válido, sem usuário ou senha na URL.','Use a valid HTTPS endpoint without URL credentials.'));
 const source=String(text||'');
 if(source.length>18000)throw Error(writerUi('Limite de 18 mil caracteres por verificação. Escolha um trecho menor.','18,000-character limit per check. Select a shorter passage.'));
 if(!source.trim())return [];
 const language=String(settings.reviewLanguage||'pt-BR').trim()||'pt-BR';
 const body=new URLSearchParams({text:source,language,enabledOnly:'false'});
 if(settings.reviewPickyMode)body.set('level','picky');
 const motherTongue=String(settings.reviewMotherTongue||'').trim();
 if(motherTongue)body.set('motherTongue',motherTongue);
 const enabledRules=writerGrammarList(settings.reviewEnabledRules);
 const disabledRules=writerGrammarList(settings.reviewIgnoreRules);
 const enabledCategories=writerGrammarList(settings.reviewEnabledCategories);
 const disabledCategories=writerGrammarList(settings.reviewDisabledCategories);
 if(enabledRules.length)body.set('enabledRules',enabledRules.join(','));
 if(disabledRules.length)body.set('disabledRules',disabledRules.join(','));
 if(enabledCategories.length)body.set('enabledCategories',enabledCategories.join(','));
 if(disabledCategories.length)body.set('disabledCategories',disabledCategories.join(','));
 const auto=/^auto$/i.test(language);let preferred=[];
 if(auto){
  const varieties=settings.reviewLanguageVariety&&typeof settings.reviewLanguageVariety==='object'?settings.reviewLanguageVariety:{};
  const variants=[...new Set(Object.values(varieties).filter(value=>typeof value==='string'&&value.includes('-')).map(value=>value.trim()))];
  if(variants.length)body.set('preferredVariants',variants.join(','));
  preferred=writerGrammarLanguages(settings.reviewPreferredLanguages);
  if(preferred.length)body.set('preferredLanguages',preferred.join(','));
  if(settings.reviewOtherLanguages==='force')body.set('forcePreferredLanguages','true');
 }
 const apiKey=String(settings.reviewApiKey||'').trim(),username=String(settings.reviewUsername||'').trim();
 if(apiKey)body.set('apiKey',apiKey);
 if(username)body.set('username',username);
 let response;
 try{
  const send=typeof requestUrl==='function'?requestUrl:require('obsidian').requestUrl;
  response=await send({url:endpoint,method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString(),throw:false});
 }catch(error){
  if(!current())throw writerGrammarCancelled();
  throw Error(writerUi('Não foi possível alcançar o corretor. Confira o endereço e a conexão.','Could not reach the checker. Check the server address and connection.'));
 }
 if(!current())throw writerGrammarCancelled();
 if(response.status<200||response.status>=300){
  const messages={
   400:['O corretor rejeitou a solicitação. Confira o idioma e as opções da conta.','The checker rejected this request. Check the language and account options.'],
   401:['A conta ou a chave do corretor não foi aceita.','The checker did not accept the account or API key.'],
   403:['A conta não tem permissão para usar este corretor.','This account cannot access the checker.'],
   413:['O trecho excede o limite deste servidor. Reduza a janela de verificação.','This passage exceeds the server limit. Reduce the checking window.'],
   429:['Limite de verificações atingido. Aguarde e tente novamente.','Checking rate limit reached. Wait and try again.']
  };
  const message=messages[response.status]||['O servidor do corretor está indisponível. Tente novamente mais tarde.','The checker server is unavailable. Try again later.'];
  throw Error(writerUi(message[0],message[1])+' (HTTP '+response.status+')');
 }
 let payload;
 try{payload=response.json;}catch(_){}
 const matches=payload?.matches;
 if(auto&&preferred.length&&settings.reviewOtherLanguages==='ignore'){
  const detected=String(payload?.language?.code||'').split(/[-_]/)[0].toLocaleLowerCase('en-US');
  if(detected&&!preferred.includes(detected))return [];
 }
 if(!Array.isArray(matches))throw Error(writerUi('Resposta inválida do corretor. Confira o endpoint configurado.','Invalid checker response. Check the configured endpoint.'));
 const valid=matches.filter(match=>Number.isInteger(match?.offset)&&Number.isInteger(match.length)&&
  match.offset>=0&&match.length>0&&match.offset+match.length<=source.length)
  .map(match=>({...match,replacements:Array.isArray(match.replacements)?
   match.replacements.filter(replacement=>typeof replacement?.value==='string'):[]}));
 return writerLiteraryReviewMatches(source,valid,settings);
}
// Long manuscripts exceed LanguageTool's single-request limit. Check a bounded
// window around the cursor and translate its offsets back into full-note offsets.
function writerAutoGrammarWindow(source,position=0,limit=12000){
 const text=String(source||'');
 const max=Math.min(16000,Math.max(4000,Math.trunc(limit)||12000));
 if(text.length<=max)return {from:0,to:text.length,text,partial:false};
 const pos=Math.max(0,Math.min(text.length,Math.trunc(position)||0));
 let from=Math.max(0,Math.min(text.length-max,pos-Math.floor(max/2)));
 let to=from+max;
 // Favor paragraph boundaries only if they do not shrink the window excessively.
 const startBreak=text.indexOf('\n',from);
 if(from>0&&startBreak>from&&startBreak-from<160)from=startBreak+1;
 const endBreak=text.lastIndexOf('\n',to);
 if(to<text.length&&endBreak>from&&to-endBreak<160)to=endBreak;
 return {from,to,text:text.slice(from,to),partial:true};
}
// Recheck the smallest reliable context after accepting one LanguageTool suggestion.
// Match offsets remain based on the original (unmasked) document.
function writerGrammarParagraphBounds(source,at){
 const text=String(source||''),pos=Math.max(0,Math.min(text.length,at));
 const breaks=/\r?\n[ \t]*\r?\n/g;
 let from=0,to=text.length,m;
 while((m=breaks.exec(text))!==null){
  if(m.index+m[0].length<=pos)from=m.index+m[0].length;
  else if(m.index>=pos){to=m.index;break;}
 }
 return {from,to};
}
function writerGrammarLocalWindow(source,start,end,limit=10000){
 const text=String(source||''),max=Math.min(16000,Math.max(1000,limit));
 const pos=Math.max(0,Math.min(text.length,start)),finish=Math.max(pos,Math.min(text.length,end));
 const paragraph=writerGrammarParagraphBounds(text,pos);
 if(finish>paragraph.to){
  const next=writerGrammarParagraphBounds(text,finish);
  paragraph.to=Math.max(paragraph.to,next.to);
 }
 let from=paragraph.from,to=paragraph.to,kind='paragraph';
 // Use sentence boundaries only when their punctuation has an unambiguous
 // whitespace + uppercase successor; otherwise retain the whole paragraph.
 const split=/[.!?…][)"'”’]*\s+(?=[\p{Lu}\p{N}“"'])/gu;
 let previous=from,hasBoundary=false,chosen=false,m;
 const fits=(a,b)=>a<=pos&&b>=finish&&b>a&&b-a<=max;
 split.lastIndex=from;
 while((m=split.exec(text))!==null&&m.index<to){
  const boundary=split.lastIndex;
  if(boundary<=from||boundary>=to)continue;
  hasBoundary=true;
  if(fits(previous,boundary)){
   from=previous;to=boundary;kind='sentence';chosen=true;break;
  }
  previous=boundary;
  if(previous>pos)break;
 }
 if(!chosen&&hasBoundary&&fits(previous,to)){
  from=previous;kind='sentence';
 }
 if(to-from>max){
  // Extremely long paragraphs: still never transmit a full manuscript.
  const chunk=writerAutoGrammarWindow(text,pos,Math.max(4000,max));
  from=Math.max(paragraph.from,chunk.from);
  to=Math.min(paragraph.to,chunk.to);
  kind='window';
 }
 return {from,to,text:text.slice(from,to),kind};
}
function writerGrammarLocalScopes(before,after,start,oldEnd,newEnd,preferParagraph=false){
 // Automatic checks prefer paragraphs; do not compute unused sentence windows.
 if(!preferParagraph){
  const oldSentence=writerGrammarLocalWindow(before,start,oldEnd);
  const newSentence=writerGrammarLocalWindow(after,start,newEnd);
  const delta=after.length-before.length;
  // A changed sentence boundary requires the encompassing paragraph.
  if(oldSentence.kind==='sentence'&&newSentence.kind==='sentence'&&
     oldSentence.from===newSentence.from&&oldSentence.to+delta===newSentence.to)
   return {old:oldSentence,next:newSentence};
 }
 const fallback=(text,finish)=>{
  const startBounds=writerGrammarParagraphBounds(text,start);
  const endBounds=finish>=start&&finish<=startBounds.to?startBounds:writerGrammarParagraphBounds(text,finish);
  const from=startBounds.from,to=Math.max(startBounds.to,endBounds.to);
  if(to-from<=16000)return {from,to,text:text.slice(from,to),kind:'paragraph'};
  return writerGrammarLocalWindow(text,start,finish,12000);
 };
 return {old:fallback(before,oldEnd),next:fallback(after,newEnd)};
}
function writerGrammarDiffSpan(before,after){
 const old=String(before||''),next=String(after||'');
 if(old===next)return null;
 let start=0;
 while(start<old.length&&start<next.length&&old.charCodeAt(start)===next.charCodeAt(start))start++;
 let oldEnd=old.length,newEnd=next.length;
 while(oldEnd>start&&newEnd>start&&old.charCodeAt(oldEnd-1)===next.charCodeAt(newEnd-1)){oldEnd--;newEnd--;}
 return {start,oldEnd,newEnd};
}
function writerGrammarPreserveOutside(matches,oldScope,delta){
 return (matches||[]).filter(m=>Number.isInteger(m.offset)&&Number.isInteger(m.length)&&
   m.length>0&&(m.offset+m.length<=oldScope.from||m.offset>=oldScope.to))
  .map(m=>({...m,offset:m.offset>=oldScope.to?m.offset+delta:m.offset}));
}
class WriterAutoGrammar{
 constructor(plugin){this.plugin=plugin;this.timer=null;this.lastRun=0;this.pendingPath=null;this.destroyed=false;this.revision=0;this.autoError={path:'',until:0};}
 get config(){return this.plugin.settings.autoGrammar;}
 reviewView(path=''){
  if(!writerModuleOn(this.plugin,'review')||this.plugin.settings.reviewEngine==='external')return null;
  for(const leaf of this.plugin.app.workspace.getLeavesOfType(VIEW)||[]){
   const view=leaf.view;
   if(view?.reviewMode?.value==='grammar'&&view?.activeTab==='review'&&(!path||view.reviewFilePath===path))return view;
  }
  return null;
 }
 register(){
  this.plugin.registerEvent(this.plugin.app.workspace.on('editor-change',(editor,info)=>{
   // Avoid even resolving the active file for edits when automatic review cannot run.
   if(this.destroyed||!writerModuleOn(this.plugin,'review')||this.plugin.settings.reviewEngine==='external'||this.config?.enabled===false)return;
   const file=info?.file||this.plugin.app.workspace.getActiveFile?.();
   if(file?.extension!=='md')return;
   this.schedule(file);
  }));
  this.plugin.registerEvent(this.plugin.app.workspace.on('file-open',file=>{
   const view=this.reviewView(),changed=view&&view.reviewFilePath!==file?.path;
   if(file?.extension!=='md'||!view||this.config?.enabled===false)return;
   if(changed){
    view.cancelReview?.();view.reviewResults?.empty?.();
    if(this.plugin.reviewMarkedPath&&this.plugin.reviewMarkedPath!==file.path)this.plugin.clearReviewMarks();
    view.reviewFilePath=file.path;
   }
   const excluded=writerGrammarPathExcluded(file.path,this.plugin.settings.reviewExcludedPaths)||
    writerGrammarEffectiveSettings(this.plugin,file).reviewAutoCheckOverride===false;
   if(excluded){
    if(changed)view.reviewStatus?.setText?.(writerUi('Verificação automática desativada para esta nota.','Automatic checking is disabled for this note.'));
    return;
   }
   if(changed||this.plugin.settings.reviewCheckOnOpen===true)this.schedule(file);
  }));
  // Obsidian Plugin provides register(); minimal testing hosts may not.
  this.plugin.register?.(()=>this.stop());
 }
 cancelPending(){this.revision++;clearTimeout(this.timer);this.timer=null;this.pendingPath=null;}
 stop(){this.destroyed=true;this.cancelPending();}
 schedule(file,{delay}={}){
  if(this.destroyed||!writerModuleOn(this.plugin,'review')||this.plugin.settings.reviewEngine==='external'||this.config?.enabled===false||file?.extension!=='md'||this.plugin.grammarCorrectionPaths?.has(file.path)||
   writerGrammarPathExcluded(file.path,this.plugin.settings.reviewExcludedPaths)||writerGrammarEffectiveSettings(this.plugin,file).reviewAutoCheckOverride===false)return false;
  const view=this.reviewView(file.path);
  if(!view)return false;
  this.pendingPath=file.path;
  clearTimeout(this.timer);
  const cooldown=Math.max(0,this.lastRun+(this.config.minIntervalMs||9000)-Date.now());
  const ms=Math.max(delay??(this.config.delayMs||3500),cooldown);
  const revision=++this.revision;
  this.timer=setTimeout(()=>this.run(revision),ms);
  view.reviewStatus?.setText?.(writerUi('Alterações detectadas. Verificação automática em breve…','Changes detected. Automatic grammar check scheduled…'));
  return true;
 }
 async run(revision=this.revision){
  if(revision!==this.revision)return;
  this.timer=null;
  if(this.destroyed||!writerModuleOn(this.plugin,'review')||this.config?.enabled===false)return;
  const path=this.pendingPath,view=this.reviewView(path);
  if(!view||!path||view.reviewFilePath!==path)return;
  const file=this.plugin.app.vault.getAbstractFileByPath(path);
  if(!file||file.extension!=='md')return;
  if(view.reviewBusy){this.schedule(file,{delay:1000});return;}
  // No redundant request if a manual check already covered this exact text.
  let source;
  try{source=await writerCurrentText(this.plugin,file);}
  catch(error){
   if(revision===this.revision&&!this.destroyed&&this.reviewView(path)===view){
    this.pendingPath=null;view.reviewStatus?.setText?.(writerUi('Não foi possível ler a nota para revisar.','Could not read the note for review.'));
   }
   return;
  }
  // A file read can finish after the user disables review, changes its mode,
  // switches notes or schedules a newer edit. It must not start a request.
  if(revision!==this.revision||this.destroyed||this.config?.enabled===false||
   this.pendingPath!==path||this.reviewView(path)!==view)return;
  if(view.grammarCheckedPath===path&&view.grammarCheckedSource===source){
   this.pendingPath=null;
   const count=this.plugin.reviewMarkedPath===path?this.plugin.reviewMatches?.length:undefined;
   view.reviewStatus?.setText?.(path+' · '+(count===undefined?writerUi('Revisão atualizada','Review up to date'):
    count+' '+writerUi('sugestões na revisão atual','suggestions in the current review')));
   return;
  }
  this.pendingPath=null;this.lastRun=Date.now();
  // A known reviewed document has a trustworthy result cache. Recheck only
  // its modified paragraph, like a per-editor incremental checker.
  const before=view.grammarCheckedSource;
  const cached=this.plugin.reviewMarkedPath===path&&view.grammarCheckedPath===path&&
   typeof before==='string'&&this.plugin.reviewSource===before&&
   Array.isArray(this.plugin.reviewMatches)?this.plugin.reviewMatches.slice():null;
  const diff=cached?writerGrammarDiffSpan(before,source):null;
  try{
   if(diff){
    const scopes=writerGrammarLocalScopes(before,source,diff.start,diff.oldEnd,diff.newEnd,true);
    if(scopes.next.text.length<=this.config.maxWindowChars){
     const stale=await view.recheckGrammarCorrection(file,before,source,diff.start,diff.oldEnd,diff.newEnd,cached,{preferParagraph:true});
     if(stale&&revision===this.revision)this.schedule(file,{delay:1000});
    }else await view.reviewFile(file,{automatic:true});
   }else await view.reviewFile(file,{automatic:true});
   writerV101GrammarErrorReset(this.autoError);
  }catch(error){
   if(revision===this.revision&&!this.destroyed&&this.reviewView(path)===view&&error?.code!=='WRITER_GRAMMAR_CANCELLED'&&
    writerV101GrammarErrorNotice(this.autoError,path))
    view.reviewStatus?.setText?.(writerUi('Não foi possível atualizar a revisão automática.','Could not update automatic review.'));
  }
  if(this.pendingPath&&!this.timer){
   const next=this.plugin.app.vault.getAbstractFileByPath(this.pendingPath);
   if(next)this.schedule(next);
  }
 }
}
