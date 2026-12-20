// Loads the optimised GLBs. Works from a static server (fetch) and from the single-file build
// (base64 in window.__DA_ASSETS). Never loads the original source pack.
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),cache=new Map();
export const loadStats={};
async function bytes(name){const emb=globalThis.__DA_ASSETS?.[name];if(emb){const bin=atob(emb),out=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);return out.buffer;}const r=await fetch(`./assets/${name}`);if(!r.ok)throw Error(`${name}: HTTP ${r.status}`);return r.arrayBuffer();}
export function loadModel(name){if(!cache.has(name))cache.set(name,(async()=>{const t=performance.now(),buf=await bytes(name),gltf=await loader.parseAsync(buf,'');gltf.scene.updateMatrixWorld(true);let tris=0,meshes=0;gltf.scene.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;}});loadStats[name]={ms:Math.round(performance.now()-t),bytes:buf.byteLength,triangles:Math.round(tris),meshes};return gltf.scene;})());return cache.get(name);}
// Bakes every mesh under `root` into world-space float geometry, merged per material. This turns a
// room cell of ~50 small quantised meshes into one or two draw calls.
export function bakeMerged(root){root.updateMatrixWorld(true);const groups=new Map(),v=new THREE.Vector3(),n=new THREE.Vector3(),uv=new THREE.Vector2();
  root.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,pos=g.attributes.position,nor=g.attributes.normal,tex=g.attributes.uv,count=pos.count,P=new Float32Array(count*3),N=new Float32Array(count*3),U=new Float32Array(count*2),nm=new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    for(let i=0;i<count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);P.set([v.x,v.y,v.z],i*3);if(nor){n.fromBufferAttribute(nor,i).applyMatrix3(nm).normalize();N.set([n.x,n.y,n.z],i*3);}if(tex){uv.fromBufferAttribute(tex,i);U.set([uv.x,uv.y],i*2);}}
    const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));out.setIndex(g.index?Array.from(g.index.array):[...Array(count).keys()]);if(!nor)out.computeVertexNormals();
    const key=o.material.uuid;if(!groups.has(key))groups.set(key,{material:o.material,list:[]});groups.get(key).list.push(out);});
  const group=new THREE.Group();for(const {material,list} of groups.values()){const merged=mergeGeometries(list,false);if(merged)group.add(new THREE.Mesh(merged,material));list.forEach(g=>g.dispose());}return group;}
