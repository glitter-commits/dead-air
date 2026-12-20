// Bubble Reef rules. A calm aquarium activity: no timers, no neglect, no fail state.
import {REEF} from './content.js';
export const REEF_PICKS=3,REEF_FEEDS=3,DECOR_SLOTS=5;
export const REEF_STEPS=['intro','pick','decor','feed','watch','anomaly','choice','reward','done'];
export function newReef(){return{step:'intro',picked:[],decor:null,slot:null,fed:0,watched:false,choice:null,readScores:false};}
export function reefProgress(r){return REEF_STEPS.indexOf(r.step)/(REEF_STEPS.length-1);}
export function reefInstruction(r){return{intro:'Press Start to open the reef.',pick:`Choose ${REEF_PICKS} creatures (${r.picked.length}/${REEF_PICKS}). Tap one again to put it back.`,decor:r.decor?'Tap a spot on the sand to place it.':'Choose one decoration.',feed:`Tap the water to drop a pellet (${r.fed}/${REEF_FEEDS}).`,watch:'Watch the reef for a moment, then press Count friends.',anomaly:'Something is different. Read the counter.',choice:'Choose what to do.',reward:'Take what floated up.',done:'Reef complete. You can replay it any time.'}[r.step];}
export function reefAct(r,action,arg){
  const fail=text=>({ok:false,text});
  switch(action){
    case 'start':if(r.step!=='intro')return fail('Already started.');r.step='pick';return{ok:true};
    case 'pick':{if(r.step!=='pick')return fail('Not choosing creatures now.');if(!REEF.creatures.some(c=>c.id===arg))return fail('Unknown creature.');const i=r.picked.indexOf(arg);if(i>=0)r.picked.splice(i,1);else if(r.picked.length<REEF_PICKS)r.picked.push(arg);else return fail(`The reef holds ${REEF_PICKS}. Put one back first.`);return{ok:true};}
    case 'confirmPick':if(r.step!=='pick'||r.picked.length!==REEF_PICKS)return fail(`Choose ${REEF_PICKS} creatures first.`);r.step='decor';return{ok:true};
    case 'decor':if(r.step!=='decor'||!REEF.decor.some(d=>d.id===arg))return fail('Choose a decoration.');r.decor=arg;return{ok:true};
    case 'place':if(r.step!=='decor'||!r.decor)return fail('Choose a decoration first.');if(!Number.isInteger(arg)||arg<0||arg>=DECOR_SLOTS)return fail('Pick a spot on the sand.');r.slot=arg;r.step='feed';return{ok:true};
    case 'feed':if(r.step!=='feed')return fail('Not feeding time.');r.fed++;if(r.fed>=REEF_FEEDS)r.step='watch';return{ok:true};
    case 'count':if(r.step!=='watch')return fail('Feed the reef first.');r.watched=true;r.step='anomaly';return{ok:true};
    case 'read':if(r.step!=='anomaly')return fail('Nothing to read yet.');r.step='choice';return{ok:true};
    case 'choose':if(r.step!=='choice'||!REEF.choices.some(c=>c[0]===arg))return fail('Choose one of the three.');r.choice=arg;r.step='reward';return{ok:true};
    case 'take':if(r.step!=='reward')return fail('Nothing has floated up yet.');r.step='done';return{ok:true,complete:true};
    case 'scores':r.readScores=true;return{ok:true};
    default:return fail('Unknown action.');
  }
}
