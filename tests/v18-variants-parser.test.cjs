'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=fs.readFileSync('src/writing/variants.js','utf8');
const api=vm.runInNewContext(source+'\n({writerParseAIAlternatives})');
const parse=(response,original='',limit=5)=>Array.from(api.writerParseAIAlternatives(response,original,limit));

test('explicit separators preserve multiline paragraphs and Markdown',()=>{
 const response=[
  'Here are two alternatives:',
  '--- ALTERNATIVE ---',
  '**Abertura:** A noite caiu sobre a cidade.',
  '',
  'O silêncio tomou as ruas.',
  '--- ALTERNATIVE ---',
  '> A cidade mergulhou na escuridão.',
  '',
  'As ruas ficaram em silêncio.'
 ].join('\n');
 assert.deepEqual(parse(response),[
  '**Abertura:** A noite caiu sobre a cidade.\n\nO silêncio tomou as ruas.',
  '> A cidade mergulhou na escuridão.\n\nAs ruas ficaram em silêncio.'
 ]);
});

test('numbered and bulleted alternatives keep continuation paragraphs together',()=>{
 const numbered='1. Primeira frase.\n\nContinuação em outro parágrafo.\n2. Segunda alternativa.\nLinha de continuação.';
 assert.deepEqual(parse(numbered),[
  'Primeira frase.\n\nContinuação em outro parágrafo.',
  'Segunda alternativa.\nLinha de continuação.'
 ]);
 const bullets='- **Primeira:** texto.\n  continuação.\n- Segunda alternativa.';
 assert.deepEqual(parse(bullets),['**Primeira:** texto.\n  continuação.','Segunda alternativa.']);
});

test('named alternative headings may put the text on the next line',()=>{
 const response='Introdução ignorada.\n### Alternative 1\nPrimeira versão.\n\nParágrafo dois.\n### Alternativa 2:\nSegunda versão.';
 assert.deepEqual(parse(response),['Primeira versão.\n\nParágrafo dois.','Segunda versão.']);
});

test('explicit alternatives preserve Markdown lists, including nested list items',()=>{
 const response=[
  '--- ALTERNATIVE ---',
  'A primeira versão apresenta uma lista:',
  '- item principal',
  '  - item aninhado',
  '- segundo item principal',
  '',
  'O texto continua depois da lista.',
  '--- ALTERNATIVE ---',
  'A segunda versão.'
 ].join('\n');
 assert.deepEqual(parse(response),[
  'A primeira versão apresenta uma lista:\n- item principal\n  - item aninhado\n- segundo item principal\n\nO texto continua depois da lista.',
  'A segunda versão.'
 ]);
});

test('legacy one-line-per-alternative provider output remains supported',()=>{
 assert.deepEqual(parse('Uma versão.\nOutra versão.\nTerceira versão.'),[
  'Uma versão.','Outra versão.','Terceira versão.'
 ]);
});

test('unmarked multiline prose is kept intact instead of being fragmented',()=>{
 const response='Primeiro parágrafo com uma ideia completa.\n\nSegundo parágrafo que continua a mesma alternativa.';
 assert.deepEqual(parse(response),[response]);
});

test('original text and normalized duplicate alternatives are rejected',()=>{
 assert.deepEqual(parse('--- ALTERNATIVE ---\nTexto original.\n--- ALTERNATIVE ---\nNova versão.\n--- ALTERNATIVE ---\nNova   versão.','Texto original.'),['Nova versão.']);
});

test('outer Markdown fences are removed while inner Markdown remains',()=>{
 const fence=String.fromCharCode(96).repeat(3);
 const response=fence+'text\n--- ALTERNATIVE ---\n**Versão em destaque.**\n--- ALTERNATIVE ---\n_Outra versão._\n'+fence;
 assert.deepEqual(parse(response),['**Versão em destaque.**','_Outra versão._']);
});

test('malformed fences and nested variant control syntax are rejected',()=>{
 const fence=String.fromCharCode(96).repeat(3);
 assert.deepEqual(parse('--- ALTERNATIVE ---\n'+fence+'js\ncódigo sem fechamento'),[]);
 assert.deepEqual(parse('--- ALTERNATIVE ---\n{{texto|alternativa}}^0'),[]);
});

test('matching fence markers and lengths are required while valid fenced Markdown survives',()=>{
 const fence=String.fromCharCode(96);
 const malformed='--- ALTERNATIVE ---\n'+fence.repeat(4)+'js\nconst value = 1;\n'+fence.repeat(3)+'\n~~~\n'+fence.repeat(3);
 assert.deepEqual(parse(malformed),[]);
 const valid='--- ALTERNATIVE ---\n'+fence.repeat(4)+'js\nconst value = 1;\n'+fence.repeat(3)+'\n'+fence.repeat(4);
 assert.deepEqual(parse(valid),[fence.repeat(4)+'js\nconst value = 1;\n'+fence.repeat(3)+'\n'+fence.repeat(4)]);
});

test('soft-wrapped unmarked prose stays together',()=>{
 const response='A primeira linha continua\nna linha seguinte, sem encerrar a frase.';
 assert.deepEqual(parse(response),[response]);
});

test('parser enforces the five-alternative and candidate-size limits',()=>{
 const many=Array.from({length:8},(_,i)=>'--- ALTERNATIVE ---\nVersão '+i).join('\n');
 assert.equal(parse(many).length,5);
 assert.deepEqual(parse('--- ALTERNATIVE ---\n'+('x'.repeat(16001))),[]);
 assert.deepEqual(parse('x'.repeat(60001)),[]);
});
