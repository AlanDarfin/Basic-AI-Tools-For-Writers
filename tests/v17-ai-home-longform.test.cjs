'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

test('homepage refresh clears cached widgets and is exposed as a command',()=>{
 const source=fs.readFileSync('src/workspace/writing-home.js','utf8');
 const start=source.indexOf('function writerV8HomeRefresh');
 const end=source.indexOf('async function writerV8HomeOpenIn',start);
 const ctx=vm.createContext({console,WRITER_V8_HOME_VIEW:'writer-home'});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV8HomeRefresh})',ctx);
 let renders=0,headers=0;
 const view={homeQuote:['old'],homeGalleryImage:{path:'a.png'},render:()=>renders++};
 const leaf={view,updateHeader:()=>headers++};
 const refreshed=api.writerV8HomeRefresh({getLeavesOfType:()=>[leaf]});
 assert.equal(refreshed,1);
 assert.equal(view.homeQuote,null);
 assert.equal(view.homeGalleryImage,null);
 assert.equal(renders,1);
 assert.equal(headers,1);
 assert.match(source,/id:'home-refresh'/);
 assert.match(source,/id:'home-toggle-pin'/);
});

test('command pickers move with Tab and Shift+Tab like Longform suggest modals',()=>{
 const source=fs.readFileSync('src/workspace/toolbox.js','utf8');
 const start=source.indexOf('function writerV1044PickerStep');
 const end=source.indexOf('function writerV1044FormatCommandFilter',start);
 const ctx=vm.createContext({console,Number,Math});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV1044PickerStep})',ctx);
 assert.equal(api.writerV1044PickerStep('Tab',false,2,5),3);
 assert.equal(api.writerV1044PickerStep('Tab',true,2,5),1);
 assert.equal(api.writerV1044PickerStep('Tab',true,0,5),4);
 assert.equal(api.writerV1044PickerStep('Home',false,3,5),0);
 assert.equal(api.writerV1044PickerStep('End',false,1,5),4);
 assert.match(source,/includes\(key\)/);
});

test('homepage finds the active writing session without touching other plugin data',()=>{
 const source=fs.readFileSync('src/workspace/writing-home.js','utf8');
 const start=source.indexOf('function writerV8HomeActiveSession');
 const end=source.indexOf('function writerV8HomeQuoteChoices',start);
 const ctx=vm.createContext({console,Date,String,Number,Object,Array,Math});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV8HomeActiveSession})',ctx);
 const today='Wed Dec 16 2026';
 const settings={projectsData:{
  'Book/Index.md':{drafts:{},goal:1200,session:{active:false,day:today}},
  'Other/Index.md':{drafts:{},goal:400,session:{active:true,day:today,words:120}}
 }};
 const found=api.writerV8HomeActiveSession(settings,today);
 assert.equal(found.projectPath,'Other/Index.md');
 assert.equal(found.status,'active');
 assert.equal(found.session.words,120);
 settings.projectsData['Other/Index.md'].session.pausedAt=1;
 assert.equal(api.writerV8HomeActiveSession(settings,today).status,'paused');
 assert.equal(api.writerV8HomeActiveSession({projectsData:{}},today),null);
 assert.match(source,/sessions:p=>this\.renderSessions\(p\)/);
});

test('grammar errors are suppressed per file for a bounded cooldown',()=>{
 const source=fs.readFileSync('src/writing/auto-grammar.js','utf8');
 const start=source.indexOf('const WRITER_GRAMMAR_ERROR_COOLDOWN');
 const end=source.indexOf('function writerAutoGrammarSettings',start);
 const ctx=vm.createContext({console,Date,String,Number,Math});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV101GrammarErrorNotice,writerV101GrammarErrorReset})',ctx);
 const state={path:'',until:0};
 assert.equal(api.writerV101GrammarErrorNotice(state,'Book/A.md',1000),true);
 assert.equal(api.writerV101GrammarErrorNotice(state,'Book/A.md',1000+599999),false);
 assert.equal(api.writerV101GrammarErrorNotice(state,'Book/B.md',1000+600000),true);
 api.writerV101GrammarErrorReset(state);
 assert.equal(api.writerV101GrammarErrorNotice(state,'Book/A.md',1000+600000),true);
});

test('manual grammar review scopes a selected passage by exact source offsets',()=>{
 const source=fs.readFileSync('src/writing/auto-grammar.js','utf8');
 const start=source.indexOf('function writerV101GrammarSelectionWindow');
 const end=source.indexOf('function writerAutoGrammarSettings',start);
 const ctx=vm.createContext({console,String,Number,Math});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV101GrammarSelectionWindow})',ctx);
 const editor={getSelection:()=> 'selected prose',getCursor:()=>({line:0,ch:5}),posToOffset:()=>5};
 const window=api.writerV101GrammarSelectionWindow('Some selected prose here',editor,16000);
 assert.equal(window.text,'selected prose');
 assert.equal(window.from,5);
 assert.equal(window.scoped,true);
 assert.equal(api.writerV101GrammarSelectionWindow('short',{getSelection:()=>'',getCursor:()=>({}),posToOffset:()=>0},16000),null);
 const suffix=fs.readFileSync('scripts/templates/legacy-runtime-suffix.js.in','utf8');
 assert.match(suffix,/writerV101GrammarSelectionWindow\(grammarText,editor,16000\)/);
 assert.match(suffix,/window\.scoped\?msg\(' \(seleção\)',' \(selection\)'\)/);
});

test('toolbar hides custom buttons whose commands are not registered',()=>{
 const source=fs.readFileSync('src/editor/context-toolbar.js','utf8');
 const start=source.indexOf('function writerV1048ToolbarCommandAvailable');
 const end=source.indexOf('function writerV1048ToolbarProfile',start);
 const ctx=vm.createContext({console,String,Array});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV1048ToolbarCommandAvailable})',ctx);
 const available=api.writerV1048ToolbarCommandAvailable;
 const plugin={app:{commands:{commands:{'app:exists':{id:'app:exists'}},listCommands:()=>[{id:'app:listed'}]}}};
 assert.equal(available(plugin,{type:'format'}),true);
 assert.equal(available(plugin,{type:'command',command:'app:exists'}),true);
 assert.equal(available(plugin,{type:'command',command:'app:listed'}),true);
 assert.equal(available(plugin,{type:'command',command:'app:missing'}),false);
 assert.equal(available(plugin,{type:'command',command:'bad command'}),false);
 assert.match(source,/writerV1048ToolbarCommandAvailable\(plugin,item\)/);
});

test('chat send shortcut keeps Enter default and supports Ctrl/Cmd+Enter',()=>{
 const prefix=fs.readFileSync('scripts/templates/legacy-runtime-prefix.js.in','utf8');
 const start=prefix.indexOf('function writerV13ChatShortcutMatch');
 const end=prefix.indexOf("const VIEW =",start);
 const ctx=vm.createContext({console,Boolean});
 const api=vm.runInContext(prefix.slice(start,end)+'\n({writerV13ChatShortcutMatch})',ctx);
 const match=api.writerV13ChatShortcutMatch;
 assert.equal(match('enter',{key:'Enter'}),true);
 assert.equal(match('enter',{key:'Enter',shiftKey:true}),false);
 assert.equal(match('enter',{key:'Enter',ctrlKey:true}),false);
 assert.equal(match('modenter',{key:'Enter',ctrlKey:true}),true);
 assert.equal(match('modenter',{key:'Enter'}),false);
 const suffix=fs.readFileSync('scripts/templates/legacy-runtime-suffix.js.in','utf8');
 assert.match(suffix,/writerV13ChatShortcutMatch\(this\.plugin\.settings\.chatSendShortcut,e\)/);
 assert.match(suffix,/addOption\('modenter'/);
});

test('AI activity log is bounded and stores no prompt content',()=>{
 const source=fs.readFileSync('src/writing/core-workflows.js','utf8');
 const start=source.indexOf('function writerV13AILogPush');
 const end=source.indexOf('function writerV13CaptureAISettings',start);
 const ctx=vm.createContext({console,Date,String,Number,Array,Math,Object});
 const api=vm.runInContext(source.slice(start,end)+'\n({writerV13AILogPush})',ctx);
 const log=[];
 for(let i=0;i<55;i++)api.writerV13AILogPush(log,{at:'2026-01-01T00:00:00Z',mode:'writing',provider:'openai',status:'ok',chars:i,text:'secret'});
 assert.equal(log.length,50);
 assert.equal('text' in log[0],false);
 assert.equal(log.at(-1).chars,54);
 const template=fs.readFileSync('scripts/templates/legacy-runtime-suffix.js.in','utf8');
 assert.match(template,/logAI\('start'\)/);
 assert.match(template,/logAI\('ok'\)/);
 assert.match(template,/logAI\('error'\)/);
 assert.match(template,/'show-ai-activity'/);
});
