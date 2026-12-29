import {$, safe, today, showDate, showMinutes, SPORT_NAMES, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {setDoc, deleteDoc, userItem} from '../core/firebase.js';

// Een training als regel; gebruikt op Home en in de weekplanner.
export const sessionRow = x => `<article class="session ${safe(x.kind)}${x.done ? ' done' : ''}">
  <label class="tick"><input type="checkbox" data-check="${safe(x.id)}" ${x.done ? 'checked' : ''} aria-label="${safe(x.title)} afgerond"></label>
  <button type="button" class="session-open" data-edit="${safe(x.id)}">
    <span class="session-kind">${safe(SPORT_NAMES[x.kind] || 'Training')}${x.minutes ? `, ${showMinutes(Number(x.minutes))}` : ''}</span>
    <span class="session-title">${safe(x.title)}</span>
    <span class="session-details">${safe(x.details)}</span>
    ${x.notes ? `<span class="session-details note">Notitie: ${safe(x.notes)}</span>` : ''}
  </button></article>`;

export function openSession(id, date = today()) {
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
  $('deleteSession').hidden = !x;
  $('sessionDialog').showModal();
}

// Firestore verwerkt de wijziging direct lokaal en stuurt hem door zodra er verbinding is.
// Daarom wachten we niet op de server en melden we alleen fouten.
const fail = error => toast('Opslaan mislukt. ' + explain(error), true);

export function initSessions() {
  document.addEventListener('change', e => {
    const id = e.target.dataset?.check;
    if (id) setDoc(userItem(s, 'sessions', id), {done: e.target.checked}, {merge: true}).catch(fail);
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-edit]');
    if (button) openSession(button.dataset.edit);
  });
  $('closeSession').onclick = () => $('sessionDialog').close();
  $('sessionForm').onsubmit = e => {
    e.preventDefault();
    if (!s.requireLogin()) return;
    const id = $('sessionId').value || crypto.randomUUID();
    const x = {
      id, date: $('sessionDate').value, kind: $('sessionKind').value,
      minutes: Number($('sessionMinutes').value) || null,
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
