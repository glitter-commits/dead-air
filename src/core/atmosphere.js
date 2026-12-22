// Profile-driven atmosphere for The Last Login. Pure rules: no DOM, no three.js, no Web Audio.
// Mood never opens a door, never picks an encounter and never writes profile evidence.
import {clamp} from './rng.js';
import {activeSummary} from './profile.js';
import {storyAxes} from './state.js';

export const PALETTES={
  warm:{fog:0xc4843a,sky:0x3a2410,hemiSky:0xffe2b8,hemiGround:0x6a3a18,flash:0xffe0b0,wall:0xff9a3c,trim:0x19d3c5,hud:'amber',label:'warm nostalgic amber'},
  curious:{fog:0x7aa4c4,sky:0x0c1824,hemiSky:0xc8e4f4,hemiGround:0x1a3040,flash:0xd4f0ff,wall:0x8aa8bc,trim:0xb8d8ea,hud:'frost',label:'icy frost-blue static'},
  indexed:{fog:0x5a3a78,sky:0x140c22,hemiSky:0xd4c4ff,hemiGround:0x2a1840,flash:0xe0d4ff,wall:0x4a2a7a,trim:0xc9a0ff,hud:'violet',label:'dead-channel violet'},
  neutral:{fog:0x1b1030,sky:0x0c0716,hemiSky:0xfff2e0,hemiGround:0x3a2466,flash:0xfff0d0,wall:0xff9a3c,trim:0x19d3c5,hud:'treehouse',label:'lost-lobby dusk'}
};
export const SIGNAGE={
  warm:['TREEHOUSE HOURS','pet care · still open'],
  curious:['CAM 0','no signal · keep looking'],
  indexed:['RUNNING ORDER','file 13 · do not skip'],
  neutral:['KIDSTATIC WORLD','the lost lobby']
};
const INTENSITY=[.35,.7,1];
const hexRgb=n=>[(n>>16)&255,(n>>8)&255,n&255];
export function mixHex(a,b,t){const A=hexRgb(a),B=hexRgb(b),u=clamp(t,0,1);return((Math.round(A[0]+(B[0]-A[0])*u)<<16)|(Math.round(A[1]+(B[1]-A[1])*u)<<8)|Math.round(A[2]+(B[2]-A[2])*u));}
export function chapterProgress(flags={}){return((flags.lobbyAnomaly?1:0)+(flags.reefDone?1:0)+(flags.echoRecorded?1:0)+(flags.clubResponded?1:0)+(flags.tape?1:0))/5;}
export function moodWeights({summary,axes,adaptive}={}){
  if(!adaptive)return{warm:0,curious:0,indexed:0,neutral:1};
  const vars=summary?.vars||{},dims=summary?.dims||{},ax=axes||{connection:0,certainty:0,discovery:0};
  const total=(ax.connection||0)+(ax.certainty||0)+(ax.discovery||0),any=total>0,share=k=>any?(ax[k]||0)/total:1/3;
  const tf=dims.TF?.score||0,sn=dims.SN?.score||0;
  const warm=clamp(share('connection')*.7+(vars.nostalgia?.value||0)*.35+(vars.attachment?.value||0)*.3+Math.max(0,-tf)*.25,0,1.4);
  const curious=clamp(share('discovery')*.7+(vars.oddity?.value||0)*.35+(vars.exploration?.value||0)*.3+Math.max(0,-sn)*.25,0,1.4);
  const indexed=clamp(share('certainty')*.7+(vars.structure?.value||0)*.35+Math.max(0,sn)*.15+Math.max(0,tf)*.15,0,1.4);
  const sum=warm+curious+indexed;if(sum<.08)return{warm:0,curious:0,indexed:0,neutral:1};
  return{warm:+(warm/sum).toFixed(3),curious:+(curious/sum).toFixed(3),indexed:+(indexed/sum).toFixed(3),neutral:0};
}
export function leadingMood(weights){return[['warm',weights.warm],['curious',weights.curious],['indexed',weights.indexed],['neutral',weights.neutral]].reduce((a,b)=>b[1]>a[1]?b:a)[0];}
export function proximityOf(state,nearAnomaly=false){
  const f=state.flags||{},p=state.player||{x:0,z:0};
  let d=0;
  if(nearAnomaly)d=Math.max(d,.85);
  if(f.crtExamined&&!f.echoRecorded){const dist=Math.hypot(p.x+4.2,p.z+16.2);d=Math.max(d,clamp(1-dist/6,0,1));}
  if(f.lobbyAnomaly&&!f.reefDone){const dist=Math.hypot(p.x+6.6,p.z-2.1);d=Math.max(d,clamp(1-dist/5,0,.7));}
  return +d.toFixed(3);
}
export function breachPlan(state,room){
  if(state.flags?.signalStabilised)return{ready:false,reason:'already stabilised'};
  if((state.settings?.intensity??1)===0)return{ready:false,reason:'gentle'};
  if(!state.flags?.reefDone)return{ready:false,reason:'too early'};
  if(room!=='corridor'&&room!=='stage')return{ready:false,reason:'wrong room'};
  const noSudden=!!state.settings?.noSudden;
  return{ready:true,holdMs:noSudden?4200:2400,autoMs:noSudden?14000:9000,caption:'[signal breach: icy static floods the channel]',hint:noSudden?'Hold STABILISE until the picture settles.':'The channel is tearing. Hold STABILISE, or tap it until the bar fills.'};
}
export function readAtmosphere(state,{room='lobby',nearAnomaly=false,cameraRaised=false,breach=false}={}){
  const adaptive=state.profile?.consent===true&&state.profile?.adaptive;
  const summary=activeSummary(state.profile||{});
  const axes=adaptive?storyAxes(state):{connection:0,certainty:0,discovery:0};
  const weights=moodWeights({summary,axes,adaptive});
  const mood=leadingMood(weights);
  const intensity=clamp(state.settings?.intensity??1,0,2);
  const progress=chapterProgress(state.flags);
  const proximity=proximityOf(state,nearAnomaly);
  const bleed=breach?.55:cameraRaised?.22:0;
  const dread=clamp(progress*INTENSITY[intensity]+proximity*.28+bleed+(weights.curious*.12)+(weights.indexed*.06),0,1);
  const lead=PALETTES[mood];
  const fog=mixHex(lead.fog,PALETTES.curious.fog,dread*.55+(breach?.35:0));
  const flash=mixHex(lead.flash,0xb8e4ff,dread*.65);
  const wall=mixHex(lead.wall,PALETTES.curious.wall,dread*.35+(breach?.25:0));
  const trim=mixHex(lead.trim,PALETTES.curious.trim,dread*.3);
  const hemiSky=mixHex(lead.hemiSky,0x9ec4dc,dread*.4);
  const sky=mixHex(lead.sky,0x081018,dread*.5);
  const fogNear=+(16-dread*8-weights.curious*3-(breach?3:0)).toFixed(2);
  const fogFar=+(48-dread*16-weights.curious*6-(breach?8:0)).toFixed(2);
  const otherworld=clamp(dread*.7+(breach?1:0)+(cameraRaised?.35:0)+proximity*.4,0,1);
  return{
    mood,weights,adaptive,progress:+progress.toFixed(3),dread:+dread.toFixed(3),proximity,otherworld:+otherworld.toFixed(3),
    fog,sky,hemiSky,hemiGround:PALETTES[mood].hemiGround,flash,wall,trim,
    fogNear:Math.max(4,fogNear),fogFar:Math.max(12,fogFar),
    flashIntensity:12+dread*8+(room==='lobby'?2:0),
    hemiIntensity:(.38-dread*.16)*(state.settings?.brightness??1),
    roomLight:(room==='lobby'?.58:.28)*(1-dread*.4),
    flicker:proximity>.35||cameraRaised||breach,
    signage:SIGNAGE[mood],
    pet:{bob:mood==='warm'?1.15:mood==='curious'?.7:1,pale:weights.curious*.55+dread*.25,hide:weights.curious>.55&&dread>.45},
    hud:PALETTES[mood].hud,
    captionBand:dread<.22?'safe':dread<.55?'uneasy':'otherworld'
  };
}
export function soundscapeMix(atm,{muted=false}={}){
  if(muted)return{treehouse:0,crt:0,musicBox:0,drone:0,wind:0,radio:0,heartbeat:0,caption:''};
  const dread=atm?.dread??0,w=atm?.weights||{warm:0,curious:0,neutral:1},prox=atm?.proximity??0;
  const treehouse=clamp(1-dread*1.15,0,1);
  const musicBox=clamp((w.warm*.7+w.neutral*.35+0.15)*(1-dread),0,1);
  const drone=clamp(dread*.95,0,1);
  const wind=clamp(dread*(.45+w.curious*.55),0,1);
  const radio=clamp(prox*.9+dread*.15,0,1);
  const heartbeat=dread>.22?clamp((dread-.22)*1.25,0,1):0;
  const crt=clamp(.28+treehouse*.22+dread*.1,0,1);
  const caption=dread<.22?'[soft CRT hum and a far treehouse music box]':dread<.55?'[the music box slows; a low drone rises under the static]':'[sub-bass drone, icy wind-static and radio crackle]';
  return{treehouse:+treehouse.toFixed(3),crt:+crt.toFixed(3),musicBox:+musicBox.toFixed(3),drone:+drone.toFixed(3),wind:+wind.toFixed(3),radio:+radio.toFixed(3),heartbeat:+heartbeat.toFixed(3),caption};
}
