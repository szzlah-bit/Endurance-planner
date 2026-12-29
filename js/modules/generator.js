import {today, monday, shift, daysBetween, defaultAvailability} from '../core/utils.js';
import {effortTexts} from './paces.js';
import {createPicker, levelOf} from './workouts.js';

// Alleen rekenwerk: geen scherm, geen Firebase.
const REST_DAYS_AFTER = {'10k': 1, half: 2, '70.3': 4, marathon: 7};
// Langste duurloop per ervaringsniveau, en de grootste stap per opbouwweek.
const LONG = {'10k': {peak: [12, 14, 16], step: 1}, half: {peak: [16, 18, 21], step: 1.5}, marathon: {peak: [28, 30, 32], step: 2}, '70.3': {peak: [16, 18, 20], step: 1.5}};
const ENOUGH = {marathon: 24, half: 14, '70.3': 14, '10k': 8};
const GROWTH_CAP = [1.35, 1.5, 1.6];
const MIN_SESSION = 20, MAX_LONG_MINUTES = 210;
const round5 = n => Math.round(n / 5) * 5;

/**
 * Regels:
 * - de som van alle trainingen op een dag blijft binnen de opgegeven tijd;
 * - geen training op een wedstrijddag, de dag ervoor of in een ingevoerde pauze; na een wedstrijd volgen rustdagen;
 * - drie weken opbouwen, een week rustiger; de lange duurloop groeit met kleine stappen;
 * - na een pauze gaat de belasting eerst omlaag;
 * - plyometrie hooguit een keer per week, uitgerust, en niet in de afbouw.
 */
export function generatePlan({profile, goals, completed = [], startDate = today()}) {
  const future = goals.filter(g => g.date >= startDate).sort((a, b) => a.date.localeCompare(b.date));
  const primary = future.find(g => g.priority === 'A') || future.find(g => g.priority === 'B');
  if (!primary) throw Error('Voeg eerst een A- of B-wedstrijd in de toekomst toe.');
  if (daysBetween(startDate, primary.date) < 28) throw Error('Deze wedstrijd is over minder dan vier weken. Kies een latere wedstrijd of plan de laatste weken zelf.');

  const first = monday(startDate);
  const weeks = daysBetween(first, monday(primary.date)) / 7 + 1;
  const races = future.filter(g => g.date <= primary.date);
  const availability = profile.availability || defaultAvailability();
  const level = levelOf(profile.experience), e = effortTexts(profile), pace = e.paces.easy;
  const pick = createPicker(profile.favorites, level);
  const baseKm = Math.max(10, Math.min(90, Number(profile.runKm) || 20));
  const long = LONG[primary.type] || LONG.half, longPeak = long.peak[level];

  const breaks = (profile.breaks || []).filter(b => b.from && b.to && b.from <= b.to);
  const inBreak = date => breaks.find(b => date >= b.from && date <= b.to);
  const blocked = new Set();
  for (const race of races) for (let i = -1; i <= (REST_DAYS_AFTER[race.type] ?? 1); i++) blocked.add(shift(race.date, i));
  const alreadyDone = new Set(completed.filter(s => s.done).map(s => `${s.date}|${s.kind}`));

  const sessions = [], shortened = [], notes = [];
  const push = x => sessions.push({id: crypto.randomUUID(), done: false, notes: '', generated: true, ...x});

  let growth = 1, longLevel = Math.min(longPeak * .8, Math.max(5, baseKm * .33)), sinceRest = 0, comeback = 0, longest = 0;
  for (let w = 0; w < weeks; w++) {
    const weekStart = shift(first, w * 7), weekEnd = shift(weekStart, 6);
    const remaining = Math.ceil(daysBetween(weekStart, primary.date) / 7);
    const taper = remaining <= (primary.type === '10k' ? 1 : 2);
    const phase = taper ? 'Afbouw' : remaining <= 8 ? 'Wedstrijdspecifiek' : remaining <= 16 ? 'Opbouw' : 'Basis';
    const pause = Array.from({length: 7}, (_, i) => inBreak(shift(weekStart, i))).filter(Boolean);
    const raceThisWeek = races.some(g => g.date >= weekStart && g.date <= weekEnd);
    const triathlon = races.some(g => g.type === '70.3' && g.date >= weekStart);

    // Belasting van deze week
    let load;
    if (taper) load = remaining === 2 ? .7 : .45;
    else if (pause.length >= 4) { load = .6; sinceRest = 0; comeback = pause.some(b => b.type !== 'vakantie') ? 2 : 1; }
    else if (comeback) { load = comeback === 2 ? .6 : .75; comeback--; sinceRest = 0; longLevel = Math.max(5, longLevel * .9); growth = Math.max(1, growth - .05); }
    else if (sinceRest === 3) { load = .75; sinceRest = 0; }
    else {
      load = 1;
      if (w > 0) { growth = Math.min(GROWTH_CAP[level], growth + .05); longLevel = Math.min(longPeak, longLevel + long.step); }
      sinceRest++;
    }
    const easyWeek = load < 1;
    const weekKm = baseKm * growth * load;

    const days = availability.map((d, i) => ({...d, i, date: shift(weekStart, i), left: Number(d.minutes) || 0, kinds: new Set(), hard: false}))
      .filter(d => d.left >= MIN_SESSION && d.date >= startDate && d.date < primary.date && !blocked.has(d.date) && !inBreak(d.date));
    const forSport = kind => days.filter(d => d.sports.includes(kind));
    const add = (day, made, title = made?.title, hard = false) => {
      if (!made || day.left < made.minutes || day.kinds.has(made.kind) || alreadyDone.has(`${day.date}|${made.kind}`)) return false;
      push({date: day.date, kind: made.kind, title, details: made.details, minutes: made.minutes, workout: made.workout, phase});
      day.left -= made.minutes;
      day.kinds.add(made.kind);
      day.hard ||= hard;
      return true;
    };

    // Lange duurloop: op de loopdag met de meeste tijd, bij gelijke tijd de laatste van de week.
    const runners = forSport('run');
    const longDay = runners.reduce((best, d) => !best || d.left >= best.left ? d : best, null);
    let longKm = 0;
    if (longDay) {
      const wanted = Math.max(4, Math.round(Math.min(longLevel * (taper ? load : easyWeek ? .75 : 1), weekKm * .5, MAX_LONG_MINUTES / pace)));
      const fits = Math.floor(longDay.left / pace);
      longKm = Math.min(wanted, fits);
      if (longKm < wanted) shortened.push({date: longDay.date, wanted, km: longKm});
      const made = longKm >= 3 && pick('run-long', easyWeek ? 'Basis' : phase, e, Math.min(longDay.left, Math.round(longKm * pace)));
      if (made && add(longDay, made, `${made.title}, ${longKm} km`, true)) longest = Math.max(longest, longKm); else longKm = 0;
    }

    // Overige looptrainingen verdelen de rest van de weekkilometers.
    const count = baseKm >= 50 ? 4 : 3;
    const others = runners.filter(d => d !== longDay).slice(0, count);
    const gap = d => longDay ? Math.min(Math.abs(d.i - longDay.i), 7 - Math.abs(d.i - longDay.i)) : 7;
    const qualityDays = new Set();
    if (!easyWeek && !raceThisWeek && w > 0) {
      const wanted = level === 2 && others.length >= 3 && phase !== 'Basis' ? 2 : 1;
      // Laat zo mogelijk een dag over waarop plyometrie uitgerust kan.
      const plyoDays = forSport('plyo').filter(p => p !== longDay && p.i + 1 !== longDay?.i);
      const spoils = d => plyoDays.length > 0 && plyoDays.every(p => p.i === d.i || p.i + 1 === d.i);
      for (const d of [...others].sort((a, b) => spoils(a) - spoils(b) || gap(b) - gap(a) || a.i - b.i)) {
        if (qualityDays.size && plyoDays.length && plyoDays.every(p => [...qualityDays, d].some(q => p.i === q.i || p.i + 1 === q.i))) continue;
        if (qualityDays.size < wanted && gap(d) > 1 && ![...qualityDays].some(q => Math.abs(q.i - d.i) < 2)) qualityDays.add(d);
      }
    }
    let restMinutes = Math.max(0, weekKm - longKm) * pace, open = others.length;
    for (const d of [...others].sort((a, b) => qualityDays.has(b) - qualityDays.has(a))) {
      const share = restMinutes / open--;
      let made = qualityDays.has(d) ? pick('run-quality', phase, e, d.left) : null;
      const hard = !!made;
      made ||= pick('run-easy', easyWeek ? 'Basis' : phase, e, Math.min(d.left, Math.max(taper ? 20 : 25, Math.min(75, round5(share)))));
      if (add(d, made, made?.title, hard)) restMinutes = Math.max(0, restMinutes - made.minutes);
    }

    if (triathlon) {
      const brick = forSport('brick').sort((a, b) => b.left - a.left)[0];
      if (brick?.left >= 60 && remaining <= 8 && !easyWeek) add(brick, pick('brick', phase, e, Math.min(brick.left, 150)), undefined, true);
      const riders = forSport('bike').sort((a, b) => b.left - a.left), longRide = riders[0];
      if (longRide) add(longRide, pick('bike-long', phase, e, Math.min(longRide.left, taper ? 60 : easyWeek ? 90 : remaining <= 8 ? 180 : 120)));
      for (const d of forSport('swim').slice(0, 2)) add(d, pick('swim', phase, e, Math.min(d.left, taper ? 30 : 60)));
      const second = forSport('bike').find(d => d !== longRide && d.left >= 30);
      if (second) add(second, pick('bike-easy', easyWeek ? 'Basis' : phase, e, Math.min(second.left, 90)));
    } else {
      const rideDay = forSport('bike').sort((a, b) => b.left - a.left)[0];
      if (rideDay) add(rideDay, pick('bike-easy', 'Basis', e, Math.min(rideDay.left, easyWeek ? 45 : 75)));
    }

    // Plyometrie: niet naast een zware training en niet de dag ervoor.
    if (!taper && !comeback && load >= .75 && w >= (level === 0 ? 2 : 1)) {
      const hardOn = i => days.some(d => d.i === i && d.hard);
      const options = forSport('plyo').filter(d => !d.hard && d.left >= MIN_SESSION);
      const day = options.find(d => !hardOn(d.i + 1)) || null;
      if (day) add(day, pick('plyo', phase, e, day.left), undefined, true);
    }
    const strength = forSport('strength').find(d => !d.kinds.has('plyo')) || forSport('strength')[0];
    if (strength && !(taper && raceThisWeek)) add(strength, pick('strength', phase, e, strength.left));
    const rest = forSport('recovery').find(d => !d.kinds.size);
    if (rest) add(rest, pick('recovery', phase, e, Math.min(rest.left, 30)));
  }

  for (const race of races) {
    push({date: race.date, kind: 'race', title: race.name, minutes: 0, phase: 'Wedstrijd',
      details: `${race === primary ? 'Hoofddoel' : 'Tussendoel'}. ${race.target ? `Richttijd ${race.target}.` : 'Op gevoel.'}`});
  }
  if (shortened.length) notes.push(`${shortened.length === 1 ? 'Een lange duurloop is' : `${shortened.length} lange duurlopen zijn`} ingekort tot je beschikbare tijd. Geef onder Profiel meer tijd op voor een loopdag als je de volle afstand wilt lopen.`);
  if (longest && longest < (ENOUGH[primary.type] || 0)) notes.push(`Je langste duurloop wordt ${longest} km. Dat is weinig voor deze afstand. Overweeg een latere wedstrijd, een kortere afstand of meer beschikbare tijd.`);
  if (!longest) notes.push('Er is geen dag met genoeg tijd voor een lange duurloop. Zet onder Profiel lopen aan op een dag met minstens 45 minuten.');
  if (!e.paces.known) notes.push('Vul onder Profiel een recente wedstrijdtijd in om tempo\'s per kilometer in je trainingen te krijgen.');
  const wantsPlyo = availability.some(d => d.sports.includes('plyo'));
  if (wantsPlyo && !sessions.some(s => s.kind === 'plyo')) notes.push('Plyometrie paste niet naast je zware trainingen. Zet het aan op een dag zonder lange duurloop of interval, en niet op de dag ervoor.');
  sessions.sort((a, b) => a.date.localeCompare(b.date));
  return {primary, milestones: races.filter(g => g !== primary), weeks, longest, shortened, notes, sessions, start: startDate, end: primary.date};
}
