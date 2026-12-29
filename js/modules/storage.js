import {today, chunks} from '../core/utils.js';
import {writeBatch, getDoc, getDocs, userCollection, userItem, userDoc} from '../core/firebase.js';

const LIMIT = 450; // Firestore-batches blijven hier ruim onder de grens
const ARCHIVE_PART = 80; // houdt elk archiefdocument klein

async function archive(state, old, end, reason) {
  const job = crypto.randomUUID(), createdAt = new Date().toISOString(), parts = chunks(old, ARCHIVE_PART);
  for (let i = 0; i < parts.length; i++) {
    const batch = writeBatch(state.db);
    batch.set(userItem(state, 'archives', `${job}-part-${i}`), {createdAt, job, part: i, reason, sessions: parts[i]});
    await batch.commit();
  }
  const batch = writeBatch(state.db);
  batch.set(userItem(state, 'archives', job), {createdAt, job, reason, start: today(), end, count: old.length, parts: parts.length});
  await batch.commit();
}

/**
 * Slaat een schema op. Bij 'replace' verdwijnen alle niet-afgeronde trainingen vanaf vandaag,
 * nadat er een back-up is gemaakt. Past alles in een batch, dan gebeurt het in een keer of helemaal niet.
 * Bij grotere schema's komen eerst de nieuwe trainingen erbij en gaan daarna de oude weg,
 * zodat een onderbreking nooit een leeg schema achterlaat.
 */
export async function savePlan(state, plan, mode = 'replace', reason = 'Trainingsschema vervangen') {
  if (!state.user || !state.db) throw Error('Log eerst in.');
  if (!['replace', 'append'].includes(mode)) throw Error('Onbekende manier van opslaan.');
  if (!plan.sessions?.length) throw Error('Dit schema bevat geen trainingen.');
  if (navigator.onLine === false) throw Error('Je bent offline. Maak verbinding om een schema op te slaan.');

  const keep = new Set(plan.sessions.map(x => x.id));
  const old = mode === 'replace' ? state.sessions.filter(x => x.date >= today() && !x.done) : [];
  if (old.length) await archive(state, old, plan.end, reason);

  const operations = [
    ...plan.sessions.map(x => batch => batch.set(userItem(state, 'sessions', x.id), x)),
    ...old.filter(x => !keep.has(x.id)).map(x => batch => batch.delete(userItem(state, 'sessions', x.id)))
  ];
  for (const part of chunks(operations, LIMIT)) {
    const batch = writeBatch(state.db);
    part.forEach(run => run(batch));
    await batch.commit();
  }
  return {added: plan.sessions.length, replaced: old.length};
}

/** Leest back-ups, ook die van eerdere versies van de app. Nieuwste eerst. */
export async function loadBackups(state) {
  const docs = (await getDocs(userCollection(state, 'archives'))).docs.map(d => ({id: d.id, ...d.data()}));
  return docs.filter(d => !d.id.includes('-part-')).map(d => {
    const parts = docs.filter(p => p.id.startsWith(`${d.id}-part-`));
    const sessions = [...(d.sessions || []), ...parts.flatMap(p => p.sessions || [])];
    return {id: d.id, createdAt: d.createdAt || '', sessions: sessions.sort((a, b) => a.date.localeCompare(b.date))};
  }).filter(b => b.sessions.length).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function restoreBackup(state, backup) {
  const done = new Set(state.sessions.filter(x => x.done).map(x => x.id));
  const sessions = backup.sessions.filter(x => x.date >= today() && !done.has(x.id));
  if (!sessions.length) throw Error('Alle trainingen in deze back-up liggen in het verleden.');
  return savePlan(state, {sessions, end: sessions.at(-1).date}, 'replace', 'Back-up teruggezet');
}

const COLLECTIONS = ['goals', 'sessions', 'archives'];

/** Alles wat de app over deze gebruiker bewaart, als leesbaar object. */
export async function exportAll(state) {
  const out = {gemaakt: new Date().toISOString(), email: state.user.email, profile: (await getDoc(userDoc(state))).data() || {}};
  for (const name of COLLECTIONS) out[name] = (await getDocs(userCollection(state, name))).docs.map(d => ({id: d.id, ...d.data()}));
  return out;
}

export async function deleteAll(state) {
  for (const name of COLLECTIONS) {
    const docs = (await getDocs(userCollection(state, name))).docs;
    for (const part of chunks(docs, LIMIT)) {
      const batch = writeBatch(state.db);
      part.forEach(d => batch.delete(userItem(state, name, d.id)));
      await batch.commit();
    }
  }
  const batch = writeBatch(state.db);
  batch.delete(userDoc(state));
  await batch.commit();
}

/** Bewaart gekozen Garmin-activiteiten: bij de geplande training, of als nieuwe afgeronde training. */
export async function saveActivities(state, activities) {
  for (const part of chunks(activities, LIMIT)) {
    const batch = writeBatch(state.db);
    for (const a of part) {
      const actual = {garminId: a.id, minutes: a.minutes, km: a.km, hr: a.hr, title: a.title};
      if (a.sessionId) batch.set(userItem(state, 'sessions', a.sessionId), {done: true, actual}, {merge: true});
      else batch.set(userItem(state, 'sessions', a.id), {id: a.id, date: a.date, kind: a.kind, title: a.title, details: '', minutes: a.minutes, done: true, source: 'garmin', actual}, {merge: true});
    }
    await batch.commit();
  }
}
