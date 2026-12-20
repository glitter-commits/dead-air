import {SET_ART} from './assets.js';
import {MAP,SIZE,wallAt,floorAt,wrap,distance,SITES,POINTS,FLARES,dominant,variant} from './model.js';
const TAU=Math.PI*2;
// Non-colliding stage flats; story markers, map and collision remain unchanged.
const STAGE_DECOR=[
{x:3.6,y:5.1,tex:'kitchen',scale:1.9},{x:6.9,y:4.1,tex:'chairs',scale:.85},
{x:21.1,y:3.9,tex:'bed',scale:1.4},{x:18.5,y:5.8,tex:'moon',scale:.6,lift:.62},
{x:3.0,y:18.1,tex:'tree',scale:1.7},{x:6.4,y:17.3,tex:'garden',scale:1.5},
{x:21.8,y:17.9,tex:'tvs',scale:1.55},{x:18.6,y:17.8,tex:'lounge',scale:1.2},
{x:11.3,y:2.0,tex:'tvs',scale:1.3},{x:14.0,y:14.6,tex:'tvs',scale:.9}
];
function loadStageArt(props){
 for(const [key,uri] of Object.entries(SET_ART)){const img=new Image();img.onload=()=>{
 // Normalize the alpha bounds so the bottom of each model rests on the stage floor.
 const c=canvas(img.width,img.height),ctx=c.getContext('2d');ctx.drawImage(img,0,0);
 const d=ctx.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>36){x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);}
 if(x1>x0&&y1>y0){const t=canvas(x1-x0+1,y1-y0+1);t.getContext('2d').drawImage(c,x0,y0,t.width,t.height,0,0,t.width,t.height);props[key]=t;}
 };img.src=uri;}
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function rr(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function ellipse(c,x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
function poly(c,pts,fill){c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function text(c,t,x,y,size,col,font='Arial Black, Arial, sans-serif'){c.font=`bold ${size}px ${font}`;c.fillStyle=col;c.textAlign='center';c.fillText(t,x,y);}
function wallTexture(kind,axis='connection'){const t=canvas(128,128),c=t.getContext('2d');const colors=['','#655172','#b76032','#645383','#33747b','#617547'];c.fillStyle=colors[kind];c.fillRect(0,0,128,128);
  c.fillStyle='#10142635';c.fillRect(0,99,128,29);c.fillRect(0,0,128,8);c.fillRect(0,0,4,128);c.fillRect(124,0,4,128);
  c.fillStyle='#b6c8a01c';c.fillRect(7,12,114,2);c.fillRect(8,94,112,2);
  if(kind===1){for(let i=0;i<4;i++){rr(c,12+i*29,32,18,37,8,i%2?'#b67e414f':'#a89abb33');}text(c,{connection:'YOUR PLACE IS SAVED',certainty:'PLEASE STAY IN LINE',discovery:'LOOK BEHIND THE SET'}[axis],64,81,7,'#c6b0c4a0');}
  if(kind===2){c.fillStyle='#a1b09b';c.fillRect(0,82,128,13);c.fillStyle='#c3b696';for(let x=0;x<128;x+=16)c.fillRect(x,82,8,6);c.fillStyle='#65645f';for(let x=8;x<128;x+=16)c.fillRect(x,88,8,7);ellipse(c,60,45,38,23,'#d3954c');text(c,'SNACK',62,48,18,'#723c2e');text(c,'BREAK',62,65,10,'#74362b');}
  if(kind===3){for(let i=0;i<7;i++){const x=(i*43+14)%128,y=(i*31+20)%85;poly(c,[[x,y-6],[x+2,y-2],[x+7,y],[x+2,y+2],[x,y+6],[x-2,y+2],[x-7,y],[x-2,y-2]],'#b7a265');}ellipse(c,90,35,16,16,'#aaa790');ellipse(c,98,30,16,16,colors[kind]);c.fillStyle='#342f524f';c.fillRect(0,70,128,9);}
  if(kind===4){c.fillStyle='#2d454a';c.fillRect(14,19,101,58);rr(c,20,25,89,45,5,'#6b9f79');text(c,'ON AIR',64,53,17,'#203a3d');for(let i=0;i<9;i++){c.fillStyle=i%3?'#183840':'#bc9e5a';c.fillRect(17+i*11,84,5,9);}c.fillStyle='#233d41';c.fillRect(10,109,108,4);}
  if(kind===5){c.fillStyle='#455e4c';for(let i=0;i<5;i++){c.fillRect(i*29,0,7,128);ellipse(c,i*29+5,30,21,25,'#93a16c');}c.fillStyle='#cbaa64';c.fillRect(0,88,128,5);}
  let s=kind*76;for(let i=0;i<1400;i++){s=(s*1664525+1013904223)>>>0;const x=s%128;s=(s*1664525+1013904223)>>>0;const y=s%128;c.fillStyle=i%2?'#080f1817':'#e5dac70a';c.fillRect(x,y,1,2);}
  return t;
}
function propTexture(id,axis){const t=canvas(160,192),c=t.getContext('2d');
  if(id==='snack'){ellipse(c,80,171,65,10,'#050d1466');rr(c,12,113,136,34,9,'#566876');rr(c,20,116,120,13,6,'#a8a78c');for(let i=0;i<4;i++){rr(c,33+i*28,78,17,39,5,['#c17a4a','#597b80','#ac9870','#717f53'][i]);ellipse(c,41+i*28,78,8,3,'#d3b991');}rr(c,52,38,58,38,3,'#c5bda1');c.fillStyle='#b6753c';c.fillRect(62,46,38,22);}
  else if(id==='sleep'){ellipse(c,80,178,68,10,'#060b1566');rr(c,15,26,130,112,14,'#9c623d');rr(c,23,36,100,79,10,'#1b2e38');const g=c.createRadialGradient(69,69,0,69,69,55);g.addColorStop(0,'#8eac92');g.addColorStop(1,'#3a6864');c.fillStyle=g;c.fillRect(30,44,84,61);text(c,'STAY',73,69,14,'#203d3c');text(c,'TUNED',73,86,14,'#203d3c');for(let i=0;i<13;i++){c.fillStyle='#101e2b25';c.fillRect(30,46+i*4,84,1);}ellipse(c,134,57,4,4,'#d5ac6e');ellipse(c,134,76,4,4,'#e1bb7f');rr(c,28,139,102,12,3,'#5c4063');poly(c,[[31,151],[37,151],[36,178],[30,178]],'#3c2b46');poly(c,[[119,151],[125,151],[129,178],[123,178]],'#3c2b46');}
  else if(id==='garden'){poly(c,[[70,170],[74,70],[49,44],[52,36],[80,57],[106,28],[113,34],[87,72],[87,172]],'#75614c');for(const [x,y,r] of [[50,38,30],[89,26,32],[115,56,26],[64,76,30]])ellipse(c,x,y,r,r*.8,'#5e8965');for(let i=0;i<7;i++){const x=22+i*19,y=65+(i%3)*16;c.strokeStyle='#c1b37a';c.lineWidth=1;c.beginPath();c.moveTo(x,y-12);c.lineTo(x,y+19);c.stroke();poly(c,[[x,y+15],[x+5,y+23],[x+13,y+25],[x+5,y+29],[x,y+36],[x-5,y+29],[x-13,y+25],[x-5,y+23]],'#ceb379');}ellipse(c,80,177,68,10,'#050d1450');}
  else if(id==='booth'){rr(c,15,42,130,131,9,'#614e7d');rr(c,23,48,114,79,6,'#314b54');rr(c,30,55,100,60,4,'#83a489');text(c,'ARCHIVE',80,79,16,'#254a41');text(c,'0 0 0',80,101,17,'#22443e');for(let i=0;i<12;i++){c.fillStyle=i%3?'#ba9b68':'#d18f5a';c.fillRect(29+(i%6)*18,136+Math.floor(i/6)*15,10,9);}text(c,'13',80,32,27,'#bf965b');}
  else if(id==='exit'){rr(c,9,14,142,165,5,'#52685c');rr(c,17,23,126,30,4,'#9acb7e');text(c,'EXIT',80,46,24,'#21483a');rr(c,22,61,116,112,2,'#203a3e');c.fillStyle='#77937c';c.fillRect(77,61,5,112);c.fillStyle='#b6b18a';c.fillRect(43,118,24,4);c.fillRect(94,118,24,4);}
  else if(id==='poster'){rr(c,12,34,136,137,5,'#bd8552');rr(c,20,42,120,121,2,'#c9c0a1');text(c,'LAST SHIFT',80,62,14,'#534854');text(c,'2003',80,87,23,'#68537b');for(let i=0;i<6;i++){c.fillStyle='#8a8078';c.fillRect(36,101+i*8,87-(i%3)*12,2);}rr(c,34,139,90,15,3,'#8c9a72');text(c,'ARCHIVE: 3 SETS',80,150,8,'#324942');}
  else if(id==='flare'){rr(c,61,87,30,80,7,'#b78550');rr(c,60,82,32,17,5,'#a1ba77');ellipse(c,76,77,13,16,'#cee4a34f');text(c,'L',76,136,24,'#3a4c38');}
  else if(id==='lamp'){const g=c.createRadialGradient(80,70,0,80,70,65);g.addColorStop(0,'#abc78451');g.addColorStop(1,'#abc78400');c.fillStyle=g;c.fillRect(0,0,160,145);rr(c,71,55,18,110,5,'#42514b');rr(c,50,45,60,23,8,'#9cb484');}
  else if(id==='ghost'){c.globalAlpha=.9;ellipse(c,80,46,23,30,'#9db4ad');poly(c,[[59,66],[101,66],[119,159],[88,174],[80,151],[70,180],[40,158]],'#6c9494');c.fillStyle='#284b5a';c.fillRect(66,44,29,5);ellipse(c,80,130,17,40,'#689095');c.globalAlpha=1;}
  else if(id==='enemy'){
    const col=axis==='connection'?'#8f929d':axis==='certainty'?'#939d8a':'#9b8dac';
    ellipse(c,80,45,axis==='certainty'?21:16,23,col);poly(c,[[65,63],[94,63],[110,129],[87,138],[60,131]],col);
    poly(c,[[66,72],[57,72],[42,137],[50,140]],col);poly(c,[[94,72],[103,76],[124,136],[116,139]],col);
    poly(c,[[63,124],[79,129],[69,187],[57,187]],col);poly(c,[[83,128],[99,124],[108,187],[95,187]],col);
    if(axis==='discovery')ellipse(c,80,42,10,13,'#211a33');else if(axis==='certainty'){c.fillStyle='#494f55';c.fillRect(60,39,40,5);c.fillRect(78,23,5,44);}else{ellipse(c,74,42,2,3,'#313148');ellipse(c,86,42,2,3,'#313148');}
    for(let i=0;i<9;i++){c.fillStyle='#30304030';c.fillRect(55,79+i*5,47,1);}
  }
  return t;
}
export class Renderer{
  constructor(element,getState){this.canvas=element;this.getState=getState;this.width=matchMedia('(max-width:760px)').matches?440:880;this.height=Math.max(200,Math.min(1200,Math.round(this.width*innerHeight/innerWidth/2)*2));this.canvas.width=this.width;this.canvas.height=this.height;this.ctx=element.getContext('2d',{alpha:false});this.ctx.imageSmoothingEnabled=true;this.z=new Float32Array(this.width);this.floor=this.ctx.createImageData(this.width,this.height/2);this.wallThemes=Object.fromEntries(['connection','certainty','discovery'].map(axis=>[axis,[null,...[1,2,3,4,5].map(kind=>wallTexture(kind,axis))]]));this.walls=this.wallThemes.connection;this.props={};for(const id of ['snack','sleep','garden','booth','exit','poster','flare','lamp','ghost'])this.props[id]=propTexture(id);for(const a of ['connection','certainty','discovery'])this.props['enemy-'+a]=propTexture('enemy',a);loadStageArt(this.props);this.torch=true;this.camera=false;}
  render(time,walking=false){this.walls=this.wallThemes[dominant(this.getState())];const c=this.ctx,W=this.width,H=this.height,s=this.getState(),p=s.player,chase=s.phase==='chase',fov=Math.PI/2.7,plane=Math.tan(fov/2),projection=W/(2*plane),dx=Math.cos(p.angle),dy=Math.sin(p.angle),px=-dy*plane,py=dx*plane;
    const sky=c.createLinearGradient(0,0,0,H*.54);sky.addColorStop(0,chase?'#151022':'#1c1b2d');sky.addColorStop(1,chase?'#35324a':'#455862');c.fillStyle=sky;c.fillRect(0,0,W,H/2+2);
    const data=this.floor.data,palettes={'.':[49,50,68],d:[91,64,49],m:[57,43,80],p:[47,72,59],s:[36,66,72]};
    for(let y=0;y<H/2;y++){const dist=projection*.5/(y+1),sx=dist*(dx-px),sy=dist*(dy-py),stepX=dist*px*2/W,stepY=dist*py*2/W;let wx=p.x+sx,wy=p.y+sy;const attenuation=Math.max(.12,1/(1+dist*.14))*(this.torch?1:.55);
      for(let x=0;x<W;x++){const tile=floorAt(wx,wy),base=palettes[tile]||palettes['.'],tx=(Math.floor(wx*32)&31),ty=(Math.floor(wy*32)&31),checker=((Math.floor(wx*2)+Math.floor(wy*2))&1)?1:.85;const edge=tx<1||ty<1?.72:1;const shine=(x>W*.35&&x<W*.65)?1.1:1;const speckle=1-(((tx*73+ty*41+tx*ty*11)&15)/150);const amount=attenuation*checker*edge*shine*speckle;const idx=(y*W+x)*4;data[idx]=base[0]*amount+(chase?9:10);data[idx+1]=base[1]*amount+(chase?6:12);data[idx+2]=base[2]*amount+(chase?18:16);data[idx+3]=255;wx+=stepX;wy+=stepY;}}
    c.putImageData(this.floor,0,H/2);
    // Perspective ceiling tile seams and fluorescent strips; no strobe.
    c.save();c.globalAlpha=.22;c.translate(0,H/2);c.scale(1,-1);c.drawImage(this.canvas,0,H/2,W,H/2,0,0,W,H/2);c.restore();
    const topShade=c.createLinearGradient(0,0,0,H*.5);topShade.addColorStop(0,'#10101d9c');topShade.addColorStop(1,'#17142600');c.fillStyle=topShade;c.fillRect(0,0,W,H*.5);
    for(let x=0;x<W;x+=2){const cameraX=2*x/W-1,rx=dx+px*cameraX,ry=dy+py*cameraX;let mx=Math.floor(p.x),my=Math.floor(p.y),ddx=Math.abs(1/rx),ddy=Math.abs(1/ry),sx=rx<0?-1:1,sy=ry<0?-1:1,sdx=(rx<0?p.x-mx:mx+1-p.x)*ddx,sdy=(ry<0?p.y-my:my+1-p.y)*ddy,side=0,hit=0;
      for(let i=0;i<80;i++){if(sdx<sdy){sdx+=ddx;mx+=sx;side=0;}else{sdy+=ddy;my+=sy;side=1;}hit=wallAt(mx+.5,my+.5);if(hit)break;}
      const dist=Math.max(.05,side?sdy-ddy:sdx-ddx),height=projection/dist,bob=s.settings.reduceMotion?0:walking?Math.sin(time/145)*1.3:0,top=H/2-height/2+bob;
      let wallX=side?p.x+dist*rx:p.y+dist*ry;wallX-=Math.floor(wallX);let texX=Math.floor(wallX*128);if((!side&&rx>0)||(side&&ry<0))texX=127-texX;
      c.drawImage(this.walls[hit||1],texX,0,1,128,x,top,2,height);const beam=Math.max(.25,1-Math.abs(cameraX)*.7),shade=Math.min(.9,.25+dist*.048+(side?.12:0)+(this.torch?(1-beam)*.25:.32));c.fillStyle=chase?`rgba(13,9,29,${shade})`:`rgba(14,24,34,${shade})`;c.fillRect(x,top,2,height);this.z[x]=dist;this.z[x+1]=dist;
    }
    const objects=[...STAGE_DECOR,...POINTS.map(o=>({...o,tex:o.id==='snack'?'snack':o.id==='sleep'?'sleep':o.id==='garden'?'garden':o.id,scale:1})),...FLARES.filter(f=>!s.collected.includes(f.id)).map(f=>({...f,tex:'flare',scale:.58})),...[{x:10.7,y:4.4},{x:14.4,y:10.5},{x:10.5,y:18.5},{x:14.3,y:22.1}].map(o=>({...o,tex:'lamp',scale:1.1}))];
    if(chase&&!s.settings.assist&&!((s.elapsed<s.flareUntil)))objects.push({...s.enemy,tex:'enemy-'+dominant(s),scale:1.35});
    if(this.camera)for(const site of SITES)if(s.inspected.includes(site.id)&&!s.echoes.includes(site.id))objects.push({x:site.x+.08,y:site.y-.15,tex:'ghost',scale:1.15});
    objects.sort((a,b)=>distance(b,p)-distance(a,p));
    for(const o of objects){const d=distance(p,o),rel=wrap(Math.atan2(o.y-p.y,o.x-p.x)-p.angle),depth=d*Math.cos(rel);if(depth<.15||Math.abs(rel)>fov/2+.5||d>22)continue;const tex=this.props[o.tex];if(!tex)continue;const height=projection/depth*o.scale,width=height*tex.width/tex.height,screen=W/2+Math.tan(rel)/plane*W/2,left=screen-width/2,top=H/2+projection/depth*(.5-(o.lift||0))-height;c.globalAlpha=Math.max(.28,1-d*.065)*(this.torch?1:.58);for(let x=Math.max(0,Math.ceil(left));x<Math.min(W,left+width);x+=2){if(this.z[Math.min(W-1,x)]<depth-.1)continue;const tx=Math.max(0,Math.min(tex.width-1,Math.floor((x-left)/width*tex.width)));c.drawImage(tex,tx,0,1,tex.height,x,top,2,height);}c.globalAlpha=1;}
    // Directed flashlight, softer coloured stage spill and broadcast grain.
    const beamGlow=c.createRadialGradient(W*.5,H*.52,0,W*.5,H*.52,W*.49);
    beamGlow.addColorStop(0,this.torch?'#f5d89418':'#00000000');beamGlow.addColorStop(.48,'#00000000');beamGlow.addColorStop(1,this.torch?'#09071358':'#080610b8');c.fillStyle=beamGlow;c.fillRect(0,0,W,H);
    const vignette=c.createRadialGradient(W*.5,H*.51,H*.12,W*.5,H*.5,W*.66);vignette.addColorStop(0,'#08091a00');vignette.addColorStop(.7,'#070a1720');vignette.addColorStop(1,'#070a1780');c.fillStyle=vignette;c.fillRect(0,0,W,H);
    // Static is slow and faint. There are no full-screen flashes.
    c.fillStyle='#bdc3ac12';for(let i=0;i<38;i++){const drift=s.settings.reduceMotion?0:time*.003,x=(i*83+drift)%W,y=(i*43+drift*.6)%H;c.fillRect(x,y,1,1);}
    if(chase){c.fillStyle='#8e507617';c.fillRect(0,0,W,H);if(s.elapsed<s.flareUntil){const g=c.createRadialGradient(W*.72,H*.9,0,W*.72,H*.9,H*.8);g.addColorStop(0,'#d2bb743b');g.addColorStop(1,'#d2bb7400');c.fillStyle=g;c.fillRect(0,0,W,H);}}
    // A camera overlay is part of the fictional handset, not a real camera feed.
    if(this.camera){c.strokeStyle='#b4ce9b88';c.lineWidth=1;for(const [x,y,sx,sy] of [[W*.2,H*.2,1,1],[W*.8,H*.2,-1,1],[W*.2,H*.8,1,-1],[W*.8,H*.8,-1,-1]]){c.beginPath();c.moveTo(x+sx*16,y);c.lineTo(x,y);c.lineTo(x,y+sy*16);c.stroke();}text(c,'CAM 01   /   02:17',W/2,H*.16,10,'#b6cbaa','monospace');}
    const close=SITES.find(site=>distance(p,site)<3&&s.inspected.includes(site.id)&&!s.echoes.includes(site.id));if(close&&!this.camera){const g=c.createRadialGradient(W*.5,H*.48,0,W*.5,H*.48,H*.55);g.addColorStop(0,'#abce8310');g.addColorStop(1,'#abce8300');c.fillStyle=g;c.fillRect(0,0,W,H);}
    this.canvas.style.filter=`brightness(${s.settings.brightness})`;
  }
  mapHTML(s){const size=330,cell=size/SIZE;let body=`<rect width="330" height="330" rx="15" fill="#172126"/>`;
    for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const wall=wallAt(x+.5,y+.5);if(!wall)body+=`<rect x="${x*cell}" y="${y*cell}" width="${cell+.2}" height="${cell+.2}" fill="${{d:'#9a633e',m:'#655285',p:'#63794d',s:'#3b7680'}[floorAt(x+.5,y+.5)]||'#344550'}"/>`;}
    for(const p of POINTS.filter(p=>p.id!=='poster')){const col=s.echoes.includes(p.id)?'#b2cf8b':p.id==='exit'?'#b2cf8b':'#efb06b';body+=`<circle cx="${p.x*cell}" cy="${p.y*cell}" r="5" fill="${col}"/>`;}
    const x=s.player.x*cell,y=s.player.y*cell,dx=Math.cos(s.player.angle),dy=Math.sin(s.player.angle);body+=`<circle cx="${x}" cy="${y}" r="5" fill="#d5c8fa"/><path d="M${x+dx*17},${y+dy*17}L${x-dy*5},${y+dx*5}L${x+dy*5},${y-dx*5}Z" fill="#d5c8fa"/>`;
    return`<svg class="floor-map" viewBox="0 0 330 330" role="img" aria-label="Studio floor plan. Snack Break is north-west, Midnight Club north-east, Wish Garden south-west, Control south-east. The lobby exit is north.">${body}</svg>`;
  }
}

