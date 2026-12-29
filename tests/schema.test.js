import test from 'node:test';
import assert from 'node:assert/strict';
import {generatePlan} from '../js/modules/generator.js';
import {trainingPaces, parseTime} from '../js/modules/paces.js';
import {WORKOUTS} from '../js/modules/workouts.js';
import {defaultAvailability, shift, daysBetween, monday, today, weekNumber} from '../js/core/utils.js';

const race = (type, date, priority = 'A', id = 'a') => ({id, name: 'Wedstrijd', priority, type, date});
const plan = (profile, goals, startDate = '2027-01-04') => generatePlan({profile, goals, startDate});
const wide = () => defaultAvailability().map((d, i) => ({...d, minutes: i >= 5 ? 240 : 75, sports: [...d.sports, ...(i === 0 ? ['plyo'] : [])]}));

test('duizenden willekeurige schema\'s houden zich aan de regels', () => {
  let seed = 1;
  const rnd = n => (seed = (seed * 48271) % 2147483647) % n;
  const types = ['10k', 'half', 'marathon', '70.3'], sports = ['run', 'bike', 'swim', 'strength', 'plyo', 'brick', 'recovery'];
  for (let k = 0; k < 2500; k++) {
    const start = shift('2026-12-01', rnd(365));
    const availability = k % 3 ? wide() : Array.from({length: 7}, () => ({minutes: rnd(17) * 15, sports: sports.filter(() => rnd(2))}));
    const goals = [race(types[rnd(4)], shift(start, 28 + rnd(250)))];
    for (let i = rnd(4); i > 0; i--) goals.push(race(types[rnd(4)], shift(start, rnd(280)), 'BC'[rnd(2)], 'b' + i));
    const from = shift(start, rnd(150)), breaks = rnd(2) ? [{from, to: shift(from, rnd(20)), type: ['vakantie', 'ziekte'][rnd(2)]}] : [];
    const p = plan({runKm: rnd(100), experience: ['beginner', 'intermediate', 'advanced'][rnd(3)], availability, breaks, favorites: WORKOUTS.filter(() => !rnd(5)).map(w => w.id), runHr: rnd(2) ? 185 : null, recentKm: rnd(2) ? 10 : null, recentTime: '45:00'}, goals, start);
    const total = {}, races = p.sessions.filter(s => s.kind === 'race');
    for (const s of p.sessions) {
      assert.ok(s.date >= start && s.date <= p.end);
      if (s.kind === 'race') continue;
      const day = availability[daysBetween(monday(s.date), s.date)];
      total[s.date] = (total[s.date] || 0) + s.minutes;
      assert.ok(Number.isInteger(s.minutes) && s.minutes >= 10, `${s.title} ${s.minutes}`);
      assert.ok(total[s.date] <= day.minutes, 'binnen beschikbare tijd');
      assert.ok(day.sports.includes(s.kind), 'gekozen sport');
      assert.ok(!races.some(r => r.date === s.date || shift(r.date, -1) === s.date), 'vrij rond wedstrijd');
      assert.ok(!breaks.some(b => s.date >= b.from && s.date <= b.to), 'vrij in pauze');
      assert.ok(!/undefined|NaN|null/.test(s.title + s.details), s.details);
    }
    assert.equal(races.length, goals.filter(g => g.date <= p.end).length);
  }
});

const longs = p => p.sessions.filter(s => /^long-/.test(s.workout || '')).map(s => Number(s.title.match(/(\d+) km/)[1]));

test('de lange duurloop groeit in kleine stappen en bouwt af', () => {
  const km = longs(plan({runKm: 50, experience: 'intermediate', availability: wide()}, [race('marathon', '2027-05-30')]));
  let max = km[0];
  for (const x of km) { assert.ok(x <= max + 2.5, `sprong naar ${x} na ${max}`); max = Math.max(max, x); }
  assert.ok(max >= 28, `piek ${max}`);
  assert.ok(km.at(-1) < max * .6);
});

test('een laag begin geeft een waarschuwing in plaats van een te grote sprong', () => {
  const p = plan({runKm: 15, experience: 'beginner', availability: wide()}, [race('marathon', '2027-04-11')]);
  assert.ok(p.longest < 24 && p.notes.some(n => n.includes('weinig voor deze afstand')));
});

test('veel variatie, en voorkeuren komen vaker voor', () => {
  const goals = [race('half', '2027-06-20')], base = {runKm: 35, experience: 'intermediate', availability: wide()};
  const count = (p, id) => p.sessions.filter(s => s.workout === id).length;
  const plain = plan(base, goals), liked = plan({...base, favorites: ['q-hills']}, goals);
  assert.ok(new Set(plain.sessions.filter(s => /^q-/.test(s.workout || '')).map(s => s.workout)).size >= 6);
  assert.ok(count(liked, 'q-hills') > count(plain, 'q-hills'));
  assert.ok(new Set(liked.sessions.filter(s => /^q-/.test(s.workout || '')).map(s => s.workout)).size >= 4);
});

test('plyometrie hooguit een keer per week, niet in de afbouw of op een zware dag', () => {
  const p = plan({runKm: 40, experience: 'advanced', availability: wide()}, [race('half', '2027-05-30')]);
  const plyo = p.sessions.filter(s => s.kind === 'plyo');
  assert.ok(plyo.length >= 5);
  assert.equal(new Set(plyo.map(s => monday(s.date))).size, plyo.length);
  for (const x of plyo) {
    assert.notEqual(x.phase, 'Afbouw');
    assert.ok(!p.sessions.some(s => /^(q|long)-/.test(s.workout || '') && [x.date, shift(x.date, 1)].includes(s.date)));
  }
});

test('zonder hartslag of wedstrijdtijd geen verzonnen getallen', () => {
  const p = plan({runKm: 30, availability: wide()}, [race('half', '2027-04-18')]);
  assert.ok(!p.sessions.some(s => /bpm|per km|watt/.test(s.details)));
});

test('tempo\'s uit een wedstrijdtijd', () => {
  assert.equal(parseTime('1:45:00'), 105);
  assert.equal(parseTime('45:00'), 45);
  assert.equal(parseTime('abc'), null);
  const p = trainingPaces({recentKm: 10, recentTime: '45:00'});
  assert.ok(p.interval < p.threshold && p.threshold < p.half && p.half < p.marathon && p.marathon < p.easy);
  assert.ok(Math.abs(p.marathon * 42.2 - 207) < 2); // 45:00 op 10 km voorspelt ongeveer 3:27
});

test('datums', () => {
  assert.equal(today(new Date(2026, 11, 29, 0, 30)), '2026-12-29');
  assert.deepEqual(['2027-01-03', '2027-01-04', '2024-12-30'].map(weekNumber), [53, 1, 1]);
});
