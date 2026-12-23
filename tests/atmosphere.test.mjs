import {test} from 'node:test';
import assert from 'node:assert/strict';
import {moodWeights,leadingMood,readAtmosphere,soundscapeMix,breachPlan,PALETTES,chapterProgress} from '../src/core/atmosphere.js';
import {summarise,neutralSummary,QUIZ,newProfile,answerQuiz} from '../src/core/profile.js';
import * as G from '../src/core/state.js';
import {fresh,walkTo,item,playReef} from './helpers.mjs';

const fill=(signs)=>{const p=newProfile();p.consent=true;for(const q of QUIZ)answerQuiz(p,q.id,signs[q.dim]);return summarise(p);};
const warmSummary=()=>fill({EI:1,SN:1,TF:-1,JP:1});
const curiousSummary=()=>fill({EI:-1,SN:-1,TF:1,JP:-1});

test('warm, curious and neutral profiles produce distinct mood weights',()=>{
  const warm=moodWeights({summary:warmSummary(),axes:{connection:6,certainty:1,discovery:0},adaptive:true});
  const curious=moodWeights({summary:curiousSummary(),axes:{connection:0,certainty:1,discovery:6},adaptive:true});
  const indexed=moodWeights({summary:fill({EI:-1,SN:1,TF:1,JP:1}),axes:{connection:0,certainty:6,discovery:1},adaptive:true});
  const neutral=moodWeights({summary:neutralSummary(),axes:{connection:0,certainty:0,discovery:0},adaptive:false});
  assert.equal(leadingMood(warm),'warm');assert.equal(leadingMood(curious),'curious');assert.equal(leadingMood(indexed),'indexed');assert.equal(leadingMood(neutral),'neutral');
  assert.ok(warm.warm>warm.curious);assert.ok(curious.curious>curious.warm);assert.equal(neutral.neutral,1);
});
test('adaptation off keeps the world on the neutral palette even after warm quiz answers',()=>{
  const s=fresh({quiz:{EI:1,SN:1,TF:-1,JP:1}});s.profile.adaptive=false;
  const a=readAtmosphere(s,{room:'lobby'});assert.equal(a.mood,'neutral');assert.equal(a.adaptive,false);assert.equal(a.hud,'treehouse');
});
test('warm playthrough tints fog amber; curious playthrough tints fog frost-blue',()=>{
  const warm=fresh({quiz:{EI:1,SN:1,TF:-1,JP:1}});
  walkTo(warm,item('pet'));G.petFirst(warm,'ev.pet.greet');G.petRoute(warm,'ev.pet.follow');
  const lobbyIt=item('anomaly-friend');
  const curious=fresh({quiz:{EI:-1,SN:-1,TF:1,JP:-1},pet:'quark'});
  const w=readAtmosphere(warm,{room:'lobby'}),c=readAtmosphere(curious,{room:'lobby'});
  assert.equal(w.mood,'warm');assert.equal(c.mood,'curious');
  assert.notEqual(w.fog,c.fog);assert.notEqual(w.flash,c.flash);
  assert.ok(((w.fog>>16)&255)>((c.fog>>16)&255),'warm fog is redder than frost fog');
  assert.ok((c.fog&255)>((w.fog)&255)-20);
  assert.deepEqual(w.signage,['TREEHOUSE HOURS','pet care · still open']);
  assert.deepEqual(c.signage,['CAM 0','no signal · keep looking']);
  assert.equal(w.hud,'amber');assert.equal(c.hud,'frost');
});
test('dread, fog and flashlight grow colder as the chapter advances',()=>{
  const s=fresh({quiz:{EI:-1,SN:-1,TF:1,JP:-1}});
  const start=readAtmosphere(s,{room:'lobby'});
  s.flags.lobbyAnomaly=true;s.flags.reefDone=true;s.flags.echoRecorded=true;s.flags.clubResponded=true;s.flags.tape=true;
  const late=readAtmosphere(s,{room:'archive',cameraRaised:true});
  assert.ok(late.dread>start.dread);assert.ok(late.fogFar<start.fogFar);assert.ok(late.otherworld>start.otherworld);
  assert.ok(late.flashIntensity>start.flashIntensity);
  assert.equal(chapterProgress(s.flags),1);
});
test('soundscape crossfades from treehouse music box to drones as dread rises, and mute silences every stem',()=>{
  const safe=soundscapeMix({dread:.05,weights:{warm:.8,curious:.1,indexed:.1,neutral:0},proximity:0});
  const dread=soundscapeMix({dread:.9,weights:{warm:.1,curious:.8,indexed:.1,neutral:0},proximity:.7});
  assert.ok(safe.treehouse>safe.drone);assert.ok(safe.musicBox>dread.musicBox);assert.ok(dread.drone>safe.drone);assert.ok(dread.wind>safe.wind);assert.ok(dread.radio>safe.radio);assert.ok(dread.heartbeat>0);
  const muted=soundscapeMix({dread:.9,weights:{warm:0,curious:1,indexed:0,neutral:0},proximity:1},{muted:true});
  for(const k of ['treehouse','crt','musicBox','drone','wind','radio','heartbeat'])assert.equal(muted[k],0);
  assert.match(safe.caption,/music box/);assert.match(dread.caption,/drone/);
});
test('signal breach waits for the reef, skips gentle intensity, and never starts in the lobby',()=>{
  const s=fresh();assert.equal(breachPlan(s,'corridor').ready,false);
  s.flags.lobbyAnomaly=true;walkTo(s,item('reef'));playReef(s,'ev.reef.count');
  assert.equal(breachPlan(s,'lobby').ready,false);assert.equal(breachPlan(s,'corridor').ready,true);
  s.settings.intensity=0;assert.equal(breachPlan(s,'corridor').ready,false);assert.equal(breachPlan(s,'corridor').reason,'gentle');
  s.settings.intensity=1;s.settings.noSudden=true;const slow=breachPlan(s,'stage');assert.equal(slow.ready,true);assert.ok(slow.holdMs>2400);
  assert.equal(G.stabiliseSignal(s).ok,true);assert.equal(s.flags.signalStabilised,true);assert.equal(breachPlan(s,'corridor').ready,false);
  assert.equal(G.stabiliseSignal(s).ok,false);
  const before=JSON.stringify(s.profile);G.stabiliseSignal(s);assert.equal(JSON.stringify(s.profile),before,'stabilising does not touch the profile');
});
test('stabilised flag is repaired on saves that never finished the reef',()=>{
  const raw=JSON.parse(G.serialise(fresh()));raw.flags.signalStabilised=true;raw.flags.reefDone=false;
  const g=G.sanitise(raw);assert.equal(g.flags.signalStabilised,false);
});
test('palette labels stay original fiction',()=>{
  for(const p of Object.values(PALETTES))assert.ok(p.label&&p.flash&&p.fog);
});
