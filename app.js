import {$} from './core/utils.js';
import {state as s,refresh} from './core/state.js';
import {connect,onAuthStateChanged,onSnapshot,userDoc,userCollection,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence,browserSessionPersistence} from './core/firebase.js';
import {fillProfile,initProfile} from './modules/profile.js';
import {renderHome} from './modules/dashboard.js';
import {renderWeek,initPlanner} from './modules/planner.js';
import {renderGoals,initGoals} from './modules/goals.js';
function show(tab){for(const id of ['home','training','goals','profile'])$(id).hidden=id!==tab;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));refresh();window.scrollTo(0,0);}
s.show=show;s.renderHome=renderHome;s.renderGoals=renderGoals;s.renderWeek=renderWeek;
s.requireLogin=()=>{if(s.user)return true;$('loginDialog').showModal();return false;};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
initProfile();initPlanner();initGoals();
$('accountButton').onclick=()=>s.user?show('profile'):$('loginDialog').showModal();
$('closeLogin').onclick=()=>$('loginDialog').close();
try{const c=connect();if(c){s.auth=c.auth;s.db=c.db;onAuthStateChanged(s.auth,u=>{for(const off of s.unsub)off();s.unsub=[];s.user=u;s.profile={};s.goals=[];s.sessions=[];s.proposal=[];$('accountButton').textContent=u?'Mijn account':'Aanmelden';$('logout').hidden=!u;if(u){$('loginDialog').close();s.unsub.push(onSnapshot(userDoc(s),snap=>{s.profile=snap.data()||{};fillProfile();renderHome();},err=>$('profileStatus').textContent=err.message));s.unsub.push(onSnapshot(userCollection(s,'goals'),snap=>{s.goals=snap.docs.map(d=>d.data());renderGoals();renderHome();},err=>$('previewBox').textContent='Doelen ophalen mislukt: '+err.message));s.unsub.push(onSnapshot(userCollection(s,'sessions'),snap=>{s.sessions=snap.docs.map(d=>d.data());renderWeek();renderHome();},err=>$('trainingStatus').textContent='Trainingen ophalen mislukt: '+err.message));}else{fillProfile();refresh();}});}}catch(e){$('authStatus').textContent='Firebase-initialisatie mislukt: '+e.message;console.error(e);}
async function authenticate(register){if(!s.auth){$('authStatus').textContent='Firebase-configuratie ontbreekt.';return;}try{await setPersistence(s.auth,$('remember').checked?browserLocalPersistence:browserSessionPersistence);const email=$('email').value.trim(),pw=$('password').value;if(register)await createUserWithEmailAndPassword(s.auth,email,pw);else await signInWithEmailAndPassword(s.auth,email,pw);$('password').value='';$('loginDialog').close();}catch(e){$('authStatus').textContent='Aanmelden mislukt: '+e.message;}}
$('loginForm').onsubmit=e=>{e.preventDefault();authenticate(false);};$('register').onclick=()=>{if($('loginForm').reportValidity())authenticate(true);};$('logout').onclick=()=>s.auth&&signOut(s.auth);
refresh();
