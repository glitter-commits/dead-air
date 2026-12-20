import {test} from 'node:test';
import assert from 'node:assert/strict';
import {QUIZ,DIMS,EVENTS,VARS,TUNING,newProfile,answerQuiz,recordEvidence,resetProfile,summarise,neutralSummary,activeSummary,archetypeName} from '../src/core/profile.js';
const consenting=()=>{const p=newProfile();p.consent=true;return p;};
const fill=(p,signs)=>{for(const q of QUIZ)answerQuiz(p,q.id,signs[q.dim]);return p;};
test('quiz has 16 balanced items, four per pair, with mixed display order',()=>{
  assert.equal(QUIZ.length,16);for(const d of DIMS){const items=QUIZ.filter(q=>q.dim===d.id);assert.equal(items.length,4);assert.equal(items.filter(q=>q.first==='a').length,2);assert.ok(items.every(q=>q.a[1]===1&&q.b[1]===-1));}
  assert.equal(new Set(QUIZ.map(q=>q.id)).size,16);assert.equal(new Set(QUIZ.map(q=>q.prompt)).size,16);
});
test('all 16 high-confidence combinations are reachable from synthetic answers',()=>{
  const seen=new Set();for(let m=0;m<16;m++){const signs={EI:m&1?1:-1,SN:m&2?1:-1,TF:m&4?1:-1,JP:m&8?1:-1},s=summarise(fill(consenting(),signs));
    assert.equal(s.provisional,false);assert.equal(s.confidence,1);assert.ok(!s.type.includes('?'));seen.add(s.type);assert.notEqual(archetypeName(s.type),'Unsettled pattern');
    for(const d of DIMS){assert.equal(s.dims[d.id].letter,signs[d.id]>0?d.pos:d.neg);assert.ok(Math.abs(s.dims[d.id].score)<=1);}}
  assert.equal(seen.size,16);
});
test('neutral, skipped, unsure, incomplete and tied evidence stay provisional',()=>{
  const n=neutralSummary();assert.equal(n.type,'????');assert.equal(n.confidence,0);for(const d of DIMS)assert.equal(n.dims[d.id].score,0);for(const v of VARS)assert.equal(n.vars[v].value,0);
  const unsure=consenting();for(const q of QUIZ)answerQuiz(unsure,q.id,0);assert.equal(summarise(unsure).type,'????');assert.equal(summarise(unsure).dims.EI.unsure,4);
  const one=consenting();answerQuiz(one,'q-ei-1',1);const s1=summarise(one);assert.equal(s1.dims.EI.letter,'?','one observation is not enough');assert.equal(s1.dims.EI.score,.25);
  const two=consenting();answerQuiz(two,'q-ei-1',1);answerQuiz(two,'q-ei-2',1);assert.equal(summarise(two).dims.EI.letter,'E');assert.equal(summarise(two).provisional,true);
  const tie=consenting();answerQuiz(tie,'q-sn-1',1);answerQuiz(tie,'q-sn-2',1);answerQuiz(tie,'q-sn-3',-1);answerQuiz(tie,'q-sn-4',-1);assert.equal(summarise(tie).dims.SN.letter,'?');assert.equal(summarise(tie).dims.SN.score,0);
  assert.equal(answerQuiz(consenting(),'nope',1),false);assert.equal(answerQuiz(consenting(),'q-ei-1',5),false);
});
test('contradictory answers revise the score and re-answering replaces rather than stacks',()=>{
  const p=consenting();for(let i=0;i<10;i++)answerQuiz(p,'q-tf-1',1);assert.equal(summarise(p).dims.TF.quiz,1);answerQuiz(p,'q-tf-1',-1);assert.equal(summarise(p).dims.TF.quiz,-1);
  const mix=consenting();answerQuiz(mix,'q-jp-1',1);answerQuiz(mix,'q-jp-2',1);answerQuiz(mix,'q-jp-3',1);answerQuiz(mix,'q-jp-4',-1);const s=summarise(mix);assert.equal(s.dims.JP.score,.5);assert.equal(s.dims.JP.letter,'J');assert.ok(s.dims.JP.confidence<1);
});
test('behaviour is counted once per decision, is capped, and cannot override a deliberate answer',()=>{
  const p=consenting();assert.equal(recordEvidence(p,'ev.reef.tap'),true);const before=summarise(p);for(let i=0;i<50;i++)assert.equal(recordEvidence(p,'ev.reef.tap'),false);assert.deepEqual(summarise(p),before);
  assert.equal(recordEvidence(p,'ev.reef.count'),false,'a settled decision cannot be re-farmed with another option');
  assert.equal(recordEvidence(p,'ev.pet.follow'),true);assert.equal(recordEvidence(p,'ev.pet.stay'),true,'a revisable decision can change');assert.equal(Object.values(p.evidence).filter(e=>e.startsWith('ev.pet.')).length,1);
  assert.equal(recordEvidence(p,'ev.unknown'),false);
  // Every behaviour event pushing one way still cannot outweigh a single quiz answer the other way.
  for(const d of DIMS)for(const sign of [1,-1]){const q=consenting();const item=QUIZ.find(k=>k.dim===d.id);answerQuiz(q,item.id,sign);answerQuiz(q,QUIZ.filter(k=>k.dim===d.id)[1].id,sign);
    for(const [id,e] of Object.entries(EVENTS))if((e.dims?.[d.id]||0)*sign<0)q.evidence[e.decision+id]=id;const s=summarise(q);assert.ok(Math.abs(s.dims[d.id].behaviour)<=TUNING.behaviourMax);assert.ok(s.dims[d.id].score*sign>0,`${d.id} keeps the quiz sign`);}
  for(const e of Object.values(EVENTS)){assert.ok(e.why&&e.source&&e.decision&&e.chapter);for(const w of Object.values(e.dims||{}))assert.ok(Math.abs(w)<=.3);for(const w of Object.values(e.vars||{}))assert.ok(Math.abs(w)<=.35);}
});
test('scores and variables are always bounded, even with hostile evidence',()=>{
  const p=consenting();let i=0;for(const id of Object.keys(EVENTS))p.evidence['x'+i++]=id;for(const q of QUIZ)p.quiz[q.id]=1;const s=summarise(p);
  for(const d of DIMS){assert.ok(s.dims[d.id].score<=1&&s.dims[d.id].score>=-1);assert.ok(s.dims[d.id].confidence<=1);}for(const v of VARS)assert.ok(Math.abs(s.vars[v].value)<=1);
});
test('no consent or adaptation off records nothing; reset clears evidence and quiz',()=>{
  const p=newProfile();assert.equal(recordEvidence(p,'ev.reef.tap'),false);p.consent=false;assert.equal(recordEvidence(p,'ev.reef.tap'),false);p.consent=true;p.adaptive=false;assert.equal(recordEvidence(p,'ev.reef.tap'),false);
  p.adaptive=true;recordEvidence(p,'ev.reef.tap');fill(p,{EI:1,SN:1,TF:1,JP:1});assert.equal(summarise(p).type,'ESTJ');p.adaptive=false;assert.deepEqual(activeSummary(p),neutralSummary());
  p.adaptive=true;resetProfile(p);assert.deepEqual(summarise(p),neutralSummary());assert.equal(p.consent,true);assert.equal(p.resets,1);
});
test('behaviour evidence lists only fiction events: nothing about timing, input, assists or errors',()=>{
  const text=JSON.stringify(EVENTS).toLowerCase();for(const banned of ['idle','hesitat','reaction','speed','assist','missed','error','retry','pause','touch','keyboard','mouse'])assert.ok(!text.includes(banned),banned);
  assert.deepEqual([...new Set(Object.values(EVENTS).map(e=>e.source))].sort(),['anomaly','dialogue','memory','pet','route']);
});
