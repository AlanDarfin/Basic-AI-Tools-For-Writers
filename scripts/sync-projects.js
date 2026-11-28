#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const begin="const PROJECT_VIEW='basic-ai-projects';";
const end="const {StateField,StateEffect}=require('@codemirror/state');";
function inlineProjects(source){
 const start=source.indexOf(begin),stop=source.lastIndexOf('module.exports=');
 if(start<0||stop<start)throw Error('Project manager exports not found in projects.js');
 return source.slice(start,stop);
}
if(require.main===module){
 const source=fs.readFileSync(path.join(root,'projects.js'),'utf8');
 const mainFile=path.join(root,'main.js');
 const main=fs.readFileSync(mainFile,'utf8');
 const first=main.indexOf(begin),last=main.indexOf(end,first);
 if(first<0||last<0)throw Error('Project manager markers not found in main.js');
 const expected=main.slice(0,first)+inlineProjects(source)+main.slice(last);
 if(process.argv.includes('--check')){
  if(main!==expected){console.error('main.js project code is out of sync: run npm run build');process.exitCode=1;}
  else console.log('Project source and main.js are in sync');
 }else{
  fs.writeFileSync(mainFile,expected);
  console.log('Updated inlined projects.js in main.js');
 }
}
module.exports={inlineProjects};
