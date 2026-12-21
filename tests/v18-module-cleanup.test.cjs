'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=path=>fs.readFileSync(path,'utf8');

test('retired Media Gallery is removed from source, runtime, settings and styles',()=>{
 assert.equal(fs.existsSync('src/blocks/media-gallery.js'),false);
 const manifest=read('scripts/js-manifest.js');
 const modules=read('src/settings/modules.js');
 const suffix=read('scripts/templates/legacy-runtime-suffix.js.in');
 const slash=read('src/editor/flow-slash.js');
 const finish=read('src/blocks/finish-blocks.js');
 const blockStyles=read('src/styles/blocks/v8-interactive-media.css');
 const main=read('main.js');
 const styles=read('styles.css');
 for(const source of [manifest,suffix,slash,finish,blockStyles,main,styles]){
  assert.doesNotMatch(source,/media-gallery|writer-media-gallery|writer-v8-media-gallery/);
 }
 assert.doesNotMatch(modules,/^\s*\['mediaGallery'/m);
 assert.match(modules,/delete settings\.visibleModules\.mediaGallery;/);
 assert.doesNotMatch(main,/writerV8RegisterMediaGallery|writerV8RenderMediaGallery/);
 const migration=vm.runInNewContext(modules+'\n({writerMergeModules})');
 const settings={visibleModules:{mediaGallery:false,translation:true}};
 migration.writerMergeModules(settings);
 assert.equal(Object.hasOwn(settings.visibleModules,'mediaGallery'),false);
});

test('writing core stays registered: variants, snapshots, typing, formatting and corrections',()=>{
 const {sourceIds,resolveSourcePath}=require('../scripts/js-manifest.js');
 const modules=read('src/settings/modules.js');
 const main=read('main.js');
 for(const id of ['src/v3/variants.js','src/v3/snapshots.js','src/v4/auto-grammar.js',
  'src/v5/smart-typography.js','src/v6/linter.js','src/v8/format-blocks.js']){
  assert.ok(sourceIds.includes(id),id+' missing from bundle');
  assert.ok(fs.existsSync(resolveSourcePath(id)),id+' missing source');
 }
 for(const id of ['variants','snapshots','linter','review','formatToolbar','smartTypography']){
  assert.match(modules,new RegExp("\\['"+id+"'"),'writing module hidden: '+id);
 }
 for(const token of ['writerVariants','writerTypoAtInput','writerV8RegisterBlocks','writerV8TopLevelMarkdown']){
  assert.ok(main.includes(token),token+' missing from runtime');
 }
});

test('translation, Social Post Cards and Fictional Chats remain registered',()=>{
 const modules=read('src/settings/modules.js');
 const main=read('main.js');
 const translation=read('src/integrations/translation-services.js');
 const social=read('src/blocks/social-post.js');
 const chats=read('src/blocks/finish-blocks.js');
 for(const id of ["translation","socialBlocks","fictionalChats"])assert.match(modules,new RegExp("\\['"+id+"'"));
 assert.match(translation,/WRITER_TRANSLATION_SERVICES/);
 assert.match(social,/writerV8RegisterSocial/);
 assert.match(chats,/writerV8RegisterFinishBlocks/);
 assert.match(main,/writerV8RegisterSocial\(this\)/);
 assert.match(main,/writerV8RegisterFinishBlocks\(this\)/);
});
