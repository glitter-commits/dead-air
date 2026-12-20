import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ENCOUNTERS,SLOTS,selectEncounter,scoreEncounters,encounterById} from '../src/core/director.js';
import {QUIZ,newProfile,answerQuiz,summarise,neutralSummary} from '../src/core/profile.js';
const summary=signs=>{const p=newProfile();p.consent=true;for(const q of QUIZ)if(signs[q.dim])answerQuiz(p,q.id,signs[q.dim]);return summarise(p);};
const ctx=(o={})=>({summary:neutralSummary(),axes:{connection:0,certainty:0,discovery:0},seed:11,adaptive:true,intensity:1,facts:{pet:true,petFollowing:true},chosen:{},...o});
test('registry is well formed: ids, slots, fallbacks and one neutral route per slot',()=>{
  assert.equal(new Set(ENCOUNTERS.map(e=>e.id)).size,ENCOUNTERS.length);
  for(const e of ENCOUNTERS){assert.ok(SLOTS.includes(e.slot));assert.ok(e.chapter&&e.theme&&e.exclusive);assert.ok([1,2,3].includes(e.severity));assert.ok(Number.isFinite(e.cooldown));if(e.fallback){const f=encounterById(e.fallback);assert.ok(f&&f.slot===e.slot&&f.neutral&&f.severity===1);}}
  for(const slot of SLOTS){assert.equal(ENCOUNTERS.filter(e=>e.slot===slot&&e.neutral).length,1);assert.ok(ENCOUNTERS.filter(e=>e.slot===slot).length>=3);}
});
test('identical state and seed give identical selections',()=>{
  for(const slot of SLOTS)for(const seed of [1,2,99,123456]){const c=ctx({seed,summary:summary({EI:1,TF:-1}),axes:{connection:3,certainty:1,discovery:0}});assert.deepEqual(selectEncounter(slot,c),selectEncounter(slot,structuredClone(c)));}
});
test('contrasting profiles deterministically get different authored encounters',()=>{
  const warm=ctx({summary:summary({EI:1,SN:1,TF:-1,JP:1}),axes:{connection:6,certainty:1,discovery:0}}),curious=ctx({summary:summary({EI:-1,SN:-1,TF:1,JP:-1}),axes:{connection:0,certainty:1,discovery:6}}),exact=ctx({summary:summary({EI:-1,SN:1,TF:1,JP:1}),axes:{connection:0,certainty:6,discovery:1}});
  assert.equal(selectEncounter('lobby',warm).id,'enc.lobby.friend_ping');assert.equal(selectEncounter('lobby',exact).id,'enc.lobby.notice_contradiction');assert.equal(selectEncounter('lobby',curious).id,'enc.lobby.other_trace');
  assert.equal(selectEncounter('club',warm).id,'enc.club.saved_seat');assert.equal(selectEncounter('club',curious).id,'enc.club.hidden_viewing_room');assert.equal(selectEncounter('club',exact).id,'enc.club.sign_rewrite');
  for(const seed of [1,5,77,4096]){assert.equal(selectEncounter('club',{...warm,seed}).id,'enc.club.saved_seat');assert.equal(selectEncounter('club',{...curious,seed}).id,'enc.club.hidden_viewing_room');}
});
test('adaptation off and neutral profiles take the neutral route in every slot',()=>{
  for(const slot of SLOTS){const off=selectEncounter(slot,ctx({adaptive:false,summary:summary({EI:1,SN:1,TF:1,JP:1}),axes:{connection:9,certainty:0,discovery:0}}));assert.ok(encounterById(off.id).neutral);assert.equal(off.reason,'neutral route');
    for(const seed of [1,2,3,4,5,6,7,8])assert.ok(encounterById(selectEncounter(slot,ctx({seed})).id).neutral,`${slot} neutral with seed ${seed}`);}
});
test('intensity caps severity without reading the profile; requirements and sticky choices hold',()=>{
  const curious=ctx({summary:summary({SN:-1,JP:-1}),axes:{connection:0,certainty:0,discovery:6}});assert.equal(selectEncounter('club',curious).id,'enc.club.hidden_viewing_room');
  const gentle=selectEncounter('club',{...curious,intensity:0});assert.notEqual(gentle.id,'enc.club.hidden_viewing_room');assert.equal(encounterById(gentle.id).severity,1);
  const fond=ctx({summary:{...neutralSummary(),vars:{...neutralSummary().vars,attachment:{value:.8,count:3}}},axes:{connection:4,certainty:0,discovery:0}});assert.equal(selectEncounter('archive',fond).id,'enc.archive.pet_escort');
  assert.notEqual(selectEncounter('archive',{...fond,facts:{pet:false,petFollowing:false}}).id,'enc.archive.pet_escort');
  assert.equal(selectEncounter('club',{...curious,chosen:{club:'enc.club.saved_seat'}}).id,'enc.club.saved_seat');
  for(const s of scoreEncounters('club',curious))assert.ok(s.weight>=0);
});
