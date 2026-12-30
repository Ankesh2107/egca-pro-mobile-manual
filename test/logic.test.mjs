import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcDur, formatDate, formatTime } from '../flightTime.js';
import { AUTOMATION_JS, getInjectedJS } from '../LogicEngine.js';

test('block time, including flights that land after midnight', () => {
  assert.equal(calcDur('06:15', '08:05'), '01:50');
  assert.equal(calcDur('23:40', '01:25'), '01:45');
  assert.equal(calcDur('', '08:05'), '—');
});

test('typed times and dates get their separators', () => {
  assert.equal(formatTime('0615'), '06:15');
  assert.equal(formatTime('06159'), '06:15');
  assert.equal(formatDate('01122026'), '01/12/2026');
});

test('the scripts sent into the portal page are valid JavaScript', () => {
  for (const script of [getInjectedJS(), AUTOMATION_JS]) assert.doesNotThrow(() => new Function(script));
  assert.match(AUTOMATION_JS, /o\.value === '1002'/);
});

test('airport codes are four letters and never repeat a key', () => {
  const pairs = [...AUTOMATION_JS.matchAll(/^\s*'([A-Z]{3})': '([A-Z]{4})'/gm)];
  assert.ok(pairs.length > 200, `only ${pairs.length} airports`);
  const seen = new Map();
  for (const [, iata, icao] of pairs) {
    assert.ok(!seen.has(iata) || seen.get(iata) === icao, `${iata} is both ${seen.get(iata)} and ${icao}`);
    seen.set(iata, icao);
  }
});
