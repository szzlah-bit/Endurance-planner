import {shift, daysBetween, minutesOf, doneMinutesOf, showMinutes, showKm, DAY_NAMES, monday, defaultAvailability} from '../core/utils.js';
import {effortTexts} from './paces.js';
import {findWorkout, levelOf} from './workouts.js';

/**
 * Terugblik: vergelijkt wat er gedaan is met wat gepland stond en met wat iemand gewend is.
 * Alleen rekenwerk. Een voorstel bevat altijd de reden en de precieze wijzigingen.
 * Regels: nooit iets zwaarder maken, wedstrijden niet aanraken, hooguit twee voorstellen tegelijk.
 */
const round5 = n => Math.max(5, Math.round(n / 5) * 5);
const QUIET_DAYS = 7; // zo lang komt hetzelfde voorstel niet terug na een keuze

/** Soort training; ook voor schema's van voor de trainingsbibliotheek. */
export function groupOf(s) {
  const known = findWorkout(s.workout)?.group;
  if (known) return known;
  if (s.kind !== 'run') return s.kind;
  if (/lange duurloop/i.test(s.title)) return 'run-long';
  return /tempo|interval|heuvel|fartlek/i.test(s.title) ? 'run-quality' : 'run-easy';
}
const isHard = s => ['run-long', 'run-quality', 'plyo', 'brick'].includes(groupOf(s));

const STEADY = new Set(['run-easy', 'run-strides', 'run-trail', 'run-drills', 'long-easy', 'long-trail']);

/** Kortere of lichtere versie van een training, als velden om te overschrijven. */
function lighter(s, factor, e, level, {calm = false} = {}) {
  const group = groupOf(s), rebuild = (id, minutes, title) => {
    const w = findWorkout(id), made = w.make(e, minutes, level);
    return made && {workout: id, kind: w.kind, title: title || w.title, details: made.details, minutes: made.minutes};
  };
  if (group === 'run-quality') return rebuild('run-easy', Math.min(45, round5(minutesOf(s) * (calm ? 1 : factor))));
  if (group === 'run-long') {
    const minutes = Math.round(minutesOf(s) * factor), oldKm = Number(s.title.match(/(\d+) km/)?.[1]);
    const km = oldKm ? Math.max(3, Math.round(oldKm * factor)) : null, id = calm || !findWorkout(s.workout) ? 'long-easy' : s.workout;
    const name = findWorkout(id).title, title = km ? `${name}, ${km} km` : name;
    return rebuild(id, minutes, title) || rebuild('long-easy', minutes, km ? `Lange duurloop, ${km} km` : 'Lange duurloop');
  }
  if (group === 'run-easy' || group === 'bike-easy' || group === 'bike-long') {
    const minutes = Math.max(20, round5(minutesOf(s) * factor));
    if (minutes >= minutesOf(s)) return null;
    return (findWorkout(s.workout) && rebuild(s.workout, minutes)) || rebuild(group === 'run-easy' ? 'run-easy' : 'bike-easy', minutes);
  }
  return null;
}
const change = (s, patch) => patch && {id: s.id, before: s, patch};

export function review({sessions, profile = {}, goals = [], now}) {
  const e = effortTexts(profile), level = levelOf(profile.experience), easyPace = e.paces.easy;
  const inBreak = d => (profile.breaks || []).some(b => d >= b.from && d <= b.to);
  const between = (from, to) => sessions.filter(s => s.date >= from && s.date <= to);
  const isPlanned = s => s.generated && s.kind !== 'race' && !inBreak(s.date);
  const runMinutes = list => list.filter(s => s.kind === 'run' && s.done).reduce((n, s) => n + doneMinutesOf(s), 0);
  const runKm = list => list.filter(s => s.kind === 'run' && s.done).reduce((n, s) => n + (Number(s.actual?.km) || doneMinutesOf(s) / easyPace), 0);

  // De afgelopen zeven dagen en de vier weken daarvoor
  const week = between(shift(now, -6), now), pastWeek = week.filter(s => s.date < now || s.done);
  const earlier = [1, 2, 3, 4].map(n => between(shift(now, -6 - 7 * n), shift(now, -7 * n)));
  const activeWeeks = earlier.filter(list => runMinutes(list) > 0).length, enough = activeWeeks >= 3;
  const usual = {minutes: earlier.reduce((n, l) => n + runMinutes(l), 0) / Math.max(1, activeWeeks), km: earlier.reduce((n, l) => n + runKm(l), 0) / Math.max(1, activeWeeks)};
  const planned = pastWeek.filter(isPlanned);
  const summary = {
    planned: planned.length, completed: planned.filter(s => s.done).length, extra: pastWeek.filter(s => s.done && !s.generated && s.kind !== 'race').length,
    minutes: week.reduce((n, s) => n + doneMinutesOf(s), 0), km: runKm(week), usualKm: enough ? usual.km : null,
    enough, activeWeeks, any: sessions.some(s => s.done && s.date >= shift(now, -34) && s.date <= now)
  };

  const open = (from, to) => between(shift(now, from), shift(now, to)).filter(s => isPlanned(s) && !s.done);
  const race = goals.filter(g => g.date >= now && g.priority !== 'C').sort((a, b) => a.date.localeCompare(b.date))[0];
  const closeToRace = race && daysBetween(now, race.date) <= 14;
  const found = [];

  // 1. Pijn: alleen minder of rust
  const pain = Math.max(0, ...week.map(s => Number(s.pain) || 0));
  if (pain) {
    const swap = {workout: 'rec-walk', kind: 'recovery', title: 'Rust of wandelen', details: 'Neem rust, of wandel rustig als dat zonder pijn gaat.', minutes: 20};
    const changes = open(1, 7).map(s => {
      if (pain >= 2) return ['run', 'plyo', 'brick', 'strength'].includes(s.kind) ? change(s, swap) : null;
      if (s.kind === 'plyo') return change(s, {workout: 'rec-mobility', kind: 'recovery', title: 'Mobiliteit', details: 'Rustige oefeningen voor heupen, enkels en bovenrug. Stop bij pijn.', minutes: 20});
      return ['run-quality', 'run-long'].includes(groupOf(s)) ? change(s, lighter(s, .75, e, level, {calm: true})) : null;
    }).filter(Boolean);
    found.push({type: 'pain', title: pain >= 2 ? 'Neem een week rust van lopen en springen' : 'Doe het een week rustiger aan',
      why: `Je gaf aan dat je ${pain >= 2 ? 'veel' : 'een beetje'} pijn had. ${pain >= 2 ? 'Ga niet door met lopen zolang het pijn doet.' : 'Tempo en sprongen gaan er een week uit.'} Houdt de pijn aan of wordt hij erger, ga dan naar je huisarts of een fysiotherapeut.`, changes, keep: true});
  }

  // 2. Veel meer gelopen dan gewend, en meer dan gepland; of rustige lopen voelden zwaar
  const plannedRun = planned.filter(s => s.kind === 'run').reduce((n, s) => n + minutesOf(s), 0), ran = runMinutes(week);
  const tooMuch = enough && ran > usual.minutes * 1.3 && ran - usual.minutes >= 40 && ran > plannedRun * 1.15;
  const heavy = week.filter(s => s.done && groupOf(s) === 'run-easy' && Number(s.rpe) >= 7).length >= 2;
  if ((tooMuch || heavy) && !pain) {
    found.push({type: 'load', title: 'Maak de komende week lichter',
      why: tooMuch ? `Je liep in zeven dagen ${showKm(Math.round(runKm(week)))} km, terwijl je gemiddeld ${showKm(Math.round(usual.km))} km per week loopt. Een rustigere week geeft je lichaam tijd om te herstellen.`
        : 'Je gaf minstens twee rustige duurlopen een 7 of hoger. Dat kan betekenen dat je nog niet hersteld bent.',
      changes: open(1, 7).filter(s => s.kind === 'run').map(s => change(s, lighter(s, .8, e, level))).filter(Boolean)});
  }

  // 3. Steeds dezelfde dag gemist
  const month = between(shift(now, -28), shift(now, -1)).filter(isPlanned);
  const weekday = d => daysBetween(monday(d), d);
  const missedDay = closeToRace ? undefined : DAY_NAMES.map((_, i) => i).find(i => {
    const list = month.filter(s => weekday(s.date) === i), dates = new Set(list.map(s => s.date)), rest = month.filter(s => weekday(s.date) !== i);
    return dates.size >= 3 && !list.some(s => s.done) && rest.length >= 4 && rest.filter(s => s.done).length / rest.length >= .6;
  });
  if (missedDay !== undefined) {
    const availability = profile.availability || defaultAvailability(), moving = open(1, 28).filter(s => weekday(s.date) === missedDay), ids = new Set(moving.map(s => s.id));
    const busy = d => sessions.filter(s => s.date === d && !ids.has(s.id));
    const fits = i => i !== missedDay && moving.every(s => {
      const d = shift(monday(s.date), i), total = moving.filter(x => x.date === s.date).reduce((n, x) => n + minutesOf(x), 0);
      return d > now && !inBreak(d) && !busy(d).length && total <= (Number(availability[i].minutes) || 0)
        && !goals.some(g => [g.date, shift(g.date, -1)].includes(d) || (d > g.date && d <= shift(g.date, 2)))
        && !(isHard(s) && [shift(d, -1), shift(d, 1)].some(n => busy(n).some(isHard)));
    });
    const target = moving.length ? [0, 1, 2, 3, 4, 5, 6].filter(fits).sort((a, b) => Math.abs(a - missedDay) - Math.abs(b - missedDay))[0] : undefined;
    const name = DAY_NAMES[missedDay].toLowerCase(), times = new Set(month.filter(s => weekday(s.date) === missedDay).map(s => s.date)).size;
    if (moving.length) found.push(target === undefined
      ? {type: 'day', title: `${DAY_NAMES[missedDay]} past je niet goed`, why: `Je miste de laatste ${times} keer je training op ${name}. Er is geen andere vrije dag met genoeg tijd. Pas onder Profiel je beschikbaarheid aan en maak daarna een nieuw voorstel.`, changes: [], go: 'profile', goLabel: 'Naar profiel'}
      : {type: 'day', title: `Verplaats je training van ${name} naar ${DAY_NAMES[target].toLowerCase()}`, why: `Je miste de laatste ${times} keer je training op ${name}, terwijl je de andere dagen meestal wel haalt. Dit geldt voor de komende vier weken. Bevalt het, pas dan ook je beschikbaarheid onder Profiel aan.`,
        changes: moving.map(s => change(s, {date: shift(monday(s.date), target)}))});
  }

  // 4. Structureel minder gedaan dan gepland
  const half = between(shift(now, -14), shift(now, -1)), due = half.filter(isPlanned), dueMinutes = due.reduce((n, s) => n + minutesOf(s), 0);
  const ratio = dueMinutes ? half.reduce((n, s) => n + (inBreak(s.date) || s.kind === 'race' ? 0 : doneMinutesOf(s)), 0) / dueMinutes : 1;
  const recorded = half.some(s => s.done);
  if (missedDay === undefined && !pain && !closeToRace && recorded && due.length >= 6 && ratio < .7) {
    found.push({type: 'less', title: 'Maak je schema tijdelijk korter',
      why: `In de afgelopen twee weken deed je ongeveer ${Math.round(ratio * 100)}% van de geplande tijd. Een schema dat je haalt werkt beter dan een schema dat je mist. Twee weken wordt het een vijfde korter, daarna twee weken een tiende. Haal gemiste trainingen niet in.`,
      changes: [...open(1, 14).map(s => change(s, lighter(s, .8, e, level))), ...open(15, 28).map(s => change(s, lighter(s, .9, e, level)))].filter(Boolean)});
  }

  // 5. Rustige duurlopen te hard. Alleen gelijkmatige lopen: bij blokken zegt een gemiddelde niets.
  const calm = between(shift(now, -20), now).filter(s => s.done && s.actual && STEADY.has(s.workout));
  const max = Number(profile.runHr) || 0, withHr = max >= 100 ? calm.filter(s => s.actual.hr) : [];
  const fastHr = withHr.filter(s => s.actual.hr > max * .78);
  const withPace = !withHr.length && e.paces.known ? calm.filter(s => s.actual.km >= 2 && s.actual.minutes) : [];
  const fastPace = withPace.filter(s => s.actual.minutes / s.actual.km < easyPace * .92);
  const [fast, all] = withHr.length ? [fastHr, withHr] : [fastPace, withPace];
  if (fast.length >= 3 && fast.length >= all.length / 2) {
    const limit = Math.round(max * .75), tip = withHr.length ? `Loop bewust rustig: blijf onder ${limit} bpm, ook als dat traag voelt.` : 'Loop bewust rustig: je moet hele zinnen kunnen zeggen.';
    found.push({type: 'fast', title: 'Loop je rustige duurlopen rustiger',
      why: `${fast.length} van je laatste ${all.length} rustige duurlopen gingen harder dan bedoeld${withHr.length ? `: gemiddeld ${Math.round(fast.reduce((n, s) => n + s.actual.hr, 0) / fast.length)} bpm, terwijl ${limit} de bovengrens is. Klopt je maximale hartslag van ${max} onder Profiel wel?` : '.'} Rustig lopen houdt je fris voor je zware trainingen.`,
      changes: open(1, 21).filter(s => STEADY.has(s.workout) && !s.details?.startsWith('Loop bewust rustig')).slice(0, 5).map(s => change(s, {details: `${tip} ${s.details || ''}`.trim()}))});
  }

  // Hooguit twee, zonder dat ze dezelfde training wijzigen. Een eerdere keuze telt een week.
  const touched = new Set(), proposals = [];
  for (const p of found) {
    // De aanwijzing om rustig te lopen mag de trainingen overslaan die al veranderen.
    if (p.type === 'fast') p.changes = p.changes.filter(c => !touched.has(c.id));
    const chosen = profile.review?.[p.type];
    if (chosen && daysBetween(chosen, now) < QUIET_DAYS) continue;
    if (!p.changes.length && !p.keep && !p.go) continue;
    if (proposals.length === 2 || p.changes.some(c => touched.has(c.id))) continue;
    p.changes.forEach(c => touched.add(c.id));
    proposals.push(p);
  }
  return {summary, proposals};
}

/** Velden om een wijziging later terug te draaien. */
export const undoFields = c => Object.fromEntries(Object.keys(c.patch).map(k => [k, c.before[k] ?? null]));

export const describeChange = ({before: b, patch: p}, showDate) => {
  const old = `${b.title}${b.minutes ? `, ${showMinutes(minutesOf(b))}` : ''}`;
  if (p.date) return {when: showDate(b.date), text: `${old}: naar ${showDate(p.date)}`};
  if (!p.title) return {when: showDate(b.date), text: `${b.title}: extra aanwijzing om rustig te lopen`};
  return {when: showDate(b.date), text: `${old}: wordt ${p.title}, ${showMinutes(p.minutes)}`};
};
