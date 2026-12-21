// Pure layout data for the Last Login chapter. Metres, x east, z south (north is -z).
// The renderer draws this; the tests walk it. Nothing here touches the DOM or three.js.
export const PLAYER_RADIUS=.28;
export const EYE=1.5;
const T=.3;
// Grid limit for reachable() and the playtest walker. Covers the station and dining room.
export const SEARCH={minX:-36,maxX:36,minZ:-30,maxZ:136};
// Rooms are rectangles [x0,z0,x1,z1]. shell:false rooms are collision only; a GLB is the set.
export const ROOMS={
  lobby:{id:'lobby',name:'Lost Lobby',rect:[-8,-6,8,8],height:4.2},
  corridor:{id:'corridor',name:'Channel 13 corridor',rect:[-1.6,-14,1.6,-6],height:3.2},
  hidden:{id:'hidden',name:'Unlisted viewing room',rect:[-6,-12.2,-1.6,-8.2],height:2.8},
  stage:{id:'stage',name:'Midnight Club stage',rect:[-6.5,-25,6.5,-14],height:5},
  archive:{id:'archive',name:'Broadcast archive',rect:[-15.5,-23.5,-6.5,-15.5],height:4.4},
  vestibule:{id:'vestibule',name:'Night Line entrance',rect:[.2,8,11.6,16.2],height:4.6,shell:false},
  nightline:{id:'nightline',name:'Night Line platform',rect:[.4,16.2,6.2,128],height:5.2,shell:false},
  diner:{id:'diner',name:'Staff dining room',rect:[11.6,8.4,32.2,31.8],height:4.2,shell:false}
};
// Doors are gaps in shared walls. A locked door is a solid box until its flag is set in game state.
export const DOORS=[
  {id:'door-channel13',label:'CHANNEL 13',box:[-1,-6.15,1,-5.85],flag:'clubOpen',from:'lobby',to:'corridor',locked:'The Channel 13 door hums but stays shut. Something in the lobby is still switched on.'},
  {id:'door-stage',label:'MIDNIGHT CLUB',box:[-1,-14.15,1,-13.85],flag:null,from:'corridor',to:'stage'},
  {id:'door-hidden',label:'404',box:[-1.75,-10.9,-1.45,-9.5],flag:'hiddenOpen',from:'corridor',to:'hidden',locked:'A poster of a broken link: “This page has moved.” It is only a poster.'},
  {id:'door-archive',label:'ARCHIVE',box:[-6.65,-20.2,-6.35,-18.6],flag:'archiveOpen',from:'stage',to:'archive',locked:'ARCHIVE. The reader beside the door wants a recording it has not been given yet.'},
  // Always open. Off the centre of the south wall so the lobby’s middle aisle still ends in a wall.
  {id:'door-nightline',label:'NIGHT LINE',box:[2.2,7.7,4.4,8.3],flag:null,from:'lobby',to:'vestibule'},
  {id:'door-diner',label:'DINING ROOM',box:[11.3,11,11.9,13.4],flag:null,from:'vestibule',to:'diner'}
];
function ring([x0,z0,x1,z1],gaps=[]){
  // Four walls of a room, with gaps cut where doors are. gaps: {side:'n'|'s'|'e'|'w',a,b} along the wall axis.
  const out=[],cut=(side,lo,hi)=>{const g=gaps.filter(g=>g.side===side).sort((p,q)=>p.a-q.a);let at=lo;const seg=[];for(const k of g){if(k.a>at)seg.push([at,k.a]);at=Math.max(at,k.b);}if(at<hi)seg.push([at,hi]);return seg;};
  for(const [a,b] of cut('n',x0-T,x1+T))out.push([a,z0-T,b,z0]);
  for(const [a,b] of cut('s',x0-T,x1+T))out.push([a,z1,b,z1+T]);
  for(const [a,b] of cut('w',z0,z1))out.push([x0-T,a,x0,b]);
  for(const [a,b] of cut('e',z0,z1))out.push([x1,a,x1+T,b]);
  return out;
}
const RINGS=[
  ['lobby',[{side:'n',a:-1,b:1},{side:'s',a:2.2,b:4.4}]],
  ['corridor',[{side:'n',a:-1,b:1},{side:'s',a:-1,b:1},{side:'w',a:-10.9,b:-9.5}]],
  ['hidden',[{side:'e',a:-10.9,b:-9.5}]],
  ['stage',[{side:'s',a:-1,b:1},{side:'w',a:-20.2,b:-18.6}]],
  ['archive',[{side:'e',a:-20.2,b:-18.6}]],
  ['vestibule',[{side:'n',a:2.2,b:4.4},{side:'s',a:.4,b:6.2},{side:'e',a:11,b:13.4}]],
  ['nightline',[{side:'n',a:.1,b:6.5}]],
  ['diner',[{side:'w',a:11,b:13.4}]]
];
export const WALLS=[],WALL_ROOMS=[];
for(const [id,gaps] of RINGS)for(const b of ring(ROOMS[id].rect,gaps)){WALLS.push(b);WALL_ROOMS.push(id);}
// Imported set pieces. Each isometric room cell is 3.65 m; the baked furniture boxes are cell-local.
export const CELL=3.65;
export const BOOTHS=[
  {id:'myroom',room:'Room1',label:'MY ROOM',x:8-CELL/2,z:-6+CELL/2,rot:0},
  {id:'hangout',room:'Room3',label:'HANGOUT',x:-8+CELL/2,z:-6+CELL/2,rot:0},
  {id:'newsroom',room:'Room2',label:'NEWS DESK',x:8-CELL/2,z:2.2+CELL/2,rot:0}
];
// Bedroom set: model units scaled, turned so its open side faces the stage door.
export const BEDROOM={x:0,z:-20,scale:.55,floorY:3.1};
export const CRT_PILE={x:-11,z:-19.5,scale:.17};
// Placed after bake, in the same space as the GLB bounds (Y up). Night Line is turned
// so the long platform runs south from the lobby door. The dining room is scaled to a
// ceiling you can stand under; its west edge meets the side door.
export const ENV_SETS={
  nightline:{file:'abandoned-metro-station.glb',x:6.05,y:0,z:20.6,rot:Math.PI,scale:1,zone:'vestibule'},
  diner:{file:'retro-pizzeria-map.glb',x:22.5856,y:0,z:15.1184,rot:0,scale:.48,zone:'diner'}
};
// Furniture and set colliders are appended at build time from the GLB bounds (see scripts/bake-colliders.mjs).
import {BAKED} from './colliders.gen.js';
import {DRESSING_BOXES} from './dressing.gen.js';
export const PROPS=[
  ...BAKED,
  ...DRESSING_BOXES,
  // Bubble Reef tank against the west wall, with its cabinet.
  {id:'reef-tank',box:[-8,.6,-6.9,3.6]},
  // Lobby centre plinth with the KidStatic World sign.
  {id:'plinth',box:[-.7,1.3,.7,2.7]},
  // Stage: the bedroom set walls and bed (derived from the scaled model, turned a quarter).
  {id:'set-head',box:[-2.95,-23.5,2.95,-23.2]},
  {id:'set-west',box:[-3.0,-23.4,-2.75,-16.8]},
  {id:'set-east',box:[2.75,-23.4,5.4,-16.8]},
  {id:'set-bed',box:[-1.85,-23.2,1.85,-17.75]},
  {id:'set-table-w',box:[-2.75,-23.2,-2.3,-22.6]},
  {id:'set-table-e',box:[2.3,-23.2,2.75,-22.6]},
  {id:'club-crt',box:[-4.6,-16.6,-3.8,-15.8]},
  // Archive: the television pile and the exit console.
  {id:'pile',box:[-12.8,-21.4,-9.2,-17.9]},
  // Hidden room: the small screen. The chair collider comes from dressing.gen.js.
  {id:'hidden-crt',box:[-5.9,-10.6,-5.2,-9.8]}
];
// Things the player can use. `range` is the reach in metres; `need`/`until` gate visibility on state flags.
export const INTERACTABLES=[
  {id:'pet',x:6.1,z:-3.1,range:2,label:'Say hello',kind:'pet',needPet:true},
  {id:'mypc',x:7.1,z:-3.2,range:1.7,label:'Open the portal desktop',kind:'desktop'},
  {id:'anomaly-friend',x:-6.4,z:-3.0,range:2.2,label:'Check the Friends screen',kind:'lobbyEncounter',encounter:'enc.lobby.friend_ping'},
  {id:'anomaly-notice',x:5.2,z:3.2,range:2.2,label:'Read the notice board',kind:'lobbyEncounter',encounter:'enc.lobby.notice_contradiction'},
  {id:'anomaly-trace',x:0,z:3.4,range:2.2,label:'Look at the name tag',kind:'lobbyEncounter',encounter:'enc.lobby.other_trace'},
  {id:'reef',x:-6.6,z:2.1,range:2,label:'Play Bubble Reef',kind:'reef'},
  {id:'plinth-sign',x:0,z:.9,range:1.8,label:'Read the welcome sign',kind:'note',note:'welcome'},
  {id:'door-channel13',x:0,z:-5.6,range:1.8,label:'Try the Channel 13 door',kind:'door',door:'door-channel13'},
  {id:'door-hidden',x:-1.3,z:-10.2,range:1.6,label:'Look at the broken link',kind:'door',door:'door-hidden'},
  {id:'club-crt',x:-3.9,z:-15.4,range:2.2,label:'Examine the television',kind:'crt'},
  {id:'club-encounter-seat',x:-2.6,z:-15.2,range:1.8,label:'Look at the second sleeping bag',kind:'clubEncounter',encounter:'enc.club.saved_seat'},
  {id:'club-encounter-sign',x:1.3,z:-12.4,range:1.8,label:'Read the running order',kind:'clubEncounter',encounter:'enc.club.sign_rewrite'},
  {id:'club-encounter-hidden',x:-5.0,z:-10.2,range:1.8,label:'Watch the small screen',kind:'clubEncounter',encounter:'enc.club.hidden_viewing_room'},
  {id:'club-encounter-memo',x:-6.0,z:-16.4,range:1.4,label:'Read the staff memo',kind:'clubEncounter',encounter:'enc.club.documented_route'},
  {id:'door-archive',x:-6.1,z:-19.4,range:1.7,label:'Use the archive reader',kind:'door',door:'door-archive'},
  {id:'tape',x:-11,z:-16.5,range:1.7,label:'Take the final recording',kind:'tape'},
  {id:'logout',x:-15,z:-19.5,range:1.9,label:'Stand at the LOG OUT door',kind:'logout'},
  // Optional. Neither note changes a flag, a door or the objective.
  {id:'nightline-board',x:3.3,z:10.4,range:2.2,label:'Read the platform board',kind:'note',note:'nightline'},
  {id:'diner-note',x:22,z:20,range:2.4,label:'Read the table card',kind:'note',note:'diner'}
];
export const ECHO_TARGET={id:'club-crt',x:-4.2,z:-16.2,range:4.2,cone:.5};
export const SPAWN={x:0,z:6.6,yaw:0}; // yaw 0 looks north (-z)
export const CHECKPOINTS={lobby:{x:0,z:6.6,yaw:0},corridor:{x:0,z:-7.2,yaw:0},stage:{x:0,z:-14.9,yaw:0},archive:{x:-7.4,z:-19.4,yaw:Math.PI/2},vestibule:{x:3.3,z:10.2,yaw:Math.PI},nightline:{x:3.2,z:24,yaw:Math.PI},diner:{x:20,z:18,yaw:.8}};
export function solids(flags={}){const out=[...WALLS];for(const p of PROPS)out.push(p.box);for(const d of DOORS)if(d.flag&&!flags[d.flag])out.push(d.box);return out;}
export function canStand(x,z,flags={},r=PLAYER_RADIUS,list=null){for(const b of list||solids(flags)){const cx=Math.max(b[0],Math.min(x,b[2])),cz=Math.max(b[1],Math.min(z,b[3]));if((x-cx)**2+(z-cz)**2<r*r)return false;}return true;}
// Moves with wall sliding. Large steps are split so nothing can be tunnelled through.
export function stepMove(pos,dx,dz,flags={},list=null){const boxes=list||solids(flags),len=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(len/.1));let {x,z}=pos;for(let i=0;i<n;i++){const nx=x+dx/n,nz=z+dz/n;if(canStand(nx,z,flags,PLAYER_RADIUS,boxes))x=nx;if(canStand(x,nz,flags,PLAYER_RADIUS,boxes))z=nz;}return{x,z};}
export function roomAt(x,z){for(const r of Object.values(ROOMS)){const [a,b,c,d]=r.rect;if(x>=a&&x<=c&&z>=b&&z<=d)return r.id;}return null;}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// Line of sight against walls and closed doors only (furniture does not block reading a sign).
export function clearLine(a,b,flags={}){const boxes=[...WALLS];for(const d of DOORS)if(d.flag&&!flags[d.flag])boxes.push(d.box);const n=Math.ceil(dist(a,b)/.15);for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;for(const k of boxes)if(x>k[0]&&x<k[2]&&z>k[1]&&z<k[3])return false;}return true;}
// Grid search used by tests and by the objective compass.
export function reachable(from,to,flags={},cell=.2){const boxes=solids(flags),key=(i,j)=>`${i},${j}`,si=Math.round(from.x/cell),sj=Math.round(from.z/cell),q=[[si,sj]],seen=new Set([key(si,sj)]);for(let k=0;k<q.length&&k<200000;k++){const [i,j]=q[k],x=i*cell,z=j*cell;if(Math.hypot(x-to.x,z-to.z)<=(to.range||1)*.8)return true;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const ni=i+di,nj=j+dj,kk=key(ni,nj);if(seen.has(kk))continue;if(ni*cell<SEARCH.minX||ni*cell>SEARCH.maxX||nj*cell<SEARCH.minZ||nj*cell>SEARCH.maxZ)continue;if(!canStand(ni*cell,nj*cell,flags,PLAYER_RADIUS,boxes))continue;seen.add(kk);q.push([ni,nj]);}}return false;}
