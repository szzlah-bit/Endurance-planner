import {firebaseConfig} from './firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence,browserSessionPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,setDoc,deleteDoc,writeBatch} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const $=id=>document.getElementById(id),safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toISOString().slice(0,10),parse=d=>new Date(d+'T12:00:00Z'),fmt=d=>d.toISOString().slice(0,10),shift=(d,n)=>{const x=parse(d);x.setUTCDate(x.getUTCDate()+n);return fmt(x);},monday=d=>shift(d,-((parse(d).getUTCDay()+6)%7));
const weekNumber=d=>{const x=parse(d);x.setUTCDate(x.getUTCDate()+3-((x.getUTCDay()+6)%7));const y=x.getUTCFullYear(),f=new Date(Date.UTC(y,0,4,12));f.setUTCDate(f.getUTCDate()+3-((f.getUTCDay()+6)%7));return `${y}-W${String(1+Math.round((x-f)/604800000)).padStart(2,'0')}`;};
const DAYS=['Ma','Di','Wo','Do','Vr','Za','Zo'],SPORTS=['run','bike','swim','strength','brick','recovery'];
let auth,db,user=null,profile={},goals=[],sessions=[],week=monday(today()),proposal=[],listeners=[];
const baseAvailability=()=>DAYS.map((_,i)=>({minutes:i===5||i===6?120:60,sports:i===0?['strength']:i===1||i===3||i===5?['run']:i===2?['swim','bike']:i===4?['swim','bike']:['bike']}));
function show(tab){for(const id of ['home','training','goals','profile'])$(id).hidden=id!==tab;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='home')renderHome();if(tab==='training')renderWeek();if(tab==='goals')renderGoals();window.scrollTo(0,0);}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
function requireLogin(){if(user)return true;$('loginDialog').showModal();return false;}
function renderAvailability(){const a=profile.availability||baseAvailability();$('availability').innerHTML=a.map((d,i)=>`<div><label>${DAYS[i]} · max. minuten</label><input type="number" min="0" max="600" data-min="${i}" value="${d.minutes}"><label>Sporten</label><div class="row">${SPORTS.map(s=>`<label class="daypick small"><input type="checkbox" data-sport="${i}:${s}" ${d.sports.includes(s)?'checked':''}> ${s}</label>`).join('')}</div></div>`).join('');}
function fillProfile(){for(const [id,key] of [['fullName','name'],['experience','experience'],['runKm','runKm'],['runHr','runHr'],['bikeHr','bikeHr'],['ftp','ftp']])$(id).value=profile[key]??({experience:'intermediate',runKm:20,runHr:180,bikeHr:175}[key]??'');renderAvailability();}
function collectProfile(){const a=DAYS.map((_,i)=>({minutes:Number(document.querySelector(`[data-min="${i}"]`).value),sports:[...document.querySelectorAll(`[data-sport^="${i}:"]:checked`)].map(x=>x.dataset.sport.split(':')[1])}));return {name:$('fullName').value.trim(),experience:$('experience').value,runKm:Number($('runKm').value),runHr:Number($('runHr').value),bikeHr:Number($('bikeHr').value),ftp:Number($('ftp').value)||null,availability:a};}
function userDoc(){return doc(db,'athletes',user.uid);}
function userColl(c){return collection(db,'athletes',user.uid,c);}
async function saveProfile(){await setDoc(userDoc(),collectProfile(),{merge:true});}
$('profileForm').onsubmit=async e=>{e.preventDefault();if(!requireLogin())return;try{await saveProfile();$('profileStatus').textContent='Profiel opgeslagen en gesynchroniseerd.';}catch(err){alert('Opslaan mislukt: '+err.message);}};
function renderGoals(){$('goalList').innerHTML=goals.length?goals.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(g=>`<div class="goal"><b>${safe(g.name)}</b> <span class="badge">${safe(g.priority)} · ${safe(g.type)}</span><p>${safe(g.date)} · doel ${safe(g.target||'geen streeftijd')}</p><button data-delete-goal="${safe(g.id)}">Verwijderen</button></div>`).join(''):'<p class="status">Nog geen wedstrijden toegevoegd.</p>';$('goalList').querySelectorAll('[data-delete-goal]').forEach(b=>b.onclick=async()=>{if(confirm('Wedstrijd verwijderen?'))await deleteDoc(doc(userColl('goals'),b.dataset.deleteGoal));});}
$('goalForm').onsubmit=async e=>{e.preventDefault();if(!requireLogin())return;const g={id:crypto.randomUUID(),name:$('goalName').value.trim(),date:$('goalDate').value,type:$('goalType').value,priority:$('goalPriority').value,target:$('goalTarget').value.trim()};if(g.priority==='A'&&goals.some(x=>x.priority==='A')){alert('Er is al een A-doel. Verwijder of wijzig dit eerst.');return;}try{await setDoc(doc(userColl('goals'),g.id),g);$('goalForm').reset();proposal=[];$('acceptPlan').disabled=true;}catch(err){alert(err.message);}};
function renderHome(){const upcoming=goals.filter(g=>g.date>=today()).sort((a,b)=>a.date.localeCompare(b.date))[0],start=monday(today()),end=shift(start,6),weekSessions=sessions.filter(x=>x.date>=start&&x.date<=end);$('welcome').textContent=user?`Welkom ${profile.name||user.email}.`:'Welkom! Maak een account aan om je persoonlijke schema te bewaren.';$('homeStats').innerHTML=`<div class="panel"><b>Volgende wedstrijd</b><p>${safe(upcoming?.name||'Nog geen wedstrijd')}</p><span class="status">${safe(upcoming?.date||'')}</span></div><div class="panel"><b>Deze week</b><p>${weekSessions.length} trainingen</p></div><div class="panel"><b>Afgerond</b><p>${weekSessions.filter(x=>x.done).length} / ${weekSessions.length}</p></div>`;$('homeTip').textContent=sessions.length?'Bekijk je trainingen onder Training. Wijzigingen worden automatisch opgeslagen.':'Vul je profiel in, voeg een wedstrijd toe en maak een trainingsvoorstel.';}
function renderWeek(){$('weekLabel').textContent=`${weekNumber(week)} · ${new Date(week+'T12:00:00Z').toLocaleDateString('nl-NL',{day:'numeric',month:'short',timeZone:'UTC'})} t/m ${new Date(shift(week,6)+'T12:00:00Z').toLocaleDateString('nl-NL',{day:'numeric',month:'short',timeZone:'UTC'})}`;$('trainingStatus').textContent=user?'Tik op Bewerken of vink een training af.':'Log in om trainingen op te slaan.';$('weekGrid').innerHTML=DAYS.map((name,i)=>{const d=shift(week,i),list=sessions.filter(x=>x.date===d);return `<div class="day"><div class="dayhead">${name} ${d.slice(8,10)}</div>${list.map(x=>`<article class="session ${safe(x.kind)} ${x.done?'done':''}"><label class="check"><input type="checkbox" data-check="${safe(x.id)}" ${x.done?'checked':''} ${!user?'disabled':''}> Klaar</label><h4>${safe(x.title)}</h4><p>${safe(x.details)}</p>${x.notes?`<p>Notitie: ${safe(x.notes)}</p>`:''}<button data-edit="${safe(x.id)}">Bewerken</button></article>`).join('')||'<span class="status">Vrij</span>'}</div>`;}).join('');$('weekGrid').querySelectorAll('[data-check]').forEach(el=>el.onchange=async()=>{const s=sessions.find(x=>x.id===el.dataset.check);try{await setDoc(doc(userColl('sessions'),s.id),{...s,done:el.checked});}catch(e){alert(e.message);renderWeek();}});$('weekGrid').querySelectorAll('[data-edit]').forEach(el=>el.onclick=()=>editSession(el.dataset.edit));}
$('prevWeek').onclick=()=>{week=shift(week,-7);renderWeek();};$('nextWeek').onclick=()=>{week=shift(week,7);renderWeek();};$('currentWeek').onclick=()=>{week=monday(today());renderWeek();};
function editSession(id){if(!requireLogin())return;const x=sessions.find(s=>s.id===id);$('sessionId').value=x?.id||'';$('sessionDate').value=x?.date||today();$('sessionKind').value=x?.kind||'run';$('sessionTitle').value=x?.title||'';$('sessionDetails').value=x?.details||'';$('sessionNotes').value=x?.notes||'';$('sessionDone').checked=!!x?.done;$('deleteSession').disabled=!x;$('sessionDialog').showModal();}
$('addSession').onclick=()=>editSession(null);$('closeSession').onclick=()=>$('sessionDialog').close();
$('sessionForm').onsubmit=async e=>{e.preventDefault();if(!requireLogin())return;const s={id:$('sessionId').value||crypto.randomUUID(),date:$('sessionDate').value,kind:$('sessionKind').value,title:$('sessionTitle').value.trim(),details:$('sessionDetails').value.trim(),notes:$('sessionNotes').value.trim(),done:$('sessionDone').checked};try{await setDoc(doc(userColl('sessions'),s.id),s);$('sessionDialog').close();}catch(err){alert(err.message);}};
$('deleteSession').onclick=async()=>{const id=$('sessionId').value;if(!id||!confirm('Training verwijderen?'))return;try{await deleteDoc(doc(userColl('sessions'),id));$('sessionDialog').close();}catch(err){alert(err.message);}};
// Rule-based starter plans. No AI, no clinical personalization; conservative volume and recovery weeks.
function generate(){
 if(!user){requireLogin();return;}
 const p=collectProfile();
 const future=goals.filter(g=>g.date>=today()).sort((a,b)=>a.date.localeCompare(b.date));
 const primary=future.find(g=>g.priority==='A')||future.find(g=>g.priority==='B');
 if(!primary){$('previewBox').textContent='Voeg eerst een toekomstig A- of B-doel toe.';return;}
 const daysUntil=Math.round((parse(primary.date)-parse(today()))/86400000);
 if(daysUntil<28){$('previewBox').textContent='Het hoofddoel ligt minder dan vier weken weg. Voeg een later doel toe of plan de laatste weken handmatig.';return;}
 const first=monday(today()), last=monday(primary.date);
 const weeks=Math.floor((parse(last)-parse(first))/604800000)+1;
 const milestones=future.filter(g=>g.date<=primary.date&&g.id!==primary.id);
 const availability=p.availability||baseAvailability();
 const runHr=Number(p.runHr)||180,bikeHr=Number(p.bikeHr)||175,ftp=Number(p.ftp)||0;
 const runZ2=`Z2 ${Math.round(runHr*.65)}-${Math.round(runHr*.75)} bpm`;
 const bikeZ2=`Z2 ${Math.round(bikeHr*.65)}-${Math.round(bikeHr*.75)} bpm`;
 const baseKm=Math.max(10,Math.min(65,Number(p.runKm)||20));
 const targetIsTri=primary.type==='70.3';
 const planned=[], warnings=[];
 const occupied=new Set();
 const milestoneByDate=new Map(milestones.map(g=>[g.date,g]));
 const add=(day,kind,title,details,minutes,opts={})=>{
  if(!day||!Number.isInteger(day.i))return;
  const date=shift(first,day.w*7+day.i);
  if(date>primary.date||date<today()||occupied.has(date+'|'+kind))return;
  if(!opts.force&&day.minutes<minutes){warnings.push(`${date}: ${title} past niet in ${day.minutes} min.`);return;}
  planned.push({id:crypto.randomUUID(),date,kind,title,details,done:false,notes:'',generated:true});
  occupied.add(date+'|'+kind);
 };
 for(let w=0;w<weeks;w++){
  const weekStart=shift(first,w*7);
  const remaining=Math.max(0,Math.ceil((parse(primary.date)-parse(weekStart))/604800000));
  const taper=remaining<=2, recovery=w%4===3;
  const phase=taper?'Afbouw':remaining<=8?'Wedstrijdspecifiek':remaining<=16?'Opbouw':'Basis';
  const factor=taper?.55:recovery?.75:Math.min(1.5,1+w*.018);
  const km=Math.round(baseKm*factor);
  const days=availability.map((d,i)=>({...d,i,w})).filter(d=>d.minutes>=20);
  const runners=days.filter(d=>d.sports.includes('run'));
  const bikers=days.filter(d=>d.sports.includes('bike'));
  const swimmers=days.filter(d=>d.sports.includes('swim'));
  const strength=days.filter(d=>d.sports.includes('strength'));
  const milestoneThisWeek=milestones.find(g=>g.date>=weekStart&&g.date<=shift(weekStart,6));
  if(milestoneThisWeek){
   planned.push({id:crypto.randomUUID(),date:milestoneThisWeek.date,kind:'race',title:milestoneThisWeek.name,details:`Tussendoel (${milestoneThisWeek.priority}), ${milestoneThisWeek.type}. Doel ${milestoneThisWeek.target||'op gevoel'}. Plan vooraf en achteraf herstel.`,done:false,notes:'',generated:true});
  }
  const long=runners.at(-1);
  if(long){
   const maxLong=primary.type==='10k'?14:primary.type==='half'?22:32;
   const longKm=Math.min(maxLong,Math.max(6,Math.round(km*.34)));
   const duration=Math.round(longKm*(p.experience==='advanced'?5.5:6.3));
   const longDate=shift(first,w*7+long.i);
   if(!milestoneThisWeek||Math.abs((parse(milestoneThisWeek.date)-parse(longDate))/86400000)>2)
    add(long,'run',`${phase}: lange duurloop ${longKm} km`,`Rustig praattempo, ${runZ2}. Circa ${duration} min. Verkort bij vermoeidheid.`,duration);
   const other=runners.filter(d=>d.i!==long.i);
   if(other.length){const quality=!recovery&&!taper&&!milestoneThisWeek&&w>1;
    add(other[0],'run',quality?`${phase}: tempoblokken`:'Rustige duurloop',quality?`10 min inlopen, 3 x 6 min stevig maar beheerst, 3 min rustig tussendoor, uitlopen. Houd hartslag onder drempel.`:`40-50 min rustig, ${runZ2}.`,quality?55:45);
   }
   for(const d of other.slice(1,3))add(d,'run',`${phase}: rustige duurloop`,`35-50 min ${runZ2}, ontspannen tempo.`,45);
  }
  const tri=targetIsTri||milestones.some(g=>g.type==='70.3'&&g.date>=weekStart);
  if(tri){
   for(const d of bikers.slice(0,2))add(d,'bike',`${phase}: duurfietsen`,`${bikeZ2}; ${ftp?Math.round(ftp*.56)+'-'+Math.round(ftp*.7)+' W; ':''}rustig fietsen, oefenen met drinken.`,Math.min(d.minutes,remaining<=8?180:90));
   for(const d of swimmers.slice(0,2))add(d,'swim',`${phase}: zwemmen`,'1.200-2.500 m techniek en rustige duur, RPE 2-4.',Math.min(d.minutes,60));
  }else if(bikers.length)add(bikers[0],'bike','Rustige fietsduur',`45-75 min ${bikeZ2}.`,Math.min(bikers[0].minutes,60));
  if(strength.length)add(strength[0],'strength','Loopgerichte kracht','25-30 min split squat, kuit, heupstabiliteit, dead bug en zijplank.',Math.min(strength[0].minutes,30));
 }
 planned.push({id:crypto.randomUUID(),date:primary.date,kind:'race',title:primary.name,details:`HOOFDDOEL A/B: ${primary.type}. Richttijd ${primary.target||'niet ingevuld'}. Voer de race gecontroleerd uit en pas het plan aan je herstel aan.`,done:false,notes:'',generated:true});
 planned.sort((a,b)=>a.date.localeCompare(b.date));
 proposal=planned;
 $('acceptPlan').disabled=!proposal.length;
 const old=sessions.filter(s=>s.date>=today()&&!s.done).length;
 $('previewBox').innerHTML=`<div class="notice"><b>Plan tot ${safe(primary.name)} op ${safe(primary.date)}</b><p>${weeks} weken · ${proposal.length} voorgestelde trainingen · ${milestones.length} tussendoelen.</p><p>${old} toekomstige, niet-afgeronde trainingen. Kies hierboven of je die wilt vervangen of het voorstel wilt toevoegen.</p><p>${warnings.length} trainingen passen niet binnen de opgegeven tijdslimieten.</p></div><h3>Eerste trainingen</h3><ul>${proposal.slice(0,10).map(s=>`<li>${safe(s.date)} · ${safe(s.title)}</li>`).join('')}</ul><p>De generator is een conservatief basisvoorstel. Hij houdt nog geen rekening met blessures of vakanties.</p>`;
}
$('previewPlan').onclick=generate;
$('acceptPlan').onclick=async()=>{
 if(!user||!proposal.length)return;
 const mode=$('planMode').value;
 const first=today(),last=proposal.at(-1).date;
 const old=mode==='replace'?sessions.filter(s=>s.date>=first&&!s.done):[];
 if(!confirm(mode==='replace'?`Vervang ${old.length} toekomstige niet-afgeronde trainingen vanaf ${first} door ${proposal.length} nieuwe trainingen? De oude trainingen worden eerst gearchiveerd.`:`Voeg ${proposal.length} trainingen toe naast de bestaande?`))return;
 const button=$('acceptPlan');button.disabled=true;
 try{
  if(old.length){
   const archiveId=`backup-${crypto.randomUUID()}`;
   const parts=Math.ceil(old.length/75);
   for(let i=0;i<parts;i++){
    await setDoc(doc(db,'athletes',user.uid,'archives',`${archiveId}-part-${i}`),{createdAt:new Date().toISOString(),reason:'Nieuw trainingsvoorstel',sessions:old.slice(i*75,(i+1)*75)});
   }
   await setDoc(doc(db,'athletes',user.uid,'archives',archiveId),{createdAt:new Date().toISOString(),reason:'Nieuw trainingsvoorstel',start:first,end:last,count:old.length,parts});
  }
  const ops=[...old.map(s=>({type:'delete',id:s.id})),...proposal.map(s=>({type:'set',item:s}))];
  for(let i=0;i<ops.length;i+=400){const batch=writeBatch(db);for(const op of ops.slice(i,i+400)){
   if(op.type==='delete')batch.delete(doc(userColl('sessions'),op.id));
   else batch.set(doc(userColl('sessions'),op.item.id),op.item);
  }await batch.commit();}
  proposal=[];$('previewBox').textContent='Nieuw trainingsschema opgeslagen. Afgeronde trainingen zijn behouden. Je vindt het nieuwe schema onder Training.';show('training');
 }catch(error){console.error(error);$('previewBox').textContent='Opslaan mislukt: '+error.message+'; controleer Firestore Rules. Het voorstel blijft beschikbaar.';button.disabled=false;}
};
$('accountButton').onclick=()=>user?show('profile'):$('loginDialog').showModal();$('closeLogin').onclick=()=>$('loginDialog').close();
const configured=['apiKey','authDomain','projectId','appId'].every(k=>firebaseConfig[k]&&firebaseConfig[k]!=='VUL_IN');
if(configured){try{const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);onAuthStateChanged(auth,u=>{listeners.forEach(f=>f());listeners=[];user=u;profile={};goals=[];sessions=[];proposal=[];$('accountButton').textContent=u?'Mijn account':'Aanmelden';$('logout').hidden=!u;$('logoutTop').hidden=!u;if(u){$('loginDialog').close();listeners.push(onSnapshot(userDoc(),snap=>{profile=snap.data()||{};fillProfile();renderHome();},err=>$('profileStatus').textContent=err.message));listeners.push(onSnapshot(userColl('goals'),snap=>{goals=snap.docs.map(d=>d.data());renderGoals();renderHome();},err=>alert('Doelen: '+err.message)));listeners.push(onSnapshot(userColl('sessions'),snap=>{sessions=snap.docs.map(d=>d.data());renderWeek();renderHome();},err=>alert('Trainingen: '+err.message)));}else{fillProfile();renderGoals();renderWeek();renderHome();}});}catch(err){$('authStatus').textContent='Firebase-initialisatie mislukt: '+err.message;}}
async function authenticate(register){if(!auth){$('authStatus').textContent='Vul eerst firebase-config.js in en publiceer via GitHub Pages.';return;}try{await setPersistence(auth,$('remember').checked?browserLocalPersistence:browserSessionPersistence);const email=$('email').value.trim(),password=$('password').value;if(register)await createUserWithEmailAndPassword(auth,email,password);else await signInWithEmailAndPassword(auth,email,password);$('password').value='';$('loginDialog').close();}catch(err){$('authStatus').textContent='Aanmelden mislukt: '+err.message;}}
$('loginForm').onsubmit=e=>{e.preventDefault();authenticate(false);};$('register').onclick=()=>{if(!$('loginForm').reportValidity())return;authenticate(true);};$('logout').onclick=()=>auth&&signOut(auth);$('logoutTop').onclick=()=>auth&&signOut(auth);
fillProfile();renderGoals();renderWeek();renderHome();
