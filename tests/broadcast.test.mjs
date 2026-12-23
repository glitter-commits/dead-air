import test from 'node:test';
import assert from 'node:assert/strict';
import {reception, stations, readLog, discover} from '../src/core/broadcast.js';

test('pointer snaps near each carrier while arrow steps remain precise', () => {
  for (const s of stations) {
    for (const delta of [-2,-1,1,2]) {
      assert.equal(reception(s.dial+delta,true).station,s);
      assert.equal(reception(s.dial+delta).station,null);
    }
    assert.equal(reception(s.dial).strength,1);
  }
  assert.equal(reception(-1).dial,880);
  assert.equal(reception(2000).dial,1080);
});

test('replay retains first timestamp and newest discoveries sort first', () => {
  const storage = {setItem(k,v){this[k]=v},getItem(k){return this[k]}};
  const log = readLog(storage);
  discover(log,stations[0],storage);
  const first = {...log[0]};
  discover(log,stations[1],storage);
  discover(log,stations[0],storage);
  assert.deepEqual(readLog(storage),[log[0],first]);
  assert.equal(log.length,2);
});

test('damaged and unavailable storage do not block tuning', () => {
  for (const data of ['{','null','[null,{"dial":893,"time":"bad"},{"dial":0,"time":1}]'])
    assert.deepEqual(readLog({getItem:()=>data}),[]);
  const log = readLog(null);
  assert.match(discover(log,stations[0],null),/Session/);
  assert.equal(log.length,1);
});
