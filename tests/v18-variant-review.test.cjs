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

test('disabled variants never edit the note through editor or panel actions',async()=>{
 const source='{{era grande|era imensa}}^0';
 const h=harness(source);
 h.variants.options.enabled=false;
 const found={from:0,to:source.length,raw:source,variants:['era grande','era imensa'],active:1};
 h.variants.atCaret=()=>({found,file:h.file});
 await h.variants.replace(found,found.variants,1,true,h.file);
 await h.variants.step(1);
 await h.variants.commit();
 await h.variants.commitAll();
 assert.equal(h.content(),source);
 assert.equal(h.notices.length,4);
 assert.ok(h.notices.every(message=>/Enable Variants|Ative Variantes/.test(message)));
});

test('AI alternatives are refused when the independent AI toggle is off',async()=>{
 const source='Uma frase.';
 const h=harness(source);
 h.variants.options.aiEnabled=false;
 let called=false;
 h.variants.plugin.generateWriting=async()=>{called=true;return 'Outra frase.';};
 h.variants.plugin.app.workspace.getActiveViewOfType=()=>({file:h.file,extension:'md',getMode:()=>'source',
  editor:{getSelection:()=>h.content(),getValue:()=>h.content(),
   posToOffset:pos=>pos.ch,getCursor:which=>({line:0,ch:which==='to'?source.length:0}),
   replaceRange:text=>h.setContent(text)}});
 await h.variants.aiAlternatives();
 assert.equal(called,false);
 assert.equal(h.content(),source);
 assert.equal(h.notices.length,1);
 assert.match(h.notices[0],/AI variants are disabled/);
});

test('AI alternatives still use the hardened parser when enabled',async()=>{
 const source='Uma frase.';
 const h=harness(source);
 h.variants.plugin.generateWriting=async()=>'--- ALTERNATIVE ---\nOutra frase.\n--- ALTERNATIVE ---\nTerceira frase.';
 h.variants.plugin.app.workspace.getActiveViewOfType=()=>({file:h.file,extension:'md',getMode:()=>'source',
  editor:{getSelection:()=>h.content(),getValue:()=>h.content(),
   posToOffset:pos=>pos.ch,getCursor:which=>({line:0,ch:which==='to'?source.length:0}),
   replaceRange:text=>h.setContent(text)}});
 await h.variants.aiAlternatives();
 assert.equal(h.content(),'{{Uma frase.|Outra frase.|Terceira frase.}}^0');
});

test('enabled variants still commit through the editor action path',async()=>{
 const source='{{era grande|era imensa}}^0';
 const h=harness(source);
 const found={from:0,to:source.length,raw:source,variants:['era grande','era imensa'],active:1};
 h.variants.atCaret=()=>({found,file:h.file});
 await h.variants.commit();
 assert.equal(h.content(),'era imensa');
});

test('variant sidebar hides edit actions while the module is disabled',async()=>{
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.className='';this.textContent='';this.classList={add(){},toggle(){}};}
  createEl(tag,opts={}){const child=new Element(tag);child.className=opts.cls||'';child.textContent=opts.text||'';this.children.push(child);return child;}
  createDiv(opts={}){return this.createEl('div',opts);}
  setText(value){this.textContent=value;}
  setAttribute(){}
  addEventListener(){}
  querySelectorAll(){return [];}
  empty(){this.children=[];}
  get isConnected(){return true;}
  get ownerDocument(){return {activeElement:null};}
  closest(){return null;}
 }
 class Setting{
  constructor(parent){this.parent=parent;Setting.last=this;}
  setName(){return this;}
  addToggle(setup){const toggle={setValue(){return this;},onChange(fn){this.change=fn;return this;}};setup(toggle);this.toggle=toggle;return this;}
  addButton(setup){const button={setButtonText(){return this;},setCta(){return this;},onClick(fn){this.click=fn;return this;}};setup(button);return this;}
 }
 const sandbox={console,module:{exports:{}},require:()=>({}),
  ItemView:class{constructor(leaf){this.app=leaf.app;this.leaf=leaf;this.contentEl=new Element('div');}registerEvent(){}},
  MarkdownView:class{},Setting,Notice:class{},writerUi:(_pt,en)=>en,
  writerMarkCompactSettings:()=>{},writerSidebarButtonIcon:()=>{},writerModuleOn:()=>true};
 const WriterToolsView=vm.runInNewContext(read('src/workspace/workspace.js')+'\nWriterToolsView',sandbox);
 const plugin={settings:{variants:{enabled:false}},saveSettings:async()=>{},writerVariants:{atCaret:()=>null}};
 const workspace={getActiveViewOfType:()=>null,getLeavesOfType:()=>[],getActiveFile:()=>null};
 const view=new WriterToolsView({app:{workspace}},plugin),panel=new Element('div');
 view.renderVariants(panel);
 const actionPanels=()=>panel.children.filter(child=>child.className==='writer-tools-v3-actions').length;
 assert.equal(actionPanels(),0);
 assert.ok(panel.children.some(child=>/Enable variants to create/.test(child.textContent)));
 await Setting.last.toggle.change(true);
 assert.equal(plugin.settings.variants.enabled,true);
 assert.ok(actionPanels()>0);
 plugin.settings.variants.aiEnabled=false;
 const aiPanel=new Element('div');
 view.renderVariants(aiPanel);
 const labels=aiPanel.children.filter(child=>child.className==='writer-tools-v3-actions')
  .flatMap(child=>child.children.map(button=>button.textContent));
 assert.ok(!labels.includes('Generate with AI'));
 assert.ok(aiPanel.children.some(child=>/AI variants are disabled/.test(child.textContent)));
});

function plain(value){return JSON.parse(JSON.stringify(value));}
