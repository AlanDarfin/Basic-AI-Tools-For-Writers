'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/blocks/timeline-blocks.js','utf8');
const api=vm.runInNewContext(source+'\n({writerV95TimelineParse,writerV95TimelineSortKey,writerV95TimelineBranchLayout,writerV95TimelineBranchPages})',{console});

test('George-debug legacy + triplets, bracket classes and event photo metadata',()=>{
 const input=[
  '[line-5, body-3, active-color-interactive-accent]',
  'layout: horizontal','theme: cards','',
  '+ pre</br> 17th century',
  '+ First era','+ A **markdown** paragraph.',
  'image: [[Images/era.png]]','group: Book 1','icon: history',
  '',
  '+ 2026',
  '+ Present',
  '+ Another event'
 ].join('\n');
 const data=api.writerV95TimelineParse(input);
 assert.equal(data.config.layout,'horizontal');
 assert.equal(data.config.theme,'cards');
 assert.equal(data.config.line,5);
 assert.equal(data.config.body,3);
 assert.equal(data.events.length,2);
 assert.equal(data.events[0].date,'pre\n 17th century');
 assert.equal(data.events[0].image,'[[Images/era.png]]');
 assert.equal(data.events[0].group,'Book 1');
 assert.match(data.events[0].content,/\*\*markdown\*\*/);
 assert.equal(data.events[1].title,'Present');
});
test('Original timeline-labeled syntax supports multiline and extended fields',()=>{
 const s=['[line-3, body-2]','theme: editorial','sort: asc',
  'date: 2026-02-01','title: Later','content: Later **details**',
  'A second line.','image: [[Art/later.webp]]',
  'date: 2026-01-01','title: Earlier','group: Arc','color: #ff00aa','link: [[Chapter 1]]',
  'content: An earlier story.'].join('\n');
 const data=api.writerV95TimelineParse(s,'timeline-labeled');
 assert.equal(data.events.length,2);
 assert.equal(data.events[0].title,'Earlier');
 assert.equal(data.events[1].image,'[[Art/later.webp]]');
 assert.match(data.events[1].content,/A second line/);
 assert.equal(data.events[0].color,'#ff00aa');
 assert.equal(data.events[0].link,'[[Chapter 1]]');
});
test('Invalid themes, colors and limits fail safely without code evaluation',()=>{
 const a=api.writerV95TimelineParse('theme: url(javascript)\ncolor: red\n+ 1\n+ A\n+ B');
 assert.equal(a.config.theme,'classic');assert.equal(a.config.accent,'');
 assert.equal(api.writerV95TimelineParse('x'.repeat(64001)),null);
 const many=Array.from({length:90},(_,i)=>'+ '+i+'\n+ Event '+i+'\n+ Content').join('\n');
 assert.equal(api.writerV95TimelineParse(many).events.length,80);
});
test('All original line/body presets and 11 accent colors are supported',()=>{
 const originalColors=[
  'background-modifier-success','background-modifier-error','background-modifier-error-hover',
  'text-accent','text-accent-hover','text-error','text-error-hover','text-selection',
  'interactive-accent','interactive-accent-hover','interactive-success'
 ];
 for(let line=2;line<=5;line++)for(let body=2;body<=4;body++){
  const data=api.writerV95TimelineParse(
   '[line-'+line+', body-'+body+']\n+ 2026\n+ Event\n+ Body');
  assert.equal(data.config.line,line);
  assert.equal(data.config.body,body);
 }
 for(const color of originalColors){
  const parsed=api.writerV95TimelineParse(
   '[active-color-'+color+']\n+ 2026\n+ Event\n+ Body');
  assert.equal(parsed.config.accent,'var(--'+color+')',color);
 }
 const flags=api.writerV95TimelineParse(
  '[spaced-lines, hide-titles]\n+ 2026\n+ Test\n+ Body');
 assert.equal(flags.config.spacedLines,true);
 assert.equal(flags.config.hideTitles,true);
});
test('Timeline themes have distinct CSS, in both layout orientations',()=>{
 const css=fs.readFileSync('src/styles/blocks/v9-5-timeline.css','utf8');
 const js=fs.readFileSync('src/blocks/timeline-blocks.js','utf8');
 for(const theme of ['minimal','compact','poster','glass','terminal']){
  assert.match(css,new RegExp('is-theme-'+theme));
  assert.ok(api.writerV95TimelineParse('theme: '+theme+'\n+ 2026\n+ Event\n+ Body').config.theme===theme);
 }
 for(const type of [2,3,4,5])assert.ok(css.includes('.is-line-'+type));
 for(const type of [2,3,4])assert.ok(css.includes('.is-body-'+type));
 assert.match(css,/is-theme-minimal \.writer-v95-timeline-event-body/);
 assert.match(css,/is-theme-compact \.writer-v95-timeline-head/);
 assert.ok(js.includes('writer-v105-timeline-selector'));
 assert.ok(js.includes('is-layout-horizontal'));
});
test('Property search lives inside native collapsible properties and preserves the filter',()=>{
 const js=fs.readFileSync('src/editor/pretty-properties.js','utf8');
 const css=fs.readFileSync('src/styles/blocks/v9-5-timeline.css','utf8');
 assert.match(js,/firstRow\?\.closest\('\.metadata-properties'\)/);
 assert.match(js,/properties\.insertBefore\(input,properties\.firstChild\)/);
 assert.doesNotMatch(js,/metadata\.insertBefore\(input,metadata\.firstChild\)/);
 assert.match(js,/input\.value=previousSearch/);
 assert.match(css,/\.metadata-container\.is-collapsed \.writer-v9216-pretty-search/);
});
test('Markdown block is registered with bilingual UI and bundled for distribution',()=>{
 const module=fs.readFileSync('src/blocks/finish-blocks.js','utf8');
 const modules=fs.readFileSync('src/settings/modules.js','utf8');
 const bundle=fs.readFileSync('main.js','utf8');
 const css=fs.readFileSync('styles.css','utf8');
 assert.match(module,/writerV95RegisterTimelineBlocks\(plugin\)/);
 assert.match(modules,/'timelineBlocks'/);
 assert.match(source,/timeline-labeled/);
 assert.match(source,/writerV8ImagePath/);
 assert.match(source,/writerV8Markdown/);
 assert.match(bundle,/writerV95RegisterTimelineBlocks/);
 assert.match(css,/writer-v95-timeline-event/);
 for(const doc of ['docs/BLOCKS.en.md','docs/BLOCKS.pt-BR.md']){
  const contents=fs.readFileSync(doc,'utf8');
  assert.match(contents,/timeline-labeled/);
  assert.match(contents,/layout: horizontal/);
 }
});

test('timeline headings normalize legacy HTML breaks and preserve safe Markdown',()=>{
 const input=[
  'controls: false',
  '+ 1700 a 1800',
  "+ Seekin' My Secrets </br>",
  '+ A detail with malformed </br> break',
  '+ 1900<br/>1901',
  '+ New<br>Chapter',
  '+ Next'
 ].join('\n');
 const events=api.writerV95TimelineParse(input).events;
 assert.equal(events.length,2);
 assert.equal(events[0].date,'1700');
 assert.equal(events[0].end,'1800');
 assert.equal(events[0].title,"Seekin' My Secrets");
 assert.equal(events[0].content,'A detail with malformed  \nbreak');
 assert.equal(events[1].date,'1900\n1901');
 assert.equal(events[1].title,'New\nChapter');
 assert.equal(events[1].content,'Next');
 const labeled=api.writerV95TimelineParse([
  'controls: false','date: 2000','title: One<br />Two',
  'content: Normal <br> HTML is preserved.'
 ].join('\n'),'timeline-labeled');
 assert.equal(labeled.events[0].title,'One\nTwo');
 assert.equal(labeled.events[0].content,'Normal <br> HTML is preserved.');
 const css=fs.readFileSync('src/styles/core/v13-foundation.css','utf8');
 assert.match(css,/writer-v95-timeline-title\{\s*white-space:pre-line/);
 assert.match(css,/is-heading-only/);
});
function renderFixture(input,format='timeline-labeled'){
 const rendered=vm.runInNewContext(source+'\n({writerV95TimelineRender})',{
  console,writerUi:pt=>pt,writerV8ImagePath:()=>'',TFile:class TFile{}
 });
 function create(cls='',attrs={}){
  const properties={};
  const node={children:[],cssClass:cls,attrs,properties,style:{setProperty(name,value){properties[name]=value;}},
   classNames:new Set(cls.split(/\s+/).filter(Boolean))};
  node.empty=()=>{node.children.length=0;};
  node.classList={
   add(...names){for(const name of names)node.classNames.add(name);},
   contains:name=>node.classNames.has(name)
  };
  node.setAttribute=(name,value)=>{node.attrs[name]=value;};
  node.removeAttribute=name=>{delete node.attrs[name];};
  node.createDiv=options=>{const child=create(options?.cls||'',options?.attr);node.children.push(child);return child;};
  node.createEl=(tag,options={})=>{
   const child=create(options.cls||'',options.attr);child.tag=tag;child.text=options.text||'';
   node.children.push(child);return child;
  };
  node.createSpan=options=>node.createEl('span',options);
  return node;
 }
 const mount=create();
 rendered.writerV95TimelineRender({app:{vault:{}}},input.join('\n'),mount,{},format);
 return mount.children[0];
}
test('Timeline render uses text nodes and removes empty bottom area for heading-only events',()=>{
 const root=renderFixture([
  'controls: false','layout: horizontal','date: 1700 a 1800',"title: Seekin' My Secrets </br>",
  'image: [[Missing.png]]','link: [[Missing note]]'
 ]);
 const list=root.children.find(node=>node.cssClass==='writer-v95-timeline-items');
 assert.equal(list.attrs.tabindex,'0');
 const body=list.children[0].children.find(node=>node.cssClass==='writer-v95-timeline-event-body');
 assert.ok(body.classNames.has('is-heading-only'));
 const title=body.children[0].children.find(node=>node.cssClass==='writer-v95-timeline-title');
 assert.equal(title.text,"Seekin' My Secrets");
});
test('Both branch renderers keep one terminal card, a shared date and an uninterrupted rail',()=>{
 const all=(node,name)=>node.children.flatMap(child=>[
  ...(child.classNames.has(name)?[child]:[]),...all(child,name)
 ]);
 for(const layout of ['vertical','horizontal'])for(const sort of ['asc','desc']){
  const root=renderFixture(['controls: false','layout: '+layout,'sort: '+sort,
   'date: 1990','title: Start point','start: 1990','end: 2010','title: Long event',
   'date: 2000','title: Middle point','date: 2010','title: End point']);
  assert.ok(root.classNames.has('is-branched'));
  const [list]=all(root,'writer-v95-timeline-items');
  assert.equal(list.attrs.tabindex,'0');
  const rows=new Map(all(list,'writer-v95-timeline-branch-step').map(row=>[row.attrs['data-date'],row]));
  const labels=date=>all(rows.get(date),'writer-v95-timeline-title').map(title=>title.text);
  assert.deepEqual(labels('1990'),['Start point']);
  assert.deepEqual(labels('2000'),['Middle point']);
  assert.deepEqual(labels('2010'),['End point','Long event']);
  assert.equal(all(list,'writer-v95-timeline-date').at(0).text,'1990 → 2010');
  assert.ok(all(rows.get('1990'),'writer-v95-timeline-branch-link').length);
  const middle=all(rows.get('2000'),'writer-v95-timeline-branch-rail')
   .filter(rail=>rail.properties['--writer-v95-lane']==='1');
  assert.ok(middle.length&&middle.every(rail=>rail.classNames.has('has-before')&&rail.classNames.has('has-after')));
  const end=all(rows.get('2010'),'writer-v95-timeline-branch-rail')
   .find(rail=>rail.properties['--writer-v95-lane']==='1'&&rail.classNames.has('is-terminal'));
  assert.ok(end);
  assert.equal(end.classNames.has('has-before'),sort==='asc');
  assert.equal(end.classNames.has('has-after'),sort==='desc');
 }
});

test('Narrative ranges sort by start year, unknown eras keep their slots',()=>{
 const events=api.writerV95TimelineParse('sort: asc\n+ 1850 a 1890\n+ Cowboy\n+ Body\n+ Before time\n+ Myth\n+ Body\n+ 1700 a 1800\n+ Secrets\n+ Body').events;
 assert.deepEqual(Array.from(events,e=>e.title),['Secrets','Myth','Cowboy']);
 assert.equal(api.writerV95TimelineSortKey('2026'),api.writerV95TimelineSortKey('2026-01-01'));
 assert.equal(api.writerV95TimelineSortKey('2026-06'),api.writerV95TimelineSortKey('2026-06-01'));
 assert.equal(api.writerV95TimelineSortKey('2026-02-29'),null);
 assert.equal(api.writerV95TimelineSortKey('2024-02-29')+1,api.writerV95TimelineSortKey('2024-03-01'));
});
test('Timeline branches accept both input formats and require a later calendar endpoint',()=>{
 const input=[
  'start: 2030','end: 2030-06','title: Half year','content: Details',
  '---','date: 2032-02','end: 2032-02-29','title: Leap day',
  'date: 2033','end: 2033-01-01','title: Same day',
  'date: 2034','end: 2033','title: Backward',
  'date: 2035','end: 2035-02-29','title: Invalid day',
  'date: 2036','end: next year','title: Text end',
  'date: Old kingdom','end: 2037','title: Text start',
  'date: 2038','title: Literal end','content: ~~~yaml','end: 2040','~~~'
 ].join('\n');
 const events=api.writerV95TimelineParse(input,'writer-timeline').events;
 assert.deepEqual(Array.from(events,event=>event.end),['2030-06','2032-02-29',undefined,undefined,undefined,undefined,undefined,undefined]);
 assert.equal(events[0].date,'2030');
 assert.equal(events[0].content,'Details');
 assert.match(events[7].content,/end: 2040/);
 const legacy=api.writerV95TimelineParse('+ 2040\n+ First\n+ Original description\nend: 2042\n+ 2041\n+ Second\n+ Body').events;
 assert.equal(legacy[0].end,'2042');
 assert.equal(legacy[0].content,'Original description');
 assert.equal(legacy[1].end,undefined);
});
function branchRows(parsed,sort=parsed.config.sort){
 return Array.from(api.writerV95TimelineBranchLayout(parsed.events,sort),row=>[
  row.date,Array.from(row.events,({event,lane})=>[event.title,lane]),
  Array.from(row.starts),Array.from(row.active),Array.from(row.ends)
 ]);
}
test('Timeline branches share date anchors and keep overlapping intervals on separate lanes',()=>{
 const parsed=api.writerV95TimelineParse([
  'sort: asc','date: 2040','end: 2043-01','title: First interval',
  'date: 2041','end: 2042','title: Second interval',
  'date: 2042','title: Point',
  'date: 2042-01-01','end: 2044','title: Third interval',
  'date: 2043-01-01','title: Another point',
  'date: 2045','end: 2046','title: Later interval'
 ].join('\n'),'timeline-labeled');
 assert.deepEqual(branchRows(parsed),[
  ['2040',[],[1],[],[]],
  ['2041',[],[2],[1],[]],
  ['2042',[['Point',0],['Second interval',2]],[3],[1],[2]],
  ['2043-01',[['Another point',0],['First interval',1]],[],[3],[1]],
  ['2044',[['Third interval',3]],[],[],[3]],
  ['2045',[],[1],[],[]],
  ['2046',[['Later interval',1]],[],[],[1]]
 ]);
 assert.deepEqual(branchRows(parsed,'desc'),branchRows(parsed).reverse());
 assert.equal(parsed.events[0].date,'2040');
 assert.equal(parsed.events[0].end,'2043-01');
});
test('Terminal cards travel with the point event on the same date across pages',()=>{
 const events=[{date:'1990',end:'2010',title:'Long event'},
  ...Array.from({length:9},(_,index)=>({date:String(1991+index),title:'Older event'})),
  {date:'2010',title:'New event'}];
 const pages=api.writerV95TimelineBranchPages(events,'asc',10);
 assert.deepEqual(Array.from(pages,page=>Array.from(page,event=>event.title)),[
  Array(9).fill('Older event'),['New event','Long event']
 ]);
 const rows=api.writerV95TimelineBranchLayout(pages[1],'asc');
 assert.deepEqual(Array.from(rows,row=>row.date),['1990','2010']);
});
test('New interval keywords in existing prose still render as text',()=>{
 const legacy=api.writerV95TimelineParse('+ 1990\n+ One\n+ End: 2000\nEnd: a new beginning').events[0];
 assert.equal(legacy.end,undefined);
 assert.equal(legacy.content,'End: 2000\nEnd: a new beginning');
 const labeled=api.writerV95TimelineParse(
  'date: 1990\ntitle: One\ncontent: Scene\n---\nStart: before sunrise\nEnd: after sunset','timeline-labeled');
 assert.equal(labeled.events.length,1);
 assert.equal(labeled.events[0].content,'Scene\n---\nStart: before sunrise\nEnd: after sunset');
});
test('Source and dependency branches keep independent rows in their supplied order',()=>{
 const input=[
  'date: 2090','title: Outside first','after: earlier',
  'date: Legend','title: Undated',
  'date: 2042','title: Point in interval',
  'date: 2040','end: 2043','title: Interval',
  'date: 2010','id: earlier','title: Outside last',
  'date: 2090','title: Repeated outside'
 ].join('\n');
 const expected=['2090','Legend','2040','2042','2043','2010'];
 const parsed=api.writerV95TimelineParse(input,'timeline-labeled');
 assert.deepEqual(branchRows(parsed).map(([date])=>date),expected);
 const dependencies=api.writerV95TimelineParse('sort: dependencies\n'+input,'timeline-labeled');
 assert.deepEqual(branchRows(dependencies).map(([date])=>date),['2010','2090','Legend','2040','2042','2043','2090']);
});
test('Chronological order keeps active branches visible across undated rows',()=>{
 const parsed=api.writerV95TimelineParse([
  'date: 2000','end: 2005','title: Interval','date: Mystery','title: Undated',
  'date: 2002','title: In between'
 ].join('\n'),'timeline-labeled');
 for(const sort of ['asc','desc']){
  const rows=branchRows(parsed,sort);
  assert.deepEqual(rows.find(([date])=>date==='Mystery'),['Mystery',[['Undated',0]],[],[1],[]]);
 }
});
test('Narrative descriptions retain nested lists, fences and long prose',()=>{
 const fence='\x60'.repeat(3);
 const lines=['+ 1700','+ Story','+ Intro','  + nested',fence+'yaml','+ not an event','image: literal',fence,'+ 1800','+ Next','+ '+ 'x'.repeat(9000)];
 const events=api.writerV95TimelineParse(lines.join('\n')).events;
 assert.equal(events.length,2);
 assert.match(events[0].content,/  \+ nested/);
 assert.match(events[0].content,/image: literal/);
 assert.equal(events[0].image,'');
 assert.equal(events[1].content.length,9000);
 const labeled=api.writerV95TimelineParse([
  'date: 1','title: A','content: Text',fence+'yaml','date: literal',fence,
  '---','Next paragraph.','---','','date: 2','title: B','content: More'
 ].join('\n'),'timeline-labeled').events;
 assert.equal(labeled.length,2);
 assert.match(labeled[0].content,/date: literal/);
 assert.match(labeled[0].content,/---\nNext paragraph\.$/);
});
test('Narrative descriptions can start with a Markdown fence and preserve code examples',()=>{
 const fence='\x60'.repeat(3);
 const literal=[
  fence+'yaml','date: just code','image: literal.png','+ not an event','---','closing: </br>',fence
 ].join('\n');
 const legacy=api.writerV95TimelineParse([
  '+ 1700','+ Story','+ '+literal,'+ 1800','+ Next','+ More'
 ].join('\r')).events;
 assert.equal(legacy.length,2);
 assert.equal(legacy[0].content,literal);
 assert.equal(legacy[0].image,'');
 const labeled=api.writerV95TimelineParse([
  'date: 1','title: A','content: '+literal,'---','when: 2','title: B','content:',
  '    indented </br>','An inline \x60</br>\x60 and a prose </br> break.'
 ].join('\n'),'timeline-labeled').events;
 assert.equal(labeled.length,2);
 assert.equal(labeled[0].content,literal);
 assert.equal(labeled[0].image,'');
 assert.equal(labeled[1].content,'    indented </br>\nAn inline \x60</br>\x60 and a prose  \nbreak.');
});
test('Timeline numeric limits produce whole pages',()=>{
 const data=api.writerV95TimelineParse('max-events: 22.7\npage-size: 10.5\n+ 2030\n+ Event\n+ More');
 assert.equal(data.config.maxEvents,22);
 assert.equal(data.config.pageSize,10);
});

test('Timeline image variants support defaults and per-event overrides',()=>{
 const input=['image-layout: gradient','date: ~~2024~~ 0','title: ++New era++','image: [[Art.png]]','image-alt: A castle','image-layout: left','content: Description','date: 2025','title: Next','image: [[Next.png]]','image-layout: url(javascript)'].join('\n');
 const parsed=api.writerV95TimelineParse(input,'timeline-labeled');
 assert.equal(parsed.config.imageLayout,'gradient');
 assert.equal(parsed.events[0].date,'~~2024~~ 0');
 assert.equal(parsed.events[0].title,'++New era++');
 assert.equal(parsed.events[0].imageLayout,'left');
 assert.equal(parsed.events[0].imageAlt,'A castle');
 assert.equal(parsed.events[1].imageLayout,'');
 for(const mode of ['inline','full','top','bottom','gradient','left','right']){
  const item=api.writerV95TimelineParse('+ 1\n+ Title\n+ Body\nimage: [[Art.png]]\nimage-layout: '+mode);
  assert.equal(item.events[0].imageLayout,mode);
 }
});
test('Inline timeline rendering connects native Markdown and Basic extensions',()=>{
 assert.match(source,/await writerV8Markdown\(plugin,ctx,node,/);
 assert.match(source,/writerExtendedReading\(node,config\)/);
 assert.match(source,/writerExtendedFencedDivs\(area,config\)/);
});

test('Legacy inline pipe ranges share branch rendering and preserve literal dates',()=>{
 const input=[
  '+ 1990 | 2010','+ Expedition','+ **Details**',
  '+ 2000','+ Point','+ Body',
  '+ 2012-01|2012-06-15','+ Half year','+ Body',
  '+ 2014 | 2013','+ Backward','+ Body',
  '+ 2015 | 2015','+ Same','+ Body',
  '+ 2017 | 2017-02-29','+ Invalid','+ Body',
  '+ Old kingdom | New kingdom','+ Literal','+ Body',
  '+ 2020 | 2021 | 2022','+ Multiple','+ Body',
  '+ 2023 | 2024','+ Explicit','+ Body','end: 2025'
 ].join('\n');
 const parsed=api.writerV95TimelineParse(input);
 assert.deepEqual(Array.from(parsed.events,e=>[e.date,e.end]),[
  ['1990','2010'],['2000',undefined],['2012-01','2012-06-15'],
  ['2014',undefined],['2015',undefined],['2017',undefined],
  ['Old kingdom | New kingdom',undefined],['2020 | 2021 | 2022',undefined],['2023','2025']
 ]);
 assert.equal(parsed.events[0].content,'**Details**');
 assert.deepEqual(branchRows(parsed).slice(0,3),[
  ['1990',[],[1],[],[]],
  ['2000',[['Point',0]],[],[1],[]],
  ['2010',[['Expedition',1]],[],[],[1]]
 ]);
 assert.equal(api.writerV95TimelineParse(input,'writer-timeline').events[0].end,'2010');
});

test('Legacy Fireverse headings survive HTML breaks and chronological branch layout',()=>{
 const input=[
  '+ 1850 | 1890 </br>','Em: Vale De Ninguém',
  '+ Cowboy Discart </br>','O Ciclo Indomável',
  '+ Texto </br>','— _Bala na cara!_','',
  '+ 1870 | 1900 <br/>','Outro lugar','+ Outra história','Subtítulo','+ Descrição','',
  '+ 1890 a 1900 <br>','Em: Barvesk',"+ Clockin' 'n' Time </br>",'Quando Bater Meia-Noite','+ Texto'
 ].join('\n');
 for(const layout of ['vertical','horizontal'])for(const sort of ['asc','desc','source'])
  for(let line=2;line<=5;line++)for(let body=2;body<=4;body++){
   const parsed=api.writerV95TimelineParse('layout: '+layout+'\nsort: '+sort+'\nline: '+line+'\nbody: '+body+'\n'+input);
   const event=parsed.events.find(e=>e.title==='Cowboy Discart');
   assert.equal(event.date,'1850');assert.equal(event.end,'1890');
   assert.equal(event.dateDetail,'Em: Vale De Ninguém');
   assert.equal(event.titleDetail,'O Ciclo Indomável');
   assert.match(event.content,/_Bala na cara!_/);
   const rows=branchRows(parsed);
   assert.equal(rows.flatMap(row=>row[1]).length,3);
   assert.ok(rows.find(row=>row[0]==='1890')[1].some(([title,lane])=>title==='Cowboy Discart'&&lane>0));
   assert.equal(rows.find(row=>row[0]==='1870')[3].length,1);
   assert.equal(parsed.events.find(e=>e.title.startsWith('Clockin')).end,'1900');
  }
 const extra=api.writerV95TimelineParse('+ 1900\nLugar\n+ Evento\nSubtítulo\n+ Texto\nend: 1910 </br>').events[0];
 assert.equal(extra.end,'1910');assert.equal(extra.dateDetail,'Lugar');assert.equal(extra.titleDetail,'Subtítulo');
});
test('Legacy branch cards render heading details without changing shared dates',()=>{
 const all=(node,name)=>node.children.flatMap(child=>[
  ...(child.classNames.has(name)?[child]:[]),...all(child,name)
 ]);
 for(const layout of ['vertical','horizontal'])for(const sort of ['asc','desc']){
  const root=renderFixture(['controls: false','layout: '+layout,'sort: '+sort,
   '+ 1850 | 1890 </br>','Em: Vale De Ninguém','+ Cowboy Discart </br>','O Ciclo Indomável','+ ',
   '+ 1870','Em: Outro lugar','+ Point','Outro subtítulo','+ '],'timeline');
  assert.ok(root.classNames.has('is-branched'));
  const rows=all(root,'writer-v95-timeline-branch-step');
  assert.deepEqual(rows.map(row=>row.attrs['data-date']),sort==='asc'?['1850','1870','1890']:['1890','1870','1850']);
  const terminal=rows.find(row=>row.attrs['data-date']==='1890');
  assert.deepEqual(all(terminal,'writer-v95-timeline-date').map(node=>node.text),['1850 → 1890','Em: Vale De Ninguém','O Ciclo Indomável']);
  const point=rows.find(row=>row.attrs['data-date']==='1870');
  assert.deepEqual(all(point,'writer-v95-timeline-date').map(node=>node.text),['Em: Outro lugar','Outro subtítulo']);
 }
});

test('Same-date events share a scrollable row and retain their terminal card',()=>{
 const all=(node,name)=>node.children.flatMap(child=>[
  ...(child.classNames.has(name)?[child]:[]),...all(child,name)
 ]);
 for(const sort of ['source','asc','desc']){
  const root=renderFixture(['controls: false','layout: vertical','sort: '+sort,
   'date: 1990','title: First','date: 2000','title: Other',
   'date: 1990','title: Second','date: 1980','end: 1990','title: Range']);
  const rows=all(root,'writer-v95-timeline-branch-step').filter(row=>row.attrs['data-date']==='1990');
  assert.equal(rows.length,1);
  const [cards]=all(rows[0],'writer-v95-timeline-date-cards');
  assert.ok(cards.classNames.has('has-multiple'));
  assert.equal(cards.attrs.tabindex,'0');
  assert.equal(all(cards,'writer-v95-timeline-event').length,3);
 }
 const root=renderFixture(['controls: false','date: 1990','title: First','date: 1990','title: Second']);
 assert.ok(root.classNames.has('is-branched'));
 assert.equal(all(root,'writer-v95-timeline-date-cards').length,1);
});
test('Pagination never splits a shared date even beyond page size',()=>{
 const events=Array.from({length:12},(_,i)=>({date:'1990',title:String(i)}));
 const pages=api.writerV95TimelineBranchPages(events,'source',10);
 assert.equal(pages.length,1);
 assert.equal(pages[0].length,12);
});
