export const $ = id => document.getElementById(id);

export const safe = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// Datums zijn overal tekst in de vorm jjjj-mm-dd. "Vandaag" volgt de klok van de gebruiker, niet UTC.
export const today = (now = new Date()) =>
  [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
export const parse = d => new Date(d + 'T12:00:00Z');
export const shift = (d, n) => {
  const x = parse(d);
  if (!Number.isFinite(n) || Number.isNaN(x.getTime())) throw Error('Ongeldige datum');
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
export const monday = d => shift(d, -((parse(d).getUTCDay() + 6) % 7));
export const weekNumber = d => {
  const thursday = parse(shift(monday(d), 3));
  const firstMonday = parse(monday(`${thursday.getUTCFullYear()}-01-04`));
  return 1 + Math.floor((thursday - firstMonday) / 604800000);
};
export const showDate = (d, options = {weekday: 'short', day: 'numeric', month: 'short'}) =>
  parse(d).toLocaleDateString('nl-NL', {...options, timeZone: 'UTC'});
export const showMinutes = m => {
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}\u00a0u${m % 60 ? '\u00a0' + String(m % 60).padStart(2, '0') : ''}`;
};

export const DAYS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'];
export const DAY_NAMES = ['Maandag', 'Dinsdag', 'Woensdag', 'Donderdag', 'Vrijdag', 'Zaterdag', 'Zondag'];
export const SPORTS = ['run', 'bike', 'swim', 'strength', 'plyo', 'brick', 'recovery'];
export const SPORT_NAMES = {
  run: 'Lopen', bike: 'Fietsen', swim: 'Zwemmen', strength: 'Kracht', plyo: 'Plyometrie',
  brick: 'Koppeltraining', recovery: 'Herstel', race: 'Wedstrijd', other: 'Overig'
};
export const RACE_NAMES = {'10k': '10 km', half: 'Halve marathon', marathon: 'Marathon', '70.3': 'Halve triatlon'};

// Trainingen van voor deze versie hebben geen duur; tel die als drie kwartier.
export const minutesOf = s => Number(s.minutes) || (s.kind === 'race' ? 0 : 45);
export const doneMinutesOf = s => !s.done ? 0 : Number(s.actual?.minutes) || minutesOf(s);
export const showPace = minutes => { const sec = Math.round(minutes * 60); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
export const showKm = km => km.toLocaleString('nl-NL', {maximumFractionDigits: 1});
export const chunks = (items, n) => Array.from({length: Math.ceil(items.length / n)}, (_, i) => items.slice(i * n, (i + 1) * n));

export const defaultAvailability = () => DAYS.map((_, i) => ({
  minutes: i >= 5 ? 120 : 60,
  sports: i === 0 ? ['strength'] : [1, 3, 5].includes(i) ? ['run'] : [2, 4].includes(i) ? ['swim', 'bike'] : ['bike']
}));

let toastTimer;
export function toast(message, isError = false) {
  const box = $('toast');
  box.textContent = message;
  box.classList.toggle('error', isError);
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, isError ? 8000 : 3500);
}

const MESSAGES = {
  'auth/invalid-credential': 'E-mailadres of wachtwoord klopt niet.',
  'auth/wrong-password': 'E-mailadres of wachtwoord klopt niet.',
  'auth/user-not-found': 'E-mailadres of wachtwoord klopt niet.',
  'auth/email-already-in-use': 'Er bestaat al een account met dit e-mailadres. Log in of vraag een nieuw wachtwoord aan.',
  'auth/invalid-email': 'Dit e-mailadres is niet geldig.',
  'auth/weak-password': 'Kies een wachtwoord van minstens 6 tekens.',
  'auth/too-many-requests': 'Te veel pogingen. Wacht een paar minuten en probeer het opnieuw.',
  'auth/network-request-failed': 'Geen verbinding. Controleer je internet en probeer het opnieuw.',
  'auth/requires-recent-login': 'Log opnieuw in en probeer het nog een keer.',
  'permission-denied': 'Geen toegang tot deze gegevens. Log opnieuw in of controleer de Firestore-regels.',
  unavailable: 'Geen verbinding met de database. Controleer je internet en probeer het opnieuw.'
};
export const explain = error => MESSAGES[error?.code] || error?.message || 'Er ging iets mis.';
