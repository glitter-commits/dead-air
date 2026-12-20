import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),dist=resolve(root,'dist');
await mkdir(dist,{recursive:true});
const modules=[];
for(const name of ['model','assets','renderer','main']){const js=await readFile(resolve(root,`src/${name}.js`),'utf8');new Function(js.replace(/^import .*?;\s*$/gm,'').replace(/^export /gm,''));await writeFile(resolve(dist,`${name}.js`),js);modules.push(js.replace(/^import .*?;\s*$/gm,'').replace(/^export /gm,''));}
const html=await readFile(resolve(root,'index.html'),'utf8'),css=await readFile(resolve(root,'src/style.css'),'utf8');
await copyFile(resolve(root,'src/style.css'),resolve(dist,'style.css'));await writeFile(resolve(dist,'index.html'),html);
const script=modules.join('\n');new Function(script);
const standalone=html.replace('<link rel="stylesheet" href="./style.css">',()=>`<style>${css}</style>`).replace('<script type="module" src="./main.js"></script>',()=>`<script type="module">${script}</script>`);
if(standalone.includes('href="./')||standalone.includes('src="./')||standalone.includes('@import'))throw Error('External file remains in standalone HTML');
await writeFile(resolve(root,'Dead_Air.html'),standalone);
console.log('Built Dead_Air.html and dist/. No installation, external assets, or network requests.');
