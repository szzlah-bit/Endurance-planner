import {doc,writeBatch} from '../core/firebase.js';

const CHUNK = 300;
const chunks = (items, n = CHUNK) => Array.from({length: Math.ceil(items.length / n)}, (_, i) => items.slice(i*n, (i+1)*n));

/**
 * Replace planned, not-yet-completed sessions from today forward.
 * Backups are committed before any delete. Operations are chunked to support long plans.
 * In case of a network error midway, the backup remains available for recovery.
 */
export async function savePlan(state, plan, mode = 'replace', onProgress = () => {}) {
  if (!state.user || !state.db) throw new Error('Log eerst in.');
  if (!['replace', 'append'].includes(mode)) throw new Error('Onbekende vervangmodus.');
  if (!Array.isArray(plan.sessions) || !plan.sessions.length) throw new Error('Het voorstel bevat geen trainingen.');
  const now = new Date().toISOString().slice(0, 10);
  const old = mode === 'replace'
    ? state.sessions.filter(x => x.date >= now && !x.done)
    : [];
  const root = ['athletes', state.user.uid];
  const job = crypto.randomUUID();
  const archiveRoot = doc(state.db, ...root, 'archives', job);
  let replaced = 0, added = 0;

  // 1. Archive in separate documents to avoid the Firestore 1 MiB document limit.
  if (old.length) {
    onProgress(`Back-up maken van ${old.length} bestaande trainingen…`);
    const archiveChunks = chunks(old, 80);
    for (let i = 0; i < archiveChunks.length; i++) {
      const batch = writeBatch(state.db);
      batch.set(doc(state.db, ...root, 'archives', `${job}-part-${i}`), {
        createdAt: new Date().toISOString(), job, part: i,
        reason: 'Trainingsschema vervangen', sessions: archiveChunks[i]
      });
      await batch.commit();
    }
    const meta = writeBatch(state.db);
    meta.set(archiveRoot, {createdAt: new Date().toISOString(), job,
      reason: 'Trainingsschema vervangen', status: 'backed-up',
      start: now, end: plan.end, count: old.length, parts: archiveChunks.length});
    await meta.commit();
  }

  // 2. Remove all future unfinished sessions, not just sessions inside the new plan's date range.
  // This prevents old proposals after the goal date from lingering.
  try {
    for (const part of chunks(old)) {
      onProgress(`Oude trainingen verwijderen: ${replaced} van ${old.length}…`);
      const batch = writeBatch(state.db);
      for (const x of part) batch.delete(doc(state.db, ...root, 'sessions', x.id));
      await batch.commit();
      replaced += part.length;
    }
    // 3. Add the new plan in chunks.
    for (const part of chunks(plan.sessions)) {
      onProgress(`Nieuw schema opslaan: ${added} van ${plan.sessions.length}…`);
      const batch = writeBatch(state.db);
      for (const x of part) batch.set(doc(state.db, ...root, 'sessions', x.id), x);
      await batch.commit();
      added += part.length;
    }
    if (old.length) {
      const batch = writeBatch(state.db);
      batch.set(archiveRoot, {status:'completed', replaced, added, completedAt:new Date().toISOString()}, {merge:true});
      await batch.commit();
    }
    onProgress('Nieuw trainingsschema opgeslagen.');
    return {replaced, added};
  } catch (error) {
    // Do not report success: the backup remains stored for recovery.
    if (old.length) {
      try { const batch = writeBatch(state.db);batch.set(archiveRoot, {status:'interrupted', replaced, added, error:String(error.message)}, {merge:true});await batch.commit(); } catch (_) {}
    }
    throw new Error(`Vervanging onderbroken na ${replaced} verwijderingen en ${added} toevoegingen. De back-up staat in Firestore onder archives/${job}. ${error.message}`);
  }
}
