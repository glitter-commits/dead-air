// Builds small game-ready GLBs from Ruby's untouched source pack.
// Usage: node scripts/optimize-assets.mjs <path-to-unzipped-Dead-Air-Assets>
// Source files are only read. Output goes to assets/optimized/ with a size report.
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {dedup,prune,weld,simplify,textureCompress,meshopt,flatten,join,resample} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';
import {stat,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const src=resolve(process.argv[2]||'../Dead-Air-Assets'),out=resolve(import.meta.dirname,'../assets/optimized');
await mkdir(out,{recursive:true});await MeshoptEncoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco3d.createDecoderModule(),'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const tris=d=>{let n=0;for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const i=p.getIndices();n+=(i?i.getCount():p.getAttribute('POSITION').getCount())/3;}return Math.round(n);};
const JOBS=[
  // Seven small rooms. Hierarchy is kept so the game can lift out Room1..Room7 by name.
  {file:'low_poly_isometric_rooms.glb',to:'rooms.glb',tex:512,run:async d=>{await d.transform(dedup(),prune({keepLeaves:false}));}},
  // CRT pile. Animation and skin are dropped (the game animates the screens itself).
  {file:'technical_difficulties.glb',to:'crt.glb',tex:512,run:async d=>{for(const a of d.getRoot().listAnimations())a.dispose();for(const n of d.getRoot().listNodes())n.setSkin(null);for(const s of d.getRoot().listSkins())s.dispose();
    for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){for(const k of ['JOINTS_0','WEIGHTS_0']){const a=p.getAttribute(k);if(a)p.setAttribute(k,null);}}
    await d.transform(dedup(),flatten(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.5,error:.002}),join(),prune());}},
  // Bedroom. The 391k-triangle carpet is removed (the game lays a flat rug) and the cloth is simplified.
  {file:'neon_moon_bedroom.glb',to:'moon.glb',tex:512,run:async d=>{for(const n of d.getRoot().listNodes())if(/^Carpet/.test(n.getName())){n.setMesh(null);}
    await d.transform(dedup(),prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.04,error:.012}),prune());}}
];
const report=[];
for(const j of JOBS){const p=resolve(src,j.file),d=await io.read(p),before=tris(d),inBytes=(await stat(p)).size;await j.run(d);
  await d.transform(textureCompress({encoder:sharp,targetFormat:'webp',resize:[j.tex,j.tex],quality:78}),meshopt({encoder:MeshoptEncoder,level:'medium'}));
  const dest=resolve(out,j.to);await io.write(dest,d);const outBytes=(await stat(dest)).size,a=d.getRoot().getAsset().extras||{};
  report.push({source:j.file,output:j.to,sourceBytes:inBytes,outputBytes:outBytes,sourceTriangles:before,outputTriangles:tris(d),title:a.title,author:a.author,license:a.license,url:a.source});console.log(report.at(-1));}
await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
