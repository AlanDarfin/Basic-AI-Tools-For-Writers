'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/blocks/timeline-blocks.js','utf8');
const api=vm.runInNewContext(source+'\n({writerV95TimelineParse,writerV95TimelineSortKey})',{console});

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
 assert.equal(events[0].date,'1700 a 1800');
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
test('Timeline render uses text nodes and removes empty bottom area for heading-only events',()=>{
 const rendered=vm.runInNewContext(source+'\n({writerV95TimelineRender})',{
  console,writerUi:pt=>pt,writerV8ImagePath:()=>'',TFile:class TFile{}
 });
 function create(cls='',attrs={}){
  const node={children:[],cssClass:cls,attrs,style:{setProperty(){}},classNames:new Set(cls.split(/\s+/).filter(Boolean))};
  node.empty=()=>{node.children.length=0;};
  node.classList={
   add(...names){for(const name of names)node.classNames.add(name);},
   contains:name=>node.classNames.has(name)
  };
  node.createDiv=options=>{const child=create(options?.cls||'',options?.attr);node.children.push(child);return child;};
  node.createEl=(tag,options={})=>{
   const child=create(options.cls||'');child.tag=tag;child.text=options.text||'';
   node.children.push(child);return child;
  };
  node.createSpan=options=>node.createEl('span',options);
  return node;
 }
 const mount=create();
 rendered.writerV95TimelineRender({app:{vault:{}}},[
  'controls: false','layout: horizontal','date: 1700 a 1800',"title: Seekin' My Secrets </br>",
  'image: [[Missing.png]]','link: [[Missing note]]'
 ].join('\n'),mount,{},'timeline-labeled');
 const root=mount.children[0];
 const list=root.children.find(node=>node.cssClass==='writer-v95-timeline-items');
 assert.equal(list.attrs.tabindex,'0');
 const body=list.children[0].children.find(node=>node.cssClass==='writer-v95-timeline-event-body');
 assert.ok(body.classNames.has('is-heading-only'));
 const title=body.children[0].children.find(node=>node.cssClass==='writer-v95-timeline-title');
 assert.equal(title.text,"Seekin' My Secrets");
});

test('Narrative ranges sort by start year, unknown eras keep their slots',()=>{
 const events=api.writerV95TimelineParse('sort: asc\n+ 1850 a 1890\n+ Cowboy\n+ Body\n+ Before time\n+ Myth\n+ Body\n+ 1700 a 1800\n+ Secrets\n+ Body').events;
 assert.deepEqual(Array.from(events,e=>e.title),['Secrets','Myth','Cowboy']);
 assert.equal(api.writerV95TimelineSortKey('2026'),api.writerV95TimelineSortKey('2026-01-01'));
 assert.equal(api.writerV95TimelineSortKey('2026-06'),api.writerV95TimelineSortKey('2026-06-01'));
 assert.equal(api.writerV95TimelineSortKey('2026-02-29'),null);
 assert.equal(api.writerV95TimelineSortKey('2024-02-29')+1,api.writerV95TimelineSortKey('2024-03-01'));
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
