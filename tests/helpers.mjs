import assert from 'node:assert/strict';
import * as W from '../src/core/world.js';
import * as G from '../src/core/state.js';
import {QUIZ,answerQuiz} from '../src/core/profile.js';
// Walks the player with real collision steps along a grid path. Fails if the target cannot be reached.
export function walkTo(s,target,reach=null){const cell=.2,boxes=W.solids(s.flags),key=(i,j)=>`${i},${j}`,si=Math.round(s.player.x/cell),sj=Math.round(s.player.z/cell),r=(reach??target.range??1)*.8,q=[[si,sj]],parent=new Map([[key(si,sj),null]]);let end=null;
  for(let k=0;k<q.length;k++){const [i,j]=q[k];if(Math.hypot(i*cell-target.x,j*cell-target.z)<=r&&W.clearLine({x:i*cell,z:j*cell},target,s.flags)){end=[i,j];break;}for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[i+di,j+dj],kk=key(...n);if(parent.has(kk)||n[0]*cell<W.SEARCH.minX||n[0]*cell>W.SEARCH.maxX||n[1]*cell<W.SEARCH.minZ||n[1]*cell>W.SEARCH.maxZ||!W.canStand(n[0]*cell,n[1]*cell,s.flags,W.PLAYER_RADIUS+.02,boxes))continue;parent.set(kk,[i,j]);q.push(n);}}
  assert.ok(end,`reachable: ${target.id||JSON.stringify(target)}`);const route=[];for(let p=end;p;p=parent.get(key(...p)))route.unshift(p);
  for(const [i,j] of route){let guard=0;while(Math.hypot(s.player.x-i*cell,s.player.z-j*cell)>.06){assert.ok(guard++<200,'movement reaches waypoint');const dx=i*cell-s.player.x,dz=j*cell-s.player.z,d=Math.hypot(dx,dz),st=Math.min(d,.08);Object.assign(s.player,W.stepMove(s.player,dx/d*st,dz/d*st,s.flags,boxes));}}
  s.player.yaw=Math.atan2(target.x-s.player.x,-(target.z-s.player.z));}
export const item=id=>W.INTERACTABLES.find(i=>i.id===id);
export function fresh({seed=7,consent=true,adaptive=true,quiz=null,pet='blip',intensity=1}={}){const s=G.newGame(seed);s.profile.consent=consent;s.profile.adaptive=adaptive;s.settings.intensity=intensity;if(quiz)for(const q of QUIZ){const v=quiz[q.dim];if(v!==undefined)answerQuiz(s.profile,q.id,v);}G.signIn(s,{nick:'Tester',avatar:'comet',pet});return s;}
export function playReef(s,choice='ev.reef.tap'){for(const [a,b] of [['start'],['pick','trigle'],['pick','orbit'],['pick','cubbit'],['confirmPick'],['decor','castle'],['place',2],['feed'],['feed'],['feed'],['count'],['read'],['choose',choice]])assert.equal(G.reefStep(s,a,b).ok,true,a);return G.reefStep(s,'take');}
// A whole chapter through real movement. picks: {pet,lobby,reef,club,route,end}
export function playChapter(s,picks={}){const p={pet:'ev.pet.greet',petRoute:'ev.pet.follow',lobby:'ev.lobby.answer',reef:'ev.reef.tap',club:'ev.club.sit',route:'ev.route.direct',end:'ev.end.understand',...picks},trail=[];
  if(G.petName(s)&&p.pet){walkTo(s,item('pet'));assert.equal(G.petFirst(s,p.pet).ok,true);if(p.petRoute)assert.equal(G.petRoute(s,p.petRoute).ok,true);}
  const lobbyIt=W.INTERACTABLES.find(i=>i.encounter===s.encounters.lobby);walkTo(s,lobbyIt);assert.equal(G.lobbyRespond(s,p.lobby).ok,true);trail.push(s.encounters.lobby);
  walkTo(s,item('reef'));assert.equal(playReef(s,p.reef).reward,true);
  walkTo(s,item('club-crt'));assert.equal(G.examineCrt(s).ok,true);walkTo(s,W.ECHO_TARGET,3);assert.equal(G.recordEcho(s).ok,true);
  const r=G.clubRespond(s,p.club);assert.equal(r.ok,true);trail.push(r.encounter);
  const encIt=W.INTERACTABLES.find(i=>i.encounter===s.encounters.club);walkTo(s,encIt);assert.equal(G.clubEncounter(s).ok,true);
  walkTo(s,item('door-archive'));assert.equal(G.chooseRoute(s,p.route).ok,true);
  walkTo(s,item('tape'));const t=G.takeTape(s);assert.equal(t.ok,true);trail.push(t.encounter);
  walkTo(s,item('logout'));assert.equal(G.logout(s,p.end).ok,true);return trail;}
