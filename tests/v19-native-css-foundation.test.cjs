'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=path=>fs.readFileSync(path,'utf8');

test('shared Basic tokens alias native Obsidian design tokens',()=>{
 const foundation=read('src/styles/core/v13-foundation.css');
 const block=foundation.match(/:where\([^)]*\)\{([\s\S]*?)\n\}/);
 assert.ok(block,'foundation token block not found');
 const tokens=block[1];
 const aliases={
  'basic-ui-accent':'--interactive-accent',
  'basic-ui-bg':'--background-primary',
  'basic-ui-surface':'--background-secondary',
  'basic-ui-hover':'--background-modifier-hover',
  'basic-ui-border':'--background-modifier-border',
  'basic-ui-text':'--text-normal',
  'basic-ui-muted':'--text-muted',
  'basic-ui-radius':'--radius-m',
  'basic-ui-radius-small':'--radius-s',
  'basic-ui-space-1':'--size-4-1',
  'basic-ui-space-2':'--size-4-2',
  'basic-ui-space-3':'--size-4-3',
  'basic-ui-space-4':'--size-4-4',
  'basic-ui-control-height':'--size-4-8',
  'basic-ui-focus':'--interactive-accent'
 };
 for(const [name,native] of Object.entries(aliases)){
  const line=tokens.split('\n').find(item=>item.includes('--'+name+':'));
  assert.ok(line,'missing shared token --'+name);
  assert.match(line,new RegExp('var\\('+native+'[,)]'),'--'+name+' must follow '+native+': '+line);
 }
});

test('standard controls share the native-derived control height',()=>{
 const compact=file=>read(file).replace(/\s+/g,' ');
 const samples=[
  ['src/styles/blocks/v8-interactive-media.css','.writer-v8-inline-actions button{min-height:var(--basic-ui-control-height)'],
  ['src/styles/features/v11-longform-studio.css','.writer-v11-studio-actions button,.writer-v11-chapter-actions button{min-height:var(--basic-ui-control-height)'],
  ['src/styles/features/v8-study.css','.writer-v83-study-head button,.writer-v83-study-decks select{min-height:var(--basic-ui-control-height)'],
  ['src/styles/features/v13-7-settings.css','.writer-v18-whats-new-item>button{flex:0 0 auto;min-height:var(--basic-ui-control-height)'],
  ['src/styles/features/v9-final.css','.writer-v9-space-controls select,.writer-v9-space-controls button{flex:0 1 auto;min-height:var(--basic-ui-control-height)']
 ];
 for(const [file,fragment] of samples){
  assert.ok(compact(file).includes(fragment),file+' must use the shared control height: '+fragment);
 }
 // Only square icon buttons and mobile touch targets keep their own explicit sizes.
 const path=require('node:path');
 const {collectRules}=require('../scripts/css-v13-audit.js');
 function walk(dir){
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
 }
 for(const file of walk('src/styles').filter(item=>item.endsWith('.css'))){
  for(const rule of collectRules(read(file))){
   const fixed=rule.body.match(/(?:^|[\s;])min-height:(34|36)px/);
   if(!fixed||!/\b(button|select|input|textarea)\b/.test(rule.selector))continue;
   if(/is-mobile|max-width/.test(rule.selector+' '+rule.context))continue;
   const square=new RegExp('(?:^|[\\s;])(?:width|height|min-width):'+fixed[1]+'px').test(rule.body);
   assert.ok(square,file+':'+rule.line+' standard control still uses a fixed '+fixed[1]+'px height');
  }
 }
 assert.match(read('src/styles/features/v9-final.css'),/body\.is-mobile \.writer-v9-format-action\{min-height:40px/);
});

test('no dead duplicate aliases or visual escalation in the shipped stylesheet',()=>{
 const design=read('src/styles/core/v9-design-system.css');
 for(const name of ['--writer-v9-radius','--writer-v9-outline','--writer-v9-border','--writer-v9-surface','--writer-v9-foreground']){
  assert.doesNotMatch(design,new RegExp(name+'\\s*:'),'obsolete alias defined: '+name);
 }
 const css=read('styles.css');
 assert.doesNotMatch(css,/!important\b/);
 assert.doesNotMatch(css,/\bzoom\s*:/);
});
