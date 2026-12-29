// Bibliotheek met trainingsvarianten. make(e, room, level) geeft duur en uitleg, of null als het niet past.
// e = effortTexts(profile), room = beschikbare minuten, level = 0 (beginner), 1 of 2 (gevorderd).
const by = (level, ...values) => values[level];
const steady = text => (e, room) => ({minutes: room, details: text(e, room)});
const intervals = (reps, work, rest, text) => (e, room, level) => {
  const n = by(level, ...reps), minutes = Math.ceil((20 + n * work + (n - 1) * rest) / 5) * 5;
  return minutes > room ? null : {minutes, details: `10 min inlopen. ${text(e, n)} 10 min uitlopen.`};
};
const ride = (reps, work, rest, text) => (e, room, level) => {
  const n = by(level, ...reps), minutes = Math.ceil((25 + n * work + (n - 1) * rest) / 5) * 5;
  return minutes > room ? null : {minutes, details: `15 min infietsen. ${text(e, n)} 10 min uitfietsen.`};
};
const fixed = (minutes, ...texts) => (e, room, level) => room < minutes ? null : {minutes, details: texts[Math.min(level, texts.length - 1)]};
const BUILD = ['Opbouw', 'Wedstrijdspecifiek'];

export const WORKOUTS = [
  // Lopen, rustig
  {id: 'run-easy', kind: 'run', group: 'run-easy', title: 'Rustige duurloop', about: 'Ontspannen lopen in een tempo waarin je kunt praten.', make: steady(e => `Hele loop in ${e.easy}.`)},
  {id: 'run-strides', kind: 'run', group: 'run-easy', title: 'Duurloop met versnellingen', about: 'Rustig lopen met 6 korte, soepele versnellingen aan het eind.', make: steady(e => `Loop in ${e.easy}. In de laatste 10 min 6 x 20 sec soepel versnellen, met 60 sec rustig ertussen.`)},
  {id: 'run-trail', kind: 'run', group: 'run-easy', title: 'Bosloop', about: 'Onverhard lopen op gevoel, met wisselende ondergrond.', make: steady(() => 'Kies bos, duin of park. Loop op gevoel in praattempo en let niet op je snelheid.')},
  {id: 'run-drills', kind: 'run', group: 'run-easy', title: 'Techniekloop', about: 'Loopscholing en letten op pasfrequentie.', make: steady(e => `10 min inlopen, 8 min loopscholing (knieheffen, hakken-billen, huppelpas), daarna in ${e.easy} met korte, lichte passen.`)},
  {id: 'run-finish', kind: 'run', group: 'run-easy', phases: BUILD, title: 'Duurloop met vlot slot', about: 'Rustig beginnen, de laatste 10 minuten iets vlotter.', make: steady(e => `Loop in ${e.easy}. De laatste 10 min iets vlotter, zonder te hijgen.`)},
  // Lopen, lang
  {id: 'long-easy', kind: 'run', group: 'run-long', title: 'Lange duurloop', about: 'De basis: lang en rustig.', make: steady(e => `Hele loop in ${e.easy}. Neem drinken mee als je langer dan een uur loopt.`)},
  {id: 'long-trail', kind: 'run', group: 'run-long', phases: ['Basis', 'Opbouw'], title: 'Lange duurloop onverhard', about: 'Lang lopen over zachte paden.', make: steady(() => 'Kies een onverharde route en loop op gevoel in praattempo. Wandel gerust steile stukken.')},
  {id: 'long-progressive', kind: 'run', group: 'run-long', phases: BUILD, title: 'Lange duurloop met opbouw', about: 'Rustig beginnen en in marathontempo eindigen.', make: steady((e, m) => `Begin in ${e.easy}. Loop de laatste ${Math.round(m * .2 / 5) * 5 || 5} min in ${e.marathon}.`)},
  {id: 'long-blocks', kind: 'run', group: 'run-long', phases: ['Wedstrijdspecifiek'], level: 1, title: 'Lange duurloop met tempoblokken', about: 'Blokken van 10 minuten in marathontempo in je lange loop.', make: (e, room, level) => room < 75 ? null : {minutes: room, details: `Loop in ${e.easy}. Halverwege ${by(level, 2, 2, 3)} x 10 min in ${e.marathon}, met 5 min rustig ertussen.`}},
  // Lopen, tempo en interval
  {id: 'q-tempo', kind: 'run', group: 'run-quality', title: 'Tempoblokken', about: 'Blokken van 6 minuten stevig, beheerst tempo.', make: intervals([2, 3, 4], 6, 3, (e, n) => `${n} x 6 min ${e.threshold}, 3 min rustig ertussen.`)},
  {id: 'q-fartlek', kind: 'run', group: 'run-quality', title: 'Fartlek', about: 'Speels wisselen tussen vlot en rustig.', make: intervals([6, 8, 10], 1, 2, (e, n) => `${n} x 1 min vlot op gevoel, 2 min rustig ertussen. Gebruik bomen of lantaarnpalen als doel.`)},
  {id: 'q-hills', kind: 'run', group: 'run-quality', title: 'Heuvelherhalingen', about: 'Korte klimmetjes voor kracht en looptechniek.', make: intervals([5, 7, 9], 1, 2, (e, n) => `${n} x 1 min bergop, krachtig en rechtop. Rustig terug naar beneden. Geen heuvel? Gebruik een brug of viaduct.`)},
  {id: 'q-400', kind: 'run', group: 'run-quality', phases: ['Basis', ...BUILD], level: 1, title: '400 meters', about: 'Korte, snelle herhalingen.', make: intervals([6, 8, 10], 2, 1.5, (e, n) => `${n} x 400 m ${e.interval}, 90 sec dribbelen ertussen.`)},
  {id: 'q-1000', kind: 'run', group: 'run-quality', phases: BUILD, title: '1000 meters', about: 'De klassieke interval voor uithouding op snelheid.', make: intervals([3, 4, 5], 5, 2.5, (e, n) => `${n} x 1000 m ${e.interval}, 2,5 min dribbelen ertussen.`)},
  {id: 'q-pyramid', kind: 'run', group: 'run-quality', phases: BUILD, level: 1, title: 'Piramide', about: 'Oplopend en weer aflopend: 1-2-3-4-3-2-1 minuten.', make: (e, room, level) => { const top = by(level, 3, 3, 4), work = top * top, minutes = Math.ceil((20 + work + (2 * top - 2) * 2) / 5) * 5; return minutes > room ? null : {minutes, details: `10 min inlopen. ${top === 3 ? '1-2-3-2-1' : '1-2-3-4-3-2-1'} min ${e.interval}, steeds 2 min dribbelen ertussen. 10 min uitlopen.`}; }},
  {id: 'q-steady', kind: 'run', group: 'run-quality', phases: BUILD, title: 'Tempoloop', about: 'Een aaneengesloten stuk stevig tempo.', make: intervals([1, 1, 1], 20, 0, e => `20 min aaneengesloten ${e.threshold}.`)},
  {id: 'q-race', kind: 'run', group: 'run-quality', phases: ['Wedstrijdspecifiek'], title: 'Marathontempo oefenen', about: 'Wennen aan een ontspannen, stevig tempo.', make: intervals([2, 2, 3], 10, 3, (e, n) => `${n} x 10 min ${e.marathon}, 3 min rustig ertussen.`)},
  // Fietsen
  {id: 'bike-easy', kind: 'bike', group: 'bike-easy', title: 'Rustige duurrit', about: 'Ontspannen fietsen in een vlak profiel.', make: steady(e => `Hele rit ${e.rideEasy}.`)},
  {id: 'bike-cadence', kind: 'bike', group: 'bike-easy', title: 'Souplesserit', about: 'Licht verzet, hoge trapfrequentie.', make: steady(e => `Fiets ${e.rideEasy}. Elke 10 min 2 min met een licht verzet en 95 tot 105 omwentelingen.`)},
  {id: 'bike-tempo', kind: 'bike', group: 'bike-easy', phases: BUILD, title: 'Tempoblokken op de fiets', about: 'Stevige blokken van 10 minuten.', make: ride([2, 2, 3], 10, 5, (e, n) => `${n} x 10 min ${e.rideTempo}, 5 min rustig ertussen.`)},
  {id: 'bike-hills', kind: 'bike', group: 'bike-easy', phases: BUILD, level: 1, title: 'Klimmen of tegenwind', about: 'Korte, harde inspanningen van 3 minuten.', make: ride([3, 4, 5], 3, 3, (e, n) => `${n} x 3 min ${e.rideHard}, op een helling of tegen de wind in. 3 min rustig ertussen.`)},
  {id: 'bike-long', kind: 'bike', group: 'bike-long', title: 'Lange duurrit', about: 'Lang en rustig, met aandacht voor eten en drinken.', make: steady(e => `Fiets ${e.rideEasy}. Oefen met eten en drinken.`)},
  {id: 'bike-long-race', kind: 'bike', group: 'bike-long', phases: ['Wedstrijdspecifiek'], title: 'Lange rit met wedstrijdblokken', about: 'Lange rit met blokken in wedstrijdtempo.', make: (e, room) => room < 90 ? null : {minutes: room, details: `Fiets ${e.rideEasy}. Halverwege 2 x 15 min in het tempo dat je in de wedstrijd wilt fietsen.`}},
  // Zwemmen
  {id: 'swim-technique', kind: 'swim', group: 'swim', title: 'Techniek', about: 'Oefenvormen voor ligging en doorhaal.', make: steady(() => '200 m inzwemmen. 8 x 50 m techniek (zijligging, vuisten, aansluiten), 20 sec rust. Rest rustig zwemmen.')},
  {id: 'swim-endurance', kind: 'swim', group: 'swim', title: 'Lange blokken', about: 'Rustige duur in blokken van 300 meter.', make: (e, room, level) => ({minutes: room, details: `200 m inzwemmen. ${by(level, 3, 4, 5)} x 300 m rustig en gelijkmatig, 30 sec rust. 100 m uitzwemmen.`})},
  {id: 'swim-100', kind: 'swim', group: 'swim', title: '100 meters', about: 'Vlotte herhalingen van 100 meter.', make: (e, room, level) => ({minutes: room, details: `300 m inzwemmen. ${by(level, 6, 8, 12)} x 100 m vlot, 20 sec rust. 100 m uitzwemmen.`})},
  {id: 'swim-pyramid', kind: 'swim', group: 'swim', title: 'Zwempiramide', about: '100 tot 400 meter op en weer af.', make: (e, room, level) => ({minutes: room, details: `200 m inzwemmen. ${by(level, '100-200-300-200-100', '100-200-300-200-100', '100-200-300-400-300-200-100')} m, 20 sec rust. 100 m uitzwemmen.`})},
  // Kracht
  {id: 'str-legs', exercises: ['split-squat', 'step-up', 'calf-raise'], kind: 'strength', group: 'strength', title: 'Beenkracht', about: 'Split squat, step-up en kuiten.', make: fixed(30, 'Split squat 3 x 8 per been, step-up 3 x 8 per been, kuitheffen 3 x 12. 60 sec rust.')},
  {id: 'str-core', exercises: ['side-plank', 'dead-bug', 'bird-dog'], kind: 'strength', group: 'strength', title: 'Rompstabiliteit', about: 'Zijplank, dead bug en bird dog.', make: fixed(20, 'Zijplank 3 x 30 sec per kant, dead bug 3 x 8 per kant, bird dog 3 x 8 per kant.')},
  {id: 'str-hips', exercises: ['glute-bridge', 'single-leg-hinge', 'side-plank'], kind: 'strength', group: 'strength', title: 'Heupen en billen', about: 'Brug, eenbenig buigen en zijplank.', make: fixed(25, 'Heupbrug 3 x 12, eenbenig vooroverbuigen 3 x 8 per been, zijplank 2 x 30 sec per kant.')},
  {id: 'str-full', exercises: ['split-squat', 'glute-bridge', 'calf-raise', 'dead-bug'], kind: 'strength', group: 'strength', title: 'Circuit', about: 'Vier oefeningen achter elkaar, drie rondes.', make: fixed(30, 'Drie rondes: split squat 8 per been, heupbrug 12, kuitheffen 12, dead bug 8 per kant. 90 sec rust per ronde.')},
  // Plyometrie: weinig contacten, altijd uitgerust
  {id: 'plyo-base', exercises: ['pogo', 'jump-rope', 'squat-jump'], kind: 'plyo', group: 'plyo', title: 'Sprongbasis', about: 'Kleine sprongen om te wennen aan de belasting.', make: fixed(20, 'Warm 8 min op. Enkelhuppen 2 x 15, touwtjespringen 3 x 20 sec, squatsprong 2 x 5 met zachte landing. 60 tot 90 sec rust.', 'Warm 8 min op. Enkelhuppen 3 x 15, touwtjespringen 3 x 30 sec, squatsprong 3 x 5. 60 tot 90 sec rust.')},
  {id: 'plyo-elastic', exercises: ['pogo', 'skip', 'lateral-hop'], kind: 'plyo', group: 'plyo', title: 'Snelle voeten', about: 'Kort grondcontact: enkelhuppen, huppelpas en zijwaarts.', make: fixed(20, 'Warm 8 min op. Enkelhuppen 2 x 15, huppelpas 3 x 20 m, zijwaarts springen 2 x 8. Volledig uitrusten.', 'Warm 8 min op. Enkelhuppen 3 x 20, huppelpas 4 x 20 m, zijwaarts springen 3 x 10. Volledig uitrusten.')},
  {id: 'plyo-power', exercises: ['squat-jump', 'box-jump', 'bound'], kind: 'plyo', group: 'plyo', level: 1, title: 'Explosieve sprongen', about: 'Squatsprong, sprong op een box en loopsprongen.', make: fixed(25, 'Warm 10 min op. Squatsprong 3 x 5, sprong op lage box 3 x 5 (stap eraf), loopsprongen 3 x 20 m. 2 min rust.', 'Warm 10 min op. Squatsprong 3 x 5, sprong op lage box 3 x 5 (stap eraf), loopsprongen 3 x 20 m. 2 min rust.', 'Warm 10 min op. Squatsprong 4 x 5, sprong op box 4 x 5 (stap eraf), loopsprongen 4 x 30 m. 2 min rust.')},
  // Koppeltraining en herstel
  {id: 'brick-easy', kind: 'brick', group: 'brick', title: 'Koppeltraining', about: 'Fietsen, direct gevolgd door lopen.', make: (e, room) => { const run = Math.max(10, Math.round(room * .2 / 5) * 5); return {minutes: room, details: `${room - run} min fietsen, ${e.rideEasy}. Direct daarna ${run} min lopen in ${e.easy}.`}; }},
  {id: 'brick-double', kind: 'brick', group: 'brick', level: 1, title: 'Dubbele koppeltraining', about: 'Twee keer wisselen van fiets naar loop.', make: (e, room) => { if (room < 80) return null; const half = Math.floor(room / 10) * 5; return {minutes: half * 2, details: `Twee keer: ${half - 10} min fietsen (${e.rideEasy}) en direct 10 min lopen (${e.easy}). Oefen het wisselen.`}; }},
  {id: 'rec-walk', kind: 'recovery', group: 'recovery', title: 'Wandelen', about: 'Rustig wandelen om los te komen.', make: steady(() => 'Rustig wandelen. Het mag geen moeite kosten.')},
  {id: 'rec-mobility', kind: 'recovery', group: 'recovery', title: 'Mobiliteit', about: 'Heupen, enkels en bovenrug losmaken.', make: steady(() => 'Rustige oefeningen voor heupen, enkels en bovenrug. Blijf bewegen en forceer niets.')},
  {id: 'rec-spin', kind: 'recovery', group: 'recovery', title: 'Losfietsen', about: 'Heel licht fietsen.', make: steady(() => 'Licht verzet, geen druk op de pedalen.')}
];

export const levelOf = experience => ({beginner: 0, intermediate: 1, advanced: 2}[experience] ?? 1);
export const findWorkout = id => WORKOUTS.find(w => w.id === id);
const TYPICAL = {'run-easy': 45, 'run-long': 90, 'run-quality': 90, 'bike-easy': 75, 'bike-long': 120, swim: 45, strength: 30, plyo: 25, brick: 90, recovery: 30};
export const typical = (w, e, level) => w.make(e, TYPICAL[w.group], level) || w.make(e, 120, level);

/** Kiest afwisselend; wat je prettig vindt komt ongeveer drie keer zo vaak terug, de rest blijft voorkomen. */
export function createPicker(favorites = [], level = 1) {
  const used = new Map(), last = new Map();
  return (group, phase, e, room) => {
    if (room < 15) return null;
    const options = WORKOUTS.filter(w => w.group === group && (w.level ?? 0) <= level && (!w.phases || w.phases.includes(phase)))
      .map(w => ({w, made: w.make(e, room, level)})).filter(o => o.made);
    const fresh = options.length > 1 ? options.filter(o => o.w.id !== last.get(group)) : options;
    if (!fresh.length) return null;
    const score = o => ((used.get(o.w.id) || 0) + (favorites.includes(o.w.id) ? 0 : .5)) / (favorites.includes(o.w.id) ? 3 : 1);
    const best = fresh.reduce((a, b) => score(b) < score(a) ? b : a);
    used.set(best.w.id, (used.get(best.w.id) || 0) + 1);
    last.set(group, best.w.id);
    return {workout: best.w.id, title: best.w.title, kind: best.w.kind, ...best.made};
  };
}
