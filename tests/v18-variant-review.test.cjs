'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=path=>fs.readFileSync(path,'utf8');

function harness(initial){
 const notices=[];
 let text=initial;
 const Modal=class{},MarkdownView=class{};
 const sandbox={console,module:{exports:{}},
  require:()=>({Notice:class{constructor(message){notices.push(message);}},Modal,
   ItemView:class{},Setting:class{},MarkdownView:class{},TFile:class{},TFolder:class{}}),
  MarkdownView,Modal,Setting:class{},
  setTimeout,clearTimeout};
 const code=['projects.js','src/core/core.js','src/writing/variants.js'].map(read).join('\n');
 const api=vm.runInNewContext(code+'\n({writerParseVariants,WriterVariants})',sandbox);
 const file={path:'Scene.md',extension:'md',name:'Scene.md'};
 const plugin={settings:{variants:{enabled:true},snapshots:{enabled:false}},
  app:{workspace:{activeLeaf:null,getLeavesOfType:()=>[],getActiveViewOfType:()=>null},
   vault:{read:async()=>text,process:async(_file,update)=>{text=update(text);}}}};
 return {api,notices,file,variants:new api.WriterVariants(plugin),
  content:()=>text,setContent:value=>{text=value;}};
}
const matchAt=(source,word)=>({offset:source.indexOf(word),length:word.length});

test('a review variant preserves the original at UTF-16 offsets after an emoji',async()=>{
 const source='🍂 A catedral era grande.';
 const h=harness(source);
 await h.variants.addFromReview(h.file,source,matchAt(source,'era grande'),'era imensa');
 assert.equal(h.content(),'🍂 A catedral {{era grande|era imensa}}^0.');
 const [found]=h.api.writerParseVariants(h.content());
 assert.deepEqual(plain(found.variants),['era grande','era imensa']);
 assert.equal(found.active,0);
 assert.equal(h.notices.length,1);
});

test('a stale review match never rewrites the note',async()=>{
 const source='Antes: era grande.';
 const h=harness('Depois: era pequena.');
 await h.variants.addFromReview(h.file,source,matchAt(source,'era grande'),'era imensa');
 assert.equal(h.content(),'Depois: era pequena.');
 assert.equal(h.notices.length,1);
});

test('control delimiters in a suggestion are rejected without writing',async()=>{
 const source='A cidade era grande.';
 const h=harness(source);
 await h.variants.addFromReview(h.file,source,matchAt(source,'era grande'),'era | nova } opção');
 assert.equal(h.content(),source);
 assert.equal(h.notices.length,1);
});

test('escaped delimiters survive encoding and decoding of the accepted alternative',async()=>{
 const source='A cidade era grande.';
 const h=harness(source);
 const replacement='era \\ imensa';
 await h.variants.addFromReview(h.file,source,matchAt(source,'era grande'),replacement);
 const [found]=h.api.writerParseVariants(h.content());
 assert.deepEqual(plain(found.variants),['era grande',replacement]);
});

test('multiline Markdown originals and alternatives remain intact in review variants',async()=>{
 const original='A noite caiu.\nE o silêncio tomou as ruas.';
 const source='## Cena\n\n'+original+'\nFim.';
 const h=harness(source);
 const replacement='**A noite** caiu.\nE o silêncio ficou.';
 await h.variants.addFromReview(h.file,source,matchAt(source,original),replacement);
 const [found]=h.api.writerParseVariants(h.content());
 assert.deepEqual(plain(found.variants),[original,replacement]);
 assert.equal(h.content(),'## Cena\n\n{{'+original+'|'+replacement+'}}^0\nFim.');
});

function plain(value){return JSON.parse(JSON.stringify(value));}
