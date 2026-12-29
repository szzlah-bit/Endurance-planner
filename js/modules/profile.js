import {$, DAY_NAMES, SPORTS, SPORT_NAMES, defaultAvailability, today, toast, explain} from '../core/utils.js';
import {state as s} from '../core/state.js';
import * as fb from '../core/firebase.js';
import {clearPreview} from './goals.js';
import {exportAll, deleteAll} from './storage.js';
import {download} from './calendar.js';
import {parseTime} from './paces.js';

const FIELDS = {fullName: 'name', experience: 'experience', runKm: 'runKm', runHr: 'runHr', bikeHr: 'bikeHr', ftp: 'ftp', recentKm: 'recentKm', recentTime: 'recentTime'};
const DEFAULTS = {experience: 'intermediate', runKm: 20};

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
  const optional = id => Number($(id).value) || null;
  return {
    name: $('fullName').value.trim(), experience: $('experience').value,
    runKm: Number($('runKm').value), runHr: optional('runHr'), bikeHr: optional('bikeHr'), ftp: optional('ftp'),
    recentKm: optional('recentKm'), recentTime: $('recentTime').value.trim(), availability
  };
}

export function renderAccount() {
  $('accountActions').hidden = !s.user;
  $('accountEmail').textContent = s.user ? `Ingelogd als ${s.user.email}` : 'Je bent niet ingelogd.';
  $('verifyBox').hidden = !s.user || s.user.emailVerified;
}

export function initProfile() {
  $('profileForm').onsubmit = e => {
    e.preventDefault();
    if (!s.requireLogin()) return;
    const p = collectProfile();
    if (p.recentKm && !parseTime(p.recentTime)) { toast('Vul de tijd van je wedstrijd in, bijvoorbeeld 45:00.', true); $('recentTime').focus(); return; }
    fb.setDoc(fb.userDoc(s), p, {merge: true}).catch(error => toast('Opslaan mislukt. ' + explain(error), true));
    clearPreview();
    toast('Profiel opgeslagen');
  };
  $('resendVerify').onclick = async () => {
    try { await fb.sendEmailVerification(s.user); toast('Bevestigingsmail verstuurd. Kijk ook bij ongewenste mail.'); }
    catch (error) { toast(explain(error), true); }
  };
  $('exportData').onclick = async () => {
    try { download(`endurance-coach-${today()}.json`, JSON.stringify(await exportAll(s), null, 2), 'application/json'); }
    catch (error) { toast('Downloaden mislukt. ' + explain(error), true); }
  };
  $('openDelete').onclick = () => { $('deleteStatus').textContent = ''; $('deletePassword').value = ''; $('deleteDialog').showModal(); };
  $('closeDelete').onclick = () => $('deleteDialog').close();
  $('deleteForm').onsubmit = async e => {
    e.preventDefault();
    const button = $('confirmDelete');
    button.disabled = true;
    $('deleteStatus').textContent = 'Bezig met verwijderen…';
    try {
      // Eerst het wachtwoord controleren, zodat er niets verdwijnt als dat niet klopt.
      await fb.reauthenticateWithCredential(s.user, fb.EmailAuthProvider.credential(s.user.email, $('deletePassword').value));
      const user = s.user;
      await deleteAll(s);
      await fb.deleteUser(user);
      $('deleteDialog').close();
      toast('Je account en gegevens zijn verwijderd');
    } catch (error) {
      $('deleteStatus').textContent = explain(error);
    } finally {
      $('deletePassword').value = '';
      button.disabled = false;
    }
  };
}
