import {$, safe, today, shift, showDate, showMinutes, RACE_NAMES, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {setDoc, deleteDoc, userItem, userDoc} from '../core/firebase.js';
import {collectProfile} from './profile.js';
import {generatePlan} from './generator.js';
import {savePlan, loadBackups, restoreBackup} from './storage.js';

let preview = null, backups = [];

export function clearPreview() {
  preview = null;
  $('acceptBox').hidden = true;
  $('previewBox').innerHTML = '';
}

export function resetGoals() {
  clearPreview();
  closeForm();
  backups = [];
  $('backupList').innerHTML = '';
}

const fail = error => toast('Opslaan mislukt. ' + explain(error), true);

export function renderGoals() {
  renderBreaks();
  const now = today();
  const item = g => `<li class="goal${g.date < now ? ' past' : ''}">
    <span class="priority" title="Prioriteit ${safe(g.priority)}">${safe(g.priority)}</span>
    <div><b>${safe(g.name)}</b><p>${safe(RACE_NAMES[g.type] || g.type)}, ${showDate(g.date, {day: 'numeric', month: 'long', year: 'numeric'})}${g.target ? `, richttijd ${safe(g.target)}` : ''}</p></div>
    <button type="button" class="quiet" data-edit-goal="${safe(g.id)}">Wijzigen</button></li>`;
  const sorted = s.goals.slice().sort((a, b) => a.date.localeCompare(b.date));
  const future = sorted.filter(g => g.date >= now), past = sorted.filter(g => g.date < now).reverse();
  $('goalList').innerHTML = (future.length ? `<ul class="goals">${future.map(item).join('')}</ul>` : '<p class="rest">Nog geen wedstrijd gepland.</p>')
    + (past.length ? `<details><summary>Eerdere wedstrijden (${past.length})</summary><ul class="goals">${past.map(item).join('')}</ul></details>` : '');
}

const BREAKS = {vakantie: 'Vakantie', ziekte: 'Ziekte', blessure: 'Blessure'};
function renderBreaks() {
  const list = (s.profile.breaks || []).map((b, i) => ({...b, i})).filter(b => b.to >= shift(today(), -30)).sort((a, b) => a.from.localeCompare(b.from));
  $('breakList').innerHTML = list.length ? `<ul class="plain">${list.map(b => `<li class="backup"><div><b>${safe(BREAKS[b.type] || 'Pauze')}</b><p>${showDate(b.from)} t/m ${showDate(b.to)}</p></div><button type="button" class="quiet" data-break="${b.i}">Verwijderen</button></li>`).join('')}</ul>` : '';
}
const saveBreaks = breaks => { setDoc(userDoc(s), {breaks}, {merge: true}).catch(fail); clearPreview(); };

function openForm(goal) {
  $('goalForm').reset();
  $('goalId').value = goal?.id || '';
  if (goal) for (const [id, key] of [['goalName', 'name'], ['goalDate', 'date'], ['goalType', 'type'], ['goalPriority', 'priority'], ['goalTarget', 'target']]) $(id).value = goal[key] ?? '';
  $('goalHeading').textContent = goal ? 'Wedstrijd wijzigen' : 'Wedstrijd toevoegen';
  $('deleteGoal').hidden = !goal;
  $('goalForm').hidden = false;
  $('newGoal').hidden = true;
  $('goalName').focus();
}
function closeForm() {
  $('goalForm').hidden = true;
  $('newGoal').hidden = false;
}

function makePreview() {
  if (!s.requireLogin()) return;
  try {
    preview = generatePlan({profile: {...s.profile, ...collectProfile()}, goals: s.goals, completed: s.sessions});
    const training = preview.sessions.filter(x => x.kind !== 'race'), variants = new Set(training.map(x => x.workout)).size;
    const perWeek = Math.round(training.reduce((n, x) => n + x.minutes, 0) / preview.weeks);
    const longRuns = preview.sessions.filter(x => /^long-/.test(x.workout)).map(x => Number(x.title.match(/(\d+) km/)?.[1]));
    $('previewBox').innerHTML = `<h3>Voorstel tot ${safe(preview.primary.name)}</h3>
      <p>${training.length} trainingen in ${preview.weeks} weken, gemiddeld ${showMinutes(perWeek)} per week, met ${variants} verschillende trainingen.</p>
      ${longRuns.length ? `<p>Lange duurloop: van ${longRuns[0]} km naar ${preview.longest} km.</p>` : ''}
      ${preview.notes.length ? `<div class="notice"><b>Let op</b><ul>${preview.notes.map(n => `<li>${safe(n)}</li>`).join('')}</ul></div>` : ''}
      <h4>Eerste trainingen</h4>
      <ul class="plain">${preview.sessions.slice(0, 10).map(x => `<li><span>${showDate(x.date)}</span> ${safe(x.title)}${x.minutes ? `, ${showMinutes(x.minutes)}` : ''}</li>`).join('')}</ul>`;
    $('acceptBox').hidden = false;
  } catch (error) {
    clearPreview();
    $('previewBox').innerHTML = `<p class="problem">${safe(explain(error))}</p>`;
  }
}

async function acceptPlan() {
  if (!s.user || !preview) return;
  const mode = document.querySelector('[name=planMode]:checked').value;
  const old = s.sessions.filter(x => x.date >= today() && !x.done).length;
  if (mode === 'replace' && old && !confirm(`${old} niet-afgeronde trainingen vanaf vandaag vervangen? Er wordt eerst een back-up gemaakt.`)) return;
  const button = $('acceptPlan');
  button.disabled = true;
  try {
    const {added} = await savePlan(s, preview, mode);
    clearPreview();
    toast(`Schema opgeslagen met ${added} trainingen`);
    s.show('training');
  } catch (error) {
    toast('Schema niet volledig opgeslagen. ' + explain(error), true);
  } finally {
    button.disabled = false;
  }
}

async function showBackups() {
  if (!s.requireLogin()) return;
  $('backupList').innerHTML = '<p class="rest">Back-ups laden…</p>';
  try {
    backups = await loadBackups(s);
    $('backupList').innerHTML = backups.length ? `<ul class="plain">${backups.slice(0, 10).map((b, i) => `<li class="backup">
      <div><b>${b.createdAt ? new Date(b.createdAt).toLocaleString('nl-NL', {dateStyle: 'medium', timeStyle: 'short'}) : 'Datum onbekend'}</b>
      <p>${b.sessions.length} trainingen, t/m ${showDate(b.sessions.at(-1).date)}</p></div>
      <button type="button" class="quiet" data-restore="${i}">Terugzetten</button></li>`).join('')}</ul>` : '<p class="rest">Er zijn nog geen back-ups. Die ontstaan als je een schema vervangt.</p>';
  } catch (error) {
    $('backupList').innerHTML = `<p class="problem">Back-ups laden mislukt. ${safe(explain(error))}</p>`;
  }
}

export function initGoals() {
  $('newGoal').onclick = () => { if (s.requireLogin()) openForm(null); };
  $('cancelGoal').onclick = closeForm;
  $('goalList').addEventListener('click', e => {
    const id = e.target.closest('[data-edit-goal]')?.dataset.editGoal;
    if (id) openForm(s.goals.find(g => g.id === id));
  });
  $('goalForm').onsubmit = e => {
    e.preventDefault();
    if (!s.requireLogin()) return;
    const g = {id: $('goalId').value || crypto.randomUUID(), name: $('goalName').value.trim(), date: $('goalDate').value, type: $('goalType').value, priority: $('goalPriority').value, target: $('goalTarget').value.trim()};
    // Een A-wedstrijd die al geweest is mag een nieuwe niet blokkeren.
    const other = s.goals.find(x => x.id !== g.id && x.priority === 'A' && x.date >= today());
    if (g.priority === 'A' && g.date >= today() && other) {
      toast(`${other.name} is al je A-wedstrijd. Geef die eerst een andere prioriteit.`, true);
      return;
    }
    setDoc(userItem(s, 'goals', g.id), g).catch(fail);
    closeForm();
    clearPreview();
    toast('Wedstrijd opgeslagen');
  };
  $('deleteGoal').onclick = () => {
    if (!confirm('Wedstrijd verwijderen? Je trainingen blijven staan.')) return;
    deleteDoc(userItem(s, 'goals', $('goalId').value)).catch(fail);
    closeForm();
    clearPreview();
    toast('Wedstrijd verwijderd');
  };
  $('breakForm').onsubmit = e => {
    e.preventDefault();
    if (!s.requireLogin()) return;
    const b = {type: $('breakType').value, from: $('breakFrom').value, to: $('breakTo').value};
    if (b.to < b.from) { toast('De einddatum ligt voor de begindatum.', true); return; }
    saveBreaks([...(s.profile.breaks || []), b]);
    $('breakForm').reset();
    toast('Pauze opgeslagen. Maak een nieuw voorstel om je schema aan te passen.');
  };
  $('breakList').addEventListener('click', e => {
    const i = e.target.closest('[data-break]')?.dataset.break;
    if (i !== undefined) saveBreaks(s.profile.breaks.filter((_, n) => n !== Number(i)));
  });
  $('previewPlan').onclick = makePreview;
  $('acceptPlan').onclick = acceptPlan;
  $('showBackups').onclick = showBackups;
  $('backupList').addEventListener('click', async e => {
    const button = e.target.closest('[data-restore]');
    if (!button || !confirm('Deze back-up terugzetten? Je huidige niet-afgeronde trainingen worden eerst zelf opgeslagen als back-up.')) return;
    button.disabled = true;
    try {
      const {added} = await restoreBackup(s, backups[button.dataset.restore]);
      $('backupList').innerHTML = '';
      toast(`${added} trainingen teruggezet`);
      s.show('training');
    } catch (error) {
      button.disabled = false;
      toast('Terugzetten mislukt. ' + explain(error), true);
    }
  });
}
