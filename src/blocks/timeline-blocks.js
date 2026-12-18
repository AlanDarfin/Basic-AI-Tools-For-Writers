'use strict';
/* v9.5: original timeline renderer; recognizes George-debug's public documented
 * timeline and timeline-labeled formats, without copying the upstream code.
 * Longform's independent project timeline and event store remain unchanged. */
const WRITER_V95_TIMELINE_OPTIONS={
 layout:'vertical',theme:'classic',density:'normal',sort:'source',controls:true,
 line:3,body:2,accent:'',maxEvents:80,pageSize:30,spacedLines:false,hideTitles:false,imageLayout:'inline'
};
const WRITER_V95_TIMELINE_IMAGE_LAYOUTS=['inline','gradient','full','left','right','top','bottom'];
const WRITER_V95_TIMELINE_ENDPOINT=/^\d{4}(?:-\d\d(?:-\d\d)?)?$/;
function writerV95TimelineImageLayout(value,fallback=''){
 const mode=String(value||'').trim().toLowerCase();
 return WRITER_V95_TIMELINE_IMAGE_LAYOUTS.includes(mode)?mode:fallback;
}
const WRITER_V95_TIMELINE_THEMES=['classic','cards','minimal','compact','editorial','poster','glass','terminal'];
const WRITER_V95_TIMELINE_ACCENTS={
 'active-color-background-modifier-success':'--background-modifier-success',
 'active-color-background-modifier-error':'--background-modifier-error',
 'active-color-background-modifier-error-hover':'--background-modifier-error-hover',
 'active-color-text-accent':'--text-accent',
 'active-color-text-accent-hover':'--text-accent-hover',
 'active-color-text-error':'--text-error',
 'active-color-text-error-hover':'--text-error-hover',
 'active-color-text-selection':'--text-selection',
 'active-color-interactive-accent':'--interactive-accent',
 'active-color-interactive-accent-hover':'--interactive-accent-hover',
 'active-color-interactive-success':'--interactive-success'
};
function writerV95TimelineConfigOption(cfg,key,value){
 const name=String(key).trim().toLowerCase().replace(/_/g,'-');
 const val=String(value).trim().toLowerCase();
 if(['layout','orientation','direction'].includes(name)){
  if(['horizontal','vertical'].includes(val))cfg.layout=val;
 }else if(name==='image-layout')cfg.imageLayout=writerV95TimelineImageLayout(val,cfg.imageLayout);
 else if(name==='theme'&&WRITER_V95_TIMELINE_THEMES.includes(val))cfg.theme=val;
 else if(name==='density'&&['normal','compact','comfortable'].includes(val))cfg.density=val;
 else if(['spaced-lines','hide-titles'].includes(name)&&['true','false','on','off','yes','no'].includes(val))cfg[name==='spaced-lines'?'spacedLines':'hideTitles']=['true','on','yes'].includes(val);
 else if(name==='sort'&&['source','asc','desc','dependencies'].includes(val))cfg.sort=val;
 else if(['controls','toolbar'].includes(name)&&['true','false','on','off','yes','no'].includes(val))
  cfg.controls=['true','on','yes'].includes(val);
 else if(name==='color'&&/^#[0-9a-f]{6}$/i.test(value.trim()))cfg.accent=value.trim();
 else if(name==='line'&&/^[2-5]$/.test(val))cfg.line=Number(val);
 else if(name==='body'&&/^[2-4]$/.test(val))cfg.body=Number(val);
 else if(name==='max-events')cfg.maxEvents=Math.max(1,Math.min(250,Math.trunc(Number(val)||80)));
 else if(name==='page-size')cfg.pageSize=Math.max(10,Math.min(50,Math.trunc(Number(val)||30)));
}
function writerV95TimelineFence(line,active){
 const match=/^ {0,3}(\x60{3,}|~{3,})(.*)$/.exec(line);
 if(!match)return active;
 const [,marker,tail]=match;
 if(active)return marker[0]===active[0]&&marker.length>=active.length&&/^[ \t]*$/.test(tail)?'':active;
 return marker[0]==='~'||!tail.includes('\x60')?marker:'';
}
// Normalize legacy <br>, <br/> and malformed </br> in headings.
// In Markdown, only normalize malformed breaks in prose.
function writerV95TimelineNormalizeBreaks(value,markdown=false){
 const input=String(value==null?'':value).replace(/\r\n?/g,'\n');
 if(!markdown)return input.replace(/<\s*\/?\s*br\s*\/?\s*>/gi,'\n');
 let fence='';
 return input.split('\n').map(line=>{
  const wasFenced=Boolean(fence);
  fence=writerV95TimelineFence(line,fence);
  if(wasFenced||fence||/^(?: {4}|\t)/.test(line))return line;
  return line.replace(/(?<!\x60)(\x60+)(?!\x60).*?(?<!\x60)\1(?!\x60)|(?<![ \t])[ \t]*<\s*\/\s*br\s*>[ \t]*/gi,
   (match,delimiter)=>delimiter?match:'  \n');
 }).join('\n');
}
function writerV95TimelineCleanEvent(raw){
 const e=raw||{};
 const content=writerV95TimelineNormalizeBreaks(e.content||'',true)
  .replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g,'');
 const result={
  date:writerV95TimelineNormalizeBreaks(e.date||e.time||'').trim().slice(0,120),
  title:writerV95TimelineNormalizeBreaks(e.title||'').trim().slice(0,200),
  dateDetail:writerV95TimelineNormalizeBreaks(e.dateDetail||'').trim(),
  titleDetail:writerV95TimelineNormalizeBreaks(e.titleDetail||'').trim(),
  content:content.trim()?content:'',
  image:String(e.image||'').trim().slice(0,400),
  imageLayout:writerV95TimelineImageLayout(e['image-layout']),
  imageAlt:String(e['image-alt']||'').trim().slice(0,200),
  icon:String(e.icon||'').trim().slice(0,45),
  color:/^#[0-9a-f]{6}$/i.test(String(e.color||''))?String(e.color):'',
  group:String(e.group||e.track||'').trim().slice(0,80),
  link:String(e.link||'').trim().slice(0,350),
  id:String(e.id||'').trim().slice(0,80),
  after:String(e.after||e.depends||'').trim().slice(0,120),
  era:String(e.era||'').trim().slice(0,80)
 };
 const end=writerV95TimelineNormalizeBreaks(e.end||'').trim();
 if(writerV95TimelineRange(result.date,end))result.end=end;
 return result.date||result.title||result.content||result.image?result:null;
}
function writerV95TimelineLegacy(lines){
 const events=[];let parts=[],headings=[[],[]],extra=[],fence='';
 const push=()=>{
  if(parts.length!==3)return;
  const item={date:parts[0],title:parts[1],dateDetail:headings[0].join('\n'),titleDetail:headings[1].join('\n')};
  // Keep heading continuations separate from the chronological endpoints.
  const endpoints=writerV95TimelineNormalizeBreaks(parts[0]).trim().split(/\s*\|\s*|\s+(?:a|até|to)\s+/i).map(value=>value.trim());
  if(endpoints.length===2&&endpoints.every(value=>WRITER_V95_TIMELINE_ENDPOINT.test(value))){
   item.date=endpoints[0];
   item.end=endpoints[1];
  }
  const body=[parts[2],...extra],remaining=[];let codeFence='';
  for(const [index,row] of body.entries()){
   const previousFence=codeFence;
   codeFence=writerV95TimelineFence(row,codeFence);
   if(previousFence||codeFence){
    remaining.push(row);
    continue;
   }
   const m=/^(end|image|image-layout|image-alt|icon|color|group|track|link|id|after|era):\s*(.+)\s*$/i.exec(row);
   const field=m?.[1].toLowerCase(),value=m?.[2].trim();
   const endValue=field==='end'?writerV95TimelineNormalizeBreaks(value).trim():'';
   if(field&&(field!=='end'||(index>0&&WRITER_V95_TIMELINE_ENDPOINT.test(endValue)))){item[field]=field==='end'?endValue:value;continue;}
   remaining.push(row);
  }
  item.content=remaining.join('\n');
  const event=writerV95TimelineCleanEvent(item);
  if(event)events.push(event);
 };
 for(const line of lines){
  // Nested Markdown lists and fenced code belong to the current description.
  if(parts.length===3){
   const previousFence=fence;
   fence=writerV95TimelineFence(line,fence);
   if(previousFence||fence){
    extra.push(line);
    continue;
   }
  }
  const mark=/^\+[ \t]+(.*)$/.exec(line);
  if(mark){
   if(parts.length===3){push();parts=[];headings=[[],[]];extra=[];}
   parts.push(mark[1].trim());
   if(parts.length===3)fence=writerV95TimelineFence(parts[2],fence);
   continue;
  }
  if(parts.length===3)extra.push(line);
  else if(parts.length)headings[parts.length-1].push(line);
 }
 push();
 return events.slice(0,250);
}
function writerV95TimelineLabeled(lines){
 const events=[];let current=null,content=false,fence='';
 const push=()=>{const clean=writerV95TimelineCleanEvent(current);if(clean)events.push(clean);current=null;content=false;fence='';};
 const keys={date:'date',start:'date',time:'date',when:'date',end:'end',title:'title',content:'content',description:'content',
  image:'image',photo:'image','image-layout':'image-layout','image-alt':'image-alt',icon:'icon',color:'color',group:'group',track:'group',link:'link',id:'id',after:'after',depends:'after',era:'era'};
 for(let index=0;index<lines.length;index++){
  const line=lines[index];
  if(current&&content){
   const previousFence=fence;
   fence=writerV95TimelineFence(line,fence);
   if(previousFence||fence){
    current.content=(current.content?current.content+'\n':'')+line;
    continue;
   }
  }
  if(/^\s*---\s*$/.test(line)){
   let next=index+1;
   while(next<lines.length&&!lines[next].trim())next++;
   const nextLine=lines[next]||'';
   const nextStart=/^start:\s*(.*?)\s*$/i.exec(nextLine);
   if(!content||(/^---/.test(line)&&(/^(?:date|time|when):/i.test(nextLine)||
    (nextStart&&WRITER_V95_TIMELINE_ENDPOINT.test(nextStart[1]))))){
    if(current)push();
    continue;
   }
  }
  const m=/^([a-z][a-z-]*):\s*(.*)$/i.exec(line);
  const field=m?.[1].toLowerCase();
  const isProse=content&&(field==='start'||field==='end')&&!WRITER_V95_TIMELINE_ENDPOINT.test(m[2].trim());
  const key=field&&!isProse?keys[field]:null;
  if(key){
   if(key==='date'&&current&&(current.date||current.title||current.content))push();
   if(!current)current={};
   if(key==='content'){
    current.content=(current.content?current.content+'\n':'')+m[2];
    content=true;
    fence=writerV95TimelineFence(m[2],fence);
   }
   else {current[key]=m[2];content=false;}
   continue;
  }
  if(current&&(content||line.trim())){
   current.content=(current.content?current.content+'\n':'')+line;
  }
 }
 if(current)push();
 return events.slice(0,250);
}
function writerV95TimelineSortKey(date){
 const text=String(date||'').trim();
 if(/^\d{4}-\d\d(?:-\d\d)?$/.test(text)){
  const isoDate=text.length===7?text+'-01':text;
  const stamp=Date.parse(isoDate);
  return Number.isFinite(stamp)&&new Date(stamp).toISOString().startsWith(isoDate+'T')?stamp/86400000:null;
 }
 const year=/^(-?\d{1,6})(?:\s*(?:a|até|to|–|—|\.\.|-)\s*-?\d{1,6})?$/i.exec(text);
 if(!year)return null;
 const previousYear=Number(year[1])-1;
 const leapDays=Math.floor(previousYear/4)-Math.floor(previousYear/100)+Math.floor(previousYear/400);
 // The Unix epoch is 719162 days after 0001-01-01.
 return 365*previousYear+leapDays-719162;
}
function writerV95TimelineRange(date,endDate){
 if(!WRITER_V95_TIMELINE_ENDPOINT.test(date)||!WRITER_V95_TIMELINE_ENDPOINT.test(endDate))return null;
 const start=writerV95TimelineSortKey(date);
 const end=writerV95TimelineSortKey(endDate);
 return start!==null&&end!==null&&end>start?{start,end}:null;
}
function writerV95TimelineParse(source,format='timeline'){
 const raw=String(source||'');
 if(raw.length>64000)return null;
 const cfg={...WRITER_V95_TIMELINE_OPTIONS},lines=raw.replace(/\r\n?/g,'\n').split('\n');
 let begin=0;
 while(begin<lines.length){
  const line=lines[begin].trim();
  if(!line||line==='---'){begin++;continue;}
  const classes=/^\[([^\]\n]{1,200})\]$/.exec(line);
  if(classes){
   for(const token of classes[1].split(',').map(x=>x.trim())){
    const size=/^(line|body)-([2-5])$/.exec(token);
    if(size)writerV95TimelineConfigOption(cfg,size[1],size[2]);
    if(WRITER_V95_TIMELINE_ACCENTS[token])cfg.accent='var('+WRITER_V95_TIMELINE_ACCENTS[token]+')';
    if(token==='spaced-lines')cfg.spacedLines=true;
    if(token==='hide-titles')cfg.hideTitles=true;
   }
   begin++;continue;
  }
  const option=/^(layout|orientation|direction|theme|density|sort|controls|toolbar|color|line|body|spaced-lines|hide-titles|max-events|page-size|image-layout):\s*(.*)$/i.exec(line);
  if(option){writerV95TimelineConfigOption(cfg,option[1],option[2]);begin++;continue;}
  break;
 }
 const body=lines.slice(begin);
 const labeled=format==='timeline-labeled'||/^\s*(?:date|start|time|when):/i.test(body.find(x=>x.trim())||'');
 let events=labeled?writerV95TimelineLabeled(body):writerV95TimelineLegacy(body);
 if(cfg.sort==='dependencies')events=writerV101TimelineDependencies(events);
 else if(cfg.sort!=='source'){
  // Sort comparable dates, leaving fictional/unknown dates in their original slots.
  const dated=events.map((event,index)=>({event,index,key:writerV95TimelineSortKey(event.date)}));
  const sorted=dated.filter(item=>item.key!==null).sort((a,b)=>
   (cfg.sort==='asc'?1:-1)*(a.key-b.key)||a.index-b.index);
  let cursor=0;
  events=dated.map(item=>item.key===null?item.event:sorted[cursor++].event);
 }
 return {config:cfg,events:events.slice(0,cfg.maxEvents)};
}
function writerV101TimelineDependencies(events){
 const keys=new Map(events.map((e,i)=>[String(e.id||e.title||i).toLocaleLowerCase(),i]));
 const output=[],state=new Uint8Array(events.length);
 const visit=index=>{
  if(state[index]===2||state[index]===1)return;
  state[index]=1;
  const parent=keys.get(String(events[index].after||'').toLocaleLowerCase());
  if(parent!==undefined&&parent!==index)visit(parent);
  state[index]=2;output.push(events[index]);
 };
 events.forEach((_,i)=>visit(i));
 return output;
}
function writerV95TimelineBranchLayout(events,sort='source'){
 const entries=events.map(event=>({event,range:writerV95TimelineRange(event.date,event.end)}));
 const ranges=entries.flatMap(entry=>entry.range?[entry.range]:[]).sort((a,b)=>a.start-b.start);
 const laneEnds=[],groups=[];
 for(const range of ranges){
  const available=laneEnds.findIndex(end=>end<range.start);
  const index=available<0?laneEnds.length:available;
  range.lane=index+1;
  laneEnds[index]=range.end;
  // Overlapping ranges share one group of consecutive date rows.
  const group=groups[groups.length-1];
  if(group&&group.end>=range.start)group.end=Math.max(group.end,range.end);
  else groups.push({start:range.start,end:range.end,rows:[]});
 }
 const descending=sort==='desc';
 const chronological=sort==='asc'||descending;
 const rows=[],rowsByDate=new Map();
 function rowAt(date,key){
  const group=key===null?null:groups.find(item=>item.start<=key&&key<=item.end);
  const sharedDate=key!==null&&(sort!=='dependencies'||chronological||group);
  if(sharedDate&&rowsByDate.has(key))return rowsByDate.get(key);
  const row={date,key,group,events:[],starts:[],ends:[]};
  rows.push(row);
  if(sharedDate)rowsByDate.set(key,row);
  if(group)group.rows.push(row);
  return row;
 }
 for(const {event,range} of entries){
  if(!range){
   rowAt(event.date,writerV95TimelineSortKey(event.date)).events.push({event,lane:0});
   continue;
  }
  rowAt(event.date,range.start).starts.push(range.lane);
  const terminal=rowAt(event.end,range.end);
  terminal.ends.push(range.lane);
  terminal.events.push({event,lane:range.lane});
 }
 let ordered;
 if(chronological){
  const dates=rows.filter(row=>row.key!==null).sort((a,b)=>descending?b.key-a.key:a.key-b.key);
  let position=0;
  ordered=rows.map(row=>row.key===null?row:dates[position++]);
 }else{
  const emitted=new Set();
  ordered=[];
  for(const row of rows){
   if(!row.group)ordered.push(row);
   else if(!emitted.has(row.group)){
    emitted.add(row.group);
    ordered.push(...row.group.rows.sort((a,b)=>a.key-b.key));
   }
  }
 }
 const active=new Set();
 const laneOrder=(a,b)=>a-b;
 return ordered.map(({date,events,starts,ends})=>{
  const entering=descending?ends:starts;
  const leaving=descending?starts:ends;
  for(const lane of leaving)active.delete(lane);
  const row={date,events:events.sort((a,b)=>a.lane-b.lane),starts:starts.sort(laneOrder),active:[...active].sort(laneOrder),ends:ends.sort(laneOrder)};
  for(const lane of entering)active.add(lane);
  return row;
 });
}
function writerV95TimelineBranchPages(events,sort,pageSize){
 const pages=[];
 let page=[];
 for(const row of writerV95TimelineBranchLayout(events,sort)){
  const cards=row.events.map(({event})=>event);
  if(!cards.length)continue;
  // Keep the terminal card next to the other events on its date when they fit on a page.
  if(page.length&&page.length+cards.length>pageSize){pages.push(page);page=[];}
  // Never split a shared date across pages.
  page.push(...cards);
  if(page.length>=pageSize){pages.push(page);page=[];}
 }
 if(page.length)pages.push(page);
 return pages;
}
function writerV95TimelineLink(plugin,ctx,raw){
 const text=String(raw||'').trim().replace(/^!?\[\[/,'').replace(/\]\]$/,'').split('|')[0].split('#')[0];
 if(!text||/^(?:https?:|file:|data:|javascript:)/i.test(text))return null;
 const file=plugin.app.metadataCache?.getFirstLinkpathDest?.(text,ctx.sourcePath||'')
  ||plugin.app.vault.getAbstractFileByPath?.(text);
 return file instanceof TFile&&file.extension==='md'?file:null;
}
// Render inline labels with the same Markdown engine as event descriptions.
function writerV95TimelineInline(plugin,ctx,parent,tag,cls,value,prefix=''){
 const raw=String(value||'');
 const node=parent.createEl(tag,{cls,text:prefix+raw});
 if(!/[*_~^+|!=<>\[\]\\\x60]/.test(raw))return node;
 void (async()=>{
  node.empty();
  try{
   await writerV8Markdown(plugin,ctx,node,raw.replace(/\n/g,'  \n'));
   const config=plugin.settings?.extendedSyntax;
   if(config?.enabled&&writerModuleOn(plugin,'extendedSyntax'))writerExtendedReading(node,config);
   const paragraph=node.firstElementChild;
   if(node.childNodes.length===1&&paragraph?.tagName==='P')paragraph.replaceWith(...paragraph.childNodes);
   if(prefix)node.prepend(node.ownerDocument.createTextNode(prefix));
  }catch(error){
   console.warn('[Basic AI] Timeline inline Markdown:',error);
   node.setText(prefix+raw);
  }
 })();
 return node;
}
function writerV95TimelineRenderBranches(list,rows,layout,descending,renderDate,renderEvent){
 const grid=list.createDiv({cls:'writer-v95-timeline-branch-grid'});
 const maxLane=Math.max(0,...rows.flatMap(row=>row.starts));
 grid.style.setProperty('--writer-v95-lane-count',String(maxLane));
 grid.style.setProperty('--writer-v95-step-count',String(rows.length));
 const slot=(step,kind,lane)=>{
  const element=step.createDiv({cls:'writer-v95-timeline-branch-slot '+kind,attr:{'data-lane':String(lane)}});
  element.style.setProperty('--writer-v95-lane',String(lane));
  return element;
 };
 const rail=(element,lane,before,after,...kinds)=>{
  const segment=element.createSpan({cls:'writer-v95-timeline-branch-rail',attr:{'aria-hidden':'true'}});
  segment.style.setProperty('--writer-v95-lane',String(lane));
  if(before)segment.classList.add('has-before');
  if(after)segment.classList.add('has-after');
  segment.classList.add(...kinds.filter(Boolean));
 };
 const bridge=(element,kind='',from=0,to=null)=>{
  const link=element.createSpan({cls:'writer-v95-timeline-branch-link'+(kind?' '+kind:''),attr:{'aria-hidden':'true'}});
  link.style.setProperty('--writer-v95-from-lane',String(from));
  if(to!==null)link.style.setProperty('--writer-v95-to-lane',String(to));
 };
 const cardRow=(parent,entries,date)=>{
  const cards=parent.createDiv({cls:'writer-v95-timeline-date-cards'});
  if(entries.length>1){
   cards.classList.add('has-multiple');
   cards.setAttribute('tabindex','0');
   cards.setAttribute('role','group');
   cards.setAttribute('aria-label',date);
  }
  for(const {event} of entries)renderEvent(cards,event,true);
 };
 rows.forEach((row,index)=>{
  const step=grid.createDiv({cls:'writer-v95-timeline-branch-step',attr:{role:'listitem','data-date':row.date}});
  step.style.setProperty('--writer-v95-step',String(index+1));
  const hasPrevious=index>0,hasNext=index<rows.length-1;
  const before=new Set([...row.active,...(descending?row.starts:row.ends)]);
  const after=new Set([...row.active,...(descending?row.ends:row.starts)]);
  const starts=new Set(row.starts),ends=new Set(row.ends);
  const furthest=Math.max(0,...row.starts);
  if(layout==='horizontal'){
   const main=slot(step,'is-date-slot',0);
   rail(main,0,hasPrevious,hasNext,'is-main','is-junction');
   if(furthest)bridge(main,'is-bridge-out');
   renderDate(main,row.date);
   const points=row.events.filter(entry=>entry.lane===0);
   if(points.length)cardRow(main,points,row.date);
   for(let lane=1;lane<=maxLane;lane++){
    const hasRail=before.has(lane)||after.has(lane);
    if(!hasRail&&lane>furthest)continue;
    const target=slot(step,ends.has(lane)?'is-card-slot':'',lane);
    if(lane===furthest)bridge(target,'is-bridge-in');
    else if(lane<furthest)bridge(target,hasRail&&!starts.has(lane)?'is-bridge-through is-crossing':'is-bridge-through');
    if(hasRail)rail(target,lane,before.has(lane),after.has(lane),
     starts.has(lane)?'is-junction':ends.has(lane)?'is-terminal':'');
    for(const entry of row.events)if(entry.lane===lane)renderEvent(target,entry.event,true);
   }
   return;
  }
  const heading=slot(step,'is-date-slot',0);
  rail(heading,0,hasPrevious,hasNext||row.events.length>0,'is-main','is-junction');
  if(furthest)bridge(heading,'',0,furthest);
  // The terminal dot belongs to the card, which can follow another event on the same date.
  const live=new Set(descending?after:[...after,...ends]);
  if(descending)for(const lane of ends)live.delete(lane);
  for(const lane of new Set([...before,...live]))
   rail(heading,lane,before.has(lane),live.has(lane),starts.has(lane)?'is-junction':'');
  renderDate(heading,row.date);
  if(row.events.length){
   const target=slot(step,'is-card-slot',0);
   const terminalLanes=new Set(row.events.map(({lane})=>lane).filter(Boolean));
   rail(target,0,true,hasNext,'is-main',row.events.some(({lane})=>lane===0)?'is-terminal':'');
   if(descending)for(const lane of terminalLanes)live.add(lane);
   for(const track of live){
    const endpoint=terminalLanes.has(track);
    rail(target,track,!endpoint||!descending,!endpoint||descending,endpoint?'is-terminal':'');
   }
   for(const lane of new Set(row.events.map(entry=>entry.lane)))
    bridge(target,lane===0?'is-main-link':'',lane);
   cardRow(target,row.events,row.date);
  }
 });
}
function writerV95TimelineRender(plugin,source,element,ctx,format){
 const parsed=writerV95TimelineParse(source,format);
 const root=element.createDiv({cls:'writer-v95-timeline'});
 if(!parsed){root.createEl('p',{text:writerUi('Timeline muito grande (limite de 64 KB).','Timeline exceeds the 64 KB limit.')});return;}
 const cfg=parsed.config;
 root.classList.add('is-narrative-timeline','is-layout-'+cfg.layout,'is-theme-'+cfg.theme,'is-density-'+cfg.density,
  'is-line-'+cfg.line,'is-body-'+cfg.body);
 if(cfg.spacedLines)root.classList.add('is-spaced-lines');
 if(cfg.hideTitles)root.classList.add('is-hide-titles');
 root.style.setProperty('--writer-v95-line-width',cfg.line+'px');
 root.style.setProperty('--writer-v95-body-width',cfg.body+'px');
 if(cfg.accent)root.style.setProperty('--writer-v95-accent',cfg.accent);
 if(!parsed.events.length){
  root.createEl('p',{text:writerUi('Use três linhas começando com + ou campos date/title/content.','Use three + lines or date/title/content fields.')});
  return;
 }
 const groups=[...new Set(parsed.events.map(e=>e.group).filter(Boolean))];
 const bar=cfg.controls?root.createDiv({cls:'writer-v95-timeline-toolbar'}):null;
 let layout=cfg.layout,theme=cfg.theme,lineStyle=cfg.line,bodyStyle=cfg.body,query='',group='',page=0;
 if(bar){
  const orient=bar.createEl('button',{cls:'writer-v95-timeline-orientation',
   attr:{type:'button','aria-label':writerUi('Mudar orientação','Switch orientation')}});
  const setOrientation=()=>{
   orient.empty?.();
   const target=layout==='vertical'?'columns-2':'rows-2';
   if(typeof require('obsidian').setIcon==='function')require('obsidian').setIcon(orient,target);
   else orient.setText?.(layout==='vertical'?'↔':'↕');
   orient.setAttribute('title',layout==='vertical'?writerUi('Ver horizontalmente','View horizontally'):
    writerUi('Ver verticalmente','View vertically'));
  };
  setOrientation();
  orient.addEventListener('click',()=>{
   layout=layout==='vertical'?'horizontal':'vertical';
   const horizontal=layout==='horizontal';
   root.classList.toggle('is-layout-horizontal',horizontal);
   root.classList.toggle('is-layout-vertical',!horizontal);
   if(root.classList.contains('is-branched'))draw();
   else if(horizontal)list.setAttribute('tabindex','0');
   else list.removeAttribute('tabindex');
   setOrientation();
  });
  // Original Timeline: live preview of line-2..5 and body-2..4 alongside named themes.
  const selector=(label,options,selected,callback)=>{
   const input=bar.createEl('select',{cls:'writer-v105-timeline-selector',
    attr:{'aria-label':label,title:label}});
   for(const [value,title] of options){
    const option=input.createEl('option',{text:title});option.value=String(value);
   }
   input.value=String(selected);
   input.addEventListener('change',()=>callback(input.value));
   return input;
  };
  selector(writerUi('Tema da timeline','Timeline theme'),[
   ['classic',writerUi('Clássico','Classic')],['cards',writerUi('Cartões','Cards')],
   ['minimal',writerUi('Minimalista','Minimal')],['compact',writerUi('Compacto','Compact')],
   ['editorial',writerUi('Editorial','Editorial')],['poster',writerUi('Pôster','Poster')],
   ['glass',writerUi('Vidro','Glass')],['terminal','Terminal']
  ],theme,next=>{root.classList.remove('is-theme-'+theme);theme=next;root.classList.add('is-theme-'+theme);});
  selector(writerUi('Estilo da linha','Timeline line style'),
   [2,3,4,5].map(n=>[String(n),writerUi('Linha ','Line ')+n]),lineStyle,next=>{
    root.classList.remove('is-line-'+lineStyle);lineStyle=Number(next);
    root.classList.add('is-line-'+lineStyle);
    root.style.setProperty('--writer-v95-line-width',lineStyle+'px');
   });
  selector(writerUi('Estilo do cartão','Timeline card style'),
   [2,3,4].map(n=>[String(n),writerUi('Cartão ','Card ')+n]),bodyStyle,next=>{
    root.classList.remove('is-body-'+bodyStyle);bodyStyle=Number(next);
    root.classList.add('is-body-'+bodyStyle);
    root.style.setProperty('--writer-v95-body-width',bodyStyle+'px');
   });
  const search=bar.createEl('input',{attr:{type:'search',placeholder:writerUi('Buscar eventos…','Search events…'),'aria-label':writerUi('Buscar eventos','Search events')}});
  search.addEventListener('input',()=>{query=search.value.trim().toLocaleLowerCase();page=0;draw();});
  if(groups.length){
   const select=bar.createEl('select',{attr:{'aria-label':writerUi('Filtrar trilha','Filter track')}});
   for(const name of ['',...groups]){
    const option=select.createEl('option',{text:name||writerUi('Todas as trilhas','All tracks')});option.value=name;
   }
   select.addEventListener('change',()=>{group=select.value;page=0;draw();});
  }
 }
 const list=root.createDiv({cls:'writer-v95-timeline-items',attr:{
  role:'list','aria-label':writerUi('Linha do tempo','Timeline'),...(layout==='horizontal'?{tabindex:'0'}:{})}});
 if(bar){
  const backward=bar.createEl('button',{text:'‹',attr:{type:'button','aria-label':writerUi('Rolar para trás','Scroll backward')}});
  const forward=bar.createEl('button',{text:'›',attr:{type:'button','aria-label':writerUi('Rolar para frente','Scroll forward')}});
  backward.className='writer-v95-timeline-scroll';
  forward.className='writer-v95-timeline-scroll';
  for(const [button,dir] of [[backward,-1],[forward,1]])button.addEventListener('click',()=>{
   if(layout==='horizontal')list.scrollBy({left:dir*Math.max(240,list.clientWidth*.7)});
  });
 }
 const pager=root.createDiv({cls:'writer-v101-timeline-pager'});
 function renderEvent(parent,event,branched=false){
   const card=parent.createDiv({cls:'writer-v95-timeline-event',attr:branched?undefined:{role:'listitem'}});
   if(event.color)card.style.setProperty('--writer-v95-event-accent',event.color);
   const icon=event.icon&&/^[a-z0-9-]{1,45}$/i.test(event.icon)&&require('obsidian').getIcon?.(event.icon);
   if(!branched){
    const marker=card.createDiv({cls:'writer-v95-timeline-marker',attr:{'aria-hidden':'true'}});
    if(icon)require('obsidian').setIcon(marker,event.icon);
   }
   const info=card.createDiv({cls:'writer-v95-timeline-event-body'});
   const image=event.image&&writerV8ImagePath(plugin.app,event.image,ctx.sourcePath);
   const file=event.link&&writerV95TimelineLink(plugin,ctx,event.link);
   if(!event.content&&!event.group&&!event.era&&!event.after&&!image&&!file)
    info.classList.add('is-heading-only');
   const imageLayout=event.imageLayout||cfg.imageLayout;
   const addImage=()=>info.createEl('img',{cls:'writer-v95-timeline-image writer-v95-image-'+imageLayout,
    attr:{src:image,alt:event.imageAlt||event.title||writerUi('Imagem do evento','Event photo'),loading:'lazy',decoding:'async'}});
   if(image){
    info.classList.add('writer-v95-has-image-'+imageLayout);
    if(imageLayout==='top'||imageLayout==='gradient')addImage();
   }
   const head=info.createDiv({cls:'writer-v95-timeline-head'});
   if(event.end&&branched){
    const range=head.createSpan({cls:'writer-v95-timeline-date',text:event.date+' → '+event.end});
    range.setAttribute('aria-label',writerUi('De ','From ')+event.date+writerUi(' até ',' to ')+event.end);
   }else if(event.date&&!branched)writerV95TimelineInline(plugin,ctx,head,'span','writer-v95-timeline-date',event.date);
   if(event.dateDetail)writerV95TimelineInline(plugin,ctx,head,'span','writer-v95-timeline-date',event.dateDetail);
    let titleHost=head;
   if(branched&&icon){
    titleHost=head.createDiv({cls:'writer-v95-timeline-branch-title'});
    const marker=titleHost.createSpan({cls:'writer-v95-timeline-branch-icon',attr:{'aria-hidden':'true'}});
    require('obsidian').setIcon(marker,event.icon);
   }
   if(event.title)writerV95TimelineInline(plugin,ctx,titleHost,'strong','writer-v95-timeline-title',event.title);
    if(event.titleDetail&&!cfg.hideTitles)writerV95TimelineInline(plugin,ctx,head,'span','writer-v95-timeline-date',event.titleDetail);
   if(event.group)writerV95TimelineInline(plugin,ctx,info,'span','writer-v95-timeline-group',event.group);
   if(event.era)writerV95TimelineInline(plugin,ctx,info,'span','writer-v101-timeline-era',event.era);
   if(event.after)writerV95TimelineInline(plugin,ctx,info,'span','writer-v101-timeline-after',event.after,writerUi('Depois de: ','After: '));
   if(image&&!['top','gradient','bottom'].includes(imageLayout))addImage();
   if(event.content){
    const area=info.createDiv({cls:'writer-v95-timeline-content'});
    void writerV8Markdown(plugin,ctx,area,event.content).then(()=>{
     const config=plugin.settings?.extendedSyntax;
     if(config?.enabled&&writerModuleOn(plugin,'extendedSyntax')){
      writerExtendedReading(area,config);writerExtendedFencedDivs(area,config);
     }
    }).catch(error=>{
     console.warn('[Basic AI] Timeline Markdown:',error);area.setText(event.content);
    });
   }
   if(image&&imageLayout==='bottom')addImage();
   if(file)info.createEl('button',{cls:'writer-v95-timeline-link',text:writerUi('Abrir nota','Open note'),attr:{type:'button'}})
    .addEventListener('click',()=>void plugin.app.workspace.getLeaf('tab').openFile(file));
 }
 function draw(){
  list.empty();pager.empty();
  list.scrollLeft=0;
  const filtered=parsed.events.filter(e=>(!group||e.group===group)&&
   (!query||[e.date,e.end,e.dateDetail,e.title,e.titleDetail,e.content,e.group].filter(Boolean).join(' ').toLocaleLowerCase().includes(query)));
  const grouped=filtered.some(event=>event.end)||
   writerV95TimelineBranchLayout(filtered,cfg.sort).some(row=>row.events.length>1);
  const pages=filtered.length>cfg.pageSize&&grouped?
   writerV95TimelineBranchPages(filtered,cfg.sort,cfg.pageSize):null;
  const maxPage=Math.max(0,(pages?.length??Math.ceil(filtered.length/cfg.pageSize))-1);
  page=Math.min(page,maxPage);
  const events=pages?pages[page]:filtered.slice(page*cfg.pageSize,page*cfg.pageSize+cfg.pageSize);
  const branched=grouped;
  if(branched)root.classList.add('is-branched');
  else if(root.classList.contains('is-branched'))root.classList.remove('is-branched');
  if(branched||layout==='horizontal')list.setAttribute?.('tabindex','0');
  else list.removeAttribute?.('tabindex');
  if(!events.length){list.createEl('p',{cls:'writer-v95-empty',text:writerUi('Nenhum evento encontrado.','No matching events.')});return;}
  if(branched){
   const rows=writerV95TimelineBranchLayout(events,cfg.sort);
   const renderDate=(parent,date)=>writerV95TimelineInline(plugin,ctx,parent,'span','writer-v95-timeline-branch-date',
    date||writerUi('Sem data','No date'));
   writerV95TimelineRenderBranches(list,rows,layout,cfg.sort==='desc',renderDate,renderEvent);
  }else for(const event of events)renderEvent(list,event);
  if(maxPage>0){
   const previous=pager.createEl('button',{text:writerUi('Anterior','Previous'),attr:{type:'button'}});previous.disabled=page===0;
   previous.addEventListener('click',()=>{page--;draw();});
   pager.createSpan({text:(page+1)+' / '+(maxPage+1)});
   const next=pager.createEl('button',{text:writerUi('Próxima','Next'),attr:{type:'button'}});next.disabled=page>=maxPage;
   next.addEventListener('click',()=>{page++;draw();});
  }
 }
 draw();
}
function writerV95RegisterTimelineBlocks(plugin){
 if(typeof plugin.registerMarkdownCodeBlockProcessor!=='function')return;
 for(const format of ['timeline','timeline-labeled','writer-timeline']){
  plugin.registerMarkdownCodeBlockProcessor(format,(source,element,ctx)=>{
   if(!writerModuleOn(plugin,'timelineBlocks')){element.createEl('pre',{text:source});return;}
   writerV95TimelineRender(plugin,source,element,ctx,format);
  });
 }
 plugin.addCommand({
  id:'v95-insert-timeline',
  name:writerUi('Inserir bloco Timeline','Insert Timeline block'),
  editorCallback:editor=>{
   const fence=String.fromCharCode(96).repeat(3);
   editor.replaceSelection([
    fence+'timeline','layout: vertical','theme: cards','','+ 2026-01-01',
    '+ '+writerUi('Primeiro evento','First event'),
    '+ '+writerUi('Descrição do evento','Event description'),'',
    '+ 2026-02-01','+ '+writerUi('Segundo evento','Second event'),
    '+ '+writerUi('Outro momento importante','Another important moment'),fence
   ].join('\n'));
  }
 });
}
