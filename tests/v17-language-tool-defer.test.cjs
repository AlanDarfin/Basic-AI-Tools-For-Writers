'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const grammar=fs.readFileSync('src/integrations/grammar-companion.js','utf8');
const suffix=fs.readFileSync('scripts/templates/legacy-runtime-suffix.js.in','utf8');
const bundle=fs.readFileSync('main.js','utf8');

test('LanguageTool adapter no longer depends on generic third-party companions',()=>{
 assert.match(grammar,/const WRITER_LANGUAGE_TOOL_ADAPTER=/);
 assert.match(grammar,/function writerLanguageToolEnabled\(plugin\)\{\s*return writerModuleOn\(plugin,'review'\)&&!!writerLanguageToolInstalled\(plugin\);/);
 assert.doesNotMatch(grammar,/WRITER_COMPANION|writerCompanion|companionCompatibility|reviewExternalTool/);
 for(const path of [
  'src/integrations/companion-toolkit.js','src/integrations/companion-notes.js',
  'src/integrations/companion-layout.js','src/integrations/companion-bridge.js'
 ])assert.equal(fs.existsSync(path),false,path);
});

test('LanguageTool starts in the deferred workspace phase and remains unload guarded',()=>{
 const start=suffix.indexOf('const registerWorkspaceFeatures=()=>{');
 const end=suffix.indexOf("startupMark('workspace-registrations');",start);
 assert.ok(start>=0&&end>start);
 const phase=suffix.slice(start,end);
 assert.match(phase,/\['language-tool',\(\)=>\{if\(typeof writerLanguageToolRegister==='function'\)writerLanguageToolRegister\(this\);\}\]/);
 assert.match(phase,/if\(this\._writerStartupCancelled\)return/);
 assert.ok(phase.indexOf("['language-tool'")<phase.indexOf("['home'"));
 assert.match(suffix,/workspace\.onLayoutReady\(registerWorkspaceFeatures\)/);
});

test('generated bundle mirrors the direct LanguageTool registration contract',()=>{
 const start=bundle.indexOf('const registerWorkspaceFeatures=()=>{');
 const end=bundle.indexOf("startupMark('workspace-registrations');",start);
 assert.ok(start>=0&&end>start);
 const phase=bundle.slice(start,end);
 assert.match(phase,/\['language-tool',\(\)=>\{if\(typeof writerLanguageToolRegister==='function'\)writerLanguageToolRegister\(this\);\}\]/);
 assert.doesNotMatch(phase,/companion-bridge|writerCompanionRegister/);
});
