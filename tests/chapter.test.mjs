import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/core/world.js';
import * as G from '../src/core/state.js';
import {summarise,neutralSummary,QUIZ} from '../src/core/profile.js';
import {encounterById} from '../src/core/director.js';
import {newReef,reefAct,REEF_STEPS} from '../src/core/reef.js';
import {walkTo,item,fresh,playReef,playChapter} from './helpers.mjs';
import {DRESSING} from '../src/core/dressing.js';
import {DRESSING_BOXES} from '../src/core/dressing.gen.js';
const allOpen={clubOpen:true,hiddenOpen:true,archiveOpen:true};
test('the spawn is valid and every objective is reachable once its door is open',()=>{
  assert.ok(W.canStand(W.SPAWN.x,W.SPAWN.z));for(const c of Object.values(W.CHECKPOINTS))assert.ok(W.canStand(c.x,c.z,allOpen));
  for(const it of W.INTERACTABLES)assert.ok(W.reachable(W.SPAWN,it,allOpen),it.id);
  assert.equal(W.reachable(W.SPAWN,item('club-crt'),{}),false,'Channel 13 is closed at the start');assert.equal(W.reachable(W.SPAWN,item('tape'),{clubOpen:true}),false,'archive is closed until the echo');
});
test('walls stop movement and a huge step cannot tunnel',()=>{
  let p={x:0,z:6.6};p=W.stepMove(p,0,50,{});assert.ok(p.z<8-W.PLAYER_RADIUS+.001);p=W.stepMove(p,90,0,{});assert.ok(p.x<8-W.PLAYER_RADIUS+.001);
  p=W.stepMove({x:0,z:-4},0,-30,{});assert.ok(p.z>-6,'locked door holds');p=W.stepMove({x:0,z:-4},0,-6,{clubOpen:true});assert.ok(p.z<-6.5,'open door lets through');
  for(let i=0;i<400;i++){const a=i*.7,q=W.stepMove({x:0,z:4},Math.cos(a)*40,Math.sin(a)*40,allOpen);assert.ok(W.canStand(q.x,q.z,allOpen));assert.ok(W.roomAt(q.x,q.z));}
});
test('interaction prompts follow range, line of sight and story state',()=>{
  const s=fresh();assert.equal(G.nearest(s),null);assert.equal(G.reefStep(s,'start').ok,false,'reef is dark before the anomaly');
  walkTo(s,item('pet'));assert.equal(G.nearest(s).id,'pet');s.player={x:0,z:6.6,yaw:0,pitch:0};assert.equal(G.petFirst(s,'ev.pet.greet').ok,false);
  const far={...s.player};walkTo(s,item('door-channel13'));assert.equal(G.nearest(s).id,'door-channel13');s.player={x:0,z:-7,yaw:0,pitch:0};assert.equal(G.nearest(s),null,'nothing through a wall');Object.assign(s.player,far);
});
test('a full chapter completes through real movement, with a recorded echo and an ending',()=>{
  const s=fresh({quiz:{EI:1,SN:1,TF:-1,JP:1}}),trail=playChapter(s);assert.equal(s.stage,'ending');assert.equal(s.ending,'understand');assert.deepEqual(s.echoes,['echo.club']);assert.ok(s.clues.includes('clue.reef.pass')&&s.clues.includes('clue.final.tape'));assert.equal(trail.length,3);assert.equal(G.objective(s).text,'Logged out');
  assert.deepEqual(G.sanitise(JSON.parse(G.serialise(s))),s,'a finished save round-trips unchanged');
});
test('the echo needs inspection, range, aim and can be recorded only once',()=>{
  const s=fresh();const lobbyIt=W.INTERACTABLES.find(i=>i.encounter===s.encounters.lobby);walkTo(s,lobbyIt);G.lobbyRespond(s,'ev.lobby.verify');walkTo(s,item('reef'));playReef(s,'ev.reef.count');
  assert.equal(G.recordEcho(s).ok,false);walkTo(s,item('club-crt'));assert.equal(G.clubRespond(s,'ev.club.sit').ok,false);assert.equal(G.examineCrt(s).ok,true);walkTo(s,W.ECHO_TARGET,3);
  const yaw=s.player.yaw;s.player.yaw=yaw+Math.PI;assert.equal(G.recordEcho(s).ok,false,'must aim at the screen');s.player.yaw=yaw;assert.equal(G.recordEcho(s).ok,true);assert.equal(G.recordEcho(s).ok,false);assert.equal(s.echoes.length,1);
  assert.equal(G.chooseRoute(s,'ev.route.direct').ok,false);assert.equal(G.clubRespond(s,'ev.club.rewind').ok,true);assert.equal(G.clubRespond(s,'ev.club.sit').ok,false);
});
test('two contrasting seeded profiles get different authored experiences and both finish',()=>{
  const warm=fresh({seed:21,quiz:{EI:1,SN:1,TF:-1,JP:1}}),curious=fresh({seed:21,quiz:{EI:-1,SN:-1,TF:1,JP:-1}});
  const a=playChapter(warm,{pet:'ev.pet.greet',petRoute:'ev.pet.follow',lobby:'ev.lobby.answer',reef:'ev.reef.tap',club:'ev.club.sit',end:'ev.end.preserve'});
  const b=playChapter(curious,{pet:'ev.pet.leave',petRoute:null,lobby:'ev.lobby.trace',reef:'ev.reef.follow',club:'ev.club.behind',route:'ev.route.wander',end:'ev.end.beyond'});
  assert.deepEqual(a,['enc.lobby.friend_ping','enc.club.saved_seat','enc.archive.pet_escort']);assert.deepEqual(b,['enc.lobby.other_trace','enc.club.hidden_viewing_room','enc.archive.all_channels']);
  assert.equal(warm.flags.hiddenOpen,false);assert.equal(curious.flags.hiddenOpen,true);assert.equal(warm.ending,'preserve');assert.equal(curious.ending,'beyond');assert.equal(G.dominantAxis(warm),'connection');assert.equal(G.dominantAxis(curious),'discovery');
  const again=playChapter(fresh({seed:21,quiz:{EI:1,SN:1,TF:-1,JP:1}}),{pet:'ev.pet.greet',petRoute:'ev.pet.follow',lobby:'ev.lobby.answer',reef:'ev.reef.tap',club:'ev.club.sit',end:'ev.end.preserve'});assert.deepEqual(again,a,'same state and seed replay identically');
});
test('every ending is reachable for every profile, including adaptation off and no consent',()=>{
  const profiles=[{consent:false},{consent:true,adaptive:false},{consent:true},{consent:true,quiz:{EI:1,SN:1,TF:1,JP:1}},{consent:true,quiz:{EI:-1,SN:-1,TF:-1,JP:-1},pet:'none'},{consent:true,quiz:{EI:-1,SN:1,TF:1,JP:1},intensity:0}];
  for(const o of profiles)for(const end of ['ev.end.preserve','ev.end.understand','ev.end.beyond']){const s=fresh({seed:3,...o}),trail=playChapter(s,{end,club:'ev.club.rewind',lobby:'ev.lobby.verify',reef:'ev.reef.count'});assert.equal(s.flags.ended,true);assert.ok(s.clues.includes('clue.final.tape'));
    if(o.consent!==true||o.adaptive===false){assert.ok(trail.every(id=>encounterById(id).neutral),'neutral route');assert.deepEqual(summarise(s.profile).events,[]);assert.deepEqual(s.profile.evidence,{});}}
});
test('Bubble Reef plays start to finish, rewards once, and replay adds no profile points',()=>{
  const s=fresh();const lobbyIt=W.INTERACTABLES.find(i=>i.encounter===s.encounters.lobby);walkTo(s,lobbyIt);G.lobbyRespond(s,'ev.lobby.answer');
  const r=newReef();assert.equal(reefAct(r,'feed').ok,false);assert.equal(reefAct(r,'confirmPick').ok,false);reefAct(r,'start');for(const c of ['trigle','orbit','cubbit'])reefAct(r,'pick',c);assert.equal(reefAct(r,'pick','zigzag').ok,false,'only three');reefAct(r,'pick','orbit');assert.equal(r.picked.length,2);assert.equal(reefAct(r,'place',1).ok,false);
  assert.equal(playReef(s,'ev.reef.tap').reward,true);assert.equal(s.flags.clubOpen,true);const evidence=structuredClone(s.profile.evidence),axes=G.storyAxes(s),clues=[...s.clues];
  for(let i=0;i<3;i++){assert.equal(G.reefStep(s,'take').ok,false);G.reefReplay(s);assert.equal(s.reef.step,'intro');assert.equal(playReef(s,'ev.reef.follow').reward,false);}
  assert.deepEqual(s.profile.evidence,evidence);assert.deepEqual(G.storyAxes(s),axes);assert.deepEqual(s.clues,clues);assert.equal(s.reefPlays,4);assert.equal(REEF_STEPS.at(-1),'done');
  const mid=fresh();walkTo(mid,W.INTERACTABLES.find(i=>i.encounter===mid.encounters.lobby));G.lobbyRespond(mid,'ev.lobby.answer');G.reefStep(mid,'start');G.reefStep(mid,'pick','trigle');const resumed=G.sanitise(JSON.parse(G.serialise(mid)));assert.deepEqual(resumed.reef,mid.reef,'a paused reef resumes');
});
test('profile reset keeps story progress; restart keeps settings and consent',()=>{
  const s=fresh({quiz:{EI:1,SN:1,TF:1,JP:1}});const it=W.INTERACTABLES.find(i=>i.encounter===s.encounters.lobby);walkTo(s,it);G.lobbyRespond(s,'ev.lobby.answer');walkTo(s,item('reef'));playReef(s);
  const flags={...s.flags},clues=[...s.clues],axes=G.storyAxes(s),enc={...s.encounters};G.resetProfileOnly(s);assert.deepEqual(summarise(s.profile),neutralSummary());assert.deepEqual(s.flags,flags);assert.deepEqual(s.clues,clues);assert.deepEqual(G.storyAxes(s),axes);assert.deepEqual(s.encounters,enc);
  walkTo(s,item('club-crt'));G.examineCrt(s);walkTo(s,W.ECHO_TARGET,3);G.recordEcho(s);s.decisions={};assert.ok(encounterById(G.clubRespond(s,'ev.club.sit').encounter));
  s.settings.textSize=1.4;const n=G.restart(s);assert.equal(n.stage,'portal');assert.equal(n.settings.textSize,1.4);assert.equal(n.profile.consent,true);assert.deepEqual(n.profile.evidence,{});assert.equal(n.flags.reefDone,false);assert.equal(n.identity.nick,'Tester');assert.notEqual(n.seed,s.seed);
});
test('pause, settings, retries and failed attempts never touch the profile',()=>{
  const s=fresh();const before=JSON.stringify(s.profile);s.settings.reduceMotion=true;s.settings.intensity=0;s.settings.sensitivity=2;s.settings.noSudden=true;G.respawn(s);
  for(let i=0;i<20;i++){G.recordEcho(s);G.takeTape(s);G.logout(s,'ev.end.beyond');G.reefStep(s,'feed');G.petFirst(s,'bad');G.lobbyRespond(s,'ev.lobby.answer');}s.playSeconds+=99999;assert.equal(JSON.stringify(s.profile),before);
});
test('saves: current round-trip, old v0.2 fixture, missing keys, tampered and malformed input',()=>{
  const store={m:new Map(),setItem(k,v){this.m.set(k,v);},getItem(k){return this.m.get(k)??null;},removeItem(k){this.m.delete(k);}};
  const s=fresh({quiz:{EI:1}});walkTo(s,item('pet'));G.petFirst(s,'ev.pet.greet');assert.equal(G.saveGame(s,store),true);assert.deepEqual(G.loadGame(store),s);assert.deepEqual([...store.m.keys()],[G.SAVE_KEY]);
  const legacy={version:1,phase:'explore',question:3,player:{x:12.5,y:4.4,angle:1.57},profile:{connection:2,certainty:9,discovery:3},answers:[1,1,1],inspected:[],echoes:[],lingered:[],messages:[],photos:[],collected:[],notes:[],flareCount:1,flareUntil:0,stamina:100,elapsed:0,chaseTime:0,enemy:{x:12.5,y:17.5},caught:0,keypadAttempts:0,ending:null,settings:{brightness:1.08,audio:false,assist:false,reduceMotion:true,textSize:1}};
  store.setItem(G.LEGACY_SAVE_KEY,JSON.stringify(legacy));const frozen=store.getItem(G.LEGACY_SAVE_KEY),m=G.readLegacy(store);assert.equal(m.version,3);assert.deepEqual(m.legacy,{imported:true,dominant:'certainty'});assert.equal(m.axesSeed.certainty,1);assert.equal(m.settings.reduceMotion,true);assert.equal(m.flags.signedIn,false);assert.equal(store.getItem(G.LEGACY_SAVE_KEY),frozen,'the v0.2 save is never modified');
  const sparse=G.migrate({version:3,identity:{nick:'Kit'},flags:{signedIn:true}});assert.equal(sparse.settings.intensity,1);assert.ok(sparse.encounters.lobby);assert.ok(W.canStand(sparse.player.x,sparse.player.z));
  const evil=G.migrate({version:3,seed:'x',identity:{nick:'<img src=x onerror=1>',pet:'dragon'},flags:{signedIn:true,tape:true,ended:true,archiveOpen:true},ending:'__proto__',player:{x:999,z:0,yaw:0},profile:{consent:'yes',quiz:{'q-ei-1':40,evil:1},evidence:{a:'ev.reef.tap','reef.anomaly':'nope'}},clues:['<b>',5,'clue.final.tape'],encounters:{club:'enc.lobby.other_trace'},settings:{intensity:9,volume:-4,textSize:50}});
  assert.equal(evil.identity.nick,'img srcx onerr');assert.equal(evil.identity.pet,'none');assert.equal(evil.flags.tape,false);assert.equal(evil.flags.ended,false);assert.equal(evil.ending,null);assert.deepEqual({x:evil.player.x,z:evil.player.z},{x:W.SPAWN.x,z:W.SPAWN.z});assert.equal(evil.profile.consent,null);assert.deepEqual(evil.profile.quiz,{});assert.deepEqual(evil.profile.evidence,{});assert.deepEqual(evil.clues,['clue.final.tape']);assert.equal(evil.encounters.club,undefined);assert.equal(evil.settings.intensity,2);assert.equal(evil.settings.volume,0);assert.equal(evil.settings.textSize,1.6);
  for(const bad of ['', 'broken json','null','[]','42','{"version":99}','{"version":3,"flags":7}'])assert.ok(G.parseSave(bad)===null||G.parseSave(bad).flags.signedIn===false,bad);
  store.setItem(G.SAVE_KEY,'{oops');assert.equal(G.loadGame(store),null);assert.equal(G.clearSave(store),true);
});
test('the night line and dining room are optional and do not open the chapter doors',()=>{
  let held=W.stepMove({x:0,z:6.6},0,8,{});
  assert.ok(held.z<8-W.PLAYER_RADIUS+.02,'the centre of the south wall still stops you');
  assert.equal(W.roomAt(0,7.4),'lobby');
  let through=W.stepMove({x:3.3,z:6.6},0,8,{});
  assert.ok(through.z>9,'the night line door is open');
  assert.equal(W.roomAt(3.3,10.4),'vestibule');
  assert.ok(W.canStand(3.3,10.4));
  assert.ok(W.canStand(W.CHECKPOINTS.nightline.x,W.CHECKPOINTS.nightline.z));
  assert.ok(W.canStand(W.CHECKPOINTS.diner.x,W.CHECKPOINTS.diner.z));
  assert.equal(W.reachable(W.SPAWN,{x:3.3,z:10.4,range:1.2},{}),true);
  assert.equal(W.reachable(W.SPAWN,item('nightline-board'),{}),true);
  assert.equal(W.reachable(W.SPAWN,item('diner-note'),{}),true);
  assert.equal(W.reachable(W.SPAWN,item('club-crt'),{}),false,'Channel 13 stays shut');
  const gap=[2.2,7.7,4.4,8.3];
  for(const b of DRESSING_BOXES){const box=b.box;assert.equal(box[0]<gap[2]&&box[2]>gap[0]&&box[1]<gap[3]&&box[3]>gap[1],false,b.id+' overlaps the night line door');}
});
test('every solid KayKit piece has a collider and stays out of the doors',()=>{
  const solids=DRESSING.filter(d=>d.solid),ids=solids.map(d=>d.id).sort();
  assert.deepEqual(DRESSING_BOXES.map(b=>b.id).sort(),ids);
  const seen=new Set();
  for(const d of DRESSING){assert.equal(seen.has(d.id),false,d.id);seen.add(d.id);assert.ok(W.ROOMS[d.room],d.room);}
  const doors=W.DOORS.map(d=>d.box);
  for(const b of DRESSING_BOXES){const box=b.box;for(const d of doors)assert.equal(box[0]<d[2]&&box[2]>d[0]&&box[1]<d[3]&&box[3]>d[1],false,b.id);}
});
