'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const fuzzy=read('src/workspace/home-fuzzy.js'),study=read('src/writing/writing-study.js');
const f=vm.runInNewContext(fuzzy+'\n({score:writerV83FuzzyScore,search:writerV83FuzzySearch})',{});
const sr=vm.runInNewContext(study+'\n({cards:writerV83StudyCards,due:writerV83StudyDue,schedule:writerV83StudySchedule,config:writerV83StudyConfig})',
 {ItemView:class{},console});
test('fuzzy search ranks titles, accents, headings, partial and one-letter typos',()=>{
 const files=[{basename:'Introdução',path:'Livro/Introdução.md'},
  {basename:'Capítulo Principal',path:'Livro/Capítulo Principal.md'},
  {basename:'Rascunho',path:'Notas/Rascunho.md'}];
 const cache={getFileCache:file=>({headings:file===files[2]?[{heading:'Escola de Escrita'}]:[]})};
 assert.equal(f.search(files,'introducao',cache)[0].path,files[0].path);
 assert.equal(f.search(files,'capitlo',cache)[0].path,files[1].path);
 assert.equal(f.search(files,'escola',cache)[0].path,files[2].path);
 assert.equal(f.search(files,'nonexistent',cache).length,0);
 assert.ok(f.score('Capítulo Principal','capitulo')>f.score('Capítulo Principal','ciprin'));
});
test('exact titles skip unnecessary heading lookups without changing ranking or multi-token matches',()=>{
 const exact={basename:'Café',path:'A/Café.md'};
 const tied={basename:'Cafe',path:'B/Cafe.md'};
 const heading={basename:'Arquivo',path:'C/Arquivo.md'};
 const prefix={basename:'Cafeteria',path:'D/Cafeteria.md'};
 const lookedUp=[];
 const cache={getFileCache:file=>{
  lookedUp.push(file.path);
  return {headings:file===exact?[{heading:'Receitas'}]:file===heading?[{heading:'Café'}]:[]};
 }};
 const files=[prefix,tied,heading,exact];
 assert.deepEqual(Array.from(f.search(files,'café',cache),file=>file.path),[tied.path,exact.path,heading.path,prefix.path]);
 assert.deepEqual(lookedUp,[prefix.path,heading.path]);
 assert.equal(f.search(files,'café receitas',cache)[0],exact);
 assert.equal(f.search(files,'café',cache,1)[0],tied);
});
test('study finds tagged Q&A, reversible and cloze cards without editing files',()=>{
 const file={path:'Estudos/Geografia.md',parent:{path:'Estudos'}};
 const cards=sr.cards('#flashcards\nQual a capital?::Brasília\nA:::B\nO Brasil fala ==português==.\nUma {{c1::lacuna}} aqui.',file,'flashcards');
 assert.equal(cards.length,5);
 assert.equal(cards[0].front,'Qual a capital?');
 assert.equal(cards[1].front,'A');assert.equal(cards[2].front,'B');
 assert.ok(cards.some(x=>x.front.includes('[…]')));
 assert.ok(cards.every(x=>x.deck==='Estudos'&&x.id));
 assert.equal(sr.cards('Sem tag\nQ::A',file,'flashcards').length,0);
});
test('study schedules again, hard, good and easy with future due times',()=>{
 const time=Date.UTC(2026,10,2,12);
 const failed=sr.schedule(null,0,time);
 const good=sr.schedule(null,4,time);
 const easy=sr.schedule(null,5,time);
 assert.equal(failed.due-time,600000);
 assert.equal(good.interval,1);
 assert.ok(easy.due>time);
 const due=sr.due([{id:'a',deck:'A'},{id:'b',deck:'B'}],
   {a:{due:time-1},b:{due:time+30000}},time,10,'A');
 assert.equal(due.length,1);assert.equal(due[0].id,'a');
});
test('study settings preserve previous review records and bound session sizes',()=>{
 const state={v83Study:{dailyMax:999,newMax:-1,history:{abc:{due:123}}}};
 sr.config(state);
 assert.equal(state.v83Study.dailyMax,100);
 assert.equal(state.v83Study.newMax,1);
 assert.equal(state.v83Study.history.abc.due,123);
});
test('study and fuzzy search remain isolated features without editor monkey-patching',()=>{
 assert.match(study,/WRITER_V83_STUDY_VIEW/);
 for(const source of [study,fuzzy]){
  assert.doesNotMatch(source,/registerEditorExtension\(/);
  assert.doesNotMatch(source,/detachLeavesOfType\(/);
 }
 const main=read('main.js'),styles=read('styles.css');
 for(const name of ['writerV83RegisterStudy','writerV83FuzzySearch'])assert.ok(main.includes(name),name);
 assert.doesNotMatch(main,/writerV83RegisterCalendar|writerV9Calendar/);
 assert.ok(styles.includes('writer-v83-study-choices'));
 assert.doesNotMatch(styles,/writer-v83-cal-month|writer-v9-calendar/);
});
test('current documentation preserves block syntax and documents search and study features',()=>{
 for(const [name,guide] of [
  ['README.md','docs/SUITES_AND_INTEGRATIONS.en.md'],
  ['docs/README.pt-BR.md','docs/SUITES_AND_INTEGRATIONS.pt-BR.md']
 ]){
  const content=read(name);
  for(const key of [require('../manifest.json').version,'writer-tabs','writer-avatar','writer-wiki','writer-post',
    'writer-chat']){
   assert.ok(content.toLowerCase().includes(key.toLowerCase()),name+' missing '+key);
  }
  assert.ok(content.includes(guide.split('/').pop()),name+' links the current feature guide');
  const details=read(guide);
  for(const key of ['#flashcards','fuzzy'])
   assert.ok(details.toLowerCase().includes(key.toLowerCase()),guide+' missing '+key);
 }
});
