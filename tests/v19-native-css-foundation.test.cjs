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

test('no dead duplicate aliases or visual escalation in the shipped stylesheet',()=>{
 const design=read('src/styles/core/v9-design-system.css');
 for(const name of ['--writer-v9-radius','--writer-v9-outline','--writer-v9-border','--writer-v9-surface','--writer-v9-foreground']){
  assert.doesNotMatch(design,new RegExp(name+'\\s*:'),'obsolete alias defined: '+name);
 }
 const css=read('styles.css');
 assert.doesNotMatch(css,/!important\b/);
 assert.doesNotMatch(css,/\bzoom\s*:/);
});
