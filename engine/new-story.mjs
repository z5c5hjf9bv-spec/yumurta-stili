// Generate a safe starter from the independently tested camera-standard example.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),name=process.argv[2]??'';
if(!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(name))throw Error('Usage: node engine/new-story.mjs <lowercase-story-id>');
const root=path.resolve(here,'../stories'),target=path.join(root,name),template=path.join(root,'camera-standard-354');
if(fs.existsSync(target))throw Error('Story already exists: '+name);
const source=fs.readFileSync(path.join(template,'story.js'),'utf8');
if(!source.includes("NAME='camera-standard-354'"))throw Error('Camera template missing expected identifier');
fs.mkdirSync(target);fs.mkdirSync(path.join(target,'voice'));
fs.writeFileSync(path.join(target,'story.js'),source.replace("NAME='camera-standard-354'","NAME='"+name+"'"));
fs.writeFileSync(path.join(target,'voice','words.json'),'{"words":[]}\n');
fs.writeFileSync(path.join(target,'voice','env.json'),'[]\n');
fs.writeFileSync(path.join(target,'SCRIPT.md'),'# '+name+'\n\nReplace starter scene and script; keep registerCamera354 and engine-owned camera. No sound until approved.\n');
console.log('Created '+target+' with mandatory continuous camera. Edit scene and targets; do not write camera poses in frame().');
