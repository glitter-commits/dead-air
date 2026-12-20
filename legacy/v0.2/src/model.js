export const SIZE=25;
const tiles=Array.from({length:SIZE},()=>Array(SIZE).fill('1'));
function fill(x,y,w,h,t){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)tiles[yy][xx]=t;}
fill(10,1,5,23,'.');fill(1,10,23,5,'.');fill(1,20,23,3,'.');
function room(x,y,w,h,wall,floor){fill(x,y,w,h,wall);fill(x+1,y+1,w-2,h-2,floor);}
room(2,3,7,7,'2','d');fill(8,7,2,2,'d');
room(17,3,7,7,'3','m');fill(15,7,3,2,'m');
room(1,16,9,8,'5','p');fill(9,19,1,3,'p');
room(17,16,7,8,'4','s');fill(15,20,3,2,'s');
export const MAP=tiles.map(row=>row.join(''));
export const wallAt=(x,y)=>{const t=MAP[Math.floor(y)]?.[Math.floor(x)];return t&&'12345'.includes(t)?Number(t):t?0:1;};
export const floorAt=(x,y)=>MAP[Math.floor(y)]?.[Math.floor(x)]||'1';
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const AXES=['connection','certainty','discovery'];
export const QUESTIONS=[
  {title:'You hear a voice from an empty set.',text:'It calls you by a nickname nobody uses anymore. What do you do?',answers:[['Answer it. Someone is there.','connection'],['Ask how it knows that name.','certainty'],['Follow the sound off-camera.','discovery']]},
  {title:'A tape is labelled in your handwriting.',text:'You do not remember making it. The date is tomorrow.',answers:[['Find out who it was meant for.','connection'],['Check the date and the signature.','certainty'],['Find out what was recorded underneath.','discovery']]},
  {title:'The final sign-off never came.',text:'Every studio light is off. One room is still glowing.',answers:[['Maybe someone is waiting for us.','connection'],['There must be a reason it is still on.','certainty'],['I want to see what they left running.','discovery']]}
];
export const SITES=[
  {id:'snack',x:5.5,y:5.5,label:'SNACK BREAK',short:'Snack Break',wall:2,digit:'9',scene:'THE AFTER-SCHOOL KITCHEN',title:'There were four places at the table.',text:'A plastic lunch tray sits under the studio lights. Four cups. Three name tags. In a photograph taped underneath, a fourth person has been covered with an orange sticker.',echo:'On the camera screen, the fourth chair is occupied. A hand lifts the sticker. On the back: 9.',memory:'THE EMPTY CHAIR',choices:[['Turn the name tag over.','connection','You find a name: Robin. Someone expected them to come back.'],['Count the cups against the photograph.','certainty','The photograph shows three cups. The table has four. Both carry the same time stamp.'],['Look beneath the orange sticker.','discovery','The photograph is a frame from a video. The fourth person is looking at the camera.']]},
  {id:'sleep',x:20.5,y:5.5,label:'MIDNIGHT CLUB',short:'Midnight Club',wall:3,digit:'8',scene:'THE SLEEPOVER SET',title:'The sleeping bags are still warm.',text:'A CRT plays the same slumber-party scene. Someone says, “Promise you won’t leave until the credits.” The next line has been erased.',echo:'Through the camera, the television plays the missing line: “Then don’t make me wait alone.” A large 8 is drawn on the glass.',memory:'AFTER THE CREDITS',choices:[['Sit beside the empty sleeping bag.','connection','The tape continues for a second. Someone shifts over to make room for you.'],['Rewind to the time stamp.','certainty','You find the cut. It was made from inside the recording, before the line was spoken.'],['Listen behind the television.','discovery','There is another soundtrack behind the laughter: a door opening, then your own footsteps.']]},
  {id:'garden',x:5.5,y:18.5,label:'WISH GARDEN',short:'Wish Garden',wall:5,digit:'7',scene:'THE MAKE-BELIEVE OUTDOORS',title:'Someone kept the paper stars.',text:'Beyond a painted moon, paper wishes hang from a plastic tree. One has your name on it. “I wish the show would never end.” It is written in an adult’s handwriting.',echo:'The camera shows a different wish: “I wish we had said goodbye properly.” Seven paper stars move. There is no wind.',memory:'THE LAST WISH',choices:[['Keep the wish where someone can find it.','connection','You leave it at eye level. This time, it will not be overlooked.'],['Compare the handwriting with your pass.','certainty','The letters match. The pressure does not. Someone traced the words very carefully.'],['Look behind the painted moon.','discovery','Behind the scenery, a crew note reads: “We can hear them when the cameras are off.”']]}
];
export const POINTS=[...SITES,{id:'booth',x:20.5,y:18.5,label:'CONTROL ROOM',short:'Control room'},{id:'exit',x:12.5,y:2.5,label:'STUDIO EXIT',short:'Lobby exit'},
  {id:'poster',x:12.5,y:10.7,label:'NOTICE BOARD',short:'Notice board'}];
export const FLARES=[{id:'flare-1',x:13.2,y:12.4},{id:'flare-2',x:7.5,y:20.8}];
export const START={x:12.5,y:4.4,angle:Math.PI/2};
export const CHECKPOINT={x:19.4,y:20.7,angle:Math.PI};
export const LOCK_CODE='987';
export const SESSION_KEY='dead-air-channel13-v1';
export function newGame(){return{version:1,phase:'intake',question:0,player:{...START},profile:{connection:0,certainty:0,discovery:0},answers:[],inspected:[],echoes:[],lingered:[],messages:[],photos:[],collected:[],notes:[],flareCount:1,flareUntil:0,stamina:100,elapsed:0,chaseTime:0,enemy:{x:12.5,y:17.5},caught:0,keypadAttempts:0,ending:null,settings:{brightness:1.08,audio:false,assist:false,reduceMotion:false,textSize:1}};}
export function addMessage(s,from,text){s.messages.push({id:s.messages.length+1,from,text,read:false});}
export function addScore(s,axis,amount=1){s.profile[axis]+=amount;}
export function dominant(s){return AXES.reduce((a,b)=>s.profile[b]>s.profile[a]?b:a,'connection');}
export function answer(s,index){const q=QUESTIONS[s.question],a=q?.answers[index];if(s.phase!=='intake'||!a)return false;addScore(s,a[1],3);s.answers.push(index);s.question++;if(s.question===QUESTIONS.length){s.phase='explore';addMessage(s,'NO CALLER ID','Welcome back to Channel 13. Find the three things we left out of the final episode. Start at Snack Break. Your phone has a floor plan.');}return true;}
export function objective(s){if(s.phase==='intake')return'SIGN IN TO THE STUDIO';if(s.phase==='ending')return'THE FINAL SIGN-OFF';if(s.phase==='chase')return'GET TO THE LOBBY EXIT';if(s.echoes.length===3)return'ENTER THE ARCHIVE CODE IN CONTROL';return`PHOTOGRAPH THE THREE ECHOES · ${s.echoes.length}/3`;}
export function inControl(p){return p.x>17.5&&p.x<23&&p.y>16.5&&p.y<23;}
export function sight(a,b){const d=distance(a,b),steps=Math.ceil(d*7);for(let i=1;i<steps;i++){const t=i/steps;if(wallAt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}return true;}
export function nearPoint(s){return POINTS.filter(p=>distance(s.player,p)<1.8&&sight(s.player,p)).sort((a,b)=>distance(s.player,a)-distance(s.player,b))[0]||null;}
export function inspect(s,id){const p=POINTS.find(p=>p.id===id);if(!p||distance(s.player,p)>1.8||!sight(s.player,p)||s.phase==='intake'||s.phase==='ending')return{ok:false,text:'Move closer to inspect it.'};
  if(id==='booth')return{ok:true,type:s.phase==='chase'?'booth-open':'keypad'};
  if(id==='exit'){if(s.phase==='chase'){finish(s);return{ok:true,type:'ending'};}return{ok:true,type:'note',title:'The doors will not move.',text:'The ON AIR light above the exit is still lit. The final programme has to end before the studio will let you leave.'};}
  if(id==='poster'){if(!s.notes.includes(id)){s.notes.push(id);addScore(s,'certainty',1);}return{ok:true,type:'note',title:'LAST SHIFT · 2003',text:'“Archive access: the seat at Snack Break, the screen at Midnight Club, the stars at Wish Garden. Three sets. Three numbers. In that order.” A note below: “If the applause starts, follow the green exit signs. The lobby is north.”'};}
  const site=SITES.find(site=>site.id===id);if(!site)return{ok:false,text:'Only set dressing.'};return{ok:true,type:s.inspected.includes(id)?'echo-ready':'memory',site};
}
export function chooseMemory(s,id,index){const site=SITES.find(site=>site.id===id),c=site?.choices[index];if(s.phase!=='explore'||!site||!c||s.inspected.includes(id)||distance(s.player,site)>1.8||!sight(s.player,site))return{ok:false,text:'This moment has already been remembered.'};s.inspected.push(id);addScore(s,c[1],2);s.notes.push(id);return{ok:true,title:site.memory,text:c[2]};}
export function capture(s){if(s.phase!=='explore')return{ok:false,text:s.phase==='chase'?'There is nothing left to photograph. Find the exit.':'The show has not started yet.'};
  const site=SITES.find(p=>distance(s.player,p)<2.25&&Math.abs(wrap(Math.atan2(p.y-s.player.y,p.x-s.player.x)-s.player.angle))<.9&&sight(s.player,p));
  if(!site)return{ok:false,text:'Aim at a set’s glowing memory marker and move a little closer.'};
  if(!s.inspected.includes(site.id))return{ok:false,text:'Inspect the object first. Something about it is unfinished.'};
  if(s.echoes.includes(site.id))return{ok:false,text:'This echo is already in your phone’s gallery.'};
  s.echoes.push(site.id);s.photos.push({id:site.id,title:site.memory,digit:site.digit,text:site.echo});addScore(s,'discovery',1);
  addMessage(s,site.short,site.echo);
  if(s.echoes.length===3)addMessage(s,'CONTROL','All three sets are on tape. The archive door is ready. Seat. Screen. Stars. Then come to Control.');
  return{ok:true,title:'ECHO RECORDED',text:site.echo,site};
}
export function tryCode(s,code){if(s.phase!=='explore'||distance(s.player,POINTS.find(p=>p.id==='booth'))>1.8)return{ok:false,text:'Use the archive console inside the control room.'};if(s.echoes.length!==3)return{ok:false,text:'Three recordings are missing. Photograph every echo before opening the archive.'};if(code!==LOCK_CODE){s.keypadAttempts++;if(s.keypadAttempts===1)addScore(s,'certainty',1);return{ok:false,text:'No match. Read your phone’s gallery: Snack Break, Midnight Club, Wish Garden.'};}
  s.phase='chase';s.chaseTime=0;s.enemy={x:12.5,y:17.5};s.player={...CHECKPOINT};s.stamina=100;s.flareCount=Math.max(1,s.flareCount);addMessage(s,'NO CALLER ID',variant(s,'chase'));return{ok:true,title:'THE AUDIENCE IS STILL HERE.',text:'The corridor has changed. Take the final tape to the lobby exit. Follow the green signs. Run when you need to. A flare will buy you a few seconds.'};}
export function variant(s,key){const a=dominant(s);const text={
  sign:{connection:'SOMEONE SAVED YOUR SEAT',certainty:'EVERYTHING IS IN ITS PLACE',discovery:'THERE IS MORE OFF-CAMERA'},
  phone:{connection:'We kept your place in the credits. Did you keep ours?',certainty:'You have checked every detail except the one you crossed out.',discovery:'You always wanted to know what happened when the cameras stopped.'},
  chase:{connection:'They are following because you promised you would stay. You can leave without erasing them.',certainty:'The route is real. The noise is not a rule you have to obey. Find the door.',discovery:'The show can see you now. You found what was behind the scenery. Bring the tape out.'}
};return text[key]?.[a]||'';}
export function linger(s,id){if(s.phase!=='explore'||s.lingered.includes(id))return false;const p=SITES.find(p=>p.id===id);if(!p||distance(s.player,p)>3||!sight(s.player,p))return false;s.lingered.push(id);addScore(s,id==='snack'?'connection':id==='sleep'?'certainty':'discovery',1);return true;}
export function readMessage(s,index){const m=s.messages[index];if(!m)return;m.read=true;if(index===0&&!s.notes.includes('read-first')){s.notes.push('read-first');addScore(s,'connection',1);}}
export function canStand(x,y){const r=.2;return !wallAt(x-r,y-r)&&!wallAt(x+r,y-r)&&!wallAt(x-r,y+r)&&!wallAt(x+r,y+r);}
export function move(s,forward,turn,sprint,dt){if(!['explore','chase'].includes(s.phase))return;const p=s.player;dt=Math.max(0,Math.min(.06,dt));p.angle=wrap(p.angle+turn*1.9*dt);const running=sprint&&forward>0&&s.stamina>2;const speed=(running?3.5:2.05)*forward*dt;const x=p.x+Math.cos(p.angle)*speed,y=p.y+Math.sin(p.angle)*speed;if(canStand(x,p.y))p.x=x;if(canStand(p.x,y))p.y=y;s.stamina=Math.min(100,Math.max(0,s.stamina+(running&&forward? -28:18)*dt));}
function enemyDirection(start,target){const sx=Math.floor(start.x),sy=Math.floor(start.y),tx=Math.floor(target.x),ty=Math.floor(target.y),queue=[[sx,sy]],seen=new Set([`${sx},${sy}`]),parent=new Map();let found=false;
  for(let k=0;k<queue.length;k++){const [x,y]=queue[k];if(x===tx&&y===ty){found=true;break;}for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){const xx=x+dx,yy=y+dy,key=`${xx},${yy}`;if(wallAt(xx+.5,yy+.5)||seen.has(key)||inControl({x:xx+.5,y:yy+.5}))continue;seen.add(key);parent.set(key,[x,y]);queue.push([xx,yy]);}}
  if(!found)return null;let cur=[tx,ty],prev=parent.get(cur.join(','));while(prev&&(prev[0]!==sx||prev[1]!==sy)){cur=prev;prev=parent.get(cur.join(','));}return{x:cur[0]+.5,y:cur[1]+.5};}
export function update(s,dt){if(!['explore','chase'].includes(s.phase))return{caught:false};dt=Math.min(.06,Math.max(0,dt));s.elapsed+=dt;
  for(const f of FLARES)if(!s.collected.includes(f.id)&&distance(s.player,f)<.7){s.collected.push(f.id);s.flareCount++;}
  if(s.phase!=='chase')return{caught:false};s.chaseTime+=dt;if(s.settings.assist||s.chaseTime<4||inControl(s.player)||s.elapsed<s.flareUntil)return{caught:false};
  const target=sight(s.enemy,s.player)?s.player:enemyDirection(s.enemy,s.player);if(target){const dx=target.x-s.enemy.x,dy=target.y-s.enemy.y,d=Math.hypot(dx,dy),speed=1.25*dt;if(d>.001){const nx=s.enemy.x+dx/d*Math.min(d,speed),ny=s.enemy.y+dy/d*Math.min(d,speed);if(canStand(nx,s.enemy.y))s.enemy.x=nx;if(canStand(s.enemy.x,ny))s.enemy.y=ny;}}
  if(distance(s.enemy,s.player)<.55){s.caught++;s.player={...CHECKPOINT};s.enemy={x:12.5,y:17.5};s.chaseTime=0;s.stamina=100;s.flareCount=Math.max(1,s.flareCount);return{caught:true};}return{caught:false};}
export function useFlare(s){if(s.phase!=='chase')return{ok:false,text:'Keep the flares for when the applause starts.'};if(s.flareCount<1)return{ok:false,text:'No flares left. Keep moving toward the lobby.'};s.flareCount--;s.flareUntil=s.elapsed+8;return{ok:true,text:'Eight seconds of breathing room. Find the green exit signs.'};}
export function finish(s){if(s.phase!=='chase'||distance(s.player,POINTS.find(p=>p.id==='exit'))>1.8)return false;s.phase='ending';s.ending=dominant(s);return true;}
export const ENDINGS={
  connection:{title:'A PLACE IN THE CREDITS',line:'You let the recording finish.',text:'On the other side of the studio doors, there is no audience. Just morning. The fourth person in the photograph is Robin: your friend, the runner nobody credited. You play the final tape without covering their face. This time, the show ends with every name on screen.',after:'Some things can end without being erased.'},
  certainty:{title:'THE CORRECT VERSION',line:'You keep the original tape.',text:'Outside the studio, you write down what happened before the details can shift. The cups. The cut in the recording. The traced handwriting. The programme you remember was an edited one. You keep both versions, labelled and dated. The last empty space in the log is yours to fill.',after:'A memory can be incomplete and still belong to you.'},
  discovery:{title:'AFTER THE SIGN-OFF',line:'You leave one channel open.',text:'The tape contains something beyond the broadcast: quiet footsteps, crew jokes, a friend saying your name after everyone thought the cameras were off. You take it outside. A thin signal escapes the cassette and disappears into the dawn. For the first time, it does not ask you to stay.',after:'There was always a life outside the frame.'}
};
export function validGame(s){return!!s&&s.version===1&&['intake','explore','chase','ending'].includes(s.phase)&&Number.isInteger(s.question)&&s.question>=0&&s.question<=3&&s.player&&[s.player.x,s.player.y,s.player.angle,s.stamina,s.elapsed,s.chaseTime,s.flareCount,s.flareUntil,s.caught].every(Number.isFinite)&&canStand(s.player.x,s.player.y)&&s.profile&&AXES.every(a=>Number.isFinite(s.profile[a])&&s.profile[a]>=0)&&['answers','inspected','echoes','lingered','messages','photos','collected','notes'].every(k=>Array.isArray(s[k]))&&s.inspected.every(id=>SITES.some(p=>p.id===id))&&s.echoes.every(id=>s.inspected.includes(id))&&new Set(s.echoes).size===s.echoes.length&&s.messages.every(m=>m&&typeof m.text==='string'&&typeof m.from==='string')&&s.photos.every(p=>p&&typeof p.text==='string'&&typeof p.title==='string'&&typeof p.digit==='string')&&s.enemy&&Number.isFinite(s.enemy.x)&&Number.isFinite(s.enemy.y)&&s.settings&&typeof s.settings.assist==='boolean'&&typeof s.settings.audio==='boolean'&&typeof s.settings.reduceMotion==='boolean'&&Number.isFinite(s.settings.brightness)&&s.settings.brightness>=.8&&s.settings.brightness<=1.5&&Number.isFinite(s.settings.textSize)&&s.settings.textSize>=.9&&s.settings.textSize<=1.3&&(s.ending===null||AXES.includes(s.ending));}
export function saveGame(s,storage=globalThis.localStorage){try{storage.setItem(SESSION_KEY,JSON.stringify(s));return true;}catch{return false;}}
export function loadGame(storage=globalThis.localStorage){try{const s=JSON.parse(storage.getItem(SESSION_KEY)||'null');return validGame(s)?s:null;}catch{return null;}}
