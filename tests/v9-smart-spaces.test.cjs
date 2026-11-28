'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('src/workspace/smart-spaces.js','utf8');
const api=vm.runInNewContext(source+'\n({merge:writerV9SpacesMerge,sanitize:writerV9SpaceSanitize,tags:writerV9SpaceTags,items:writerV9SpaceItems})',
 {Modal:class{},Setting:class{},TFile:class{},TFolder:class{},ItemView:class{},writerUi:pt=>pt});
test('Spaces are disabled by default and preserve safe custom collections',()=>{
 const config={};api.merge(config);
 assert.equal(config.v9Spaces.enabled,false);
 assert.equal(config.v9Spaces.spaces.length,0);
 const draft={v9Spaces:{enabled:true,spaces:[{id:'story',name:'Story',folder:'Book',view:'board'}, {id:'story',name:'Duplicate'}]}};
 api.merge(draft);
 assert.equal(draft.v9Spaces.spaces.length,1);
 assert.equal(draft.v9Spaces.spaces[0].view,'board');
});
test('space configuration bounds properties, view and filenames',()=>{
 const space=api.sanitize({name:'Book',view:'not-valid',sort:'nope',groupBy:'sta tus!$',
  property:'status[foo]',folder:'/Book/notes/'});
 assert.equal(space.name,'Book');
 assert.equal(space.view,'cards');
 assert.equal(space.sort,'recent');
 assert.equal(space.groupBy,'status');
 assert.equal(space.property,'statusfoo');
 assert.equal(space.folder,'Book/notes');
 assert.equal(api.sanitize({name:''}),null);
});
test('tag matching supports frontmatter and inline tag cache',()=>{
 const tags=api.tags(null,{frontmatter:{tags:['#writing','novel/world']},tags:[{tag:'#flashcards'}]});
 assert.ok(tags.includes('writing'));
 assert.ok(tags.includes('novel/world'));
 assert.ok(tags.includes('flashcards'));
});
test('Spaces filter by folder/tag/properties without modifying notes',()=>{
 const files=[{path:'Book/First.md',basename:'First',stat:{mtime:8}},
  {path:'Book/Second.md',basename:'Second',stat:{mtime:20}},
  {path:'Other/Third.md',basename:'Third',stat:{mtime:10}}];
 const notes={'Book/First.md':{frontmatter:{tags:['story'],status:'draft'}},
  'Book/Second.md':{frontmatter:{tags:['story'],status:'ready'}},
  'Other/Third.md':{frontmatter:{tags:['story'],status:'draft'}}};
 const plugin={app:{vault:{getMarkdownFiles:()=>files},metadataCache:{getFileCache:f=>notes[f.path]}}};
 const space=api.sanitize({name:'Drafts',folder:'Book',tag:'story',property:'status',value:'draft',sort:'recent'});
 assert.equal(api.items(plugin,space).length,1);
 assert.equal(api.items(plugin,space)[0].path,'Book/First.md');
 assert.equal(files.length,3);
});
test('Spaces read fresh metadata only when a tag or property filter needs it',()=>{
 const files=['Book/First.md','Book/Second.md','Book/Hidden/Third.md','Bookcase/Fourth.md'].map(path=>({path}));
 const notes=new Map([
  [files[0],{tags:[{tag:'#Story/Outline'}],frontmatter:{status:false}}],
  [files[1],{frontmatter:{tags:['story'],status:null}}]
 ]);
 const reads=[];
 const plugin={app:{vault:{getMarkdownFiles:()=>files},metadataCache:{getFileCache:file=>{reads.push(file);return notes.get(file);}}}};
 const space=api.sanitize({name:'Book',folder:'Book',hiddenPaths:['Book/Hidden/']});
 assert.deepEqual(Array.from(api.items(plugin,space)),files.slice(0,2));
 const filtered={...space,tag:'STORY',property:'status',value:'FALSE'};
 assert.deepEqual(Array.from(api.items(plugin,{...filtered,mode:'folder'})),files.slice(0,2));
 assert.equal(reads.length,0);
 assert.deepEqual(Array.from(api.items(plugin,filtered)),[files[0]]);
 assert.deepEqual(reads.splice(0),files.slice(0,2));
 notes.set(files[0],{frontmatter:{tags:['storyline'],status:false}});
 notes.set(files[1],{frontmatter:{tags:['Story'],status:false}});
 assert.deepEqual(Array.from(api.items(plugin,filtered)),[files[1]]);
 assert.deepEqual(reads,files.slice(0,2));
});
test('Spaces read each path once for curated selection, pins and manual ordering',()=>{
 let pathReads=0;
 const files=[
  ['Book/N3.md','N3'],['Archive/N4.md','N4'],['Book/N12.md','N12'],['Book/Hidden/N1.md','N1'],
  ['Other/Note.md','Note'],['Book/Special/N2.md','N2'],['Archive/N1.md','N1']
 ].map(([path,basename])=>({basename,get path(){pathReads++;return path;}}));
 const plugin={app:{vault:{getMarkdownFiles:()=>files},metadataCache:{getFileCache:()=>assert.fail('Path-only Spaces do not need metadata')}}};
 const space=api.sanitize({name:'Notes',mode:'curated',sort:'manual',includePaths:['Book/Special','Archive/','Book/'],
  hiddenPaths:['Book/Hidden/'],pinnedPaths:['Book/']});
 const result=()=>Array.from(api.items(plugin,space),file=>file.basename);
 assert.deepEqual(result(),['N2','N3','N12','N1','N4']);
 assert.equal(pathReads,files.length);
 space.pinnedPaths=['Archive/'];
 assert.deepEqual(result(),['N1','N4','N2','N3','N12']);
 assert.equal(pathReads,files.length*2);
});
test('Spaces provide optional sidebar while leaving the native explorer untouched',()=>{
 const main=fs.readFileSync('main.js','utf8');
 assert.match(source,/writerV9SpaceModal/);
 assert.match(source,/registerView\(/);
 assert.match(source,/WriterV9SpacesSideView/);
 assert.doesNotMatch(source,/detachLeavesOfType\(|registerEditorExtension\(/);
 assert.match(main,/writerV9RegisterSpaces\(this\)/);
 assert.match(main,/writerV9SpacesSettings\(this.plugin,panel\)/);
 assert.match(fs.readFileSync('styles.css','utf8'),/writer-v9-spaces-results/);
});
