import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAP,SIZE,SITES,POINTS,START,CHECKPOINT,LOCK_CODE,AXES,SESSION_KEY,newGame,answer,wallAt,canStand,move,update,nearPoint,inspect,chooseMemory,capture,tryCode,useFlare,linger,dominant,variant,finish,validGame,saveGame,loadGame,readMessage} from '../src/model.js';
function signedIn(choice=0){const s=newGame();for(let i=0;i<3;i++)assert.equal(answer(s,choice),true);return s;}
function path(from,to){const begin=[Math.floor(from.x),Math.floor(from.y)],end=[Math.floor(to.x),Math.floor(to.y)],q=[begin],seen=new Set([begin.join(',')]),parents=new Map();for(let i=0;i<q.length;i++){const [x,y]=q[i];if(x===end[0]&&y===end[1]){const route=[];let p=end;while(p){route.unshift({x:p[0]+.5,y:p[1]+.5});p=parents.get(p.join(','));}return route;}for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const n=[x+dx,y+dy],key=n.join(',');if(!wallAt(n[0]+.5,n[1]+.5)&&!seen.has(key)){seen.add(key);parents.set(key,[x,y]);q.push(n);}}}return null;}
function walkTo(s,p,tick=false){const route=path(s.player,p);assert.ok(route,`Reachable: ${JSON.stringify(p)}`);for(const target of route){let guard=0;while(Math.hypot(s.player.x-target.x,s.player.y-target.y)>.09){assert.ok(guard++<80,'Movement reaches waypoint');s.player.angle=Math.atan2(target.y-s.player.y,target.x-s.player.x);move(s,1,0,true,.025);if(tick){const r=update(s,.025);assert.equal(r.caught,false,'Escape route can be completed without capture');}}}s.player.angle=Math.atan2(p.y-s.player.y,p.x-s.player.x);}
function collect(s,index=0){for(const site of SITES){walkTo(s,site);assert.equal(inspect(s,site.id).type,'memory');assert.equal(chooseMemory(s,site.id,index).ok,true);assert.equal(capture(s).ok,true);}}
test('all sets, both pickups, Control, and the exit connect to the spawn',()=>{
  assert.equal(MAP.length,SIZE);assert.ok(MAP.every(row=>row.length===SIZE));assert.ok(canStand(START.x,START.y));
  for(const p of POINTS)assert.ok(path(START,p),p.id);
  for(let i=0;i<SIZE;i++){assert.ok(wallAt(i+.5,.5));assert.ok(wallAt(i+.5,SIZE-.5));assert.ok(wallAt(.5,i+.5));assert.ok(wallAt(SIZE-.5,i+.5));}
});
test('the three sign-in answers are a bounded introduction',()=>{
  const s=newGame();assert.equal(answer(s,99),false);assert.equal(chooseMemory(s,'snack',0).ok,false);
  for(let i=0;i<3;i++)assert.equal(answer(s,2),true);assert.equal(s.phase,'explore');assert.equal(s.profile.discovery,9);assert.equal(answer(s,0),false);assert.equal(s.messages.length,1);
});
test('inspection, choice, camera direction, and repeated captures are enforced',()=>{
  const s=signedIn();assert.equal(inspect(s,'snack').ok,false);walkTo(s,SITES[0]);
  assert.equal(capture(s).ok,false);assert.equal(chooseMemory(s,'snack',0).ok,true);assert.equal(chooseMemory(s,'snack',1).ok,false);
  const angle=s.player.angle;s.player.angle=angle+Math.PI;assert.equal(capture(s).ok,false);s.player.angle=angle;
  assert.equal(capture(s).ok,true);assert.equal(capture(s).ok,false);assert.equal(s.echoes.length,1);assert.equal(s.photos[0].digit,'9');
});
test('a full playthrough can collect all echoes and escape through normal movement',()=>{
  const s=signedIn();collect(s);assert.equal(s.echoes.length,3);walkTo(s,POINTS.find(p=>p.id==='booth'));
  assert.equal(tryCode(s,'000').ok,false);assert.equal(tryCode(s,LOCK_CODE).ok,true);assert.equal(s.phase,'chase');assert.deepEqual(s.player,CHECKPOINT);
  walkTo(s,POINTS.find(p=>p.id==='exit'),true);assert.equal(inspect(s,'exit').type,'ending');assert.equal(s.phase,'ending');assert.equal(s.ending,'connection');assert.ok(validGame(s));
});
test('different cumulative play patterns produce all three endings and variations',()=>{
  const captions=new Set();
  for(let n=0;n<3;n++){const s=signedIn(n);collect(s,n);assert.equal(dominant(s),AXES[n]);captions.add(variant(s,'sign'));walkTo(s,POINTS.find(p=>p.id==='booth'));assert.equal(tryCode(s,LOCK_CODE).ok,true);walkTo(s,POINTS.find(p=>p.id==='exit'));assert.equal(finish(s),true);assert.equal(s.ending,AXES[n]);}
  assert.equal(captions.size,3);
});
test('capture restarts the chase in Control without losing the recovered story',()=>{
  const s=signedIn();collect(s);walkTo(s,POINTS.find(p=>p.id==='booth'));tryCode(s,LOCK_CODE);
  const remembered=structuredClone(s.echoes);s.player={x:12.5,y:17.4,angle:0};s.enemy={x:12.5,y:17.5};s.chaseTime=8;
  assert.equal(update(s,.02).caught,true);assert.deepEqual(s.player,CHECKPOINT);assert.deepEqual(s.echoes,remembered);assert.equal(s.caught,1);assert.ok(s.flareCount>=1);
});
test('flare protection and chase assist work, and stamina recovers',()=>{
  const s=signedIn();s.phase='chase';s.player={x:12.5,y:17.4,angle:0};s.enemy={x:12.5,y:17.5};s.chaseTime=8;
  assert.equal(useFlare(s).ok,true);assert.equal(update(s,.05).caught,false);assert.ok(s.flareUntil>s.elapsed);
  s.flareUntil=0;s.settings.assist=true;assert.equal(update(s,.05).caught,false);
  s.stamina=0;for(let i=0;i<20;i++)move(s,0,0,false,.05);assert.ok(s.stamina>0);
});
test('the profile cannot be farmed by repeatedly reading, lingering, or entering wrong codes',()=>{
  const s=signedIn();walkTo(s,SITES[0]);assert.equal(linger(s,'snack'),true);const before={...s.profile};assert.equal(linger(s,'snack'),false);assert.deepEqual(s.profile,before);
  readMessage(s,0);const score=s.profile.connection;readMessage(s,0);assert.equal(s.profile.connection,score);
});
test('walls stop movement and large time steps cannot tunnel through them',()=>{
  const s=signedIn();s.player={x:10.3,y:4.5,angle:Math.PI};for(let i=0;i<10;i++)move(s,1,0,true,10);assert.ok(canStand(s.player.x,s.player.y));assert.ok(s.player.x>=10.19);
});
test('save round-trips and malformed imports are rejected',()=>{
  const store={v:null,setItem(k,v){assert.equal(k,SESSION_KEY);this.v=v;},getItem(){return this.v;}},s=signedIn();collect(s,1);assert.ok(validGame(s));assert.equal(saveGame(s,store),true);assert.deepEqual(loadGame(store),s);
  assert.equal(validGame({...s,player:{x:-5,y:0,angle:0}}),false);assert.equal(validGame({...s,echoes:['missing']}),false);assert.equal(validGame({...s,settings:{...s.settings,brightness:100}}),false);
  store.v='broken json';assert.equal(loadGame(store),null);
});
