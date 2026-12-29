import {$, DAY_NAMES, SPORTS, SPORT_NAMES, defaultAvailability, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import {setDoc, userDoc} from '../core/firebase.js';
import {clearPreview} from './goals.js';

const FIELDS = {fullName: 'name', experience: 'experience', runKm: 'runKm', runHr: 'runHr', bikeHr: 'bikeHr', ftp: 'ftp'};
const DEFAULTS = {experience: 'intermediate', runKm: 20, runHr: 180, bikeHr: 175};

export function fillProfile() {
  for (const [id, key] of Object.entries(FIELDS)) $(id).value = s.profile[key] ?? DEFAULTS[key] ?? '';
  const availability = s.profile.availability || defaultAvailability();
  $('availability').innerHTML = availability.map((d, i) => `<fieldset class="avail"><legend>${DAY_NAMES[i]}</legend>
    <label class="mins"><input type="number" inputmode="numeric" min="0" max="600" step="5" data-min="${i}" value="${Number(d.minutes) || 0}" aria-label="Minuten op ${DAY_NAMES[i].toLowerCase()}"> min</label>
    <div class="chips">${SPORTS.map(t => `<label class="chip"><input type="checkbox" data-sport="${i}:${t}" ${d.sports.includes(t) ? 'checked' : ''}><span>${SPORT_NAMES[t]}</span></label>`).join('')}</div></fieldset>`).join('');
}

export function collectProfile() {
  const availability = DAY_NAMES.map((_, i) => ({
    minutes: Number(document.querySelector(`[data-min="${i}"]`).value) || 0,
    sports: [...document.querySelectorAll(`[data-sport^="${i}:"]:checked`)].map(x => x.dataset.sport.split(':')[1])
  }));
  return {
    name: $('fullName').value.trim(), experience: $('experience').value,
    runKm: Number($('runKm').value), runHr: Number($('runHr').value), bikeHr: Number($('bikeHr').value),
    ftp: Number($('ftp').value) || null, availability
  };
}

export function initProfile() {
  $('profileForm').onsubmit = e => {
    e.preventDefault();
    if (!s.requireLogin()) return;
    setDoc(userDoc(s), collectProfile(), {merge: true}).catch(error => toast('Opslaan mislukt. ' + explain(error), true));
    clearPreview();
    toast('Profiel opgeslagen');
  };
  document.querySelector('.exercise-gallery').addEventListener('click', e => {
    const image = e.target.closest('button')?.querySelector('img');
    if (!image) return;
    $('imageFull').src = image.src;
    $('imageFull').alt = image.alt;
    $('imageDialog').showModal();
  });
  $('closeImage').onclick = () => $('imageDialog').close();
}
