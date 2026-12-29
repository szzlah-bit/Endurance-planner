import test from 'node:test';
import assert from 'node:assert/strict';
import {review, undoFields} from '../js/modules/review.js';
import {generatePlan} from '../js/modules/generator.js';
import {defaultAvailability, shift, minutesOf, monday, daysBetween} from '../js/core/utils.js';

const NOW = '2027-02-21', goals = [{id: 'a', name: 'M', priority: 'A', type: 'marathon', date: '2027-05-30'}];
const availability = defaultAvailability().map((d, i) => ({...d, minutes: i > 4 ? 200 : 75, sports: i === 0 ? ['strength', 'plyo'] : d.sports}));
const profile = {runKm: 40, experience: 'intermediate', runHr: 190, availability};
/** Schema vanaf acht weken terug; did(s) zegt hoe een training in het verleden ging. */
const setup = (did, p = profile) => generatePlan({profile: p, goals, startDate: shift(NOW, -55)}).sessions.map(s => s.date <= NOW ? {...s, ...did(s)} : s);
const done = (s, extra = {}) => ({done: true, actual: {minutes: s.minutes, km: s.kind === 'run' ? Math.round(s.minutes / 6.3 * 10) / 10 : null, hr: 135, ...extra}});
const run = (sessions, p = profile) => review({sessions, profile: p, goals, now: NOW});
const types = r => r.proposals.map(p => p.type);
const day = s => daysBetween(monday(s.date), s.date);

test('alles volgens schema: geen voorstel', () => {
  const r = run(setup(s => done(s)));
  assert.deepEqual(types(r), []);
  assert.equal(r.summary.completed, r.summary.planned);
  assert.ok(r.summary.enough);
});
test('te weinig gegevens: geen oordeel over belasting', () => {
  const r = run([{id: 'x', date: NOW, kind: 'run', title: 'x', done: true, minutes: 200}]);
  assert.deepEqual(types(r), []);
  assert.equal(r.summary.enough, false);
});
test('veel meer gelopen dan gewend', () => {
  const extra = [1, 2, 3].map(n => ({id: 'e' + n, date: shift(NOW, -n), kind: 'run', title: 'Extra', done: true, minutes: 80, actual: {minutes: 80, km: 13}}));
  const p = run([...setup(s => done(s)), ...extra]).proposals[0];
  assert.equal(p.type, 'load');
  assert.match(p.why, /Je liep in zeven dagen \d+ km, terwijl je gemiddeld \d+ km/);
  assert.ok(p.changes.length >= 2 && p.changes.every(c => c.patch.minutes <= minutesOf(c.before)));
});
test('twee rustige lopen die zwaar voelden', () => {
  assert.deepEqual(types(run(setup(s => ({...done(s), rpe: 8})))).includes('load'), true);
});
test('vaste dag gemist: verplaatst naar een vrije dag met genoeg tijd', () => {
  const sessions = setup(s => day(s) === 3 ? {} : done(s)), r = run(sessions), p = r.proposals.find(x => x.type === 'day');
  assert.ok(p && !types(r).includes('less'));
  const target = new Set(p.changes.map(c => day({date: c.patch.date})));
  assert.equal(target.size, 1);
  for (const c of p.changes) {
    assert.ok(c.patch.date > NOW && monday(c.patch.date) === monday(c.before.date));
    assert.ok(!sessions.some(s => s.date === c.patch.date));
  }
});
test('structureel te weinig: korter schema', () => {
  // Om de dag overslaan: zo valt het elke week op andere dagen.
  const p = run(setup(s => daysBetween('2026-01-01', s.date) % 2 ? {} : done(s))).proposals.find(x => x.type === 'less');
  assert.ok(p);
  assert.ok(p.changes.every(c => c.patch.minutes < minutesOf(c.before) || c.patch.workout === 'run-easy'));
  for (const c of p.changes.filter(x => /^long/.test(x.before.workout))) assert.ok(Number(c.patch.title.match(/(\d+) km/)[1]) < Number(c.before.title.match(/(\d+) km/)[1]));
});
test('nooit iets ingevuld is geen reden om het schema te verlagen', () => assert.deepEqual(types(run(setup(() => ({})))), []));
test('rustige lopen te hard, intervallen tellen niet mee', () => {
  const p = run(setup(s => done(s, {hr: 160}))).proposals.find(x => x.type === 'fast');
  assert.match(p.why, /gemiddeld 160 bpm, terwijl 143/);
  assert.ok(p.changes.length && p.changes.every(c => /^(run|long)-/.test(c.before.workout)));
  assert.ok(!types(run(setup(s => done(s, {hr: /^q-/.test(s.workout) ? 175 : 135})))).includes('fast'));
});
test('pijn gaat voor, en veel pijn haalt al het lopen en springen weg', () => {
  const sessions = setup(s => ({...done(s, {hr: 160}), pain: s.date >= shift(NOW, -2) ? 2 : 0})), p = run(sessions).proposals[0];
  assert.equal(p.type, 'pain');
  assert.match(p.why, /huisarts of een fysiotherapeut/);
  const after = sessions.map(s => ({...s, ...p.changes.find(c => c.id === s.id)?.patch})).filter(s => s.date > NOW && s.date <= shift(NOW, 7));
  assert.ok(!after.some(s => ['run', 'plyo', 'brick', 'strength'].includes(s.kind)));
});
test('een keuze blijft een week staan', () => {
  const sessions = setup(s => done(s, {hr: 160}));
  assert.ok(!types(run(sessions, {...profile, review: {fast: shift(NOW, -3)}})).includes('fast'));
  assert.ok(types(run(sessions, {...profile, review: {fast: shift(NOW, -8)}})).includes('fast'));
});
test('willekeurige situaties: nooit zwaarder, wedstrijden en verleden onaangeraakt, terugdraaien klopt', () => {
  let seed = 7;
  const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
  const seen = {};
  for (let k = 0; k < 1500; k++) {
    const chance = rnd(100), p = {...profile, runKm: 10 + rnd(60), runHr: rnd(2) ? 185 : null, recentKm: rnd(2) ? 10 : null, recentTime: '48:00', experience: ['beginner', 'intermediate', 'advanced'][rnd(3)]};
    const sessions = setup(s => rnd(100) < chance ? {...done(s, {hr: 120 + rnd(50), minutes: Math.round(s.minutes * (.6 + rnd(12) / 10))}), rpe: rnd(11), pain: rnd(30) ? 0 : 1 + rnd(2)} : {}, p);
    const r = run(sessions, p), ids = r.proposals.flatMap(x => x.changes.map(c => c.id));
    assert.ok(r.proposals.length <= 2);
    assert.equal(new Set(ids).size, ids.length);
    for (const x of r.proposals) {
      seen[x.type] = 1;
      assert.ok(!/undefined|NaN/.test(x.title + x.why));
      for (const c of x.changes) {
        assert.ok(c.before.date > NOW && c.before.kind !== 'race' && !c.before.done);
        if (c.patch.minutes) assert.ok(c.patch.minutes <= minutesOf(c.before) || c.patch.kind === 'recovery', `${c.before.title} ${minutesOf(c.before)} > ${c.patch.minutes}`);
        assert.ok(!/undefined|NaN/.test(JSON.stringify(c.patch)));
        assert.deepEqual({...c.before, ...c.patch, ...undoFields(c)}, {...c.before});
      }
    }
  }
  assert.deepEqual(Object.keys(seen).sort(), ['day', 'fast', 'less', 'load', 'pain']);
});
