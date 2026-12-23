// Integer tenths keep keyboard steps and pointer positions on the same FM scale.
export const LOW = 880, HIGH = 1080;
export const stations = [
  { dial: 893, name: 'Last login', clue: '“The lobby clock stopped in August. Check the friends list again after the lights change.”' },
  { dial: 947, name: 'Reef relay', clue: '“West side of the lobby. If the reef is still running, someone left a backstage pass in there.”' },
  { dial: 1013, name: 'Midnight Club', clue: '“They rewrote the running order. Read the corridor wall before you go on air.”' },
  { dial: 1065, name: 'Sign-off', clue: '“The archive kept one tape out of the rotation. Listen closely. That room is yours.”' },
];
export const mhz = dial => (dial / 10).toFixed(1);
export const logKey = 'dead-air.night-shift.v1';

export function reception(value, snap = false) {
  const raw = Math.min(HIGH, Math.max(LOW, Math.round(value)));
  const nearest = stations.reduce((a,b) => Math.abs(a.dial-raw) < Math.abs(b.dial-raw) ? a : b);
  const dial = snap && Math.abs(nearest.dial-raw) <= 2 ? nearest.dial : raw;
  const strength = Math.max(0, 1 - Math.abs(nearest.dial-dial)/20);
  return {dial, strength, station: dial === nearest.dial ? nearest : null};
}

export function readLog(storage) {
  try {
    const rows = JSON.parse(storage.getItem(logKey));
    if (!Array.isArray(rows)) return [];
    const seen = new Set();
    return rows.filter(row => {
      if (!stations.some(s => s.dial === row?.dial) || seen.has(row.dial) ||
          !Number.isSafeInteger(row.time) || row.time <= 0 || row.time > 8640000000000000) return false;
      seen.add(row.dial);
      return true;
    });
  } catch { return []; }
}

export function discover(log, station, storage) {
  if (!station || log.some(row => row.dial === station.dial)) return;
  log.unshift({dial: station.dial, time: Date.now()});
  try { storage.setItem(logKey, JSON.stringify(log)); }
  catch { return 'Session only · storage unavailable'; }
}
