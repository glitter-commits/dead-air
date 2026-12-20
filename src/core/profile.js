// The fictional preference model. Everything here is a pure function of saved evidence.
// It is a narrative device: not an assessment, not a diagnosis, and never sent anywhere.
import {clamp} from './rng.js';
// Positive score leans to the first letter of each pair, negative to the second.
export const DIMS=[{id:'EI',pos:'E',neg:'I',posName:'together',negName:'apart'},{id:'SN',pos:'S',neg:'N',posName:'what is there',negName:'what it might mean'},{id:'TF',pos:'T',neg:'F',posName:'the rule',negName:'the people'},{id:'JP',pos:'J',neg:'P',posName:'the plan',negName:'the detour'}];
export const VARS=['attachment','nostalgia','exploration','structure','trust','oddity'];
export const VAR_LABELS={attachment:'Attachment to your pet',nostalgia:'Nostalgia',exploration:'Exploration',structure:'Preference for structure',trust:'Trust in the old systems',oddity:'Leaning in to oddities'};
// Tunable scoring constants (documented in docs/SCORING.md).
export const TUNING={quizWeight:1,quizItemsPerDim:4,behaviourMax:.9,behaviourCapPerChapter:4,norm:4,letterThreshold:.2,minObservations:2,deadZone:.05,varCapPerChapter:6};
// Sixteen original items, four per pair. `a` and `b` are equally valid; `first` only changes display order.
// value +1 means option a, which leans to `lean` (the letter shown is never displayed in the quiz).
export const QUIZ=[
  {id:'q-ei-1',dim:'EI',prompt:'The lobby has two free beanbags. Where do you drop your bag?',a:['Next to the busy chat table',+1],b:['In the corner with the good view',-1],first:'a'},
  {id:'q-ei-2',dim:'EI',prompt:'You finish a tricky level. What happens next?',a:['I tell someone how I did it',+1],b:['I replay it quietly to see it again',-1],first:'b'},
  {id:'q-ei-3',dim:'EI',prompt:'A new room opens on the map today.',a:['I go when my friends are going',+1],b:['I look around before it fills up',-1],first:'a'},
  {id:'q-ei-4',dim:'EI',prompt:'Your perfect Saturday login is…',a:['A party room with the music up',+1],b:['Decorating my room for an hour',-1],first:'b'},
  {id:'q-sn-1',dim:'SN',prompt:'A poster in the hall is slightly different today.',a:['I check exactly what changed',+1],b:['I wonder what it is hinting at',-1],first:'a'},
  {id:'q-sn-2',dim:'SN',prompt:'You are given a treasure map.',a:['I follow the marked steps',+1],b:['I guess what the mapmaker was thinking',-1],first:'b'},
  {id:'q-sn-3',dim:'SN',prompt:'Describe your pet in one go.',a:['Its colour, its size, the noise it makes',+1],b:['What it reminds me of',-1],first:'b'},
  {id:'q-sn-4',dim:'SN',prompt:'A game has a secret. How do you find it?',a:['I try every tile, one by one',+1],b:['I chase the idea that feels right',-1],first:'a'},
  {id:'q-tf-1',dim:'TF',prompt:'Two players both want the last sticker.',a:['Whoever was first in line gets it',+1],b:['Whoever it means the most to gets it',-1],first:'b'},
  {id:'q-tf-2',dim:'TF',prompt:'A friend’s drawing has a mistake in it.',a:['I point it out so they can fix it',+1],b:['I say what I like about it first',-1],first:'a'},
  {id:'q-tf-3',dim:'TF',prompt:'The club needs a new rule.',a:['One rule that is the same for everyone',+1],b:['A rule that bends for each situation',-1],first:'a'},
  {id:'q-tf-4',dim:'TF',prompt:'You are picking a team captain.',a:['The one with the best record',+1],b:['The one everybody feels good around',-1],first:'b'},
  {id:'q-jp-1',dim:'JP',prompt:'There are five rooms to visit before bedtime.',a:['I pick an order before I start',+1],b:['I go wherever the nearest door is',-1],first:'b'},
  {id:'q-jp-2',dim:'JP',prompt:'Your room is half decorated.',a:['I finish it before doing anything else',+1],b:['I leave it open and add things as I find them',-1],first:'a'},
  {id:'q-jp-3',dim:'JP',prompt:'The quest log says “optional”.',a:['I tick it off anyway, in order',+1],b:['I see if I bump into it later',-1],first:'b'},
  {id:'q-jp-4',dim:'JP',prompt:'A countdown appears on the big screen.',a:['I am already where I need to be',+1],b:['I see how much I can fit in first',-1],first:'a'}
];
// Behaviour events. Small weights, one per decision. `axes` feed the original story axes; `dims` and
// `vars` feed the optional profile. `why` is the plain reason shown in the debrief.
// Nothing here is timing, input method, mistakes, idling, assists or anything outside the fiction.
export const EVENTS={
  'ev.pet.greet':{decision:'pet.first',chapter:'lobby',source:'pet',axes:{connection:1},dims:{TF:-.2},vars:{attachment:.35,nostalgia:.1},why:'You greeted your old pet.'},
  'ev.pet.observe':{decision:'pet.first',chapter:'lobby',source:'pet',axes:{certainty:1},dims:{TF:.2,SN:.15},vars:{attachment:.05,structure:.1},why:'You checked the pet’s status panel before anything else.'},
  'ev.pet.leave':{decision:'pet.first',chapter:'lobby',source:'pet',axes:{discovery:1},dims:{EI:-.15},vars:{attachment:-.25,exploration:.1},why:'You left the pet to itself and moved on.'},
  'ev.pet.follow':{decision:'pet.route',chapter:'lobby',source:'pet',revisable:true,axes:{},dims:{EI:.2},vars:{attachment:.3},why:'You asked the pet to come with you.'},
  'ev.pet.stay':{decision:'pet.route',chapter:'lobby',source:'pet',revisable:true,axes:{},dims:{EI:-.2},vars:{attachment:-.1},why:'You asked the pet to wait in your room.'},
  'ev.lobby.answer':{decision:'lobby.anomaly',chapter:'lobby',source:'anomaly',axes:{connection:2},dims:{EI:.25,TF:-.15},vars:{trust:.25,nostalgia:.2},why:'You answered the thing that should not have been switched on.'},
  'ev.lobby.verify':{decision:'lobby.anomaly',chapter:'lobby',source:'anomaly',axes:{certainty:2},dims:{SN:.25,TF:.2},vars:{trust:-.2,structure:.2},why:'You checked the dates before believing it.'},
  'ev.lobby.trace':{decision:'lobby.anomaly',chapter:'lobby',source:'anomaly',axes:{discovery:2},dims:{SN:-.25,JP:-.15},vars:{oddity:.3,exploration:.2},why:'You followed the oddity to see where it led.'},
  'ev.lobby.ignore':{decision:'lobby.anomaly',chapter:'lobby',source:'anomaly',axes:{},dims:{JP:.2},vars:{oddity:-.3,structure:.15},why:'You left the oddity alone and kept to the objective.'},
  'ev.reef.tap':{decision:'reef.anomaly',chapter:'reef',source:'anomaly',axes:{connection:2},dims:{TF:-.25,EI:.15},vars:{trust:.2,oddity:.15},why:'You tapped the glass back at the fourth creature.'},
  'ev.reef.count':{decision:'reef.anomaly',chapter:'reef',source:'anomaly',axes:{certainty:2},dims:{SN:.25,JP:.15},vars:{structure:.25,trust:-.1},why:'You counted the tank again.'},
  'ev.reef.follow':{decision:'reef.anomaly',chapter:'reef',source:'anomaly',axes:{discovery:2},dims:{SN:-.25,JP:-.2},vars:{exploration:.25,oddity:.25},why:'You followed where the fourth creature was pointing.'},
  'ev.reef.memory':{decision:'reef.memory',chapter:'reef',source:'memory',axes:{},dims:{},vars:{nostalgia:.3},why:'You read the old high-score table to the end.'},
  'ev.club.sit':{decision:'club.response',chapter:'club',source:'dialogue',axes:{connection:2},dims:{TF:-.25,JP:-.1},vars:{nostalgia:.25,trust:.15},why:'You sat down beside the empty sleeping bag.'},
  'ev.club.rewind':{decision:'club.response',chapter:'club',source:'dialogue',axes:{certainty:2},dims:{TF:.25,SN:.2},vars:{structure:.25},why:'You rewound to the time stamp.'},
  'ev.club.behind':{decision:'club.response',chapter:'club',source:'dialogue',axes:{discovery:2},dims:{SN:-.25,JP:-.2},vars:{exploration:.3,oddity:.2},why:'You listened behind the television.'},
  'ev.club.optional':{decision:'club.optional',chapter:'club',source:'memory',axes:{discovery:1},dims:{},vars:{exploration:.2},why:'You looked into the optional scene on the way.'},
  'ev.route.direct':{decision:'archive.route',chapter:'archive',source:'route',axes:{certainty:1},dims:{JP:.25},vars:{structure:.25},why:'You went straight to the recording.'},
  'ev.route.wander':{decision:'archive.route',chapter:'archive',source:'route',axes:{discovery:1},dims:{JP:-.25},vars:{exploration:.25},why:'You walked the long way round the television pile first.'},
  'ev.end.preserve':{decision:'ending',chapter:'archive',source:'dialogue',axes:{connection:2},dims:{TF:-.2},vars:{attachment:.2,nostalgia:.3},why:'You chose to leave the world running.'},
  'ev.end.understand':{decision:'ending',chapter:'archive',source:'dialogue',axes:{certainty:2},dims:{TF:.2},vars:{structure:.2},why:'You chose to take the recording and read the log.'},
  'ev.end.beyond':{decision:'ending',chapter:'archive',source:'dialogue',axes:{discovery:2},dims:{SN:-.2},vars:{exploration:.3},why:'You chose the door that was not on the map.'}
};
export function newProfile(){return{consent:null,adaptive:true,quiz:{},quizSkipped:false,evidence:{},resets:0};}
// Records a quiz answer. value: +1 option a, -1 option b, 0 unsure. Re-answering replaces the old answer.
export function answerQuiz(profile,itemId,value){const q=QUIZ.find(q=>q.id===itemId);if(!q||![1,0,-1].includes(value))return false;profile.quiz[itemId]=value;return true;}
// Records a behaviour event once per decision. Returns true when evidence changed.
export function recordEvidence(profile,eventId){const e=EVENTS[eventId];if(!e)return false;if(profile.consent!==true||!profile.adaptive)return false;const had=profile.evidence[e.decision];if(had===eventId)return false;if(had&&!e.revisable)return false;profile.evidence[e.decision]=eventId;return true;}
export function resetProfile(profile){profile.quiz={};profile.quizSkipped=false;profile.evidence={};profile.resets=(profile.resets||0)+1;return profile;}
// The whole model: weighted sums, a cap on behaviour, normalise, clamp. See docs/SCORING.md.
export function summarise(profile){
  const dims={},vars={},t=TUNING;
  const events=Object.values(profile.evidence||{}).map(id=>({id,...EVENTS[id]})).filter(e=>e.decision);
  for(const d of DIMS){
    let quizSum=0,quizN=0,unsure=0;
    for(const q of QUIZ)if(q.dim===d.id&&q.id in (profile.quiz||{})){const v=profile.quiz[q.id];if(v===0)unsure++;else{quizSum+=v*(v>0?q.a[1]:-q.b[1])*1;quizN++;}}
    const perChapter={};let behSum=0,behN=0;
    for(const e of events){const w=e.dims?.[d.id];if(!w)continue;perChapter[e.chapter]=(perChapter[e.chapter]||0)+1;if(perChapter[e.chapter]>t.behaviourCapPerChapter)continue;behSum+=w;behN++;}
    const behaviour=clamp(behSum,-t.behaviourMax,t.behaviourMax),raw=t.quizWeight*quizSum+behaviour;
    let score=clamp(raw/t.norm,-1,1);if(Math.abs(score)<t.deadZone)score=0;
    const observations=quizN+behN,enough=Math.abs(score)>=t.letterThreshold&&observations>=t.minObservations;
    const confidence=+(Math.min(1,Math.abs(score))*Math.min(1,observations/4)).toFixed(3);
    dims[d.id]={score:+score.toFixed(3),quiz:quizSum,quizCount:quizN,unsure,behaviour:+behaviour.toFixed(3),behaviourCount:behN,observations,confidence,letter:enough?(score>0?d.pos:d.neg):'?'};
  }
  for(const v of VARS){const perChapter={};let sum=0,n=0;for(const e of events){const w=e.vars?.[v];if(!w)continue;perChapter[e.chapter]=(perChapter[e.chapter]||0)+1;if(perChapter[e.chapter]>t.varCapPerChapter)continue;sum+=w;n++;}vars[v]={value:+clamp(sum,-1,1).toFixed(3),count:n};}
  const type=DIMS.map(d=>dims[d.id].letter).join(''),known=DIMS.filter(d=>dims[d.id].letter!=='?').length;
  const confidence=+(DIMS.reduce((a,d)=>a+dims[d.id].confidence,0)/4).toFixed(3);
  return{dims,vars,type,provisional:known<4,known,confidence,label:'MBTI-style estimated type (fictional preference pattern)',events:events.map(e=>e.id)};
}
// A neutral summary used when adaptation is off, consent is declined or the profile was reset.
export function neutralSummary(){return summarise(newProfile());}
export function activeSummary(profile){return profile.consent===true&&profile.adaptive?summarise(profile):neutralSummary();}
// Sixteen archetype names are just labels for letter mixes. They carry no story of their own.
const WORDS={E:'Signal',I:'Static',S:'Frame',N:'Echo',T:'Index',F:'Chorus',J:'Schedule',P:'Drift'};
export function archetypeName(type){return type.includes('?')?'Unsettled pattern':`${WORDS[type[0]]} · ${WORDS[type[1]]} · ${WORDS[type[2]]} · ${WORDS[type[3]]}`;}
