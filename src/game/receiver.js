import { LOW, HIGH, stations, mhz, reception, readLog, discover } from '../core/broadcast.js';
import { startReceiver } from './audio.js';

export function openReceiver(storage, settings) {
  const desk = document.createElement('dialog');
  desk.className = 'receiver';
  desk.setAttribute('aria-labelledby', 'rx-title');
  desk.innerHTML = `
    <header><div><small>KIDSTATIC  /  CH 13</small><h2 id="rx-title">Broadcast desk</h2></div>
      <button class="exit" aria-label="Close broadcast desk">✕</button></header>
    <div class="crt">
      <div class="readout"><strong></strong> MHz <b></b></div>
      <svg viewBox="0 0 400 56" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="1.7"/></svg>
      <div class="ruler">${stations.map(s=>`<i style="left:${(s.dial-LOW)/2}%"></i>`).join('')}</div>
      <input aria-label="FM frequency" type="range" min="${LOW}" max="${HIGH}" step="1" autofocus>
      <div class="scale"><span>88</span><span>93</span><span>98</span><span>103</span><span>108</span></div>
    </div>
    <div class="controls"><div class="dial" aria-hidden="true"></div>
      <div>Drag or use ← →<br><small>Seek the amber marks</small></div>
      <button class="sound" aria-pressed="false">Sound off</button></div>
    <small class="audio-notice" role="status"></small>
    <div class="transcript" role="status"></div>
    <h3>Night-Shift Broadcast Log <span></span></h3>
    <small class="privacy">First heard on this device · select to replay</small>
    <div class="entries"></div>`;
  document.body.append(desk);
  const find = selector => desk.querySelector(selector);
  const range = find('input'), knob = find('.dial'), sound = find('.sound');
  const log = readLog(storage);
  let current, radio, drag;
  function drawLog() {
    find('h3 span').textContent = log.length + '/' + stations.length;
    const list = find('.entries');
    list.textContent = log.length ? '' : 'No signals logged yet.';
    for (const {dial,time} of log) {
      const row = document.createElement('button');
      const station = stations.find(s=>s.dial===dial);
      row.innerHTML = `<b>▶ ${mhz(dial)} MHz</b> ${station.name}<small>${new Date(time).toLocaleString()}</small>`;
      row.onclick = () => {
        tune(dial, false, true);
        desk.scrollTop = 0;
        range.focus({preventScroll:true});
      };
      list.append(row);
    }
  }
  function tune(value, snap=false, replay=false) {
    const next = reception(value, snap);
    const {dial, station, strength} = next;
    range.value = dial;
    if (current?.dial === dial && !replay) return;
    const changed = current?.station !== station;
    current = next;
    range.setAttribute('aria-valuetext', mhz(dial)+' MHz');
    knob.style.transform = `rotate(${(dial-LOW)*1.4-140}deg)`;
    find('strong').textContent = mhz(dial);
    find('.readout b').textContent = station ? '● LOCK' : Math.round(strength*100)+'%';
    find('.crt').classList.toggle('locked', !!station);
    const points = Array.from({length:201}, (_,i) => {
      const wave = Math.sin(i*dial*.0002)*19;
      const noise = Math.sin(i*57+dial)*Math.cos(i*31)*22;
      return [i*2, 28 + wave*strength + noise*(1-strength)].join(',');
    });
    find('polyline').setAttribute('points',points.join(' '));
    radio?.tune(next, !!station && (changed || replay));
    if (changed || replay) {
      find('.transcript').textContent = station ? station.name+'  /  '+station.clue :
        'Static. Move the needle towards a marker until the trace clears.';
      const count = log.length;
      const warning = discover(log, station, storage);
      if (warning) find('.privacy').textContent = warning;
      if (log.length !== count) drawLog();
    }
  }
  let scrubbing = false;
  range.onpointerdown = () => { scrubbing = true; };
  range.onkeydown = () => { scrubbing = false; };
  range.oninput = () => tune(+range.value, scrubbing);
  knob.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    knob.setPointerCapture(e.pointerId);
    range.focus({preventScroll:true});
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, dial:current.dial};
  };
  knob.onpointermove = e => {
    if (drag?.id === e.pointerId) tune(drag.dial+(e.clientX-drag.x+drag.y-e.clientY)/2,true);
  };
  knob.onlostpointercapture = () => { drag = null; };
  function mute() {
    radio?.stop();
    radio = null;
    sound.textContent = 'Sound off';
    sound.setAttribute('aria-pressed','false');
  }
  sound.onclick = () => {
    if (radio) return mute();
    if (settings.audio && settings.volume) radio = startReceiver();
    if (!radio) {
      find('.audio-notice').textContent = settings.audio && settings.volume ?
        'Web Audio unavailable.' : 'Enable sound and raise the volume in Game settings first.';
      return;
    }
    sound.textContent = 'Sound on';
    sound.setAttribute('aria-pressed','true');
    radio.tune(current,!!current.station);
  };
  const hide = () => { if (document.hidden) mute(); };
  document.addEventListener('visibilitychange', hide);
  desk.onkeydown = e => e.stopPropagation();
  find('.exit').onclick = () => desk.close();
  desk.onclose = () => {
    mute();
    document.removeEventListener('visibilitychange', hide);
    desk.remove();
  };
  drawLog();
  tune(LOW);
  desk.showModal();
  range.focus();
}
