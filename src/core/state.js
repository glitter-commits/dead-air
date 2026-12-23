// Game state, quest rules, save and migration for The Last Login. Pure logic: no DOM, no rendering.
import {clamp,hashString} from './rng.js';
import {newProfile,recordEvidence,resetProfile,activeSummary,EVENTS,QUIZ} from './profile.js';
import {selectEncounter,ENCOUNTERS,SLOTS} from './director.js';
import {INTERACTABLES,DOORS,ECHO_TARGET,SPAWN,CHECKPOINTS,canStand,clearLine,dist,roomAt} from './world.js';
import {PETS,AVATARS,ENDINGS,REEF,CLUB} from './content.js';
import {newReef,reefAct} from './reef.js';
export const SAVE_KEY='dead-air-last-login-v3';      // v0.3 namespace
export const LEGACY_SAVE_KEY='dead-air-channel13-v1'; // v0.2 save: read only, never written
export const SAVE_VERSION=3;
export const AXES=['connection','certainty','discovery'];
export const DEFAULT_SETTINGS={intensity:1,reduceMotion:false,noSudden:false,subtitles:true,sensitivity:1,invertY:false,headBob:true,textSize:1,brightness:1,audio:true,volume:.7};
const FLAGS=['signedIn','petMet','petAsked','lobbyAnomaly','reefDone','clubOpen','crtExamined','echoRecorded','clubResponded','clubEncounterDone','hiddenOpen','archiveOpen','routeChosen','tape','ended','signalStabilised'];
export function newGame(seed=1){const flags={};for(const f of FLAGS)flags[f]=false;return{version:SAVE_VERSION,seed:seed>>>0,stage:'portal',identity:{nick:'',avatar:'comet',pet:'none'},player:{x:SPAWN.x,z:SPAWN.z,yaw:SPAWN.yaw,pitch:0},flags,axesSeed:{connection:0,certainty:0,discovery:0},decisions:{},profile:newProfile(),encounters:{},echoes:[],clues:[],journal:[],reef:newReef(),reefPlays:0,petFollowing:false,ending:null,legacy:{imported:false,dominant:null},settings:{...DEFAULT_SETTINGS},playSeconds:0};}
// ---- identity ----
export function cleanNick(text){return String(text??'').replace(/[^\p{L}\p{N}_ \-]/gu,'').trim().slice(0,14);}
export function signIn(s,{nick,avatar,pet}){const n=cleanNick(nick)||'guest';s.identity={nick:n,avatar:AVATARS.some(a=>a.id===avatar)?avatar:'comet',pet:PETS.some(p=>p.id===pet)?pet:'none'};s.flags.signedIn=true;s.stage='world';if(!s.seed)s.seed=hashString(n)||1;log(s,'Signed in to KidStatic World.');chooseSlot(s,'lobby');return true;}
export const petName=s=>PETS.find(p=>p.id===s.identity.pet&&p.id!=='none')?.name||null;
// ---- story axes (the original three) ----
export function storyAxes(s){const a={...s.axesSeed};for(const id of Object.values(s.decisions))for(const [k,v] of Object.entries(EVENTS[id]?.axes||{}))a[k]+=v;return a;}
export function dominantAxis(s){const a=storyAxes(s);return AXES.reduce((p,q)=>a[q]>a[p]?q:p,'connection');}
// One decision, counted once. Story axes always record it; the optional profile only with consent.
export function decide(s,eventId){const e=EVENTS[eventId];if(!e)return false;const had=s.decisions[e.decision];if(had&&(had===eventId||!e.revisable))return false;s.decisions[e.decision]=eventId;recordEvidence(s.profile,eventId);return true;}
function log(s,text){s.journal.push(text);if(s.journal.length>60)s.journal.shift();}
function clue(s,id){if(!s.clues.includes(id))s.clues.push(id);}
// ---- director glue ----
export function directorContext(s){return{summary:activeSummary(s.profile),axes:s.profile.consent===true&&s.profile.adaptive?storyAxes(s):{connection:0,certainty:0,discovery:0},seed:s.seed,adaptive:s.profile.consent===true&&s.profile.adaptive,intensity:s.settings.intensity,facts:{pet:!!petName(s),petFollowing:s.petFollowing},chosen:s.encounters};}
export function chooseSlot(s,slot){if(s.encounters[slot])return s.encounters[slot];const pick=selectEncounter(slot,directorContext(s));s.encounters[slot]=pick.id;if(slot==='club'&&pick.id==='enc.club.hidden_viewing_room')s.flags.hiddenOpen=true;return pick.id;}
// ---- objectives ----
export function objective(s){const f=s.flags;
  if(!f.signedIn)return{text:'Sign in to KidStatic World',target:null};
  if(!f.lobbyAnomaly){const t=INTERACTABLES.find(i=>i.encounter===s.encounters.lobby);return{text:'Something in the lobby is still switched on. Find it.',target:t};}
  if(!f.reefDone)return{text:'Play Bubble Reef on the west side of the lobby',target:INTERACTABLES.find(i=>i.id==='reef')};
  if(!f.crtExamined)return{text:'Go through the Channel 13 door to the Midnight Club and examine the television',target:INTERACTABLES.find(i=>i.id==='club-crt')};
  if(!f.echoRecorded)return{text:'Raise the camera and record the television’s missing echo',target:INTERACTABLES.find(i=>i.id==='club-crt')};
  if(!f.clubResponded)return{text:'Decide what to do about the tape',target:INTERACTABLES.find(i=>i.id==='club-crt')};
  if(!f.tape)return{text:'Recover the final recording from the archive, west of the stage',target:INTERACTABLES.find(i=>i.id===(f.routeChosen?'tape':'door-archive'))};
  if(!f.ended)return{text:'Take the recording to the LOG OUT door',target:INTERACTABLES.find(i=>i.id==='logout')};
  return{text:'Logged out',target:null};}
// ---- interaction availability ----
export function isActive(s,it){const f=s.flags;switch(it.kind){
  case 'pet':return !!petName(s)&&!s.petFollowing&&f.signedIn;
  case 'desktop':return true;
  case 'lobbyEncounter':return it.encounter===s.encounters.lobby;
  case 'reef':return f.lobbyAnomaly;
  case 'note':return true;
  case 'door':{const d=DOORS.find(d=>d.id===it.door);if(it.door==='door-archive')return !f.routeChosen;if(it.door==='door-hidden')return !f.hiddenOpen;return d.flag?!f[d.flag]:false;}
  case 'crt':return true;
  case 'clubEncounter':return f.clubResponded&&it.encounter===s.encounters.club;
  case 'tape':return f.routeChosen&&!f.tape;
  case 'logout':return f.tape&&!f.ended;
  default:return false;}}
export function nearest(s){let best=null,bd=1e9;for(const it of INTERACTABLES){if(!isActive(s,it))continue;const d=dist(s.player,it);if(d<=it.range&&d<bd&&clearLine(s.player,it,s.flags)){best=it;bd=d;}}return best;}
const inReach=(s,id)=>{const it=INTERACTABLES.find(i=>i.id===id);return !!it&&isActive(s,it)&&dist(s.player,it)<=it.range&&clearLine(s.player,it,s.flags);};
const no=text=>({ok:false,text});
// ---- quest actions ----
export function petFirst(s,eventId){if(!inReach(s,'pet'))return no('Your pet is in your room.');if(!['ev.pet.greet','ev.pet.observe','ev.pet.leave'].includes(eventId))return no('Choose one.');decide(s,eventId);s.flags.petMet=true;return{ok:true};}
export function petRoute(s,eventId){if(!petName(s)||!s.flags.petMet)return no('Meet your pet first.');if(!['ev.pet.follow','ev.pet.stay'].includes(eventId))return no('Choose one.');decide(s,eventId);s.flags.petAsked=true;s.petFollowing=eventId==='ev.pet.follow';return{ok:true};}
export function lobbyRespond(s,eventId){const it=INTERACTABLES.find(i=>i.encounter===s.encounters.lobby);if(!it||!inReach(s,it.id))return no('Move closer.');if(!['ev.lobby.answer','ev.lobby.verify','ev.lobby.trace','ev.lobby.ignore'].includes(eventId))return no('Choose one.');if(!s.flags.lobbyAnomaly){decide(s,eventId);s.flags.lobbyAnomaly=true;log(s,'The lights over Bubble Reef came on.');}return{ok:true};}
export function reefStep(s,action,arg){if(!s.flags.lobbyAnomaly)return no('Bubble Reef is dark.');const r=reefAct(s.reef,action,arg);if(!r.ok)return r;
  if(action==='choose')decide(s,arg);            // once per decision; a replay cannot add points
  if(action==='scores')decide(s,'ev.reef.memory');
  if(r.complete){s.reefPlays++;if(!s.flags.reefDone){s.flags.reefDone=true;s.flags.clubOpen=true;clue(s,REEF.clue.id);log(s,'Recovered a backstage pass from Bubble Reef. The Channel 13 door opened.');return{ok:true,complete:true,reward:true};}return{ok:true,complete:true,reward:false};}
  return r;}
export function reefReplay(s){s.reef=newReef();return{ok:true};}
export function examineCrt(s){if(!inReach(s,'club-crt'))return no('Move closer to the television.');s.flags.crtExamined=true;return{ok:true,recorded:s.flags.echoRecorded};}
export function canRecord(s){if(!s.flags.crtExamined)return no('Examine the television first. Something about it is unfinished.');if(s.flags.echoRecorded)return no('This echo is already recorded.');const d=dist(s.player,ECHO_TARGET);if(d>ECHO_TARGET.range)return no('Move closer to the television.');
  const want=Math.atan2(ECHO_TARGET.x-s.player.x,-(ECHO_TARGET.z-s.player.z)),off=Math.abs(Math.atan2(Math.sin(want-s.player.yaw),Math.cos(want-s.player.yaw)));if(off>ECHO_TARGET.cone)return no('Aim the camera at the television screen.');if(!clearLine(s.player,ECHO_TARGET,s.flags))return no('Something is in the way.');return{ok:true};}
export function recordEcho(s){const c=canRecord(s);if(!c.ok)return c;s.flags.echoRecorded=true;s.echoes.push(CLUB.echo.id);log(s,'Recorded the missing line at the Midnight Club.');return{ok:true};}
export function clubRespond(s,eventId){if(!s.flags.echoRecorded)return no('Record the echo first.');if(s.flags.clubResponded)return no('Already decided.');if(!['ev.club.sit','ev.club.rewind','ev.club.behind'].includes(eventId))return no('Choose one.');decide(s,eventId);s.flags.clubResponded=true;s.flags.archiveOpen=true;const enc=chooseSlot(s,'club');log(s,'The archive reader accepted the echo.');return{ok:true,encounter:enc};}
export function clubEncounter(s){const it=INTERACTABLES.find(i=>i.encounter===s.encounters.club);if(!it||!inReach(s,it.id))return no('Move closer.');if(!s.flags.clubEncounterDone){s.flags.clubEncounterDone=true;if(s.encounters.club!=='enc.club.documented_route')decide(s,'ev.club.optional');clue(s,'clue.'+s.encounters.club);}return{ok:true,encounter:s.encounters.club};}
export function chooseRoute(s,eventId){if(!s.flags.archiveOpen)return no('The archive is locked.');if(s.flags.routeChosen)return no('Already inside.');if(!['ev.route.direct','ev.route.wander'].includes(eventId))return no('Choose one.');decide(s,eventId);s.flags.routeChosen=true;chooseSlot(s,'archive');return{ok:true};}
export function takeTape(s){if(!inReach(s,'tape'))return no('The recording is on the shelf behind the pile.');s.flags.tape=true;clue(s,'clue.final.tape');log(s,'Recovered the final recording.');return{ok:true,encounter:chooseSlot(s,'archive')};}
export function logout(s,eventId){if(!inReach(s,'logout'))return no('Bring the recording to the LOG OUT door.');const key={'ev.end.preserve':'preserve','ev.end.understand':'understand','ev.end.beyond':'beyond'}[eventId];if(!key)return no('Choose one.');decide(s,eventId);s.flags.ended=true;s.ending=key;s.stage='ending';return{ok:true,ending:key};}
// Atmosphere only. Stabilising a signal breach never records profile evidence and never opens a door.
export function stabiliseSignal(s){if(!s.flags.reefDone)return no('The channel is still quiet.');if(s.flags.signalStabilised)return no('The picture is already holding.');s.flags.signalStabilised=true;log(s,'The icy static settled. The channel held.');return{ok:true};}
// Starts the chapter again. Settings and the optional profile's consent are kept; evidence is cleared.
export function restart(s,{keepIdentity=true,seed}={}){const n=newGame(seed??(s.seed+1));n.settings={...s.settings};n.profile.consent=s.profile.consent;n.profile.adaptive=s.profile.adaptive;n.profile.quiz={...s.profile.quiz};n.profile.quizSkipped=s.profile.quizSkipped;n.legacy={...s.legacy};n.axesSeed={...s.axesSeed};if(keepIdentity&&s.flags.signedIn){n.identity={...s.identity};}return n;}
// Clears profile evidence only. Story progress, flags, clues and chosen encounters stay as they are;
// encounters not yet chosen fall back to neutral weights because the evidence is gone.
export function resetProfileOnly(s){resetProfile(s.profile);return s;}
export function respawn(s){const room=roomAt(s.player.x,s.player.z)||'lobby';const c=CHECKPOINTS[room]||CHECKPOINTS.lobby;s.player={x:c.x,z:c.z,yaw:c.yaw,pitch:0};}
// ---- save, load, migrate ----
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v),num=(v,d,lo,hi)=>Number.isFinite(v)?clamp(v,lo,hi):d;
export function migrate(raw){
  if(!isObj(raw))return null;
  // v0.2 save (version 1): nothing is carried over except which story axis led. The old save is not changed.
  if(raw.version===1&&isObj(raw.profile)&&Array.isArray(raw.echoes)){const g=newGame(hashString(JSON.stringify(raw.profile))||1),p=raw.profile,vals=AXES.map(a=>num(p[a],0,0,99));if(vals.some(v=>v>0)){const dom=AXES[vals.indexOf(Math.max(...vals))];g.legacy={imported:true,dominant:dom};g.axesSeed[dom]=1;}if(isObj(raw.settings)){g.settings.reduceMotion=!!raw.settings.reduceMotion;g.settings.textSize=num(raw.settings.textSize,1,.8,1.6);g.settings.brightness=num(raw.settings.brightness,1,.6,1.6);}return g;}
  if(raw.version!==2&&raw.version!==SAVE_VERSION)return null;
  return sanitise(raw);
}
export function sanitise(raw){
  if(!isObj(raw))return null;const g=newGame(num(raw.seed,1,0,4294967295));
  g.stage=['portal','world','ending'].includes(raw.stage)?raw.stage:'portal';
  if(isObj(raw.identity)){g.identity.nick=cleanNick(raw.identity.nick);if(AVATARS.some(a=>a.id===raw.identity.avatar))g.identity.avatar=raw.identity.avatar;if(PETS.some(p=>p.id===raw.identity.pet))g.identity.pet=raw.identity.pet;}
  if(isObj(raw.flags))for(const f of FLAGS)g.flags[f]=raw.flags[f]===true;
  if(isObj(raw.axesSeed))for(const a of AXES)g.axesSeed[a]=num(raw.axesSeed[a],0,0,1);
  if(isObj(raw.decisions))for(const [k,id] of Object.entries(raw.decisions))if(EVENTS[id]&&EVENTS[id].decision===k)g.decisions[k]=id;
  if(isObj(raw.profile)){const p=raw.profile;g.profile.consent=p.consent===true?true:p.consent===false?false:null;g.profile.adaptive=p.adaptive!==false;g.profile.quizSkipped=!!p.quizSkipped;g.profile.resets=num(p.resets,0,0,999);
    if(isObj(p.quiz))for(const q of QUIZ)if([1,0,-1].includes(p.quiz[q.id]))g.profile.quiz[q.id]=p.quiz[q.id];
    if(isObj(p.evidence))for(const [k,id] of Object.entries(p.evidence))if(EVENTS[id]&&EVENTS[id].decision===k)g.profile.evidence[k]=id;}
  if(isObj(raw.encounters))for(const slot of SLOTS){const e=ENCOUNTERS.find(e=>e.id===raw.encounters[slot]&&e.slot===slot);if(e)g.encounters[slot]=e.id;}
  if(Array.isArray(raw.echoes)&&raw.echoes.includes(CLUB.echo.id))g.echoes=[CLUB.echo.id];
  if(Array.isArray(raw.clues))g.clues=[...new Set(raw.clues.filter(c=>typeof c==='string'&&/^clue\.[a-z0-9_.]{1,48}$/.test(c)))].slice(0,12);
  if(Array.isArray(raw.journal))g.journal=raw.journal.filter(t=>typeof t==='string').map(t=>t.slice(0,160)).slice(-60);
  if(isObj(raw.reef)){const r=newReef(),q=raw.reef;if(['intro','pick','decor','feed','watch','anomaly','choice','reward','done'].includes(q.step))r.step=q.step;if(Array.isArray(q.picked))r.picked=[...new Set(q.picked.filter(id=>REEF.creatures.some(c=>c.id===id)))].slice(0,3);if(REEF.decor.some(d=>d.id===q.decor))r.decor=q.decor;if(Number.isInteger(q.slot)&&q.slot>=0&&q.slot<5)r.slot=q.slot;r.fed=num(q.fed,0,0,3);r.watched=!!q.watched;if(REEF.choices.some(c=>c[0]===q.choice))r.choice=q.choice;r.readScores=!!q.readScores;g.reef=r;}
  g.reefPlays=num(raw.reefPlays,0,0,9999);g.petFollowing=raw.petFollowing===true&&g.identity.pet!=='none';
  g.ending=Object.hasOwn(ENDINGS,raw.ending)?raw.ending:null;
  if(isObj(raw.legacy)){g.legacy.imported=!!raw.legacy.imported;g.legacy.dominant=AXES.includes(raw.legacy.dominant)?raw.legacy.dominant:null;}
  if(isObj(raw.settings)){const t=raw.settings,d=DEFAULT_SETTINGS;g.settings={intensity:Math.round(num(t.intensity,d.intensity,0,2)),reduceMotion:!!t.reduceMotion,noSudden:!!t.noSudden,subtitles:t.subtitles!==false,sensitivity:num(t.sensitivity,1,.3,2.5),invertY:!!t.invertY,headBob:t.headBob!==false,textSize:num(t.textSize,1,.8,1.6),brightness:num(t.brightness,1,.6,1.6),audio:t.audio!==false,volume:num(t.volume,.7,0,1)};}
  g.playSeconds=num(raw.playSeconds,0,0,1e7);
  // Repair impossible combinations rather than trusting them.
  const f=g.flags;if(!g.identity.nick)f.signedIn=false;if(!f.signedIn){for(const k of FLAGS)f[k]=false;g.stage='portal';g.encounters={};}
  if(f.signedIn&&g.stage==='portal')g.stage='world';
  if(!f.lobbyAnomaly)f.reefDone=false;f.clubOpen=f.reefDone;if(!f.reefDone)f.crtExamined=false;if(!f.crtExamined)f.echoRecorded=false;if(!f.echoRecorded){f.clubResponded=false;g.echoes=[];}else g.echoes=[CLUB.echo.id];
  f.archiveOpen=f.clubResponded;if(!f.clubResponded){f.clubEncounterDone=false;f.routeChosen=false;delete g.encounters.club;}if(!f.routeChosen){f.tape=false;delete g.encounters.archive;}if(!f.tape){f.ended=false;}if(!f.ended){g.ending=null;if(g.stage==='ending')g.stage='world';}else if(!g.ending){f.ended=false;g.stage='world';}
  f.hiddenOpen=g.encounters.club==='enc.club.hidden_viewing_room';
  if(!f.reefDone)f.signalStabilised=false;
  if(f.signedIn&&!g.encounters.lobby)chooseSlot(g,'lobby');if(f.clubResponded&&!g.encounters.club)chooseSlot(g,'club');if(f.routeChosen&&!g.encounters.archive)chooseSlot(g,'archive');
  const p=raw.player;if(isObj(p)&&[p.x,p.z,p.yaw].every(Number.isFinite)&&canStand(p.x,p.z,f)&&roomAt(p.x,p.z)){const room=roomAt(p.x,p.z),open=room==='lobby'||room==='vestibule'||room==='nightline'||room==='diner',ok=open||(f.clubOpen&&(room==='corridor'||room==='stage'))||(room==='hidden'&&f.hiddenOpen)||(room==='archive'&&f.archiveOpen);if(ok)g.player={x:p.x,z:p.z,yaw:p.yaw,pitch:num(p.pitch,0,-1.2,1.2)};}
  return g;}
export function serialise(s){return JSON.stringify(s);}
export function saveGame(s,store){try{store.setItem(SAVE_KEY,serialise(s));return true;}catch{return false;}}
export function loadGame(store){try{const text=store.getItem(SAVE_KEY);if(!text)return null;return migrate(JSON.parse(text));}catch{return null;}}
export function parseSave(text){try{return migrate(JSON.parse(text));}catch{return null;}}
export function readLegacy(store){try{const t=store.getItem(LEGACY_SAVE_KEY);return t?migrate(JSON.parse(t)):null;}catch{return null;}}
export function clearSave(store){try{store.removeItem(SAVE_KEY);return true;}catch{return false;}}
