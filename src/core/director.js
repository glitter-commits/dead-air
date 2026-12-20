// Adaptation director: picks one authored encounter per slot. Deterministic for a given state and seed.
// Scores only choose between authored variations. Doors, clues and objectives never depend on this.
import {seededUnit,clamp} from './rng.js';
// weights: base plus feature * coefficient. Features: dims (EI,SN,TF,JP in [-1,1], positive is the
// first letter), story axes share (connection,certainty,discovery in [0,1], neutral 1/3) and vars.
export const ENCOUNTERS=[
  // Slot: the first small anomaly in the lobby.
  {id:'enc.lobby.friend_ping',slot:'lobby',chapter:'lobby',severity:1,base:.3,requires:{},weights:{connection:1.2,EI:.5,TF:-.4,attachment:.4,nostalgia:.3},exclusive:'lobby',cooldown:0,fallback:'enc.lobby.other_trace',theme:'An offline friend’s prerecorded message plays on the Friends screen.'},
  {id:'enc.lobby.notice_contradiction',slot:'lobby',chapter:'lobby',severity:1,base:.3,requires:{},weights:{certainty:1.2,SN:.5,JP:.4,structure:.4,TF:.2},exclusive:'lobby',cooldown:0,fallback:'enc.lobby.other_trace',theme:'The notice board contradicts itself about when the world closed.'},
  {id:'enc.lobby.other_trace',slot:'lobby',chapter:'lobby',severity:1,base:.42,requires:{},weights:{discovery:.9,EI:-.4,SN:-.3,oddity:.3},exclusive:'lobby',cooldown:0,fallback:null,neutral:true,theme:'A name tag for another account hangs over an empty beanbag.'},
  // Slot: the Midnight Club encounter after the echo.
  {id:'enc.club.saved_seat',slot:'club',chapter:'club',severity:1,base:.25,requires:{},weights:{connection:1.3,TF:-.5,EI:.3,attachment:.5,nostalgia:.3},exclusive:'club',cooldown:0,fallback:'enc.club.documented_route',theme:'A second sleeping bag is laid out, and someone left a voice message for you.'},
  {id:'enc.club.sign_rewrite',slot:'club',chapter:'club',severity:1,base:.25,requires:{},weights:{certainty:1.3,SN:.5,JP:.4,TF:.3,structure:.4},exclusive:'club',cooldown:0,fallback:'enc.club.documented_route',theme:'The running order in the corridor has been rewritten since you walked past it.'},
  {id:'enc.club.hidden_viewing_room',slot:'club',chapter:'club',severity:2,base:.25,requires:{},weights:{discovery:1.3,SN:-.5,JP:-.4,exploration:.5,oddity:.4},exclusive:'club',cooldown:0,fallback:'enc.club.documented_route',theme:'The broken-link poster in the corridor is now a door to an unlisted viewing room.'},
  {id:'enc.club.documented_route',slot:'club',chapter:'club',severity:1,base:.4,requires:{},weights:{},exclusive:'club',cooldown:0,fallback:null,neutral:true,theme:'A staff memo by the archive door explains the same thing plainly.'},
  // Slot: how the archive presents the final recording.
  {id:'enc.archive.pet_escort',slot:'archive',chapter:'archive',severity:1,base:.1,requires:{pet:true,petFollowing:true},weights:{attachment:1.4,connection:.5},exclusive:'archive',cooldown:0,fallback:'enc.archive.plain_shelf',theme:'Your pet reaches the recording before you do and waits on top of it.'},
  {id:'enc.archive.index_cards',slot:'archive',chapter:'archive',severity:1,base:.2,requires:{},weights:{structure:1,certainty:.8,JP:.5,SN:.3},exclusive:'archive',cooldown:0,fallback:'enc.archive.plain_shelf',theme:'Every television carries a handwritten index card. One card is blank.'},
  {id:'enc.archive.all_channels',slot:'archive',chapter:'archive',severity:2,base:.2,requires:{},weights:{discovery:.8,oddity:.8,exploration:.6,SN:-.4},exclusive:'archive',cooldown:0,fallback:'enc.archive.plain_shelf',theme:'Every screen shows a different room of the world, all of them empty, one of them yours.'},
  {id:'enc.archive.plain_shelf',slot:'archive',chapter:'archive',severity:1,base:.38,requires:{},weights:{},exclusive:'archive',cooldown:0,fallback:null,neutral:true,theme:'The recording sits on a labelled shelf beside the pile.'}
];
export const SLOTS=['lobby','club','archive'];
export const INTENSITY_MAX_SEVERITY=[1,2,2]; // intensity 0 gentle, 1 standard, 2 full
export function features(summary,axes){const total=Math.max(1,(axes.connection||0)+(axes.certainty||0)+(axes.discovery||0)),any=(axes.connection||0)+(axes.certainty||0)+(axes.discovery||0)>0;const f={};for(const k of ['connection','certainty','discovery'])f[k]=any?(axes[k]||0)/total-1/3:0;for(const k of Object.keys(summary.dims))f[k]=summary.dims[k].score;for(const k of Object.keys(summary.vars))f[k]=summary.vars[k].value;return f;}
function meets(enc,ctx){for(const [k,v] of Object.entries(enc.requires||{}))if(!!ctx.facts?.[k]!==v)return false;return true;}
// ctx: {summary, axes, seed, adaptive, intensity, facts, chosen:{slot:id}, history:[ids]}
export function scoreEncounters(slot,ctx){const f=features(ctx.summary,ctx.axes),cap=INTENSITY_MAX_SEVERITY[clamp(ctx.intensity??1,0,2)];
  return ENCOUNTERS.filter(e=>e.slot===slot).map(e=>{const eligible=meets(e,ctx)&&e.severity<=cap&&!(ctx.history||[]).includes(e.id);let w=e.base;if(ctx.adaptive)for(const [k,c] of Object.entries(e.weights))w+=(f[k]||0)*c;else w=e.neutral?1:0;
    // A tiny seeded nudge settles exact ties the same way every time for the same seed.
    w=Math.max(0,w)+seededUnit(ctx.seed,e.id)*.04;return{id:e.id,weight:+w.toFixed(4),eligible,neutral:!!e.neutral};});}
export function selectEncounter(slot,ctx){if(ctx.chosen?.[slot])return{id:ctx.chosen[slot],scores:null,reason:'already chosen'};const scores=scoreEncounters(slot,ctx),pool=scores.filter(s=>s.eligible);
  if(!pool.length){const n=ENCOUNTERS.find(e=>e.slot===slot&&e.neutral);return{id:n.id,scores,reason:'fallback'};}
  const best=pool.reduce((a,b)=>b.weight>a.weight?b:a);return{id:best.id,scores,reason:ctx.adaptive?'weighted':'neutral route'};}
export const encounterById=id=>ENCOUNTERS.find(e=>e.id===id);
// What else could have been picked in each slot, for the debrief.
export function alternatives(slot,chosen){return ENCOUNTERS.filter(e=>e.slot===slot&&e.id!==chosen).map(e=>({id:e.id,theme:e.theme}));}
