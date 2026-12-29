import {$, safe, today, shift, showDate, showMinutes, showKm, SPORT_NAMES, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {setDoc, deleteDoc, userItem} from '../core/firebase.js';
import {WORKOUTS, findWorkout, typical, levelOf} from './workouts.js';
import {effortTexts} from './paces.js';
import {askFeedback} from './coach.js';
import {exercisesFor, exerciseCards} from './exercises.js';

const actualText = a => [a.minutes && showMinutes(a.minutes), a.km && `${showKm(a.km)} km`, a.hr && `gemiddeld ${a.hr} bpm`].filter(Boolean).join(', ');
let chosenWorkout = null;
const opened = new Set(); // welke trainingen hun oefeningen tonen, ook nadat de lijst opnieuw is getekend

const exercisesIn = x => ['strength', 'plyo'].includes(x.kind) ? exercisesFor(findWorkout(x.workout)?.exercises, x.details) : [];
const exerciseBlock = x => {
  const list = exercisesIn(x);
  return list.length ? `<details class="session-exercises" data-exercises="${safe(x.id)}" ${opened.has(x.id) ? 'open' : ''}><summary>${list.length === 1 ? 'Bekijk de oefening' : `Bekijk de ${list.length} oefeningen`}</summary>${exerciseCards(list)}</details>` : '';
};
function showExercises() {
  const list = exercisesIn({kind: $('sessionKind').value, workout: chosenWorkout, details: $('sessionDetails').value});
  $('sessionExercises').hidden = !list.length;
  $('sessionExercises').innerHTML = list.length ? `<h3>Oefeningen</h3>${exerciseCards(list)}` : '';
}

// Een training als regel; gebruikt op Home en in de weekplanner.
export const sessionRow = x => `<article class="session ${safe(x.kind)}${x.done ? ' done' : ''}">
  <label class="tick"><input type="checkbox" data-check="${safe(x.id)}" ${x.done ? 'checked' : ''} aria-label="${safe(x.title)} afgerond"></label>
  <button type="button" class="session-open" data-edit="${safe(x.id)}">
    <span class="session-kind">${safe(SPORT_NAMES[x.kind] || 'Training')}${x.minutes ? `, ${showMinutes(Number(x.minutes))}` : ''}</span>
    <span class="session-title">${safe(x.title)}</span>
    <span class="session-details">${safe(x.details)}</span>
    ${x.actual ? `<span class="session-actual">Gedaan: ${safe(actualText(x.actual))}</span>` : ''}
    ${x.rpe || x.pain ? `<span class="session-details">${[x.rpe && `Zwaarte ${Number(x.rpe)} van 10`, x.pain && (Number(x.pain) > 1 ? 'veel pijn' : 'een beetje pijn')].filter(Boolean).join(', ')}</span>` : ''}
    ${x.notes ? `<span class="session-details note">Notitie: ${safe(x.notes)}</span>` : ''}
  </button>${exerciseBlock(x)}${x.done && !x.rpe && x.date <= today() && x.date >= shift(today(), -3) ? `<button type="button" class="quiet ask" data-feedback="${safe(x.id)}">Hoe zwaar was het?</button>` : ''}</article>`;

function fillWorkouts(kind, selected = '') {
  const list = WORKOUTS.filter(w => w.kind === kind), liked = s.profile.favorites || [];
  $('sessionWorkout').innerHTML = '<option value="">Zelf invullen</option>' + list.map(w => `<option value="${w.id}">${safe(w.title)}${liked.includes(w.id) ? ' (favoriet)' : ''}</option>`).join('');
  $('sessionWorkout').value = list.some(w => w.id === selected) ? selected : '';
  $('sessionWorkout').disabled = !list.length;
}
function useWorkout(id) {
  chosenWorkout = id || null;
  const w = findWorkout(id);
  if (!w) return showExercises();
  const made = typical(w, effortTexts(s.profile), levelOf(s.profile.experience));
  $('sessionTitle').value = w.title;
  $('sessionDetails').value = made.details;
  $('sessionMinutes').value = made.minutes;
  showExercises();
}

export function openSession(id, date = today(), workout = null) {
  if (!s.requireLogin()) return;
  const x = s.sessions.find(v => v.id === id);
  $('sessionHeading').textContent = x ? showDate(x.date, {weekday: 'long', day: 'numeric', month: 'long'}) : 'Training toevoegen';
  $('sessionId').value = x?.id || '';
  $('sessionDate').value = x?.date || date;
  $('sessionKind').value = x?.kind || 'run';
  $('sessionMinutes').value = x?.minutes || '';
  $('sessionTitle').value = x?.title || '';
  $('sessionDetails').value = x?.details || '';
  $('sessionNotes').value = x?.notes || '';
  $('sessionDone').checked = !!x?.done;
  $('sessionActual').hidden = !x?.actual;
  if (x?.actual) $('sessionActual').textContent = `Uit Garmin: ${actualText(x.actual)}`;
  if (workout) $('sessionKind').value = findWorkout(workout).kind;
  chosenWorkout = workout || x?.workout || null;
  fillWorkouts($('sessionKind').value, chosenWorkout);
  if (workout) useWorkout(workout);
  $('deleteSession').hidden = !x;
  showExercises();
  $('sessionDialog').showModal();
  $('sessionDialog').scrollTop = 0;
}

// Firestore verwerkt de wijziging direct lokaal en stuurt hem door zodra er verbinding is.
// Daarom wachten we niet op de server en melden we alleen fouten.
const fail = error => toast('Opslaan mislukt. ' + explain(error), true);

export function initSessions() {
  document.addEventListener('change', e => {
    const id = e.target.dataset?.check;
    if (!id) return;
    setDoc(userItem(s, 'sessions', id), {done: e.target.checked}, {merge: true}).catch(fail);
    const x = s.sessions.find(v => v.id === id);
    if (e.target.checked && x && !x.rpe && x.date <= today()) askFeedback(id);
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-edit]');
    if (button) openSession(button.dataset.edit);
  });
  $('sessionKind').onchange = () => { chosenWorkout = null; fillWorkouts($('sessionKind').value); showExercises(); };
  $('sessionDetails').onchange = showExercises;
  document.addEventListener('toggle', e => {
    const id = e.target.dataset?.exercises;
    if (id) e.target.open ? opened.add(id) : opened.delete(id);
  }, true);
  $('sessionWorkout').onchange = () => useWorkout($('sessionWorkout').value);
  $('closeSession').onclick = () => $('sessionDialog').close();
  $('sessionForm').onsubmit = e => {
    e.preventDefault();
    if (!s.requireLogin()) return;
    const id = $('sessionId').value || crypto.randomUUID();
    const x = {
      id, date: $('sessionDate').value, kind: $('sessionKind').value,
      minutes: Number($('sessionMinutes').value) || null, workout: chosenWorkout,
      title: $('sessionTitle').value.trim(), details: $('sessionDetails').value.trim(),
      notes: $('sessionNotes').value.trim(), done: $('sessionDone').checked
    };
    setDoc(userItem(s, 'sessions', id), x, {merge: true}).catch(fail);
    $('sessionDialog').close();
    toast('Training opgeslagen');
  };
  $('deleteSession').onclick = () => {
    const id = $('sessionId').value;
    if (!id || !confirm('Training verwijderen?')) return;
    deleteDoc(userItem(s, 'sessions', id)).catch(fail);
    $('sessionDialog').close();
    toast('Training verwijderd');
  };
}
