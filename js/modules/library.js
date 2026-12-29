import {$, safe, today, showMinutes, SPORT_NAMES, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {setDoc, userDoc} from '../core/firebase.js';
import {WORKOUTS, typical, levelOf} from './workouts.js';
import {effortTexts} from './paces.js';
import {EXERCISES, drawExercise, exercisesFor, exerciseCards} from './exercises.js';
import {openSession} from './sessions.js';

const GROUPS = {'run-easy': 'Rustige duurlopen', 'run-long': 'Lange duurlopen', 'run-quality': 'Interval en tempo', 'bike-easy': 'Fietsen', 'bike-long': 'Lange ritten', swim: 'Zwemmen', strength: 'Kracht', plyo: 'Plyometrie', brick: 'Koppeltraining', recovery: 'Herstel'};

export function renderLibrary() {
  const kind = $('libraryKind').value, liked = s.profile.favorites || [], e = effortTexts(s.profile), level = levelOf(s.profile.experience);
  // Bewaar welke uitleg openstaat, want elke wijziging tekent de lijst opnieuw.
  const open = new Set([...document.querySelectorAll('#workoutList details[open]')].map(d => d.dataset.id));
  $('workoutList').innerHTML = Object.entries(GROUPS).map(([group, name]) => {
    const list = WORKOUTS.filter(w => w.group === group && (kind === 'all' || w.kind === kind));
    return list.length ? `<h3>${name}</h3><ul class="workouts">${list.map(w => {
      const made = typical(w, e, level);
      return `<li class="session ${w.kind}"><div class="workout">
        <label class="like"><input type="checkbox" data-like="${w.id}" ${liked.includes(w.id) ? 'checked' : ''} aria-label="${safe(w.title)} vind ik prettig"><span>Prettig</span></label>
        <b class="session-title">${safe(w.title)}</b><p>${safe(w.about)}${(w.level ?? 0) > level ? ' Voor lopers met meer ervaring; komt niet vanzelf in jouw schema.' : ''}</p>
        <details data-id="${w.id}" ${open.has(w.id) ? 'open' : ''}><summary>Voorbeeld, ${showMinutes(made.minutes)}</summary><p>${safe(made.details)}</p>${w.exercises ? exerciseCards(exercisesFor(w.exercises, made.details)) : ''}</details>
        <button type="button" class="quiet" data-plan="${w.id}">Inplannen</button></div></li>`;
    }).join('')}</ul>` : '';
  }).join('');
  const shown = EXERCISES.filter(x => kind === 'all' || x.kind === kind);
  $('exerciseHeading').hidden = $('exerciseList').hidden = !shown.length;
  $('exerciseHeading').nextElementSibling.hidden = !shown.some(x => x.kind === 'plyo');
  $('exerciseList').innerHTML = shown.map(x => `<article class="exercise"><div class="exercise-pic">${drawExercise(x)}</div><h3>${safe(x.title)}</h3><p class="muted">${SPORT_NAMES[x.kind]}, ${safe(x.dose)}</p><ol>${x.steps.map(t => `<li>${safe(t)}</li>`).join('')}</ol></article>`).join('');
}

export function initLibrary() {
  const kinds = [...new Set(WORKOUTS.map(w => w.kind))];
  $('libraryKind').innerHTML = '<option value="all">Alles</option>' + kinds.map(k => `<option value="${k}">${SPORT_NAMES[k]}</option>`).join('');
  $('libraryKind').onchange = renderLibrary;
  $('workoutList').addEventListener('change', e => {
    const id = e.target.dataset?.like;
    if (!id) return;
    if (!s.requireLogin()) { e.target.checked = false; return; }
    const favorites = (s.profile.favorites || []).filter(x => x !== id);
    if (e.target.checked) favorites.push(id);
    s.profile = {...s.profile, favorites};
    setDoc(userDoc(s), {favorites}, {merge: true}).catch(error => toast('Opslaan mislukt. ' + explain(error), true));
  });
  $('workoutList').addEventListener('click', e => {
    const id = e.target.closest('[data-plan]')?.dataset.plan;
    if (id) openSession(null, today(), id);
  });
}
