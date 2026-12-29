import {$, today, shift, toast, explain} from './core/utils.js';
import {state as s} from './core/state.js';
import * as fb from './core/firebase.js';
import {renderHome, initDashboard} from './modules/dashboard.js';
import {renderWeek, initPlanner} from './modules/planner.js';
import {initSessions, openSession} from './modules/sessions.js';
import {renderGoals, initGoals, resetGoals} from './modules/goals.js';
import {fillProfile, renderAccount, initProfile} from './modules/profile.js';
import {renderLibrary, initLibrary} from './modules/library.js';
import {renderGarmin, initGarmin, resetGarmin} from './modules/garmin.js';
import {initCoach} from './modules/coach.js';
import {initCalendar} from './modules/calendar.js';

const TABS = {home: renderHome, training: renderWeek, library: renderLibrary, goals: renderGoals, profile: renderAccount, garmin: renderGarmin};
const PARENT = {garmin: 'training'};
const currentTab = () => location.hash.slice(1) in TABS ? location.hash.slice(1) : 'home';

function render() {
  const tab = currentTab();
  for (const id of Object.keys(TABS)) $(id).hidden = id !== tab;
  document.querySelectorAll('[data-tab]').forEach(a =>
    a.dataset.tab === (PARENT[tab] || tab) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  TABS[tab]();
}
// Tabbladen staan in de URL, zodat de terugknop van telefoon en browser werkt.
s.show = tab => { if (currentTab() === tab) render(); else location.hash = tab; };
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); requestAnimationFrame(() => window.scrollTo(0, 0)); });
// Een app die dagen openstaat moet weten dat het een nieuwe dag is.
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

let registering = false;
function setMode(register) {
  registering = register;
  $('loginHeading').textContent = $('loginSubmit').textContent = register ? 'Account maken' : 'Inloggen';
  $('switchMode').textContent = register ? 'Heb je al een account? Inloggen' : 'Nieuw hier? Account maken';
  $('consentRow').hidden = !register;
  $('consent').required = register;
  $('forgot').hidden = register;
  $('password').autocomplete = register ? 'new-password' : 'current-password';
  $('authStatus').textContent = '';
}
s.requireLogin = () => {
  if (s.user) return true;
  setMode(false);
  $('loginDialog').showModal();
  return false;
};

initDashboard(); initPlanner(); initSessions(); initGoals(); initProfile(); initLibrary(); initGarmin(); initCalendar(); initCoach();
$('addSession').onclick = () => openSession(null);
$('accountButton').onclick = () => s.requireLogin();
$('closeLogin').onclick = () => $('loginDialog').close();
$('switchMode').onclick = () => setMode(!registering);
$('logout').onclick = async () => { await fb.leave(s); location.hash = 'home'; location.reload(); };

const failed = error => toast('Gegevens laden mislukt. ' + explain(error), true);
let stopSessions = null;
/** Laadt trainingen vanaf een datum. Oudere weken komen er pas bij als je ze opent. */
s.loadSince = date => {
  if (!s.user || (s.since && date >= s.since)) return Promise.resolve();
  s.since = shift(date, -28);
  stopSessions?.();
  return new Promise(done => {
    stopSessions = fb.onSnapshot(fb.query(fb.userCollection(s, 'sessions'), fb.where('date', '>=', s.since)), snap => {
      s.sessions = snap.docs.map(d => ({...d.data(), id: d.id}));
      s.loaded = true;
      render();
      done();
    }, error => { failed(error); done(); });
  });
};

function onUser(user) {
  s.unsub.forEach(stop => stop());
  stopSessions?.();
  stopSessions = null;
  Object.assign(s, {unsub: [], user, profile: {}, goals: [], sessions: [], since: null, loaded: false});
  $('accountButton').hidden = !!user;
  resetGoals();
  resetGarmin();
  fillProfile();
  if (user) {
    $('loginDialog').close();
    s.unsub = [
      fb.onSnapshot(fb.userDoc(s), snap => {
        const own = p => JSON.stringify({...p, favorites: 0, breaks: 0, garminUrl: 0, review: 0, lastAdjustment: 0}), before = own(s.profile);
        s.profile = snap.data() || {};
        // Alleen opnieuw vullen als het profiel zelf wijzigde, zodat getypte tekst blijft staan.
        if (own(s.profile) !== before) fillProfile();
        if (currentTab() !== 'library' || !document.activeElement?.dataset?.like) render();
      }, failed),
      fb.onSnapshot(fb.userCollection(s, 'goals'), snap => { s.goals = snap.docs.map(d => d.data()); render(); }, failed)
    ];
    s.loadSince(shift(today(), -84));
  }
  render();
}

$('loginForm').onsubmit = async e => {
  e.preventDefault();
  const status = $('authStatus'), register = registering;
  if (!s.auth) { status.textContent = 'De database is niet ingesteld. Vul firebase-config.js in.'; return; }
  status.textContent = 'Even geduld…';
  try {
    await fb.setPersistence(s.auth, $('remember').checked ? fb.browserLocalPersistence : fb.browserSessionPersistence);
    const sign = register ? fb.createUserWithEmailAndPassword : fb.signInWithEmailAndPassword;
    const {user} = await sign(s.auth, $('email').value.trim(), $('password').value);
    $('password').value = '';
    status.textContent = '';
    if (register) {
      fb.setDoc(fb.userDoc({...s, user}), {consentAt: new Date().toISOString()}, {merge: true}).catch(failed);
      fb.sendEmailVerification(user).catch(() => {});
      toast('Account gemaakt. Je krijgt een mail om je adres te bevestigen.');
    }
  } catch (error) { status.textContent = explain(error); }
};
$('forgot').onclick = async () => {
  if (!s.auth || !$('email').reportValidity()) return;
  try {
    await fb.sendPasswordResetEmail(s.auth, $('email').value.trim());
    $('authStatus').textContent = 'Als dit adres bekend is, krijg je een mail om een nieuw wachtwoord te kiezen.';
  } catch (error) { $('authStatus').textContent = explain(error); }
};

fillProfile();
render();
try {
  const connection = fb.connect();
  if (connection) {
    Object.assign(s, connection);
    fb.onAuthStateChanged(s.auth, onUser);
  }
} catch (error) {
  toast('Verbinden met de database mislukt. ' + explain(error), true);
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
