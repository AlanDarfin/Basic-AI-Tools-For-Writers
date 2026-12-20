'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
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
 for(const source of [manifest,modules,suffix,slash,finish,blockStyles,main,styles]){
  assert.doesNotMatch(source,/mediaGallery|media-gallery|writer-media-gallery|writer-v8-media-/);
 }
 assert.doesNotMatch(main,/writerV8RegisterMediaGallery|writerV8RenderMediaGallery/);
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
