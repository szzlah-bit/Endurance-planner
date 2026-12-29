import {today, monday, shift, daysBetween, defaultAvailability} from '../core/utils.js';

// Alleen rekenwerk: geen scherm, geen Firebase.
const MAX_LONG_KM = {'10k': 14, half: 22, marathon: 32, '70.3': 22};
const REST_DAYS_AFTER = {'10k': 1, half: 2, '70.3': 4, marathon: 7};
const PACE = {beginner: 7, intermediate: 6.3, advanced: 5.5}; // minuten per km, rustig tempo
const MIN_SESSION = 20;

/**
 * Regels:
 * - de som van alle trainingen op een dag blijft binnen de opgegeven tijd;
 * - op een wedstrijddag en de dag ervoor staat geen training, na een wedstrijd volgen rustdagen;
 * - past de lange duurloop niet in de tijd, dan wordt hij korter in plaats van geschrapt.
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
  const runHr = Number(profile.runHr) || 180, bikeHr = Number(profile.bikeHr) || 175, ftp = Number(profile.ftp) || 0;
  const runZ2 = `${Math.round(runHr * .65)}-${Math.round(runHr * .75)} bpm`;
  const bikeZ2 = `${Math.round(bikeHr * .65)}-${Math.round(bikeHr * .75)} bpm${ftp ? `, ${Math.round(ftp * .56)}-${Math.round(ftp * .7)} watt` : ''}`;
  const baseKm = Math.max(10, Math.min(65, Number(profile.runKm) || 20));
  const pace = PACE[profile.experience] || PACE.intermediate;

  const blocked = new Set();
  for (const race of races) {
    const after = REST_DAYS_AFTER[race.type] ?? 1;
    for (let i = -1; i <= after; i++) blocked.add(shift(race.date, i));
  }
  const alreadyDone = new Set(completed.filter(s => s.done).map(s => `${s.date}|${s.kind}`));

  const sessions = [], warnings = [];
  const push = (date, kind, title, details, minutes, phase) => sessions.push({
    id: crypto.randomUUID(), date, kind, title, details, minutes, phase, done: false, notes: '', generated: true
  });

  for (let w = 0; w < weeks; w++) {
    const weekStart = shift(first, w * 7), weekEnd = shift(weekStart, 6);
    const remaining = Math.ceil(daysBetween(weekStart, primary.date) / 7);
    const taper = remaining <= 2, recovery = !taper && w % 4 === 3;
    const phase = taper ? 'Afbouw' : remaining <= 8 ? 'Wedstrijdspecifiek' : remaining <= 16 ? 'Opbouw' : 'Basis';
    const weekKm = Math.round(baseKm * (taper ? .55 : recovery ? .75 : Math.min(1.5, 1 + w * .018)));
    const raceThisWeek = races.some(g => g.date >= weekStart && g.date <= weekEnd);
    const triathlon = races.some(g => g.type === '70.3' && g.date >= weekStart);

    const days = availability.map((d, i) => ({...d, i, date: shift(weekStart, i), left: Number(d.minutes) || 0, kinds: new Set()}))
      .filter(d => d.left >= MIN_SESSION && d.date >= startDate && d.date < primary.date && !blocked.has(d.date));
    const forSport = kind => days.filter(d => d.sports.includes(kind));
    const add = (day, kind, title, details, minutes) => {
      if (day.left < minutes || day.kinds.has(kind) || alreadyDone.has(`${day.date}|${kind}`)) return false;
      push(day.date, kind, title, details, minutes, phase);
      day.left -= minutes;
      day.kinds.add(kind);
      return true;
    };

    // Lange duurloop op de loopdag met de meeste tijd; bij gelijke tijd de laatste van de week.
    const runners = forSport('run');
    const long = runners.reduce((best, d) => !best || d.left >= best.left ? d : best, null);
    if (long) {
      const wanted = Math.min(MAX_LONG_KM[primary.type] ?? 22, Math.max(6, Math.round(weekKm * .34)));
      const km = Math.min(wanted, Math.floor(long.left / pace));
      if (km < wanted) warnings.push(`${long.date}: lange duurloop ingekort van ${wanted} naar ${km} km (${long.left} min beschikbaar).`);
      if (km >= 3) add(long, 'run', `Lange duurloop ${km} km`, `Rustig praattempo, hartslag ${runZ2}. Verkort bij vermoeidheid.`, Math.round(km * pace));
      const others = runners.filter(d => d !== long);
      others.slice(0, 3).forEach((d, n) => {
        const quality = n === 0 && !recovery && !taper && !raceThisWeek && w > 1 && d.left >= 50;
        if (quality) {
          add(d, 'run', 'Tempoblokken', '10 min inlopen, 3 x 6 min stevig maar beheerst met 3 min rustig ertussen, 10 min uitlopen. Blijf onder je drempel.', 50);
        } else {
          add(d, 'run', 'Rustige duurloop', `Ontspannen tempo, hartslag ${runZ2}.`, Math.min(45, d.left));
        }
      });
    }

    if (triathlon) {
      const bricks = forSport('brick').sort((a, b) => b.left - a.left);
      if (bricks[0]?.left >= 60 && remaining <= 8 && !recovery) {
        const total = Math.min(bricks[0].left, taper ? 75 : 150), run = Math.round(total * .2 / 5) * 5;
        add(bricks[0], 'brick', 'Koppeltraining fietsen en lopen', `${total - run} min fietsen (${bikeZ2}), direct gevolgd door ${run} min rustig lopen.`, total);
      }
      const riders = forSport('bike').sort((a, b) => b.left - a.left);
      const longRide = riders[0];
      if (longRide) add(longRide, 'bike', 'Lange duurrit', `Rustig fietsen, ${bikeZ2}. Oefen met eten en drinken.`, Math.min(longRide.left, taper ? 60 : remaining <= 8 ? 180 : 120));
      for (const d of forSport('swim').slice(0, 2)) add(d, 'swim', 'Zwemmen', 'Techniek en rustige duur, 1.200 tot 2.500 m. Inspanning 2 tot 4 van 10.', Math.min(d.left, 60));
      const second = forSport('bike').filter(d => d !== longRide && d.left >= 30)[0];
      if (second) add(second, 'bike', 'Rustige duurrit', `Rustig fietsen, ${bikeZ2}.`, Math.min(second.left, 90));
    } else {
      const ride = forSport('bike').sort((a, b) => b.left - a.left)[0];
      if (ride) add(ride, 'bike', 'Rustige duurrit', `Rustig fietsen, ${bikeZ2}.`, Math.min(ride.left, 60));
    }

    const strength = forSport('strength')[0];
    if (strength && !(taper && raceThisWeek)) add(strength, 'strength', 'Loopgerichte kracht', 'Split squat, kuiten, heupstabiliteit, dead bug en zijplank. Zie de oefeningen onder Profiel.', Math.min(strength.left, 30));
    const rest = forSport('recovery').find(d => !d.kinds.size);
    if (rest) add(rest, 'recovery', 'Actief herstel', 'Wandelen, losfietsen of mobiliteit. Het mag geen moeite kosten.', Math.min(rest.left, 30));
  }

  for (const race of races) {
    push(race.date, 'race', race.name,
      `${race === primary ? 'Hoofddoel' : 'Tussendoel'}. ${race.target ? `Richttijd ${race.target}.` : 'Op gevoel.'}`, 0, 'Wedstrijd');
  }
  sessions.sort((a, b) => a.date.localeCompare(b.date));
  return {primary, milestones: races.filter(g => g !== primary), weeks, warnings, sessions, start: startDate, end: primary.date};
}
