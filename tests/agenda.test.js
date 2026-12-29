import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, existsSync} from 'node:fs';
import {makeCalendar} from '../js/modules/calendar.js';

test('agendabestand', () => {
  const text = makeCalendar([{id: 'a', date: '2026-12-31', kind: 'run', title: 'Duurloop; rustig, écht', details: 'Regel 1\nRegel 2 '.repeat(8), minutes: 45}], '08:30');
  assert.match(text, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.match(text, /TRIGGER:PT8H30M/);
  assert.ok(text.includes('Duurloop\\; rustig\\, écht'));
  assert.ok(text.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
});
test('offline-lijst bevat alle bestanden van de app', () => {
  const root = new URL('../', import.meta.url), sw = readFileSync(new URL('sw.js', root), 'utf8');
  for (const f of readdirSync(new URL('js/modules/', root))) assert.ok(sw.includes(`'${f.replace('.js', '')}'`), f);
  for (const [, f] of sw.matchAll(/'((?:css|js|img|fonts)\/[^']+)'/g)) assert.ok(existsSync(new URL(f, root)), f);
});
