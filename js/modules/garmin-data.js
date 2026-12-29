// Leest activiteiten uit Garmin Connect: uit een CSV-export of uit de persoonlijke Garmin-koppeling.
const COLUMNS = {
  type: /^(activity type|activiteit(s)?(en)?[- ]?type|type)/i,
  date: /^(date|datum|start ?tijd|start time)/i,
  title: /^(title|titel|naam|name)/i,
  distance: /^(distance|afstand)/i,
  time: /^(time|tijd|duur|duration|total time|totale tijd)$/i,
  hr: /^(avg\.? hr|average heart rate|gem(iddelde)?\.? (hs|hartslag))/i
};

export function sportOf(type) {
  const t = String(type || '').toLowerCase().replace(/_/g, ' ');
  if (/multi|triat|duat|brick/.test(t)) return 'brick';
  if (/walk|wandel|hik|yoga|pilates|mobil|breath|adem|stretch/.test(t)) return 'recovery';
  if (/swim|zwem/.test(t)) return 'swim';
  if (/cycl|bik|fiets|mtb|bmx|spin/.test(t)) return 'bike';
  if (/run|hardlop|loopband|trail|lopen/.test(t)) return 'run';
  if (/strength|kracht/.test(t)) return 'strength';
  return 'other';
}

function rows(text) {
  const clean = text.replace(/^\uFEFF/, ''), head = clean.split(/\r?\n/, 1)[0];
  const sep = (head.match(/;/g) || []).length > (head.match(/,/g) || []).length ? ';' : ',';
  const out = [[]];
  let field = '', quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (quoted) { if (c === '"' && clean[i + 1] === '"') { field += '"'; i++; } else if (c === '"') quoted = false; else field += c; }
    else if (c === '"') quoted = true;
    else if (c === sep) { out.at(-1).push(field); field = ''; }
    else if (c === '\n') { out.at(-1).push(field); field = ''; out.push([]); }
    else if (c !== '\r') field += c;
  }
  out.at(-1).push(field);
  return out.filter(r => r.some(x => x.trim()));
}

/** '10,52', '10.52' en '1,500.00' naar een getal. Drie cijfers na een enkel teken gelden als duizendtal. */
export function number(text) {
  let t = String(text || '').replace(/[^\d.,-]/g, '');
  if (!/\d/.test(t)) return null;
  const lastComma = t.lastIndexOf(','), lastDot = t.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) t = lastComma > lastDot ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (/^-?\d{1,3}([.,]\d{3})+$/.test(t)) t = t.replace(/[.,]/g, '');
  else t = t.replace(',', '.');
  return Number.isFinite(Number(t)) ? Number(t) : null;
}
const minutes = text => {
  const parts = String(text || '').trim().replace(',', '.').split(':').map(Number);
  if (parts.length < 2 || parts.some(n => !Number.isFinite(n))) return null;
  return Math.round(parts.reduce((total, n) => total * 60 + n, 0) / 60);
};
const activity = ({start, type, title, km, mins, hr}) => {
  const kind = sportOf(type);
  return {
    id: `garmin-${start.replace(/\D/g, '').slice(0, 14).padEnd(14, '0')}-${kind}`,
    date: start.slice(0, 10), kind, title: String(title || type || 'Activiteit').trim().slice(0, 120),
    minutes: mins || 0, km: km > 0 ? Math.round(km * 100) / 100 : null, hr: hr > 0 ? Math.round(hr) : null
  };
};
const VALID = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/;

export function parseGarminCsv(text) {
  const [head = [], ...body] = rows(text), at = {};
  for (const [key, pattern] of Object.entries(COLUMNS)) at[key] = head.findIndex(h => pattern.test(h.trim()));
  if (at.type < 0 || at.date < 0 || at.time < 0) throw Error('Dit lijkt geen export van Garmin Connect. Open in Garmin Connect "Alle activiteiten" en kies "Exporteer CSV".');
  const list = [];
  let skipped = 0;
  for (const r of body) {
    const start = (r[at.date] || '').trim();
    if (!VALID.test(start)) { skipped++; continue; }
    let km = at.distance >= 0 ? number(r[at.distance]) : null;
    if (sportOf(r[at.type]) === 'swim' && km >= 50) km /= 1000; // Garmin noteert zwemmen in meters
    list.push(activity({start, type: r[at.type], title: r[at.title], km, mins: minutes(r[at.time]), hr: at.hr >= 0 ? number(r[at.hr]) : null}));
  }
  return {list, skipped};
}

/** Zet het antwoord van de Garmin-koppeling om (zie garmin-koppeling/worker.js). */
export const fromGarminApi = items => items.filter(a => VALID.test(a.start || '')).map(a =>
  activity({start: a.start, type: a.type, title: a.name, km: (a.meters || 0) / 1000, mins: Math.round((a.seconds || 0) / 60), hr: a.hr}));

export const selectActivities = (list, {from, to, kind = 'all'}) =>
  list.filter(a => a.date >= from && a.date <= to && (kind === 'all' || a.kind === kind)).sort((a, b) => b.date.localeCompare(a.date));

/** Bepaalt per activiteit of hij nieuw is, al bestaat, of bij een geplande training van die dag hoort. */
export function matchActivities(list, sessions) {
  const known = new Set(sessions.flatMap(s => [s.id, s.actual?.garminId]).filter(Boolean)), taken = new Set();
  return list.map(a => {
    if (known.has(a.id)) return {...a, status: 'known'};
    const planned = sessions.find(s => s.date === a.date && !s.actual && !taken.has(s.id) && (s.kind === a.kind || (s.kind === 'race' && ['run', 'brick'].includes(a.kind))));
    if (!planned) return {...a, status: 'new'};
    taken.add(planned.id);
    return {...a, status: 'planned', sessionId: planned.id, sessionTitle: planned.title};
  });
}

/** Gemiddelde loopkilometers per week over de laatste vier volle weken voor 'monday'. */
export function weeklyRunKm(sessions, monday, shift) {
  const from = shift(monday, -28), runs = sessions.filter(s => s.date >= from && s.date < monday && s.kind === 'run' && s.actual?.km);
  return runs.length >= 4 ? Math.round(runs.reduce((n, s) => n + s.actual.km, 0) / 4) : null;
}
