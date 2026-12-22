'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('src/projects/longform-studio.js','utf8');
const start=source.indexOf('async function writerV11SearchableFile');
const end=source.indexOf('\\nfunction writerV11OpenSearch',start);
const helper=source.slice(start,end);
const context=vm.createContext({String,Number,Object,Map,Promise});
const api=vm.runInNewContext(helper+'\\n({writerV11SearchableFile})',context);

test('Longform search reuses searchable text until the file revision changes',async()=>{
 let reads=0,body='first chapter body';
 const file={path:'Book/Chapter.md',stat:{mtime:1,size:18}};
 const plugin={app:{
  vault:{cachedRead:async()=>{reads++;return body;}},
  metadataCache:{getFileCache:()=>({frontmatter:{author:'Ana',status:'draft'}})}
 }};
 const cache=new Map();
 const first=await api.writerV11SearchableFile(plugin,file,cache,10);
 const again=await api.writerV11SearchableFile(plugin,file,cache,10);
 assert.equal(reads,1);
 assert.strictEqual(again,first);
 assert.match(first,/Book\\/Chapter\\.md\\n/);
 assert.match(first,/author: Ana/);
 body='revised chapter body';file.stat={mtime:2,size:20};
 const revised=await api.writerV11SearchableFile(plugin,file,cache,10);
 assert.equal(reads,2);
 assert.match(revised,/revised chapter body/);
 assert.doesNotMatch(revised,/first chapter body/);
});

test('Longform search cache stays bounded across scopes',async()=>{
 const cache=new Map(),reads=[];
 const plugin={app:{
  vault:{cachedRead:async file=>{reads.push(file.path);return file.path;}},
  metadataCache:{getFileCache:()=>({frontmatter:{}})}
 }};
 for(const path of ['A.md','B.md','C.md']){
  await api.writerV11SearchableFile(plugin,{path,stat:{mtime:1,size:1}},cache,2);
 }
 assert.equal(cache.size,2);
 assert.deepEqual(reads,['A.md','B.md','C.md']);
});
