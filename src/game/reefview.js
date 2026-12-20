// Draws Bubble Reef on a 2D canvas. Rules live in core/reef.js; this is only the picture.
import {REEF} from '../core/content.js';
import {DECOR_SLOTS} from '../core/reef.js';
const W=640,H=400,SAND=330;
export function slotAt(x){return Math.max(0,Math.min(DECOR_SLOTS-1,Math.floor(x/W*DECOR_SLOTS)));}
export function createReefView(canvas){canvas.width=W;canvas.height=H;const g=canvas.getContext('2d'),pellets=[],bubbles=[];let t=0;
  function shape(c,x,y,s,a,ghost){g.save();g.translate(x,y);g.rotate(Math.sin(a)*.2);g.fillStyle=ghost?'rgba(225,238,245,.75)':c.color;g.strokeStyle='#120a1f';g.lineWidth=3;g.beginPath();
    switch(c.shape){case 'tri':g.moveTo(s,0);g.lineTo(-s,-s*.8);g.lineTo(-s,s*.8);g.closePath();break;case 'ring':g.arc(0,0,s,0,7);g.moveTo(s*.45,0);g.arc(0,0,s*.45,0,7,true);break;case 'square':g.rect(-s*.8,-s*.8,s*1.6,s*1.6);break;case 'zig':g.moveTo(-s,-s*.5);g.lineTo(-s*.3,s*.5);g.lineTo(s*.3,-s*.5);g.lineTo(s,s*.5);g.lineTo(s,s*.9);g.lineTo(s*.3,0);g.lineTo(-s*.3,s);g.lineTo(-s,0);g.closePath();break;case 'diamond':g.moveTo(0,-s);g.lineTo(s,0);g.lineTo(0,s);g.lineTo(-s,0);g.closePath();break;default:for(let i=0;i<3;i++){g.moveTo(-s+i*s+s*.4,0);g.arc(-s+i*s,0,s*.4,0,7);}}
    g.fill('evenodd');g.stroke();g.fillStyle='#120a1f';g.beginPath();g.arc(s*.35,-s*.2,2.6,0,7);g.fill();g.restore();}
  function decor(id,slot){const x=(slot+.5)*W/DECOR_SLOTS,y=SAND;g.save();g.translate(x,y);g.lineWidth=3;g.strokeStyle='#120a1f';if(id==='castle'){g.fillStyle='#c9a36a';g.fillRect(-34,-50,68,50);g.strokeRect(-34,-50,68,50);for(const dx of [-34,-10,14]){g.fillRect(dx,-64,20,14);g.strokeRect(dx,-64,20,14);}g.fillStyle='#120a1f';g.fillRect(-9,-24,18,24);}else if(id==='antenna'){g.beginPath();g.moveTo(0,0);g.lineTo(0,-70);g.moveTo(-22,-48);g.lineTo(22,-48);g.moveTo(-14,-60);g.lineTo(14,-60);g.stroke();g.fillStyle='#ff5a4a';g.beginPath();g.arc(0,-74,6,0,7);g.fill();g.stroke();}else{g.fillStyle='#ff7ad9';g.beginPath();g.arc(0,-4,34,Math.PI,0);g.closePath();g.fill();g.stroke();g.fillStyle='#120a1f';g.beginPath();g.arc(0,-14,10,0,7);g.fill();}g.restore();}
  function draw(r,dt,reduce){t+=dt;const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#0f7f9c');grad.addColorStop(1,'#073848');g.fillStyle=grad;g.fillRect(0,0,W,H);g.fillStyle='#e6c98a';g.fillRect(0,SAND,W,H-SAND);g.fillStyle='rgba(0,0,0,.08)';for(let i=0;i<40;i++)g.fillRect((i*97)%W,SAND+8+(i*31)%60,6,3);
    if(r.step==='decor'&&r.decor){g.strokeStyle='rgba(255,255,255,.7)';g.setLineDash([8,8]);for(let i=0;i<DECOR_SLOTS;i++)g.strokeRect(i*W/DECOR_SLOTS+10,SAND-70,W/DECOR_SLOTS-20,70);g.setLineDash([]);}
    if(r.slot!==null&&r.decor)decor(r.decor,r.slot);
    if(!reduce&&Math.floor(t*2)!==Math.floor((t-dt)*2))bubbles.push({x:60+((t*137)%1)*520,y:SAND,r:3+((t*59)%1)*5});
    for(const b of bubbles){b.y-=dt*40;g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=2;g.beginPath();g.arc(b.x+Math.sin(b.y/20)*4,b.y,b.r,0,7);g.stroke();}while(bubbles.length&&bubbles[0].y<-10)bubbles.shift();
    const row=['anomaly','choice','reward','done'].includes(r.step);
    pellets.forEach((p,i)=>{if(row){const tx=250+i*24,ty=SAND-10;p.x+=(tx-p.x)*Math.min(1,dt*1.5);p.y+=(ty-p.y)*Math.min(1,dt*1.5);}else p.y=Math.min(SAND-8,p.y+dt*60);g.fillStyle='#ffd23f';g.strokeStyle='#120a1f';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,6,0,7);g.fill();g.stroke();});
    if(row){g.fillStyle='rgba(255,255,255,.92)';g.font='bold 26px "Trebuchet MS",Verdana,sans-serif';g.textAlign='center';g.fillText('13 STILL ON',W/2,SAND-34);}
    const speed=reduce?.25:1;r.picked.forEach((id,i)=>{const c=REEF.creatures.find(c=>c.id===id),a=t*speed*(.5+i*.17)+i*2.1;shape(c,W/2+Math.cos(a)*(170-i*30),150+i*40+Math.sin(a*1.4)*30,20,a);});
    if(row){const a=t*speed*.4;shape({shape:'ring',color:'#fff'},W/2+Math.cos(a)*90,SAND-70+Math.sin(a*2)*8,17,a,true);}
    g.fillStyle='#120a1f';g.fillRect(W-208,10,198,34);g.fillStyle='#b6f000';g.font='bold 18px "Trebuchet MS",Verdana,sans-serif';g.textAlign='left';g.fillText(`${row?4:r.picked.length} friends in your reef`,W-198,33);
    if(r.step==='reward'){g.fillStyle='#fff3d6';g.strokeStyle='#120a1f';g.lineWidth=3;const y=70+Math.sin(t*2)*(reduce?0:5);g.fillRect(W/2-50,y,100,62);g.strokeRect(W/2-50,y,100,62);g.fillStyle='#3a2466';g.font='bold 13px "Trebuchet MS",Verdana,sans-serif';g.textAlign='center';g.fillText('BACKSTAGE',W/2,y+26);g.fillText('PASS',W/2,y+44);}}
  return{draw,dropPellet(x){pellets.push({x:Math.max(20,Math.min(W-20,x)),y:20});},reset(){pellets.length=0;},pelletCount:()=>pellets.length,W,H,SAND};}
