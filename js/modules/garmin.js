import {$, safe, today, monday, shift, showDate, showMinutes, showKm, SPORTS, SPORT_NAMES, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {setDoc, userDoc} from '../core/firebase.js';
import {parseGarminCsv, fromGarminApi, selectActivities, matchActivities, weeklyRunKm} from './garmin-data.js';
import {saveActivities} from './storage.js';
import {review} from './review.js';

let loaded = null, shown = [];
const problem = text => { $('garminResult').innerHTML = `<p class="problem">${safe(text)}</p>`; };
const range = () => ({from: $('garminFrom').value, to: $('garminTo').value, kind: $('garminKind').value});

export function resetGarmin() { loaded = null; shown = []; $('garminResult').innerHTML = ''; $('garminFile').value = ''; }

async function showList() {
  if (!loaded) return;
  const {from, to, kind} = range();
  if (!from || !to || from > to) return problem('Kies een geldige periode.');
  await s.loadSince(from); // ook oudere trainingen, om dubbele activiteiten te herkennen
  shown = matchActivities(selectActivities(loaded, {from, to, kind}), s.sessions);
  const fresh = shown.filter(a => a.status !== 'known').length;
  if (!shown.length) return problem(`Geen activiteiten in deze periode${kind === 'all' ? '' : ' voor deze sport'}. Er zijn ${loaded.length} activiteiten gelezen.`);
  const hint = {known: 'Staat al in je planner', new: 'Nieuw in je planner'};
  $('garminResult').innerHTML = `<h2>${shown.length} activiteiten</h2>
    <ul class="activities">${shown.map((a, i) => `<li class="session ${a.kind}"><label class="activity"><input type="checkbox" data-activity="${i}" ${a.status === 'known' ? 'disabled' : 'checked'}>
      <span><span class="session-kind">${SPORT_NAMES[a.kind]}, ${showDate(a.date)}</span><span class="session-title">${safe(a.title)}</span>
      <span class="session-details">${[a.minutes && showMinutes(a.minutes), a.km && `${showKm(a.km)} km`, a.hr && `${a.hr} bpm`].filter(Boolean).join(', ')}</span>
      <span class="session-details">${a.status === 'planned' ? `Hoort bij: ${safe(a.sessionTitle)}` : hint[a.status]}</span></span></label></li>`).join('')}</ul>
    ${fresh ? '<button type="button" class="primary" id="saveActivities">Aangevinkte activiteiten opslaan</button>' : ''}`;
}

async function save(button) {
  const chosen = [...document.querySelectorAll('[data-activity]:checked:not(:disabled)')].map(x => shown[x.dataset.activity]);
  if (!chosen.length) { toast('Vink eerst een activiteit aan.', true); return; }
  button.disabled = true;
  try {
    await saveActivities(s, chosen);
    toast(`${chosen.length} activiteiten opgeslagen`);
    await showList();
    const {proposals} = review({sessions: s.sessions, profile: s.profile, goals: s.goals, now: today()});
    if (proposals.length) $('garminResult').insertAdjacentHTML('afterbegin', `<div class="notice"><p><b>Je activiteiten zijn vergeleken met je schema.</b> Er ${proposals.length === 1 ? 'is een voorstel' : 'zijn twee voorstellen'} om het aan te passen.</p><button type="button" id="toReview">Voorstel bekijken</button></div>`);
    const km = weeklyRunKm(s.sessions, monday(today()), shift);
    const ease = km > (s.profile.runKm || 0) && proposals.some(p => ['load', 'pain'].includes(p.type)); // niet ophogen na een te zware week
    if (km && !ease && Math.abs(km - (s.profile.runKm || 0)) >= 3) {
      $('garminResult').insertAdjacentHTML('afterbegin', `<div class="notice"><p>De laatste vier weken liep je gemiddeld ${km} km per week. In je profiel staat ${Number(s.profile.runKm) || 0} km.</p><button type="button" id="useKm" data-km="${km}">${km} km overnemen</button></div>`);
    }
  } catch (error) { toast('Opslaan mislukt. ' + explain(error), true); button.disabled = false; }
}

async function fetchDirect() {
  if (!s.requireLogin()) return;
  const {from, to} = range(), address = $('garminUrl').value.trim();
  if (!/^https:\/\/[^\s]+$/.test(address)) return problem('Vul het adres van je koppeling in. Het begint met https://');
  if (!from || !to || from > to) return problem('Kies een geldige periode.');
  const button = $('garminFetch');
  button.disabled = true;
  $('garminResult').innerHTML = '<p class="rest">Ophalen bij Garmin…</p>';
  try {
    const url = new URL(address);
    url.search = new URLSearchParams({from, to});
    const reply = await fetch(url, {headers: {Authorization: `Bearer ${await s.user.getIdToken(true)}`}});
    const body = await reply.json().catch(() => ({}));
    if (!reply.ok) throw Error(body.error || `De koppeling gaf een fout (${reply.status}).`);
    if (address !== s.profile.garminUrl) setDoc(userDoc(s), {garminUrl: address}, {merge: true}).catch(() => {});
    loaded = fromGarminApi(body.activities || []);
    await showList();
    if (body.complete === false) toast('Alleen de nieuwste activiteiten zijn opgehaald. Kies een kortere periode voor de rest.', true);
  } catch (error) {
    problem(error instanceof TypeError ? 'De koppeling is niet bereikbaar. Controleer het adres en je internetverbinding.' : error.message);
  } finally { button.disabled = false; }
}

export function renderGarmin() {
  if (document.activeElement !== $('garminUrl') && s.profile.garminUrl) $('garminUrl').value = s.profile.garminUrl;
}

export function initGarmin() {
  $('garminKind').innerHTML = '<option value="all">Alle sporten</option>' + [...SPORTS.filter(k => k !== 'plyo'), 'other'].map(k => `<option value="${k}">${SPORT_NAMES[k]}</option>`).join('');
  const preset = days => { $('garminTo').value = today(); $('garminFrom').value = shift(today(), 1 - days); };
  preset(30);
  $('garminPresets').onclick = e => { const days = Number(e.target.dataset.days); if (days) { preset(days); showList(); } };
  for (const id of ['garminKind', 'garminFrom', 'garminTo']) $(id).onchange = showList;
  $('garminFile').onchange = async () => {
    const file = $('garminFile').files[0];
    if (!file || !s.requireLogin()) { $('garminFile').value = ''; return; }
    try {
      const {list, skipped} = parseGarminCsv(await file.text());
      loaded = list;
      await showList();
      if (skipped) toast(`${skipped} regels zonder datum overgeslagen`);
    } catch (error) { loaded = null; problem(error.message); }
    $('garminFile').value = '';
  };
  $('garminFetch').onclick = fetchDirect;
  $('garminResult').addEventListener('click', e => {
    if (e.target.id === 'saveActivities') save(e.target);
    if (e.target.id === 'toReview') { s.show('home'); setTimeout(() => $('review').scrollIntoView(), 120); }
    if (e.target.id === 'useKm') {
      const runKm = Number(e.target.dataset.km);
      setDoc(userDoc(s), {runKm}, {merge: true}).catch(error => toast(explain(error), true));
      e.target.closest('.notice').remove();
      toast('Weekkilometers aangepast. Maak een nieuw voorstel om je schema bij te werken.');
    }
  });
  $('openGarmin').onclick = () => { if (s.requireLogin()) s.show('garmin'); };
}
