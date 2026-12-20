// Production build. Bundles three.js locally (no CDN), copies the optimised GLBs and the untouched
// v0.2 game, and also writes a single-file Dead_Air_v0.3.html that runs from disk with no server.
import {build} from 'esbuild';
import {readFile,writeFile,mkdir,copyFile,rm,cp,readdir,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..'),dist=resolve(root,'dist');
await rm(dist,{recursive:true,force:true});await mkdir(resolve(dist,'assets'),{recursive:true});
const result=await build({entryPoints:[resolve(root,'src/game/main.js')],bundle:true,format:'esm',minify:true,target:'es2020',outfile:resolve(dist,'game.js'),legalComments:'linked',logLevel:'warning',metafile:true});
const cssAll=(await readFile(resolve(root,'src/style.css'),'utf8'))+'\n'+(await readFile(resolve(root,'src/title.gen.css'),'utf8'));await writeFile(resolve(dist,'style.css'),cssAll);await copyFile(resolve(root,'index.html'),resolve(dist,'index.html'));
const glbs=(await readdir(resolve(root,'assets/optimized'))).filter(f=>f.endsWith('.glb'));for(const f of glbs)await copyFile(resolve(root,'assets/optimized',f),resolve(dist,'assets',f));
// Legacy game: copied byte for byte.
await mkdir(resolve(dist,'legacy'),{recursive:true});await copyFile(resolve(root,'legacy/v0.2/Dead_Air.html'),resolve(dist,'legacy/Dead_Air.html'));
// Single file: CSS, script and GLBs (base64) inlined. The legacy tile points at a sibling file.
const html=await readFile(resolve(root,'index.html'),'utf8'),css=cssAll,js=await readFile(resolve(dist,'game.js'),'utf8');
const embedded={};for(const f of glbs)embedded[f]=(await readFile(resolve(root,'assets/optimized',f))).toString('base64');
const safe=js.replace(/<\/script/gi,'<\\/script');
const single=html.replace('<link rel="stylesheet" href="./style.css">',()=>`<style>${css}</style>`).replace('<script type="module" src="./game.js"></script>',()=>`<script>window.__DA_ASSETS=${JSON.stringify(embedded)};</script><script type="module">${safe}</script>`);
if(/(src|href)="\.\/(style|game)/.test(single))throw Error('External file remains in the single-file build');
await writeFile(resolve(dist,'Dead_Air_v0.3.html'),single);
const sizes={};for(const f of ['game.js','style.css','index.html','Dead_Air_v0.3.html',...glbs.map(g=>'assets/'+g),'legacy/Dead_Air.html'])sizes[f]=(await stat(resolve(dist,f))).size;
await writeFile(resolve(dist,'build-report.json'),JSON.stringify({built:new Date().toISOString(),sizes},null,2));
console.log('Built dist/ and dist/Dead_Air_v0.3.html');console.table(sizes);
