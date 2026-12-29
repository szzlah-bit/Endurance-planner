import {showPace} from '../core/utils.js';

export const RECENT_DISTANCES = {'5': '5 km', '10': '10 km', '21.1': 'Halve marathon', '42.2': 'Marathon'};
const DEFAULT_EASY = {beginner: 7, intermediate: 6.3, advanced: 5.5}; // min/km

/** 'uu:mm:ss' of 'mm:ss' naar minuten; null als het geen tijd is. */
export function parseTime(text) {
  const parts = String(text || '').trim().split(':').map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some(n => !Number.isFinite(n) || n < 0) || parts.slice(1).some(n => n >= 60)) return null;
  const [s, m, h = 0] = parts.reverse();
  return h * 60 + m + s / 60;
}

/**
 * Trainingstempo's uit een recente wedstrijd, met de formule van Riegel (T2 = T1 x (D2/D1)^1,06).
 * Zonder geloofwaardige wedstrijdtijd komt er alleen een geschat rustig tempo uit.
 */
export function trainingPaces(profile) {
  const km = Number(profile.recentKm), time = parseTime(profile.recentTime), raw = km && time ? time / km : 0;
  if (raw < 2.5 || raw > 12) return {known: false, easy: DEFAULT_EASY[profile.experience] || DEFAULT_EASY.intermediate};
  const at = d => time * (d / km) ** 1.06 / d;
  const hour = km * (60 / time) ** (1 / 1.06); // afstand die je een uur volhoudt
  return {known: true, easy: at(42.2) * 1.2, marathon: at(42.2), half: at(21.1), threshold: 60 / hour, interval: at(5)};
}

/** Teksten voor inspanning: tempo en hartslag als ze bekend zijn, anders op gevoel. */
export function effortTexts(profile) {
  const p = trainingPaces(profile), runHr = Number(profile.runHr), bikeHr = Number(profile.bikeHr), ftp = Number(profile.ftp);
  const hr = (max, lo, hi) => max >= 100 ? `${Math.round(max * lo)}-${Math.round(max * hi)} bpm` : '';
  const pace = (x, lo = .98, hi = 1.02) => p.known ? `${showPace(x * lo)}-${showPace(x * hi)} per km` : '';
  const watt = (lo, hi) => ftp >= 50 ? `${Math.round(ftp * lo)}-${Math.round(ftp * hi)} watt` : '';
  const join = (feel, ...more) => { const list = more.filter(Boolean); return list.length ? `${feel} (${list.join(', ')})` : feel; };
  return {
    paces: p,
    easy: join('praattempo', pace(p.easy, .95, 1.06), hr(runHr, .65, .75)),
    marathon: join('marathontempo, stevig maar ontspannen', pace(p.marathon)),
    threshold: join('stevig, je kunt nog korte zinnen zeggen', pace(p.threshold), hr(runHr, .85, .9)),
    interval: join('hard maar gecontroleerd', pace(p.interval)),
    rideEasy: join('rustig', hr(bikeHr, .65, .75), watt(.56, .7)),
    rideTempo: join('stevig', watt(.85, .93)),
    rideHard: join('hard', watt(1.05, 1.15))
  };
}
