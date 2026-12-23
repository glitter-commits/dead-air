// Procedural Web Audio soundscape. Every cue and every atmosphere band also returns a caption.
import {soundscapeMix} from '../core/atmosphere.js';
let ctx=null,master=null,enabled=true,volume=.7,bed=null,lastBand='',captionHold=0;
export const CAPTIONS={
  chime:'[login chime, slightly slow]',click:'',door:'[a door slides open]',bubble:'[bubbles]',
  static:'[television static]',record:'[camera shutter, tape whirr]',tape:'[a cassette clicks into its box]',
  ending:'[the hum stops]',pet:'[a small happy hum]',anomaly:'[the room tone drops a note]',
  heartbeat:'[a slow heartbeat under the static]',breach:'[signal breach: icy static floods the channel]',
  stabilise:'[the picture locks; the static thins]',safe:'[soft CRT hum and a far treehouse music box]',
  uneasy:'[the music box slows; a low drone rises under the static]',otherworld:'[sub-bass drone, icy wind-static and radio crackle]'
};
function ensure(){if(!enabled)return null;if(!ctx){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return null;ctx=new A();master=ctx.createGain();master.gain.value=volume*.5;master.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;}
function stopBed(){if(!bed)return;try{bed.stop();}catch{}bed=null;}
export function configure(s){enabled=!!s.audio;volume=s.volume;if(master)master.gain.value=enabled?volume*.5:0;if(!enabled)stopBed();}
function tone(freq,dur,type='sine',gain=.2,slide=0,delay=0){const c=ensure();if(!c)return;const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.linearRampToValueAtTime(freq+slide,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.03);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.05);}
function noise(dur,gain=.12,cut=1800){const c=ensure();if(!c)return;const n=Math.floor(c.sampleRate*dur),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);let seed=7;for(let i=0;i<n;i++){seed=(seed*16807)%2147483647;d[i]=(seed/2147483647*2-1)*(1-i/n);}const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();f.type='lowpass';f.frequency.value=cut;g.gain.value=gain;src.buffer=buf;src.connect(f).connect(g).connect(master);src.start();}
function makeNoise(c,seconds=2){const n=Math.floor(c.sampleRate*seconds),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);let seed=19;for(let i=0;i<n;i++){seed=(seed*16807)%2147483647;d[i]=seed/2147483647*2-1;}const src=c.createBufferSource();src.buffer=buf;src.loop=true;return src;}
function startBed(c){
  const crt=c.createOscillator(),crtG=c.createGain();crt.type='sine';crt.frequency.value=58;crtG.gain.value=0;crt.connect(crtG).connect(master);crt.start();
  const boxA=c.createOscillator(),boxB=c.createOscillator(),boxG=c.createGain();boxA.type='triangle';boxB.type='sine';boxA.frequency.value=392;boxB.frequency.value=394.6;boxG.gain.value=0;boxA.connect(boxG);boxB.connect(boxG);boxG.connect(master);boxA.start();boxB.start();
  const tree=c.createOscillator(),treeG=c.createGain();tree.type='triangle';tree.frequency.value=196;treeG.gain.value=0;tree.connect(treeG).connect(master);tree.start();
  const drone=c.createOscillator(),droneG=c.createGain();drone.type='sine';drone.frequency.value=36;droneG.gain.value=0;drone.connect(droneG).connect(master);drone.start();
  const windSrc=makeNoise(c,2.4),windF=c.createBiquadFilter(),windG=c.createGain();windF.type='bandpass';windF.frequency.value=740;windF.Q.value=.7;windG.gain.value=0;windSrc.connect(windF).connect(windG).connect(master);windSrc.start();
  const radioSrc=makeNoise(c,1.6),radioF=c.createBiquadFilter(),radioG=c.createGain();radioF.type='highpass';radioF.frequency.value=1800;radioG.gain.value=0;radioSrc.connect(radioF).connect(radioG).connect(master);radioSrc.start();
  const heart=c.createOscillator(),heartG=c.createGain();heart.type='sine';heart.frequency.value=48;heartG.gain.value=0;heart.connect(heartG).connect(master);heart.start();
  bed={crt,crtG,boxA,boxB,boxG,tree,treeG,drone,droneG,windSrc,windG,radioSrc,radioG,heart,heartG,t:0,
    stop(){for(const n of [crt,boxA,boxB,tree,drone,windSrc,radioSrc,heart])try{n.stop();}catch{}}};
}
export function play(cue){switch(cue){case 'chime':[523,659,784].forEach((f,i)=>tone(f*.94,.5,'triangle',.16,-6,i*.19));break;case 'click':tone(880,.06,'square',.05);break;case 'door':noise(.7,.1,700);tone(90,.7,'sine',.14,40);break;case 'bubble':[400,620,510].forEach((f,i)=>tone(f,.12,'sine',.1,220,i*.09));break;case 'static':noise(.5,.1,4200);break;case 'record':noise(.12,.16,5000);tone(180,.5,'sawtooth',.04,30,.1);break;case 'tape':tone(140,.08,'square',.1);tone(110,.1,'square',.1,0,.1);break;case 'pet':tone(660,.25,'sine',.12,90);tone(880,.3,'sine',.1,-60,.2);break;case 'anomaly':tone(196,1.4,'sine',.14,-22);break;case 'ending':tone(220,2.2,'sine',.12,-110);stopBed();break;case 'heartbeat':tone(52,.18,'sine',.16);tone(46,.22,'sine',.12,0,.22);break;case 'breach':noise(1.1,.16,5200);tone(42,1.2,'sine',.18,-8);break;case 'stabilise':tone(220,.4,'triangle',.1,40);noise(.25,.06,900);break;}return CAPTIONS[cue]||'';}
export function setAtmosphere(atm,dt=0){
  const mix=soundscapeMix(atm,{muted:!enabled});
  const c=ensure();if(!c)return mix.caption;
  if(!bed)startBed(c);
  const t=c.currentTime;bed.t+=dt;
  const pulse=.5+.5*Math.sin(bed.t*(atm?.dread>.5?2.4:1.3));
  bed.crtG.gain.setTargetAtTime(mix.crt*.04,t,.4);
  bed.treeG.gain.setTargetAtTime(mix.treehouse*.03,t,.5);
  bed.boxG.gain.setTargetAtTime(mix.musicBox*.028,t,.6);
  bed.boxA.frequency.setTargetAtTime(392-atm.dread*18,t,.8);
  bed.boxB.frequency.setTargetAtTime(394.6+atm.dread*7,t,.8);
  bed.droneG.gain.setTargetAtTime(mix.drone*.07,t,.7);
  bed.drone.frequency.setTargetAtTime(36-atm.dread*8,t,.8);
  bed.windG.gain.setTargetAtTime(mix.wind*.05,t,.5);
  bed.radioG.gain.setTargetAtTime(mix.radio*.045*(.6+.4*pulse),t,.2);
  bed.heartG.gain.setTargetAtTime(mix.heartbeat*.05*pulse,t,.15);
  const band=atm?.captionBand||'safe';
  let caption='';
  if(band!==lastBand){caption=CAPTIONS[band]||mix.caption;lastBand=band;captionHold=6;}
  else if(captionHold>0)captionHold-=dt;
  return caption;
}
export function setHum(level){setAtmosphere({dread:clamp01(level),weights:{warm:.2,curious:.2,indexed:.2,neutral:.4},proximity:0,captionBand:level<.22?'safe':level<.55?'uneasy':'otherworld'});}
function clamp01(v){return Math.max(0,Math.min(1,v));}
export function unlock(){ensure();}
export function resetCaptions(){lastBand='';captionHold=0;}

// The desk shares the master mute and volume. Its own switch always starts off.
export function startReceiver() {
  const c = ensure();
  if (!c) return null;
  const bus = c.createGain();
  bus.connect(master);
  const staticSource = makeNoise(c), filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  const hiss = c.createGain(), hum = c.createGain(), carrier = c.createOscillator();
  hiss.gain.value = hum.gain.value = 0;
  staticSource.connect(filter).connect(hiss).connect(bus);
  carrier.connect(hum).connect(bus);
  staticSource.start();
  carrier.start();
  return {
    tune({dial, strength}, chime) {
      const t = c.currentTime;
      hiss.gain.setTargetAtTime(.14 * (1-strength), t, .035);
      hum.gain.setTargetAtTime(.015 + .055 * strength, t, .035);
      carrier.frequency.setTargetAtTime(90 + (dial-880)*.3, t, .02);
      if (!chime) return;
      [440, 660].forEach((frequency, i) => {
        const note = c.createOscillator(), level = c.createGain(), at = t+i*.09;
        note.frequency.value = frequency;
        level.gain.setValueAtTime(0, at);
        level.gain.linearRampToValueAtTime(.12, at+.012);
        level.gain.exponentialRampToValueAtTime(.0001, at+.36);
        note.connect(level).connect(bus);
        note.start(at);
        note.stop(at+.37);
      });
    },
    stop() {
      const t = c.currentTime;
      bus.gain.setTargetAtTime(0, t, .006);
      carrier.stop(t+.05);
      staticSource.stop(t+.05);
      carrier.onended = () => bus.disconnect();
    }
  };
}
