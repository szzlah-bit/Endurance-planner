import {$, toast, explain} from './core/utils.js';
import {state as s} from './core/state.js';
import * as fb from './core/firebase.js';
import {renderHome, initDashboard} from './modules/dashboard.js';
import {renderWeek, initPlanner} from './modules/planner.js';
import {initSessions, openSession} from './modules/sessions.js';
import {renderGoals, initGoals, resetGoals} from './modules/goals.js';
import {fillProfile, initProfile} from './modules/profile.js';

const TABS = {home: renderHome, training: renderWeek, goals: renderGoals, profile: () => {}};
const currentTab = () => location.hash.slice(1) in TABS ? location.hash.slice(1) : 'home';

function render() {
  const tab = currentTab();
  for (const id of Object.keys(TABS)) $(id).hidden = id !== tab;
  document.querySelectorAll('[data-tab]').forEach(a =>
    a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  TABS[tab]();
}
// Tabbladen staan in de URL, zodat de terugknop van telefoon en browser werkt.
s.show = tab => { if (currentTab() === tab) render(); else location.hash = tab; };
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
// Een app die dagen openstaat moet weten dat het een nieuwe dag is.
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

s.requireLogin = () => {
  if (s.user) return true;
  $('authStatus').textContent = '';
  $('loginDialog').showModal();
  return false;
};

initDashboard(); initPlanner(); initSessions(); initGoals(); initProfile();
$('addSession').onclick = () => openSession(null);
$('accountButton').onclick = () => { if (s.requireLogin()) s.show('profile'); };
$('closeLogin').onclick = () => $('loginDialog').close();
$('logout').onclick = () => fb.signOut(s.auth);

function onUser(user) {
  s.unsub.forEach(stop => stop());
  Object.assign(s, {unsub: [], user, profile: {}, goals: [], sessions: []});
  $('accountButton').textContent = user ? 'Profiel' : 'Inloggen';
  $('accountButton').hidden = !!user;
  $('logout').hidden = !user;
  $('accountEmail').textContent = user ? `Ingelogd als ${user.email}` : '';
  resetGoals();
  fillProfile();
  if (user) {
    $('loginDialog').close();
    const failed = error => toast('Gegevens laden mislukt. ' + explain(error), true);
    s.unsub = [
      fb.onSnapshot(fb.userDoc(s), snap => { s.profile = snap.data() || {}; fillProfile(); render(); }, failed),
      fb.onSnapshot(fb.userCollection(s, 'goals'), snap => { s.goals = snap.docs.map(d => d.data()); render(); }, failed),
      fb.onSnapshot(fb.userCollection(s, 'sessions'), snap => { s.sessions = snap.docs.map(d => ({...d.data(), id: d.id})); render(); }, failed)
    ];
  }
  render();
}

async function authenticate(register) {
  const status = $('authStatus');
  if (!s.auth) { status.textContent = 'De database is niet ingesteld. Vul firebase-config.js in.'; return; }
  status.textContent = 'Even geduld…';
  try {
    await fb.setPersistence(s.auth, $('remember').checked ? fb.browserLocalPersistence : fb.browserSessionPersistence);
    const sign = register ? fb.createUserWithEmailAndPassword : fb.signInWithEmailAndPassword;
    await sign(s.auth, $('email').value.trim(), $('password').value);
    $('password').value = '';
    status.textContent = '';
    if (register) s.show('profile');
  } catch (error) {
    status.textContent = explain(error);
  }
}
$('loginForm').onsubmit = e => { e.preventDefault(); authenticate(false); };
$('register').onclick = () => { if ($('loginForm').reportValidity()) authenticate(true); };
$('forgot').onclick = async () => {
  if (!s.auth || !$('email').reportValidity()) return;
  try {
    await fb.sendPasswordResetEmail(s.auth, $('email').value.trim());
    $('authStatus').textContent = 'Als dit adres bekend is, krijg je een mail om een nieuw wachtwoord te kiezen.';
  } catch (error) {
    $('authStatus').textContent = explain(error);
  }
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
