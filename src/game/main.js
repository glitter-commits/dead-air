import {openReceiver} from './receiver.js';
import {logKey} from '../core/broadcast.js';
// DEAD AIR v0.3: The Last Login. Input, menus and the frame loop. Rules live in src/core.
import * as G from '../core/state.js';
import * as W from '../core/world.js';
import {QUIZ,answerQuiz,summarise} from '../core/profile.js';
import {reefInstruction,reefProgress,REEF_PICKS} from '../core/reef.js';
import * as T from '../core/content.js';
import {createWorld} from './scene.js';
import {createReefView,slotAt} from './reefview.js';
import {explainHtml,esc} from './debrief.js';
import * as audio from './audio.js';
import {TITLE_ART} from './titleart.gen.js';
import {readAtmosphere,breachPlan} from '../core/atmosphere.js';
const $=s=>document.querySelector(s),screen=$('#screen'),hud=$('#hud'),canvas=$('#view'),fx=$('#fx');
const store=(()=>{try{localStorage.setItem('__da_t','1');localStorage.removeItem('__da_t');return localStorage;}catch{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};}})();
let state=G.loadGame(store)||G.newGame((Date.now()%2147483647)||1);
const hadSave=!!store.getItem(G.SAVE_KEY);
let world=null,mode='portal',paused=true,cameraRaised=false,lastPrompt=null,captionTimer=0,toastTimer=0,reefView=null,quizIndex=0,pendingAfterConsent=null;
let breach=null,lastAtm=null,heartTimer=0;
const keys=new Set(),touch={move:{x:0,y:0},active:false},isTouch=matchMedia('(pointer:coarse)').matches;
const save=()=>G.saveGame(state,store);
const applySettings=()=>{const s=state.settings;document.documentElement.style.setProperty('--text',s.textSize);document.body.classList.toggle('reduce',s.reduceMotion);audio.configure(s);fx.style.opacity=String([.25,.5,.8][s.intensity]*(state.flags.tape?1:state.flags.echoRecorded?.7:state.flags.reefDone?.4:.15));};
function caption(text,secs=4){if(!text||!state.settings.subtitles)return;const el=$('#caption');if(!el)return;el.textContent=text;el.hidden=false;captionTimer=secs;}
function sfx(cue){const c=audio.play(cue);if(c)caption(c,3);}
function toast(text){const el=$('#toast');if(!el)return;el.textContent=text;el.hidden=false;toastTimer=3.5;}
const btn=(act,label,cls='',arg='')=>`<button type="button" class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
function show(html,cls=''){screen.className=cls;screen.innerHTML=html;screen.hidden=false;paused=true;if(document.pointerLockElement)document.exitPointerLock();const f=screen.querySelector('[autofocus],button,input');if(!cls.includes('titlebg'))f?.focus({preventScroll:true});}
function closeScreen(){screen.hidden=true;screen.innerHTML='';paused=false;mode='world';keys.clear();renderHud();}
// ---------- title (the v0.2 title screen, restored as the opening of v0.3) ----------
const v2icon=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="icon" aria-hidden="true"><path d="${d}"/></svg>`;
function titleScreen(){mode='title';hud.hidden=true;document.documentElement.classList.add('title-on');const cont=state.flags.signedIn&&!state.flags.ended;
  show(`<section class="title-screen v2title" id="title-screen"><header class="game-header"><div class="brand"><span class="brand-stamp">13</span><span>DEAD AIR<small>KIDSTATIC NETWORK</small></span></div><div class="top-tools"><button class="tool radio-launch" data-act="receiver" aria-label="Broadcast desk">▥ FM</button><button type="button" class="tool" id="settings-btn" data-act="settings" aria-label="Game settings and privacy">${v2icon('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM9 2h6l1 4 4 1 2 5-3 3v5l-5 2-3-3H6l-4-5 3-4V6l4-4Z')}</button></div></header><div class="title-copy"><p class="eyebrow">A LOST BROADCAST FROM 2003</p><h1>DEAD<span>AIR</span><i class="slime-drip"></i></h1><p class="title-tagline">The show remembers you.</p><p class="title-description">The cameras are off. The sets are empty.<br>Something is still waiting for its cue.</p><div class="title-actions"><button type="button" class="orange-button" id="new-btn" data-act="titleplay">Play the lost episode ${v2icon('m8 4 13 8-13 8V4Z')}</button><button type="button" class="continue-button" id="continue-btn" data-act="titlecontinue" ${cont?'':'hidden'}>Continue the recording ${v2icon('M4 12h15m-6-6 6 6-6 6')}</button></div><p class="title-footnote">A short psychological horror game.<br>Your choices change what the show remembers.</p></div><div class="broadcast-bug"><span>PLEASE STAND BY</span><b>CH<span>13</span></b><small>KIDSTATIC NETWORK · LAST SHIFT</small></div></section>`,'titlebg');
  $('#title-screen').style.setProperty('--hero-art',`url("${TITLE_ART}")`);}
const leaveTitle=()=>document.documentElement.classList.remove('title-on');
// ---------- portal ----------
function portal(){mode='portal';hud.hidden=true;const cont=state.flags.signedIn&&!state.flags.ended,changed=state.flags.lobbyAnomaly,fr=changed?T.PORTAL.friendsAfter:T.PORTAL.friends;
  show(`<div class="portal treehouse ${changed?'rotting':''}"><div class="splat" aria-hidden="true"></div><header><div class="logo">Kid<span>Static</span> World</div><div class="tag">${esc(T.PORTAL.tagline)}</div><div class="real">${btn('totitle','← Title','link')}${btn('settings','⚙ Game settings &amp; privacy','real')}</div></header>
  <p class="th-banner">${esc(T.PORTAL.treehouse)}</p>
  <div class="cols"><section class="panel hero"><div class="closed">${esc(T.PORTAL.closed)}</div><h1>The Last Login</h1><p>Your account is still active.</p>${btn('play',cont?'CONTINUE':'PLAY','big')}${cont?btn('newgame','Start over','link'):''}
  <div class="online">Players online: <b id="online">0</b></div>
  <div class="petcare"><b>PET CARE</b><span>${state.identity.pet&&state.identity.pet!=='none'?esc((T.PETS.find(p=>p.id===state.identity.pet)||{}).name||'Staticpet')+' · Fed: today':'No pet checked in · the bowl is still full'}</span></div></section>
  <section class="panel"><h2>News</h2><ul class="news">${T.PORTAL.news.map(n=>`<li><b>${esc(n[0])}</b> ${esc(n[1])}</li>`).join('')}</ul></section>
  <section class="panel"><h2>Online buddies</h2><ul class="friends">${fr.map(f=>`<li><span>${esc(f[0])}</span><small class="${/online|typing/.test(f[1])?'on':''}">${esc(f[1])}</small></li>`).join('')}</ul><p class="small">Friends and messages are scripted fiction. Nothing here is a real account.</p>
  <h2>Treehouse rooms</h2><ul class="rooms">${T.PORTAL.rooms.map(r=>`<li><span>${esc(r[0])}</span><small>${esc(changed&&r[0]==='Lost Lobby'?'open · someone typing':r[1])}</small></li>`).join('')}</ul></section></div>
  <section class="panel"><h2>Games</h2><div class="tiles">${T.PORTAL.tiles.map(t=>t.available?(t.legacy?`<a class="tile" href="./legacy/Dead_Air.html" target="_blank" rel="noopener"><b>${esc(t.name)}</b><span>${esc(t.blurb)}</span></a>`:`<button type="button" class="tile" data-act="${t.inside?'tileinfo':'play'}" data-arg="${esc(t.hint||'')}"><b>${esc(t.name)}</b><span>${esc(t.blurb)}</span></button>`):`<div class="tile off" aria-disabled="true"><b>${esc(t.name)}</b><span>${esc(t.blurb)}</span><em>Not built yet</em></div>`).join('')}</div></section>
  <footer>DEAD AIR v0.3 · an original offline fiction · no account, no network, no real chat · ${btn('credits','Asset credits','link')}</footer></div>`,'full');
  setTimeout(()=>{const o=$('#online');if(o)o.textContent='1';},state.settings.noSudden?6000:3500);}
// ---------- consent (real, outside the fiction) ----------
function consent(next){pendingAfterConsent=next;show(`<div class="sheet plain"><h1>Before you play</h1><p><b>This part is real, not part of the story.</b></p><p>DEAD AIR can adapt its fictional horror to you. If you agree, it uses two things: your answers to an optional in-world quiz, and a short list of in-game decisions (for example, whether you greet your pet or which clue you follow). It uses them only to choose between scenes that were written in advance.</p><ul><li>Everything stays in this browser. Nothing is sent anywhere. There is no account, analytics or network use.</li><li>It is entertainment. The “type” it shows is a fictional pattern, not a psychological assessment or diagnosis.</li><li>It never uses timing, mistakes, assists, accessibility settings or anything about your device.</li><li>Saying no changes nothing about what you can reach: same story, same rooms, same endings, on a neutral route.</li><li>You can switch it off, reset it or delete it at any time in Game settings.</li></ul><div class="row">${btn('consent','Yes, adapt the story to my choices','big','yes')}${btn('consent','No thanks, use the neutral route','big alt','no')}</div></div>`,'full');}
// ---------- sign-in and quiz (fiction) ----------
function signin(){mode='signin';const id=state.identity;show(`<div class="sheet"><div class="logo sm">Kid<span>Static</span> World</div><h1>Welcome back!</h1><p class="small">Pick a made-up nickname. No password, email or real details: this never leaves your device.</p>
  <label>Nickname<input id="nick" maxlength="14" autocomplete="off" value="${esc(id.nick)}" placeholder="guest"></label>
  <h2>Avatar</h2><div class="pick" id="avatars">${T.AVATARS.map(a=>`<button type="button" class="chip ${a.id===id.avatar?'sel':''}" data-act="avatar" data-arg="${a.id}"><i style="background:${a.color}"></i>${esc(a.name)}</button>`).join('')}</div>
  <h2>Your old pet <small>(optional)</small></h2><div class="pick" id="pets">${T.PETS.map(p=>`<button type="button" class="chip ${p.id===id.pet?'sel':''}" data-act="pet" data-arg="${p.id}" title="${esc(p.desc)}"><i style="background:${p.color}"></i>${esc(p.name)}</button>`).join('')}</div>
  <div class="row">${state.profile.consent===true?btn('quiz','Take the Welcome Quiz (optional, 16 quick picks)','big'):''}${btn('enter',state.profile.consent===true?'Skip the quiz and log in':'Log in','big alt')}</div><p class="small">${state.profile.consent===true?'The quiz is optional. Skipping it never locks or worsens anything.':'Profiling is off, so the quiz is hidden. You can turn it on in Game settings.'}</p></div>`,'full');}
function readIdentity(){const n=$('#nick');if(n)state.identity.nick=G.cleanNick(n.value);}
function quiz(){mode='quiz';const q=QUIZ[quizIndex];if(!q){return enterWorld();}const opts=q.first==='a'?[['1',q.a[0]],['-1',q.b[0]]]:[['-1',q.b[0]],['1',q.a[0]]];
  show(`<div class="sheet quiz"><div class="logo sm">Welcome Quiz</div><div class="progress"><i style="width:${quizIndex/QUIZ.length*100}%"></i></div><p class="small">Question ${quizIndex+1} of ${QUIZ.length}. There are no right answers.</p><h1>${esc(q.prompt)}</h1><div class="col">${opts.map(o=>btn('answer',esc(o[1]),'big',o[0])).join('')}${btn('answer','Not sure / it depends','alt','0')}</div><div class="row">${quizIndex?btn('quizback','← Back','link'):''}${btn('quizskip','Skip the rest and log in','link')}</div></div>`,'full');}
function enterWorld(){readIdentity();if(!state.flags.signedIn){G.signIn(state,state.identity);sfx('chime');}save();startWorld();}
// ---------- world ----------
async function startWorld(){mode='world';screen.hidden=true;screen.innerHTML='';hud.hidden=false;paused=false;applySettings();renderHud(true);
  if(!world){$('#loading').hidden=false;world=await createWorld(canvas,()=>state,{onStatus:st=>{const el=$('#loading');const pending=Object.entries(st).filter(([,v])=>v==='loading').map(([k])=>k),failed=Object.entries(st).filter(([,v])=>v==='failed').map(([k])=>k);if(el){el.hidden=!pending.length&&!failed.length;el.textContent=failed.length?`Could not load: ${failed.join(', ')}. A labelled stand-in is shown.`:`Loading set pieces: ${pending.join(', ')}…`;}}});resize();}
  if(isTouch)toast('Left side: move. Drag right side: look.');else toast('Click the view to look around. WASD to move, E to use.');}
function renderHud(force){if(hud.hidden&&!force)return;  if(!$('#objective')){hud.innerHTML=`<div id="objective"></div><div id="compass" aria-hidden="true">▲</div><div id="loading" hidden></div><div id="crosshair" aria-hidden="true"></div><div id="prompt" hidden></div><div id="caption" role="status" aria-live="polite" hidden></div><div id="toast" role="status" hidden></div><div id="finder" hidden><div class="rec">● REC</div><div class="frame"></div><div class="hint"></div></div><div id="fps" hidden></div>
    <div id="beam" aria-hidden="true"></div><div id="pulse" aria-hidden="true"></div><div id="chroma" aria-hidden="true"></div>
    <div id="breach" hidden><p class="breach-kicker">SIGNAL BREACH</p><p id="breach-text"></p><div class="breach-bar"><i id="breach-fill"></i></div><button type="button" class="btn big" id="b-stabilise">STABILISE</button><p class="small" id="breach-hint"></p></div>
    <div id="pad" ${isTouch?'':'hidden'}><div id="stick"><i></i></div></div><div id="buttons"><button type="button" id="b-use" class="hb" hidden>USE</button><button type="button" id="b-cam" class="hb">CAM</button><button type="button" id="b-pause" class="hb" aria-label="Pause">II</button></div>`;bindHudButtons();}
  const o=G.objective(state);$('#objective').innerHTML=`<small>OBJECTIVE</small>${esc(o.text)}`;}
function dialog({title,text,choices=[],extra='',onChoose}){mode='dialog';dialogHandler=onChoose||null;show(`<div class="dialog"><h1>${esc(title)}</h1><p>${esc(text)}</p>${extra}<div class="col">${choices.length?choices.map(c=>btn('choose',esc(c[1]),'big',c[0])).join(''):btn('close','Continue','big')}</div></div>`,'modal');}
let dialogHandler=null;
function note(title,text,then){dialog({title,text,onChoose:null});afterClose=then||null;}
let afterClose=null;
function interact(){const it=G.nearest(state);if(!it||paused)return;const nick=state.identity.nick,pn=G.petName(state);audio.unlock();sfx('click');
  switch(it.kind){
    case 'pet':if(!state.flags.petMet)dialog({title:T.PET_TALK.first.title(pn),text:T.PET_TALK.first.text(pn),choices:T.PET_TALK.first.choices,onChoose:id=>{G.petFirst(state,id);sfx('pet');dialog({title:pn,text:T.PET_TALK.replies[id](pn)+' '+T.PET_TALK.route.text(),choices:T.PET_TALK.route.choices,onChoose:r=>{G.petRoute(state,r);note(pn,T.PET_TALK.routeReplies[r](pn));}});}});
      else dialog({title:T.PET_TALK.route.title(pn),text:T.PET_TALK.route.text(),choices:T.PET_TALK.route.choices,onChoose:r=>{G.petRoute(state,r);note(pn,T.PET_TALK.routeReplies[r](pn));}});break;
    case 'desktop':desktop();break;
    case 'note':note(T.NOTES[it.note].title,T.NOTES[it.note].text);break;
    case 'lobbyEncounter':{const e=T.ENCOUNTER_TEXT[it.encounter];if(state.flags.lobbyAnomaly){note(e.title,e.after);break;}sfx('anomaly');dialog({title:e.title,text:e.text(nick),choices:T.LOBBY_CHOICES,onChoose:id=>{G.lobbyRespond(state,id);note(e.title,T.LOBBY_REPLIES[id]+' '+e.after);}});break;}
    case 'reef':openReef();break;
    case 'door':{const d=W.DOORS.find(d=>d.id===it.door);if(it.door==='door-archive'&&state.flags.archiveOpen){dialog({title:T.ARCHIVE.route.title,text:T.ARCHIVE.route.text,choices:T.ARCHIVE.route.choices,onChoose:id=>{G.chooseRoute(state,id);sfx('door');closeScreen();}});}else note(d.label,d.locked);break;}
    case 'crt':{G.examineCrt(state);sfx('static');if(state.flags.echoRecorded&&!state.flags.clubResponded)respondClub();else if(state.flags.clubResponded)note('END OF TAPE','The screen holds on a calm blue. The archive is through the west door of the stage.');else note(T.CLUB.crt.title,T.CLUB.crt.text+' '+(isTouch?'Tap CAM, aim at the screen and tap REC.':T.CLUB.crt.hint));break;}
    case 'clubEncounter':{const r=G.clubEncounter(state);if(r.ok){const e=T.CLUB_ENCOUNTERS[r.encounter];note(e.title,e.text(nick,state.petFollowing?pn:null)+' '+e.clue);}break;}
    case 'tape':{const r=G.takeTape(state);if(r.ok){sfx('tape');note(T.ARCHIVE.tapeTitle,T.ARCHIVE.tape[r.encounter](pn)+' '+T.ARCHIVE.tapeEnd);}break;}
    case 'logout':dialog({title:T.ARCHIVE.logout.title,text:T.ARCHIVE.logout.text,choices:T.ARCHIVE.logout.choices,onChoose:id=>{const r=G.logout(state,id);if(r.ok){sfx('ending');save();ending();}}});break;}
  save();}
function respondClub(){dialog({title:T.CLUB.respond.title,text:T.CLUB.respond.text,choices:T.CLUB.respond.choices,onChoose:id=>{const r=G.clubRespond(state,id);if(r.ok){sfx('door');note('THE ARCHIVE READER CLICKS',T.CLUB.replies[id]);}}});}
function toggleCamera(force){if(paused&&force!==false)return;cameraRaised=force??!cameraRaised;$('#finder').hidden=!cameraRaised;$('#objective').hidden=cameraRaised;hud.classList.toggle('cam',cameraRaised);if(cameraRaised){const c=G.canRecord(state);$('#finder .hint').textContent=state.flags.echoRecorded?'Echo already recorded. C to lower.':c.ok?(isTouch?'Tap REC to record':'Click or press Space to record'):c.text;}$('#b-cam').textContent=cameraRaised?'REC':'CAM';}
function record(){if(!cameraRaised||paused)return;const r=G.recordEcho(state);if(!r.ok){$('#finder .hint').textContent=r.text;return;}sfx('record');save();toggleCamera(false);dialog({title:T.CLUB.echo.title,text:T.CLUB.echo.text,onChoose:null});afterClose=()=>respondClub();}
function desktop(){mode='dialog';const fr=state.flags.lobbyAnomaly?T.PORTAL.friendsAfter:T.PORTAL.friends;show(`<div class="dialog desk"><div class="logo sm">Kid<span>Static</span> World</div><h1>${esc(state.identity.nick)}’s desktop</h1><p>Last login: <b>today</b>. Previous login: 31 AUG 2009.</p>${btn('receiver','FM · Broadcast desk','alt')}<h2>Friends</h2><ul class="friends">${fr.map(f=>`<li><span>${esc(f[0])}</span><small class="${/online|typing/.test(f[1])?'on':''}">${esc(f[1])}</small></li>`).join('')}</ul><h2>Journal</h2><ul class="news">${state.journal.slice(-6).map(j=>`<li>${esc(j)}</li>`).join('')||'<li>Nothing yet.</li>'}</ul><h2>Kept</h2><p>${state.clues.length?state.clues.map(c=>esc(c==='clue.reef.pass'?'Backstage pass':c==='clue.final.tape'?'Final recording':'A note from the Midnight Club')).join(' · '):'Nothing yet.'}${state.echoes.length?' · Echo: After the Credits (8)':''}</p>${btn('close','Close','big')}</div>`,'modal');}
// ---------- Bubble Reef ----------
function openReef(){mode='reef';if(state.reef.step==='done'){G.reefReplay(state);}show(`<div class="reef"><header><div class="logo sm">Bubble <span>Reef</span></div><div class="progress"><i id="reefbar"></i></div>${btn('reefclose','Leave (progress is kept)','link')}</header><div class="reefbody"><canvas id="reefcanvas" aria-label="Aquarium"></canvas><aside id="reefside"></aside></div></div>`,'full');reefView=createReefView($('#reefcanvas'));for(let i=0;i<Math.min(3,state.reef.fed);i++)reefView.dropPellet(200+i*120);
  $('#reefcanvas').addEventListener('pointerdown',e=>{const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*reefView.W;if(state.reef.step==='feed'){if(G.reefStep(state,'feed').ok){reefView.dropPellet(x);sfx('bubble');}}else if(state.reef.step==='decor'&&state.reef.decor){G.reefStep(state,'place',slotAt(x));sfx('click');}reefSide();});reefSide();}
function reefSide(){const r=state.reef,side=$('#reefside');if(!side)return;$('#reefbar').style.width=reefProgress(r)*100+'%';let h=`<p class="inst">${esc(reefInstruction(r))}</p>`;
  if(r.step==='intro')h+=`<p>${esc(T.REEF.intro)}</p>${btn('reef','Start','big','start')}`;
  if(r.step==='pick')h+=`<div class="pick">${T.REEF.creatures.map(c=>`<button type="button" class="chip ${r.picked.includes(c.id)?'sel':''}" data-act="reef" data-arg="pick:${c.id}"><i style="background:${c.color}"></i>${esc(c.name)}</button>`).join('')}</div>${r.picked.length===REEF_PICKS?btn('reef','These three','big','confirmPick'):''}`;
  if(r.step==='decor')h+=`<div class="pick">${T.REEF.decor.map(d=>`<button type="button" class="chip ${r.decor===d.id?'sel':''}" data-act="reef" data-arg="decor:${d.id}">${esc(d.name)}</button>`).join('')}</div>${r.decor?`<div class="pick">${[0,1,2,3,4].map(i=>btn('reef',`Spot ${i+1}`,'chip',`place:${i}`)).join('')}</div>`:''}`;
  if(r.step==='feed')h+=btn('reef','Drop a pellet','big','feedbtn');
  if(r.step==='watch')h+=btn('reef','Count friends','big','count');
  if(r.step==='anomaly')h+=`<p>${esc(T.REEF.anomaly)}</p>${btn('reef','Read it again','big','read')}`;
  if(r.step==='choice')h+=`<div class="col">${T.REEF.choices.map(c=>btn('reef',esc(c[1]),'big',`choose:${c[0]}`)).join('')}</div>`;
  if(r.step==='reward')h+=`<p>${esc(T.REEF.replies[r.choice])}</p>${btn('reef','Take it','big','take')}`;
  if(r.step==='done')h+=`<p><b>${esc(T.REEF.clue.title)}</b><br>${esc(T.REEF.clue.text)}</p><p class="small">${state.reefPlays>1?'Replays are just for fun: nothing extra is counted.':'The Channel 13 door on the north side of the lobby has opened.'}</p>${btn('reefclose','Back to the lobby','big')}${btn('reef','Play again','alt','replay')}`;
  h+=`<details><summary>High scores</summary><p class="small">${esc(T.REEF.memory)}</p></details>`;side.innerHTML=h;side.querySelector('details').addEventListener('toggle',e=>{if(e.target.open){G.reefStep(state,'scores');save();}});}
function reefAction(arg){const [a,b]=arg.split(':');if(a==='replay'){G.reefReplay(state);reefView.reset();}else if(a==='feedbtn'){if(G.reefStep(state,'feed').ok){reefView.dropPellet(120+reefView.pelletCount()*180);sfx('bubble');}}else{const r=G.reefStep(state,a,a==='place'?Number(b):b);if(!r.ok)toast(r.text);else if(a==='count')sfx('anomaly');else if(r.complete){sfx(r.reward?'door':'bubble');}else sfx('click');}save();reefSide();}
// ---------- pause, settings, explanation ----------
function pause(){if(mode!=='world')return;mode='pause';toggleCamera(false);show(`<div class="sheet"><h1>Paused</h1><p class="small">${esc(G.objective(state).text)}</p><div class="col">${btn('close','Resume','big')}${btn('receiver','FM · Broadcast desk','alt')}${btn('settings','Game settings &amp; privacy','big alt')}${btn('explain','How the world adapts to you','big alt')}${btn('credits','Asset credits','alt')}${btn('unstick','I am stuck: return to this room’s entrance','alt')}${btn('toportal','Save and return to the portal','alt')}${btn('restart','Restart the chapter','alt')}</div><p class="small">${isTouch?'Left side moves, right side looks. USE interacts, CAM raises the camera.':'WASD or arrows move · mouse or arrow keys look · Shift run · E use · C camera · Space record · Esc pause'}</p></div>`,'modal');}
let creditsBack='portal';
function credits(back){mode='credits';creditsBack=back||creditsBack;const items=T.CREDITS.map(c=>`<li>${esc(c.line)}</li>`).join('');
  show(`<div class="sheet plain"><h1>Asset credits</h1><p>These are the real credits for 3D models in this offline game. The story, the interface and the sound are original. Opening this screen does not download anything.</p><ul class="credits">${items}</ul><p class="small">Licence addresses are written out in full so they can be read without leaving the game.</p><div class="row">${btn('creditsback','Back','big')}</div></div>`,'full');}
function settings(back){mode='settings';settingsBack=back||settingsBack;const s=state.settings,p=state.profile,chk=(k,l,d='')=>`<label class="check"><input type="checkbox" data-set="${k}" ${s[k]?'checked':''}><span>${l}${d?`<small>${d}</small>`:''}</span></label>`,rng=(k,l,min,max,step,fmt='')=>`<label class="range"><span>${l}</span><input type="range" data-set="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"><output>${fmt?fmt(s[k]):s[k]}</output></label>`;
  const legacy=!state.legacy.imported&&G.readLegacy(store);
  show(`<div class="sheet plain"><h1>Game settings &amp; privacy</h1><p class="small">These are real controls, separate from the KidStatic World fiction.</p>
  <h2>Comfort</h2>${rng('intensity','Intensity',0,2,1,v=>['Gentle','Standard','Full'][v])}<p class="small">Intensity changes atmosphere and which optional scenes can appear. It is not part of the profile and never changes what you can reach.</p>${chk('noSudden','No sudden events','Slower reveals and door movement. The game has no jump scares at any setting.')}${chk('reduceMotion','Reduced motion','No head bob, light flicker or drifting effects.')}${chk('subtitles','Captions for sounds')}
  <h2>Controls and display</h2>${rng('sensitivity','Look sensitivity',.3,2.5,.1)}${chk('invertY','Invert vertical look')}${chk('headBob','Camera bob while walking')}${rng('textSize','Text size',.8,1.6,.1)}${rng('brightness','Brightness',.6,1.6,.1)}${chk('audio','Sound','Turn off to mute the treehouse music box, drones and every cue. Captions still appear if captions are on.')}${rng('volume','Volume',0,1,.1)}
  <h2>Adaptive story</h2><p>${p.consent===true?'You opted in. Quiz answers and a short list of in-game decisions choose between pre-written scenes. Stored only in this browser.':p.consent===false?'You declined. The neutral route is in use and nothing is profiled.':'Not decided yet. You will be asked before play.'}</p>
  <label class="check"><input type="checkbox" data-profile="consent" ${p.consent===true?'checked':''}><span>Allow profiling of quiz answers and in-game decisions</span></label><label class="check"><input type="checkbox" data-profile="adaptive" ${p.adaptive?'checked':''} ${p.consent===true?'':'disabled'}><span>Adaptive scenes<small>Off uses the neutral route and records nothing new. Your story progress is unaffected.</small></span></label>
  <div class="row">${btn('explain','How the world adapts to you','alt')}${btn('resetprofile','Reset profile (keeps story progress)','alt')}</div>
  <h2>Save data</h2><p class="small">Saved under “${G.SAVE_KEY}” in this browser. The Night-Shift log stays on this device, outside save exports. Deleting all v0.3 data clears it too. The v0.2 game keeps its own separate save, which is never changed.</p><div class="row">${btn('export','Download save file','alt')}${btn('import','Load save file','alt')}${legacy?btn('legacy','Carry over my v0.2 story leaning','alt'):''}${btn('wipe','Delete all v0.3 data','alt danger')}</div><input type="file" id="importfile" accept="application/json,.json" hidden>
  <div class="row">${btn('settingsback','Done','big')}</div></div>`,'full');}
let settingsBack='portal';
function explain(back){mode='explain';explainBack=back;show(`<div class="sheet plain"><h1>How the world adapts to you</h1>${explainHtml(state,{full:state.flags.ended})}<div class="row">${btn('explainback','Back','big')}</div></div>`,'full');}
let explainBack='pause';
// ---------- ending and debrief ----------
function ending(){mode='ending';hud.hidden=true;const e=T.ENDINGS[state.ending],pn=G.petName(state),petLine=pn?(state.petFollowing?T.PET_EPILOGUE.follow(pn):T.PET_EPILOGUE.stay(pn)):'';
  show(`<div class="sheet end"><div class="small">THE LAST LOGIN · CHAPTER COMPLETE</div><h1>${esc(e.title)}</h1><p>${esc(e.text)}</p><p>${esc(T.EPILOGUE[G.dominantAxis(state)])} ${esc(petLine)}</p><p class="tagline">${esc(e.tag)}</p><p class="small">Recovered: backstage pass, the echo “After the Credits” (8), the final recording. The original Channel 13 chapter and its three endings are still playable from the portal.</p><div class="col">${btn('debrief','See how the world adapted (optional debrief)','big')}${btn('again','Play again with a new seed','big alt')}${btn('toportal','Back to the portal','alt')}</div></div>`,'full');}
function debrief(){mode='debrief';show(`<div class="sheet plain"><h1>Debrief</h1>${explainHtml(state,{full:true})}<div class="row">${btn('resetprofile','Reset profile','alt')}${btn('wipe','Delete all v0.3 data','alt danger')}${btn('again','Play again with a new seed','alt')}${btn('endingback','Back','big')}</div></div>`,'full');}
// ---------- actions ----------
screen.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act,arg=b.dataset.arg;if(act==='receiver')return openReceiver(store,state.settings);audio.unlock();if(act!=='reef')audio.play('click');
  switch(act){
    case 'titleplay':leaveTitle();portal();break;
    case 'titlecontinue':leaveTitle();if(state.profile.consent===null)consent('signin');else startWorld();break;
    case 'totitle':titleScreen();break;
    case 'play':if(state.profile.consent===null)consent('signin');else if(state.flags.ended){ending();}else if(state.flags.signedIn)startWorld();else signin();break;
    case 'newgame':if(confirmStep(b,'Start over? Tap again'))break;state=G.restart(state,{seed:(state.seed+1)});save();signin();break;
    case 'tileinfo':b.querySelector('span').textContent=arg||'Walk to the west side of the Lost Lobby to play it.';break;
    case 'consent':state.profile.consent=arg==='yes';save();if(pendingAfterConsent==='signin')signin();else settings();break;
    case 'avatar':readIdentity();state.identity.avatar=arg;signin();break;
    case 'pet':readIdentity();state.identity.pet=arg;signin();break;
    case 'quiz':readIdentity();quizIndex=0;quiz();break;
    case 'answer':answerQuiz(state.profile,QUIZ[quizIndex].id,Number(arg));quizIndex++;save();quiz();break;
    case 'quizback':quizIndex=Math.max(0,quizIndex-1);quiz();break;
    case 'quizskip':state.profile.quizSkipped=true;enterWorld();break;
    case 'enter':state.profile.quizSkipped=true;enterWorld();break;
    case 'choose':{const h=dialogHandler;dialogHandler=null;if(h){h(arg);if(mode==='dialog'&&screen.querySelector(`[data-arg="${CSS.escape(arg)}"]`)===b)closeScreen();}save();renderHud();break;}
    case 'close':{const next=afterClose;afterClose=null;closeScreen();if(next)next();break;}
    case 'reef':reefAction(arg);break;
    case 'reefclose':reefView=null;closeScreen();break;
    case 'settings':if(mode==='title')leaveTitle();settings(mode==='pause'?'pause':mode==='portal'?'portal':mode==='title'?'title':settingsBack);break;
    case 'credits':credits(mode==='pause'?'pause':'portal');break;
    case 'creditsback':if(creditsBack==='pause'){mode='world';pause();}else portal();break;
    case 'settingsback':applySettings();save();if(settingsBack==='pause'){mode='world';pause();}else if(settingsBack==='title')titleScreen();else portal();break;
    case 'explain':explain(mode==='pause'?'pause':'settings');break;
    case 'explainback':if(explainBack==='pause'){mode='world';pause();}else settings();break;
    case 'resetprofile':if(confirmStep(b,'Reset profile? Tap again'))break;G.resetProfileOnly(state);save();b.textContent='Profile reset';break;
    case 'wipe':if(confirmStep(b,'Delete everything? Tap again'))break;G.clearSave(store);store.removeItem(logKey);state=G.newGame((Date.now()%2147483647)||1);applySettings();titleScreen();break;
    case 'export':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([G.serialise(state)],{type:'application/json'}));a.download='dead-air-last-login-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);break;}
    case 'import':$('#importfile').click();break;
    case 'legacy':{const l=G.readLegacy(store);if(l){state.legacy=l.legacy;state.axesSeed=l.axesSeed;save();b.textContent=`Carried over: ${l.legacy.dominant||'nothing to carry'}`;b.disabled=true;}break;}
    case 'unstick':G.respawn(state);closeScreen();break;
    case 'toportal':save();portal();break;
    case 'restart':if(confirmStep(b,'Restart chapter? Tap again'))break;state=G.restart(state);save();signin();break;
    case 'again':state=G.restart(state);save();signin();break;
    case 'debrief':debrief();break;
    case 'endingback':ending();break;}});
function confirmStep(b,label){if(b.dataset.armed)return false;b.dataset.armed='1';b.textContent=label;return true;}
screen.addEventListener('change',e=>{const t=e.target;if(t.id==='importfile'&&t.files[0]){t.files[0].text().then(txt=>{const g=G.parseSave(txt);if(g){state=g;save();applySettings();settings();}else alertInline('That file is not a valid DEAD AIR v0.3 save. Nothing was changed.');});return;}
  if(t.dataset.set){const k=t.dataset.set;state.settings[k]=t.type==='checkbox'?t.checked:Number(t.value);state.settings=G.sanitise({...state,settings:state.settings}).settings;const o=t.parentElement.querySelector('output');if(o)o.textContent=k==='intensity'?['Gentle','Standard','Full'][state.settings[k]]:state.settings[k];applySettings();save();}
  if(t.dataset.profile==='consent'){state.profile.consent=t.checked;save();settings();}if(t.dataset.profile==='adaptive'){state.profile.adaptive=t.checked;save();}});
screen.addEventListener('input',e=>{if(e.target.type==='range')e.target.dispatchEvent(new Event('change',{bubbles:true}));});
function alertInline(text){const p=document.createElement('p');p.className='note';p.textContent=text;screen.querySelector('.sheet')?.prepend(p);}
// ---------- input ----------
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();if(mode==='world'&&!paused){if(breach&&(k==='e'||k==='enter'||k===' ')){breach.holding=true;breach.fill=Math.min(1,breach.fill+.12);e.preventDefault();return;}if(k==='escape'||k==='p'){pause();e.preventDefault();return;}if(k==='e'||k==='enter'){interact();e.preventDefault();return;}if(k==='c'){toggleCamera();return;}if(k===' '){record();e.preventDefault();return;}if(k==='f3'){$('#fps').hidden=!$('#fps').hidden;e.preventDefault();return;}keys.add(k);if(k.startsWith('arrow'))e.preventDefault();}else if(k==='escape'){if(mode==='pause'||mode==='dialog'&&!dialogHandler)screen.querySelector('[data-act="close"]')?.click();}});
addEventListener('keyup',e=>{if(breach&&['e','enter',' '].includes(e.key.toLowerCase()))breach.holding=false;});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();if(mode==='world'&&!paused&&!isTouch)pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(mode==='world'&&!paused)pause();}});
canvas.addEventListener('click',()=>{if(mode!=='world'||paused)return;audio.unlock();if(cameraRaised){record();return;}if(!isTouch&&!document.pointerLockElement)canvas.requestPointerLock?.();});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&mode==='world'&&!paused)look(e.movementX,e.movementY,.0024);});
let drag=null;canvas.addEventListener('pointerdown',e=>{if(mode!=='world'||paused||document.pointerLockElement)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id){look(e.clientX-drag.x,e.clientY-drag.y,.005);drag.x=e.clientX;drag.y=e.clientY;}});addEventListener('pointerup',e=>{if(drag&&e.pointerId===drag.id)drag=null;});addEventListener('pointercancel',()=>{drag=null;});
function look(dx,dy,k){const s=state.settings.sensitivity*(cameraRaised?.6:1);state.player.yaw+=dx*k*s;state.player.pitch=Math.max(-1.2,Math.min(1.2,state.player.pitch+(state.settings.invertY?1:-1)*dy*k*s));}
function bindHudButtons(){$('#b-use').addEventListener('click',()=>interact());$('#b-cam').addEventListener('click',()=>{if(cameraRaised&&G.canRecord(state).ok)record();else toggleCamera();});$('#b-pause').addEventListener('click',()=>pause());$('#prompt').addEventListener('click',()=>interact());
  const stab=$('#b-stabilise');if(stab){const bump=()=>{if(!breach)return;breach.fill=Math.min(1,breach.fill+.18);audio.play('click');};stab.addEventListener('click',bump);stab.addEventListener('pointerdown',()=>{if(breach)breach.holding=true;});stab.addEventListener('pointerup',()=>{if(breach)breach.holding=false;});stab.addEventListener('pointerleave',()=>{if(breach)breach.holding=false;});}
  const pad=$('#pad'),stick=$('#stick i');let pid=null,ox=0,oy=0;pad.addEventListener('pointerdown',e=>{pid=e.pointerId;const r=pad.getBoundingClientRect();ox=r.left+r.width/2;oy=r.top+r.height/2;pad.setPointerCapture(pid);mv(e);});const mv=e=>{if(e.pointerId!==pid)return;let dx=(e.clientX-ox)/50,dy=(e.clientY-oy)/50;const l=Math.hypot(dx,dy);if(l>1){dx/=l;dy/=l;}touch.move={x:dx,y:dy};stick.style.transform=`translate(${dx*34}px,${dy*34}px)`;};pad.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId!==pid)return;pid=null;touch.move={x:0,y:0};stick.style.transform='';};pad.addEventListener('pointerup',up);pad.addEventListener('pointercancel',up);}
// ---------- frame loop ----------
function resize(){const w=innerWidth,h=innerHeight;if(world)world.resize(w,h);}addEventListener('resize',resize);
let last=performance.now(),fpsAcc=0,fpsN=0,fpsShown=0,saveTimer=0;const perf={fps:0,min:999,frames:0};
function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;requestAnimationFrame(frame);
  if(mode==='reef'&&reefView){reefView.draw(state.reef,dt,state.settings.reduceMotion);}
  if(!world||hud.hidden)return;let moving=false;
  if(mode==='world'&&!paused){let f=0,st=0,turn=0;if(keys.has('w')||keys.has('arrowup'))f+=1;if(keys.has('s')||keys.has('arrowdown'))f-=1;if(keys.has('d'))st+=1;if(keys.has('a'))st-=1;if(keys.has('arrowright'))turn+=1;if(keys.has('arrowleft'))turn-=1;f-=touch.move.y;st+=touch.move.x;
    const len=Math.hypot(f,st);if(len>1){f/=len;st/=len;}state.player.yaw+=turn*1.9*dt*state.settings.sensitivity;const speed=(keys.has('shift')?4.6:2.9)*(cameraRaised?.45:1),sy=Math.sin(state.player.yaw),cy=Math.cos(state.player.yaw),dx=(sy*f+cy*st)*speed*dt,dz=(-cy*f+sy*st)*speed*dt;
    if(dx||dz){const p=W.stepMove(state.player,dx,dz,state.flags);moving=Math.hypot(p.x-state.player.x,p.z-state.player.z)>1e-4;state.player.x=p.x;state.player.z=p.z;}state.playSeconds+=dt;
    const it=G.nearest(state),pr=$('#prompt'),id=it?.id||null;if(id!==lastPrompt){lastPrompt=id;pr.hidden=!it;$('#b-use').hidden=!it;if(it)pr.textContent=(isTouch?'':'[E] ')+it.label;}
    if(cameraRaised){const c=G.canRecord(state);$('#finder').classList.toggle('ok',c.ok);if(!state.flags.echoRecorded)$('#finder .hint').textContent=c.ok?(isTouch?'Tap REC to record':'Click or press Space to record'):c.text;}
    saveTimer+=dt;if(saveTimer>8){saveTimer=0;save();}}
  const o=G.objective(state);if(o.target){const want=Math.atan2(o.target.x-state.player.x,-(o.target.z-state.player.z));$('#compass').style.transform=`rotate(${want-state.player.yaw}rad)`;$('#compass').hidden=false;}else $('#compass').hidden=true;
  tickBreach(dt);
  const room=W.roomAt(state.player.x,state.player.z)||'lobby',near=!!G.nearest(state);
  lastAtm=world.update(paused?0:dt,{moving,cameraRaised,target:o.target,nearAnomaly:near,breach:!!breach})||readAtmosphere(state,{room,nearAnomaly:near,cameraRaised,breach:!!breach});
  paintAtmosphere(lastAtm);
  const bed=audio.setAtmosphere(lastAtm,dt);if(bed)caption(bed,3.2);
  if(lastAtm.dread>.28&&!paused&&mode==='world'){heartTimer-=dt;if(heartTimer<=0){heartTimer=Math.max(.55,1.35-lastAtm.dread);const c=audio.play('heartbeat');if(c&&lastAtm.dread>.5)caption(c,1.4);}}
  if(captionTimer>0&&(captionTimer-=dt)<=0)$('#caption').hidden=true;if(toastTimer>0&&(toastTimer-=dt)<=0)$('#toast').hidden=true;
  fpsAcc+=dt;fpsN++;if(fpsAcc>=1){perf.fps=Math.round(fpsN/fpsAcc);if(!paused)perf.min=Math.min(perf.min,perf.fps);perf.frames+=fpsN;fpsShown=perf.fps;fpsAcc=0;fpsN=0;const el=$('#fps');if(el&&!el.hidden)el.textContent=`${fpsShown} fps · ${world.stats().draw.calls} calls · ${world.stats().draw.triangles} tris`;}}
requestAnimationFrame(frame);
// Test and debugging hooks. They call the same functions the player's input does.
function paintAtmosphere(atm){if(!atm)return;document.body.dataset.mood=atm.hud;const beam=$('#beam'),pulse=$('#pulse'),chroma=$('#chroma');if(beam){beam.style.opacity=String(.42+atm.dread*.18);beam.style.background=`radial-gradient(circle at 50% 48%, rgba(255,232,196,${atm.mood==='curious'?.18:.28}) 0%, rgba(255,220,170,.08) 22%, transparent 40%), radial-gradient(ellipse at 50% 50%, transparent 34%, rgba(6,10,18,${.48+atm.dread*.32}) 100%)`;}if(pulse)pulse.style.opacity=String(atm.dread>.22?.18+atm.dread*.35:0);if(chroma)chroma.style.opacity=String(atm.flicker?.35+atm.otherworld*.4:atm.otherworld*.2);fx.style.opacity=String([.25,.5,.8][state.settings.intensity]*(.2+atm.otherworld*.8));}
function startBreach(plan){breach={fill:0,holding:false,t:0,plan};const el=$('#breach');if(!el)return;el.hidden=false;$('#breach-text').textContent=T.BREACH.text;$('#breach-hint').textContent=plan.hint;$('#breach-fill').style.width='0%';sfx('breach');caption(plan.caption,4);hud.classList.add('breach');}
function endBreach(){if(!breach)return;G.stabiliseSignal(state);save();breach=null;const el=$('#breach');if(el)el.hidden=true;hud.classList.remove('breach');sfx('stabilise');toast(T.BREACH.done);}
function tickBreach(dt){if(mode!=='world'||paused)return;const room=W.roomAt(state.player.x,state.player.z)||'lobby';if(!breach){const plan=breachPlan(state,room);if(plan.ready)startBreach(plan);return;}
  breach.t+=dt*1000;if(breach.holding)breach.fill=Math.min(1,breach.fill+dt/(breach.plan.holdMs/1000));
  const fill=$('#breach-fill');if(fill)fill.style.width=(breach.fill*100)+'%';
  if(breach.fill>=1||breach.t>=breach.plan.autoMs)endBreach();}
globalThis.__da={get state(){return state;},get mode(){return mode;},get paused(){return paused;},get atmosphere(){return lastAtm;},get breach(){return breach;},perf,stats:()=>world?.stats(),status:()=>world?.status(),ready:()=>world?.ready,interact,toggleCamera,record,pause,stabilise:()=>endBreach(),warp(x,z,yaw=0){state.player.x=x;state.player.z=z;state.player.yaw=yaw;state.player.pitch=0;},nearest:()=>G.nearest(state)?.id||null,objective:()=>G.objective(state),summary:()=>summarise(state.profile)};
applySettings();titleScreen();
