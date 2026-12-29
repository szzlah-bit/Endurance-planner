import {$, safe, today, shift, showDate, showMinutes, showKm, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {writeBatch, setDoc, userDoc, userItem} from '../core/firebase.js';
import {review, undoFields, describeChange} from './review.js';

let current = null;
const fail = error => toast('Opslaan mislukt. ' + explain(error), true);

/** Tekent de terugblik op Home en geeft terug hoeveel voorstellen er zijn. */
export function renderReview() {
  const box = $('review');
  current = s.loaded ? review({sessions: s.sessions, profile: s.profile, goals: s.goals, now: today()}) : null;
  box.hidden = !current || (!current.summary.any && !current.summary.planned);
  if (box.hidden) return 0;
  const {summary: x, proposals} = current, last = s.profile.lastAdjustment;
  const open = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.type));
  const facts = [x.planned ? `${x.completed} van ${x.planned} geplande trainingen gedaan${x.extra ? ` en ${x.extra} extra` : ''}` : `${x.extra} trainingen gedaan`,
    x.minutes && `${showMinutes(x.minutes)} getraind`, x.km >= 1 && `${showKm(Math.round(x.km))} km gelopen${x.usualKm ? `, gemiddeld loop je ${showKm(Math.round(x.usualKm))} km per week` : ''}`].filter(Boolean);
  const idle = x.enough ? 'Geen aanpassing nodig. Ga zo door met je schema.' : `Voor een goede vergelijking zijn minstens drie eerdere weken met looptrainingen nodig. Je hebt er nu ${x.activeWeeks}.`;
  box.innerHTML = `<h2>Terugblik op zeven dagen</h2>
    <ul class="facts">${facts.map(f => `<li>${safe(f)}</li>`).join('')}</ul>
    ${proposals.map((p, i) => `<article class="proposal ${p.type}"><h3>${safe(p.title)}</h3><p>${safe(p.why)}</p>
      ${p.changes.length ? `<details data-type="${p.type}" ${open.has(p.type) ? 'open' : ''}><summary>${p.changes.length === 1 ? 'Bekijk de wijziging' : `Bekijk de ${p.changes.length} wijzigingen`}</summary><ul class="plain">${p.changes.map(c => describeChange(c, showDate)).map(c => `<li><span>${c.when}</span> ${safe(c.text)}</li>`).join('')}</ul></details>` : ''}
      <div class="actions">${p.changes.length ? `<button type="button" class="primary" data-apply="${i}">Toepassen</button>` : p.go ? `<button type="button" class="primary" data-go="${p.go}">${p.goLabel}</button>` : ''}
      <button type="button" data-dismiss="${i}">${p.changes.length || p.go ? 'Laat zo' : 'Begrepen'}</button></div></article>`).join('')
      || `<p class="muted">${idle}</p>${x.enough ? '' : '<button type="button" data-go="garmin">Garmin-activiteiten ophalen</button>'}`}
    ${last && last.at >= shift(today(), -14) ? `<p class="muted undo">Aangepast op ${showDate(last.at)}: ${safe(last.title)}. <button type="button" class="quiet" data-undo>Terugdraaien</button></p>` : ''}`;
  return proposals.length;
}

function apply(p) {
  const batch = writeBatch(s.db);
  for (const c of p.changes) batch.set(userItem(s, 'sessions', c.id), c.patch, {merge: true});
  // Vervang het hele veld, zodat een oude aanpassing er niet doorheen loopt.
  batch.set(userDoc(s), {review: {[p.type]: today()}, lastAdjustment: {at: today(), title: p.title, items: p.changes.map(c => ({id: c.id, fields: undoFields(c)}))}}, {merge: true});
  batch.commit().catch(fail);
  toast(`${p.changes.length === 1 ? 'Een training' : `${p.changes.length} trainingen`} aangepast`);
}
function undo() {
  const last = s.profile.lastAdjustment, batch = writeBatch(s.db);
  const items = (last?.items || []).filter(i => s.sessions.some(x => x.id === i.id && !x.done));
  for (const i of items) batch.set(userItem(s, 'sessions', i.id), i.fields, {merge: true});
  batch.set(userDoc(s), {lastAdjustment: null}, {merge: true});
  batch.commit().catch(fail);
  toast(items.length ? 'Aanpassing teruggedraaid' : 'Er was niets meer om terug te draaien');
}

export function askFeedback(id) {
  const x = s.sessions.find(v => v.id === id);
  if (!x || x.kind === 'race' && !x.done) return;
  $('feedbackForm').reset();
  $('feedbackId').value = id;
  $('feedbackTitle').textContent = x.title;
  if (x.rpe) document.querySelector(`[name=rpe][value="${Number(x.rpe)}"]`).checked = true;
  if (x.pain !== undefined && x.pain !== null) document.querySelector(`[name=pain][value="${Number(x.pain)}"]`).checked = true;
  $('feedbackDialog').showModal();
}

export function initCoach() {
  $('review').addEventListener('click', e => {
    const at = name => e.target.closest(`[data-${name}]`)?.dataset[name], p = current?.proposals[at('apply') ?? at('dismiss')];
    if (at('apply') !== undefined) apply(p);
    else if (at('dismiss') !== undefined) setDoc(userDoc(s), {review: {[p.type]: today()}}, {merge: true}).catch(fail);
    else if (at('undo') !== undefined) undo();
  });
  $('rpeScale').innerHTML = Array.from({length: 10}, (_, i) => `<label class="rpe"><input type="radio" name="rpe" value="${i + 1}"><span>${i + 1}</span></label>`).join('');
  $('skipFeedback').onclick = () => $('feedbackDialog').close();
  $('feedbackForm').onsubmit = e => {
    e.preventDefault();
    const data = new FormData($('feedbackForm')), fields = {};
    if (data.get('rpe')) fields.rpe = Number(data.get('rpe'));
    if (data.get('pain') !== null) fields.pain = Number(data.get('pain'));
    if (Object.keys(fields).length) setDoc(userItem(s, 'sessions', $('feedbackId').value), fields, {merge: true}).catch(fail);
    $('feedbackDialog').close();
    if (fields.pain) toast('Opgeslagen. Op Home staat een voorstel om het rustiger aan te doen.');
  };
  document.addEventListener('click', e => {
    const id = e.target.closest('[data-feedback]')?.dataset.feedback;
    if (id) askFeedback(id);
  });
}
