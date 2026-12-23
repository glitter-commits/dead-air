// The walkable 3D world. Draws the layout from core/world.js, places the imported GLB sets and
// reflects game state (doors, encounters, pet, echo layer). It never changes game rules.
import * as THREE from 'three';
import * as W from '../core/world.js';
import {CELLS} from '../core/colliders.gen.js';
import {loadModel,bakeMerged,loadStats} from './assets.js';
import {PETS,REEF} from '../core/content.js';
import {DRESSING} from '../core/dressing.js';
import {readAtmosphere} from '../core/atmosphere.js';
const C={teal:0x19d3c5,lime:0xb6f000,orange:0xff8a1f,violet:0x4a2a7a,deep:0x1b1030,pink:0xff7ad9,cream:0xfff3d6,ink:0x120a1f};
const css=n=>'#'+n.toString(16).padStart(6,'0');
export function textTexture(lines,{w=512,h=256,bg='#120a1f',fg='#b6f000',font='bold 44px "Trebuchet MS",Verdana,sans-serif',border=null,align='center',pad=24,lineHeight=1.25}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);if(border){g.strokeStyle=border;g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);}
  const list=[].concat(lines).map(String),family=font.replace(/^.*?\d+px\s*/,''),weight=/bold/.test(font)?'bold ':'';let size=Math.floor((h-pad*1.2)/(list.length*lineHeight));
  // Shrink until the longest line fits, so signs are as large as their board allows.
  for(;size>10;size-=2){g.font=`${weight}${size}px ${family}`;if(list.every(l=>g.measureText(l).width<=w-pad*2))break;}
  g.fillStyle=fg;g.textAlign=align;g.textBaseline='middle';const total=list.length*size*lineHeight;list.forEach((r,i)=>{g.font=`${weight}${Math.round(i&&list.length>1?size*.82:size)}px ${family}`;g.fillText(r,align==='center'?w/2:pad,h/2-total/2+size*lineHeight*(i+.5));});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function sign(lines,width,height,opts={}){const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:textTexture(lines,{w:Math.round(256*width/height)*2>2048?2048:Math.max(256,Math.round(256*width/height)),h:256,...opts}),side:THREE.DoubleSide}));return m;}
function box(w,h,d,color,{emissive=0,basic=false}={}){const mat=basic?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color,emissive});return new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);}
function floorTexture(a,b,n=8){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),s=256/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.fillStyle=(x+y)%2?a:b;g.fillRect(x*s,y*s,s,s);}g.globalAlpha=.06;for(let i=0;i<900;i++){g.fillStyle=i%2?'#000':'#fff';g.fillRect(Math.random()*256,Math.random()*256,2,2);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;return t;}
const ROOM_STYLE={lobby:{wall:0xff9a3c,trim:C.teal,floor:['#19d3c5','#12b3a7'],ceil:0x2b1a4d,light:0xfff0d0},corridor:{wall:0x3a2466,trim:C.lime,floor:['#2b1a4d','#3a2466'],ceil:0x150c26,light:0xb6f000},hidden:{wall:0x2c2644,trim:C.pink,floor:['#16161c','#1e1e28'],ceil:0x0a0a10,light:0xff7ad9},stage:{wall:0x1b1030,trim:C.violet,floor:['#221436','#2a1a44'],ceil:0x0c0716,light:0xc9a0ff},archive:{wall:0x10222a,trim:C.teal,floor:['#0f1c22','#14272e'],ceil:0x060d10,light:0x7ff5ea}};
export async function createWorld(canvas,getState,{onStatus=()=>{}}={}){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x0c0716);scene.fog=new THREE.Fog(0x1b1030,14,46);
  const camera=new THREE.PerspectiveCamera(72,1,.08,90);camera.rotation.order='YXZ';scene.add(camera);
  const hemi=new THREE.HemisphereLight(0xfff2e0,0x3a2466,.7);scene.add(hemi);
  const flash=new THREE.SpotLight(0xffe0b0,22,20,Math.PI/6.2,.38,1.25);flash.position.set(.14,-.1,.08);camera.add(flash);flash.target.position.set(0,-.04,-1);camera.add(flash.target);
  const fill=new THREE.PointLight(0xffe6c8,.7,4.6,1.8);fill.position.set(0,.1,.2);camera.add(fill);
  const beamCone=new THREE.Mesh(new THREE.ConeGeometry(2.15,10.4,28,1,true),new THREE.MeshBasicMaterial({color:0xffe0b0,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  beamCone.rotation.x=-Math.PI/2;beamCone.position.set(.08,-.06,-4.5);camera.add(beamCone);
  const dynamic={doors:{},lights:[],anim:[],enc:{},status:{},zones:[],walls:[],floors:[],signs:[]};
  // Only the current room and its neighbours are lit and drawn. Keeps phones comfortable.
  const NEAR={lobby:['lobby','corridor','vestibule'],corridor:['lobby','corridor','stage','hidden'],hidden:['hidden','corridor'],stage:['stage','corridor','archive'],archive:['archive','stage'],vestibule:['vestibule','lobby','nightline','diner'],nightline:['nightline','vestibule'],diner:['diner','vestibule']};const zone=(obj,room)=>{dynamic.zones.push({obj,room});return obj;};
  // ---- shell: floors, ceilings, walls ----
  for(const r of Object.values(W.ROOMS)){const [x0,z0,x1,z1]=r.rect,w=x1-x0,d=z1-z0;
    if(r.shell===false){const floor=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshLambertMaterial({color:r.id==='diner'?0x24160f:0x16080c}));floor.rotation.x=-Math.PI/2;floor.position.set((x0+x1)/2,-.05,(z0+z1)/2);scene.add(floor);zone(floor,r.id);continue;}
    const st=ROOM_STYLE[r.id],ft=floorTexture(st.floor[0],st.floor[1]);ft.repeat.set(w/4,d/4);
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshLambertMaterial({map:ft}));floor.rotation.x=-Math.PI/2;floor.position.set((x0+x1)/2,0,(z0+z1)/2);scene.add(floor);dynamic.floors.push({mesh:floor,room:r.id});
    const ceil=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshLambertMaterial({color:st.ceil}));ceil.rotation.x=Math.PI/2;ceil.position.set((x0+x1)/2,r.height,(z0+z1)/2);scene.add(ceil);
    // Fluorescent tubes: emissive bars plus one point light per room section.
    const nx=Math.max(1,Math.round(w/7)),nz=Math.max(1,Math.round(d/7));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const px=x0+w*(i+.5)/nx,pz=z0+d*(j+.5)/nz,tube=box(1.6,.06,.16,0xffffff,{basic:true});tube.material.color.set(st.light);tube.position.set(px,r.height-.05,pz);scene.add(tube);const pl=new THREE.PointLight(st.light,r.id==='lobby'?5.2:2.4,12,1.7);pl.position.set(px,r.height-.5,pz);scene.add(pl);zone(pl,r.id);dynamic.lights.push({light:pl,tube,room:r.id,base:pl.intensity,phase:(i*7+j*3)%5});}}
  W.WALLS.forEach((b,i)=>{const room=W.ROOMS[W.WALL_ROOMS[i]];if(room.shell===false)return;const st=ROOM_STYLE[room.id],w=b[2]-b[0],d=b[3]-b[1],m=box(w,room.height,d,st.wall);m.position.set((b[0]+b[2])/2,room.height/2,(b[1]+b[3])/2);scene.add(m);
    const trim=box(w+.02,.14,d+.02,st.trim,{basic:true});trim.position.set(m.position.x,.95,m.position.z);scene.add(trim);dynamic.walls.push({mesh:m,trim,room:room.id,baseWall:st.wall,baseTrim:st.trim});});
  // ---- doors ----
  for(const d of W.DOORS){const w=d.box[2]-d.box[0],dp=d.box[3]-d.box[1],cx=(d.box[0]+d.box[2])/2,cz=(d.box[1]+d.box[3])/2,along=w>dp,g=new THREE.Group();g.position.set(cx,0,cz);
    const panel=box(along?w:.12,2.5,along?.12:dp,d.id==='door-hidden'?0x2a2a36:d.id==='door-archive'?0x12333c:d.id==='door-nightline'?0x3a1016:d.id==='door-diner'?0x3a2416:0x5a2ea6);panel.position.y=1.25;g.add(panel);
    const face=sign(d.id==='door-hidden'?['404','THIS PAGE HAS MOVED']:[d.label],along?w*.9:dp*.9,d.id==='door-hidden'?1.3:.5,{bg:d.id==='door-hidden'?'#e9e6f5':'#120a1f',fg:d.id==='door-hidden'?'#3a2466':'#b6f000',font:'bold 54px "Trebuchet MS",Verdana,sans-serif'});
    const off=.08;if(along){face.position.set(0,1.6,d.from==='lobby'||d.from==='corridor'?off:-off);if(!(d.from==='lobby'||d.from==='corridor'))face.rotation.y=Math.PI;}else{face.position.set(off,1.6,0);face.rotation.y=Math.PI/2;}panel.add(face);face.position.y-=1.25;
    const header=box(along?w+.3:.4,.7,along?.4:dp+.3,0x120a1f);header.position.y=2.85;g.add(header);
    scene.add(g);dynamic.doors[d.id]={panel,open:0,def:d};}
  const nlSign=sign(['NIGHT LINE','last train 2009'],2.4,.72,{bg:'#2a0a10',fg:'#ff6a5a',border:'#ff8a1f',font:'bold 46px "Trebuchet MS",Verdana,sans-serif'});nlSign.position.set(3.3,2.55,7.9);scene.add(nlSign);
  const dinerSign=sign(['DINING ROOM'],1.8,.48,{bg:'#2a140c',fg:'#ffd7a8',border:'#ff8a1f',font:'bold 44px "Trebuchet MS",Verdana,sans-serif'});dinerSign.position.set(11.42,2.15,12.2);dinerSign.rotation.y=Math.PI/2;scene.add(dinerSign);
  const nlLamp=new THREE.PointLight(0xff3344,8,12,1.7);nlLamp.position.set(3.3,2.6,11.4);scene.add(nlLamp);zone(nlLamp,'vestibule');
  const dinerLamp=new THREE.PointLight(0xffb060,12,18,1.6);dinerLamp.position.set(20,3.1,18);scene.add(dinerLamp);zone(dinerLamp,'diner');
  const dinerLamp2=new THREE.PointLight(0xff8a3a,8,14,1.6);dinerLamp2.position.set(26,2.8,24);scene.add(dinerLamp2);zone(dinerLamp2,'diner');
  // ---- lobby dressing (original, procedural) ----
  const deco=new THREE.Group();scene.add(deco);
  const plinth=new THREE.Mesh(new THREE.CylinderGeometry(.7,.85,1,8),new THREE.MeshLambertMaterial({color:C.orange}));plinth.position.set(0,.5,2);deco.add(plinth);
  const orb=new THREE.Mesh(new THREE.IcosahedronGeometry(.45,0),new THREE.MeshLambertMaterial({color:C.lime,emissive:0x3a5200,flatShading:true}));orb.position.set(0,1.75,2);deco.add(orb);dynamic.anim.push(t=>{orb.rotation.y=t*.4;orb.position.y=1.75+Math.sin(t*1.3)*.06;});
  const welcome=sign(['KidStatic World','THE LOST LOBBY'],3.2,1,{bg:'#ff8a1f',fg:'#120a1f',border:'#b6f000',font:'bold 58px "Trebuchet MS",Verdana,sans-serif'});welcome.position.set(0,2.9,2);deco.add(welcome);
  const moodSign=sign(['KIDSTATIC WORLD','the lost lobby'],2.2,.7,{bg:'#120a1f',fg:'#b6f000',border:'#ff8a1f',font:'bold 40px "Trebuchet MS",Verdana,sans-serif'});moodSign.position.set(-5.4,2.35,7.82);moodSign.rotation.y=Math.PI;scene.add(moodSign);dynamic.signs.push(moodSign);
  const frostPane=new THREE.Mesh(new THREE.PlaneGeometry(2.4,1.4),new THREE.MeshBasicMaterial({color:0xb8d8ea,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));frostPane.position.set(7.82,2.1,1.2);frostPane.rotation.y=-Math.PI/2;scene.add(frostPane);
  const c13=sign(['CHANNEL 13 STUDIOS','backstage · staff and club members'],4.4,.9,{bg:'#3a2466',fg:'#b6f000',border:'#19d3c5',font:'bold 46px "Trebuchet MS",Verdana,sans-serif'});c13.position.set(0,3.5,-5.98);deco.add(c13);
  for(const b of W.BOOTHS){const s=sign([b.label],1.8,.42,{bg:'#120a1f',fg:'#ff8a1f',font:'bold 60px "Trebuchet MS",Verdana,sans-serif'});s.position.set(b.x,2.95,b.z+W.CELL/2+.02);deco.add(s);}
  // Bubble Reef cabinet and tank.
  const reef=new THREE.Group();reef.position.set(-7.45,0,2.1);scene.add(reef);
  const cab=box(1.1,.9,3,0x7a3df0);cab.position.y=.45;reef.add(cab);
  const water=new THREE.Mesh(new THREE.BoxGeometry(.9,1.5,2.8),new THREE.MeshLambertMaterial({color:0x0a6f8a,emissive:0x02222c,transparent:true,opacity:.78}));water.position.y=1.65;reef.add(water);
  const reefSign=sign(['BUBBLE REEF'],2.6,.5,{bg:'#19d3c5',fg:'#120a1f',font:'bold 64px "Trebuchet MS",Verdana,sans-serif'});reefSign.position.set(.58,2.75,0);reefSign.rotation.y=Math.PI/2;reef.add(reefSign);
  const reefLight=new THREE.PointLight(0x19d3c5,0,7,1.5);reefLight.position.set(.9,1.8,0);reef.add(reefLight);zone(reef,'lobby');
  const fish=[];REEF.creatures.slice(0,4).forEach((c,i)=>{const geo=[new THREE.TetrahedronGeometry(.16),new THREE.TorusGeometry(.13,.05,6,10),new THREE.BoxGeometry(.2,.2,.2),new THREE.OctahedronGeometry(.16)][i],m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:i===3?0xdfe9ee:new THREE.Color(c.color)}));reef.add(m);fish.push(m);});
  dynamic.anim.push(t=>{const s=getState(),lit=s.flags.lobbyAnomaly;reefLight.intensity=lit?10:0;water.material.emissive.setHex(lit?0x0a5f70:0x02222c);fish.forEach((m,i)=>{m.visible=lit&&(i<3||s.flags.reefDone);const a=t*(.5+i*.13)+i*2;m.position.set(.5,1.4+Math.sin(a*1.3+i)*.45,Math.sin(a)*1.1);m.rotation.set(a,a*.7,0);});});
  // Lobby encounter props.
  const friendScreen=sign(['FRIENDS','robin_runs · 1 new message'],1.3,.75,{bg:'#0b2030',fg:'#7ff5ea',font:'bold 36px "Trebuchet MS",Verdana,sans-serif'});friendScreen.position.set(-7.42,1.15,-3.3);friendScreen.rotation.y=Math.PI/2;scene.add(friendScreen);dynamic.enc['enc.lobby.friend_ping']=friendScreen;
  const noticeAlt=sign(['NOTICE','Closed forever 31 AUG 2009','Maintenance: TONIGHT'],1.5,.95,{bg:'#fff3d6',fg:'#3a2466',border:'#ff8a1f',font:'bold 30px "Trebuchet MS",Verdana,sans-serif'});noticeAlt.position.set(5.2,1.6,2.42);noticeAlt.rotation.y=Math.PI;scene.add(noticeAlt);dynamic.enc['enc.lobby.notice_contradiction']=noticeAlt;
  const tag=sign(['guest_0000 · online'],1.5,.3,{bg:'#120a1f',fg:'#b6f000',font:'bold 70px "Trebuchet MS",Verdana,sans-serif'});tag.position.set(0,1.5,3.4);scene.add(tag);dynamic.enc['enc.lobby.other_trace']=tag;dynamic.anim.push((t,dt,cam)=>{tag.position.y=1.5+Math.sin(t*1.6)*.05;tag.rotation.y=Math.atan2(cam.position.x-tag.position.x,cam.position.z-tag.position.z);});
  // Floor arrows toward Channel 13.
  for(let i=0;i<4;i++){const a=sign(['▲'],.5,.5,{w:128,h:128,bg:'#12b3a7',fg:'#b6f000',font:'bold 90px sans-serif'});a.rotation.x=-Math.PI/2;a.position.set(0,.012,-1-i*1.2);scene.add(a);}
  // ---- corridor dressing ----
  const onAir=sign(['ON AIR'],1.4,.45,{bg:'#3b0a0a',fg:'#ff5a4a',font:'bold 80px "Trebuchet MS",Verdana,sans-serif'});onAir.position.set(0,2.75,-13.8);scene.add(onAir);
  const orderA=textTexture(['RUNNING ORDER','23:00 Sleepover Special','00:00 SIGN-OFF'],{w:512,h:384,bg:'#fff3d6',fg:'#1b1030',border:'#3a2466',font:'bold 36px "Trebuchet MS",Verdana,sans-serif'}),orderB=textTexture(['RUNNING ORDER','23:00 Sleepover Special','00:00 —','00:01 Sleepover Special','✓ ✓ ✓ ✓ ✓ ✓ ✓'],{w:512,h:384,bg:'#fff3d6',fg:'#1b1030',border:'#3a2466',font:'bold 34px "Trebuchet MS",Verdana,sans-serif'});
  const order=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.9),new THREE.MeshBasicMaterial({map:orderA}));order.position.set(1.58,1.6,-12.4);order.rotation.y=-Math.PI/2;scene.add(order);
  // ---- hidden room ----
  const hTv=box(.6,.5,.6,0x22222a);hTv.position.set(-5.55,.75,-10.2);scene.add(hTv);const hStand=box(.5,.5,.5,0x15151b);hStand.position.set(-5.55,.25,-10.2);scene.add(hStand);
  const hScreen=sign(['REC ●  CAM 0  −00:04:13'],.5,.38,{w:256,h:192,bg:'#1a0f2e',fg:'#ff7ad9',font:'bold 26px monospace'});hScreen.position.set(-5.24,.76,-10.2);hScreen.rotation.y=Math.PI/2;scene.add(hScreen);
  // ---- stage dressing ----
  const stageFloor=box(8.6,.12,7.4,0x3b2a22);stageFloor.position.set(1.25,.0,-20.1);scene.add(stageFloor);
  const rug=new THREE.Mesh(new THREE.PlaneGeometry(5.5,6.3),new THREE.MeshLambertMaterial({color:0x241a2e}));rug.rotation.x=-Math.PI/2;rug.position.set(0,.075,-20.05);scene.add(rug);
  const filler=box(3.4,.4,4.7,0x7a5878);filler.position.set(0,.5,-20.75);scene.add(filler);
  const tv=new THREE.Group();tv.position.set(-4.2,0,-16.2);tv.rotation.y=.9;scene.add(tv);const tvStand=box(.7,.9,.6,0x2a1a44);tvStand.position.y=.45;tv.add(tvStand);const tvBody=box(.8,.65,.7,0x30303a);tvBody.position.y=1.23;tv.add(tvBody);
  const scr=document.createElement('canvas');scr.width=256;scr.height=192;const scrTex=new THREE.CanvasTexture(scr);scrTex.colorSpace=THREE.SRGBColorSpace;const screen=new THREE.Mesh(new THREE.PlaneGeometry(.62,.47),new THREE.MeshBasicMaterial({map:scrTex}));screen.position.set(0,1.25,.355);tv.add(screen);
  const tvGlow=new THREE.PointLight(0x9fd0ff,5,5,1.6);tvGlow.position.set(0,1.3,.9);tv.add(tvGlow);zone(tv,'stage');
  const bagA=new THREE.Mesh(new THREE.CapsuleGeometry(.28,1.2,4,8),new THREE.MeshLambertMaterial({color:C.orange}));bagA.rotation.z=Math.PI/2;bagA.rotation.y=.5;bagA.scale.y=1;bagA.position.set(-3.1,.2,-14.9);scene.add(bagA);
  const bagB=new THREE.Mesh(new THREE.CapsuleGeometry(.28,1.2,4,8),new THREE.MeshLambertMaterial({color:C.teal}));bagB.rotation.z=Math.PI/2;bagB.rotation.y=.2;bagB.position.set(-2.4,.2,-15.6);scene.add(bagB);const phone=box(.12,.04,.2,0xff7ad9,{emissive:0x551133});phone.position.set(-1.9,.42,-15.3);scene.add(phone);
  // Echo layer: visible only through the raised camera.
  const echo=new THREE.Group();scene.add(echo);const ghost=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.7,4,8),new THREE.MeshBasicMaterial({color:0xcfe8ff,transparent:true,opacity:.55}));ghost.position.set(-2.9,.75,-15.3);echo.add(ghost);const gh=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),ghost.material);gh.position.set(-2.9,1.45,-15.3);echo.add(gh);
  const eight=sign(['8'],.5,.45,{w:128,h:128,bg:'#0a1420',fg:'#ffffff',font:'bold 110px "Trebuchet MS",Verdana,sans-serif'});eight.position.set(0,1.25,.36);const eightHolder=new THREE.Group();eightHolder.position.copy(tv.position);eightHolder.rotation.copy(tv.rotation);eightHolder.add(eight);echo.add(eightHolder);echo.visible=false;
  const memo=sign(['STAFF MEMO','sign-off tape is in the archive'],.7,.5,{w:384,h:256,bg:'#fff3d6',fg:'#1b1030',font:'bold 30px "Trebuchet MS",Verdana,sans-serif'});memo.position.set(-6.48,1.5,-16.4);memo.rotation.y=Math.PI/2;scene.add(memo);
  // ---- archive dressing ----
  const tape=box(.34,.2,.22,C.orange,{emissive:0x331a00});tape.position.set(-11,1.12,-16.02);scene.add(tape);const tapeLabel=sign(['FINAL'],.52,.16,{bg:'#120a1f',fg:'#ff8a1f',font:'bold 90px "Trebuchet MS",Verdana,sans-serif'});tapeLabel.position.set(-11,1.22,-16.16);tapeLabel.rotation.y=Math.PI;scene.add(tapeLabel);
  const exit=sign(['LOG OUT'],1.8,.6,{bg:'#06231f',fg:'#19d3c5',border:'#b6f000',font:'bold 80px "Trebuchet MS",Verdana,sans-serif'});exit.position.set(-15.48,2.3,-19.5);exit.rotation.y=Math.PI/2;scene.add(exit);const exitDoor=box(.1,2,1.4,0x0b3a36,{emissive:0x04201c});exitDoor.position.set(-15.45,1,-19.5);scene.add(exitDoor);
  const cards=new THREE.Group();for(let i=0;i<9;i++){const cd=box(.22,.14,.01,0xfff3d6,{basic:true});const a=i/9*Math.PI*2;cd.position.set(-11+Math.cos(a)*1.9,.7+((i*37)%10)/8,-19.6+Math.sin(a)*1.9);cd.lookAt(-11+Math.cos(a)*4,cd.position.y,-19.6+Math.sin(a)*4);cards.add(cd);}scene.add(cards);
  const pileGlow=new THREE.PointLight(0xff7ad9,8,9,1.5);pileGlow.position.set(-11,2.6,-19.5);scene.add(pileGlow);zone(pileGlow,'archive');
  // ---- objective beacon ----
  const beacon=new THREE.Mesh(new THREE.RingGeometry(.38,.58,24),new THREE.MeshBasicMaterial({color:C.lime,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}));beacon.rotation.x=-Math.PI/2;beacon.position.y=.04;scene.add(beacon);
  // ---- pet ----
  const pet=new THREE.Group();scene.add(pet);let petBuilt=null;
  function buildPet(id){pet.clear();petBuilt=id;const def=PETS.find(p=>p.id===id);if(!def||id==='none')return;const col=new THREE.Color(def.color),mat=new THREE.MeshLambertMaterial({color:col,emissive:col.clone().multiplyScalar(.35),flatShading:true});
    if(id==='blip'){pet.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.2,1),mat));}
    else if(id==='quark'){pet.add(new THREE.Mesh(new THREE.BoxGeometry(.28,.28,.28),mat));const ant=box(.03,.2,.03,0xffffff,{basic:true});ant.position.y=.24;pet.add(ant);for(const sx of [-1,1]){const ear=new THREE.Mesh(new THREE.ConeGeometry(.06,.1,4),mat);ear.position.set(sx*.1,.19,0);pet.add(ear);}}
    else{for(const sx of [-1,1]){const wing=new THREE.Mesh(new THREE.CircleGeometry(.18,3),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}));wing.position.x=sx*.12;wing.rotation.y=sx*.5;wing.userData.wing=sx;pet.add(wing);}pet.add(new THREE.Mesh(new THREE.SphereGeometry(.06,6,6),mat));}
    for(const sx of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.03,6,6),new THREE.MeshBasicMaterial({color:0x120a1f}));eye.position.set(sx*.07,.04,id==='quark'?.15:.18);pet.add(eye);}
    const gl=new THREE.PointLight(col,1.6,3,1.5);pet.add(gl);}
  const petHome=new THREE.Vector3(6.6,1.0,-5.0),petTarget=new THREE.Vector3();
  // ---- imported GLB sets (progressive) ----
  const placeholder=(label,x,z,w,d)=>{const g=new THREE.Group(),b=box(w,1.2,d,0x552244);b.position.y=.6;g.add(b);const s=sign(['ASSET FAILED',label],Math.min(w,2),.6,{bg:'#3b0a0a',fg:'#ffd0d0',font:'bold 40px sans-serif'});s.position.set(0,1.6,d/2+.02);g.add(s);g.position.set(x,0,z);scene.add(g);};
  const setStatus=(name,state)=>{dynamic.status[name]=state;onStatus({...dynamic.status},loadStats);};
  async function addRooms(){setStatus('rooms.glb','loading');try{const src=await loadModel('rooms.glb');for(const b of W.BOOTHS){const node=src.getObjectByName(b.room),cell=CELLS[b.room];if(!node)throw Error('missing '+b.room);const g=bakeMerged(node);g.position.set(b.x-cell.cx,-cell.floor,b.z-cell.cz);g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.side=THREE.DoubleSide;}});scene.add(g);zone(g,'lobby');}setStatus('rooms.glb','ready');}catch(e){console.error(e);for(const b of W.BOOTHS)placeholder('rooms.glb',b.x,b.z,2,2);setStatus('rooms.glb','failed');}}
  async function addMoon(){setStatus('moon.glb','loading');try{const m=(await loadModel('moon.glb'));const g=new THREE.Group();g.add(m);g.scale.setScalar(W.BEDROOM.scale);g.rotation.y=-Math.PI/2;g.position.set(W.BEDROOM.x,W.BEDROOM.floorY*W.BEDROOM.scale+.07,W.BEDROOM.z);m.traverse(o=>{if(o.isMesh){o.material.side=THREE.DoubleSide;if(/Window/.test(o.material.name)){o.material.transparent=true;o.material.opacity=.25;o.material.depthWrite=false;}}});scene.add(g);
      const moonLight=new THREE.PointLight(0xff8ad8,16,10,1.5);moonLight.position.set(0,2.6,-21.5);scene.add(moonLight);zone(g,'stage');zone(moonLight,'stage');setStatus('moon.glb','ready');}catch(e){console.error(e);placeholder('moon.glb',0,-20.5,3,5);setStatus('moon.glb','failed');}}
  let pileScreens=[];
  async function addPile(){setStatus('crt.glb','loading');try{const m=await loadModel('crt.glb');const g=new THREE.Group();g.add(m);const s=W.CRT_PILE.scale;g.scale.setScalar(s);g.position.set(W.CRT_PILE.x-4.5*s,0,W.CRT_PILE.z+2.8*s);m.traverse(o=>{if(o.isMesh&&o.material.map){const mt=o.material;o.material=new THREE.MeshBasicMaterial({map:mt.map,side:THREE.DoubleSide,transparent:mt.transparent,alphaTest:mt.alphaTest,color:0xffffff});pileScreens.push(o.material);}else if(o.isMesh)o.material.side=THREE.DoubleSide;});scene.add(g);zone(g,'archive');setStatus('crt.glb','ready');}catch(e){console.error(e);placeholder('crt.glb',W.CRT_PILE.x,W.CRT_PILE.z,3,3);setStatus('crt.glb','failed');}}
  const TINT={lobby:0xfff6ee,corridor:0xe6d9cc,hidden:0xd4c6ce,stage:0xe4d6f0,archive:0xd9cfc4};
  async function addDressing(){setStatus('dressing.glb','loading');try{const src=await loadModel('dressing.glb');
    for(const p of DRESSING){const node=src.getObjectByName(p.piece);if(!node)throw Error('missing '+p.piece);const g=node.clone(true);g.position.set(p.x,p.y,p.z);g.rotation.y=p.rot;g.scale.setScalar(p.scale);
      g.traverse(o=>{if(!o.isMesh)return;const m=o.material.clone();m.side=THREE.DoubleSide;m.roughness=1;m.metalness=0;if(/mirror/i.test(m.name||'')){m.metalness=.6;m.roughness=.16;m.color.setHex(0xffffff);}else if(m.color)m.color.setHex(p.piece.startsWith('cobweb')?0x8d867c:TINT[p.room]);o.material=m;});
      scene.add(g);zone(g,p.room);}
    setStatus('dressing.glb','ready');}catch(e){console.error(e);placeholder('dressing.glb',-4.7,6.4,2.2,1.6);setStatus('dressing.glb','failed');}}
  // Baked and authored textures are shown unlit, so the station’s red bake is not multiplied by the room lights.
  // Developer probes and the measurement volume in the dining-room file are left out.
  const PANE={freddy_stainedglass_bonnie:0x6aa0d8,freddy_stainedglass_chica:0xf0d060,freddy_stainedglass_foxy:0xd85a3a,freddy_stainedglass_freddy:0xc48a4a};
  const DROP=new Set(['DEV_MEASUREGENERIC01B','dev_envcubemap','env_cubemap_model']);
  function present(root){const gone=[];root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)&&DROP.has(o.material?.name))gone.push(o);});for(const o of gone)o.removeFromParent();const cache=new Map();
    root.traverse(o=>{if(!o.isMesh||!o.material||Array.isArray(o.material))return;const src=o.material;if(cache.has(src.uuid)){o.material=cache.get(src.uuid);return;}
      const tint=PANE[src.name],map=src.map||null,glass=tint!=null||!!src.transparent||(src.opacity??1)<.99;
      const m=new THREE.MeshBasicMaterial({map,color:tint??(map?0xffffff:(src.color?.getHex?.()??0xffffff)),side:THREE.DoubleSide,transparent:glass,opacity:tint!=null?0.62:(src.opacity??1),alphaTest:src.alphaTest||0,depthWrite:!glass});
      m.fog=false;m.name=src.name||'';cache.set(src.uuid,m);o.material=m;});}
  async function addEnv(spec){setStatus(spec.file,'loading');try{const src=await loadModel(spec.file);present(src);const g=bakeMerged(src);g.rotation.y=spec.rot;g.scale.setScalar(spec.scale);g.position.set(spec.x,spec.y,spec.z);scene.add(g);zone(g,spec.zone);setStatus(spec.file,'ready');}catch(e){console.error(e);placeholder(spec.file,spec.zone==='diner'?20:3.3,spec.zone==='diner'?18:12,4,4);setStatus(spec.file,'failed');}}
  const ready=Promise.all([addRooms(),addMoon(),addPile(),addDressing(),addEnv(W.ENV_SETS.nightline),addEnv(W.ENV_SETS.diner)]);
  // ---- per-frame ----
  let time=0,bob=0;const tmp=new THREE.Vector3();
  function drawScreen(s,t){const g=scr.getContext('2d');if(!s.flags.crtExamined&&!s.flags.clubOpen){g.fillStyle='#000';g.fillRect(0,0,256,192);}else if(s.flags.clubResponded){g.fillStyle='#0b1c3a';g.fillRect(0,0,256,192);g.fillStyle='#9fd0ff';g.font='bold 20px monospace';g.textAlign='center';g.fillText('END OF TAPE',128,100);}else{const bars=['#fff','#ff0','#0ff','#0f0','#f0f','#f00','#00f'];bars.forEach((c,i)=>{g.fillStyle=c;g.fillRect(i*37,0,37,60);});g.fillStyle='#1b1030';g.fillRect(0,60,256,132);g.fillStyle='#ffd9f2';g.font='bold 15px sans-serif';g.textAlign='center';g.fillText('“Promise you won’t leave',128,100);g.fillText('until the credits.”',128,120);g.fillStyle='#000';const y=140+(Math.floor(t*2)%2)*2;g.fillRect(30,y,196,18);}
    g.fillStyle='rgba(255,255,255,.05)';for(let y=(Math.floor(t*30)%4);y<192;y+=4)g.fillRect(0,y,256,1);scrTex.needsUpdate=true;}
  let screenTimer=0;
  function update(dt,view){const s=getState(),f=s.flags,set=s.settings;time+=dt;
    // Camera from game state.
    const moving=view.moving&&set.headBob&&!set.reduceMotion;bob+=moving?dt*9:0;camera.position.set(s.player.x,W.EYE+(moving?Math.sin(bob)*.035:0),s.player.z);camera.rotation.set(s.player.pitch,-s.player.yaw,0);camera.fov=view.cameraRaised?54:72;camera.updateProjectionMatrix();
    const sway=set.reduceMotion?0:1,walk=view.moving?1:.35;flash.target.position.set(Math.sin(time*1.7)*0.045*sway*walk,Math.cos(time*1.3)*0.03*sway*walk,-1);fill.intensity=.45+.1*Math.sin(time*2.1);
    const here=W.roomAt(s.player.x,s.player.z)||'lobby',near=NEAR[here];for(const z of dynamic.zones)z.obj.visible=near.includes(z.room);
    // Doors slide open.
    for(const d of Object.values(dynamic.doors)){const want=d.def.flag?(f[d.def.flag]?1:0):1;d.open+=(want-d.open)*Math.min(1,dt*(set.noSudden?1.2:3));d.panel.position.y=1.25+d.open*2.6;d.panel.visible=d.open<.98;}
    // Profile and chapter progress morph fog, walls, flashlight colour and room light.
    const atm=readAtmosphere(s,{room:here,nearAnomaly:!!view.nearAnomaly,cameraRaised:!!view.cameraRaised,breach:!!view.breach});
    const un=atm.dread;
    hemi.intensity=atm.hemiIntensity;hemi.color.setHex(atm.hemiSky);hemi.groundColor.setHex(atm.hemiGround);
    scene.background.setHex(atm.sky);scene.fog.color.setHex(atm.fog);scene.fog.near=atm.fogNear;scene.fog.far=atm.fogFar;
    const flick=atm.flicker&&!set.reduceMotion?(.82+.18*Math.sin(time*17)+.08*Math.sin(time*41)):1;
    flash.color.setHex(atm.flash);flash.intensity=atm.flashIntensity*set.brightness*flick*(view.cameraRaised?1.15:1);
    fill.color.setHex(atm.flash);beamCone.material.color.setHex(atm.flash);beamCone.material.opacity=(atm.mood==='curious'?.2:.15)+atm.dread*.08;beamCone.visible=!set.reduceMotion;
    for(const L of dynamic.lights){let k=atm.roomLight;if(!set.reduceMotion&&L.room!=='lobby'){k*=1-.18*un*(.5+.5*Math.sin(time*1.7+L.phase));}else if(L.room==='lobby')k*=1-un*.28;L.light.intensity=L.base*k*set.brightness;}
    for(const w of dynamic.walls){const k=w.room==='lobby'?.92:.7+un*.25;w.mesh.material.color.setHex(w.baseWall).lerp(tmp2.setHex(atm.wall),Math.min(1,k));w.trim.material.color.setHex(atm.trim);}
    for(const fl of dynamic.floors){fl.mesh.material.color.setHex(0xffffff).lerp(tmp2.setHex(atm.mood==='curious'?0x8eb4cc:atm.fog),atm.mood==='curious'?.62:atm.mood==='warm'?.18:atm.mood==='indexed'?.4:un*.28);}
    frostPane.material.opacity=atm.weights.curious*.18+un*.22+(view.breach?.35:0);
    if(moodSign.userData.mood!==atm.mood){moodSign.userData.mood=atm.mood;moodSign.material.map=textTexture(atm.signage,{w:512,h:256,bg:atm.mood==='curious'?'#0c1824':atm.mood==='indexed'?'#1b1030':'#120a1f',fg:atm.mood==='warm'?'#ff8a1f':atm.mood==='curious'?'#d4f0ff':'#b6f000',border:'#ff8a1f',font:'bold 40px "Trebuchet MS",Verdana,sans-serif'});moodSign.material.needsUpdate=true;}
    for(const fn of dynamic.anim)fn(time,dt,camera);
    // Encounter props follow the director's choice.
    for(const [id,obj] of Object.entries(dynamic.enc))obj.visible=s.encounters.lobby===id;
    order.material.map=f.clubResponded&&s.encounters.club==='enc.club.sign_rewrite'?orderB:orderA;
    onAir.visible=true;
    const seat=f.clubResponded&&s.encounters.club==='enc.club.saved_seat';bagB.visible=seat;phone.visible=seat;memo.visible=f.clubResponded&&s.encounters.club==='enc.club.documented_route';
    hScreen.visible=f.hiddenOpen;cards.visible=s.encounters.archive==='enc.archive.index_cards';tape.visible=!f.tape;
    echo.visible=view.cameraRaised&&f.crtExamined;ghost.material.opacity=.4+.15*Math.sin(time*2);
    screenTimer-=dt;if(screenTimer<=0){drawScreen(s,time);screenTimer=.25;}
    // Beacon on the current objective.
    const tgt=view.target,nearTgt=tgt?Math.hypot(tgt.x-s.player.x,tgt.z-s.player.z):99;beacon.visible=!!tgt&&!view.cameraRaised&&nearTgt>1.6;if(tgt){beacon.position.x=tgt.x;beacon.position.z=tgt.z;beacon.material.opacity=set.reduceMotion?.4:.32+.16*Math.sin(time*2.2);}
    // Pet.
    if(petBuilt!==s.identity.pet)buildPet(s.identity.pet);if(pet.children.length){if(s.petFollowing){const sy=Math.sin(s.player.yaw),cy=Math.cos(s.player.yaw);const fwd=view.cameraRaised?-1:1.2,side=1.25;petTarget.set(s.player.x+sy*fwd+cy*side,1.1,s.player.z-cy*fwd+sy*side);if(f.tape===false&&f.routeChosen&&s.encounters.archive==='enc.archive.pet_escort')petTarget.set(-11,1.42,-16.02);}else if(seat)petTarget.set(-2.4,.6,-15.6);else petTarget.copy(petHome);
      pet.position.lerp(petTarget,Math.min(1,dt*2.2));pet.position.y+=Math.sin(time*2.4*atm.pet.bob)*.004;pet.lookAt(camera.position.x,pet.position.y,camera.position.z);pet.children.forEach(c=>{if(c.userData.wing)c.rotation.y=c.userData.wing*(.5+Math.sin(time*14)*.5);});pet.scale.setScalar(1-atm.pet.pale*.08);pet.visible=!atm.pet.hide||s.petFollowing;}
    renderer.render(scene,camera);return atm;}
  const tmp2=new THREE.Color();
  function resize(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  return{update,resize,ready,renderer,scene,camera,status:()=>({...dynamic.status}),stats:()=>({...loadStats,draw:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}})};}
