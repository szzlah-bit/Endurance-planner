import {doc,writeBatch} from '../core/firebase.js';
// Atomic replacement for reasonably sized plans. Completed sessions are retained.
export async function savePlan(state,plan,mode='replace'){
 const old=mode==='replace'?state.sessions.filter(x=>x.date>=plan.start&&x.date<=plan.end&&!x.done):[];
 const operations=old.length+plan.sessions.length+(old.length?1:0);
 if(operations>450)throw Error(`Plan bevat ${operations} databasewijzigingen. Verklein de periode of maak eerst een export; er is niets gewijzigd.`);
 const batch=writeBatch(state.db),base=['athletes',state.user.uid];
 if(old.length){const archiveId=`backup-${crypto.randomUUID()}`;batch.set(doc(state.db,...base,'archives',archiveId),{createdAt:new Date().toISOString(),reason:'Nieuw trainingsvoorstel',start:plan.start,end:plan.end,sessions:old});}
 for(const x of old)batch.delete(doc(state.db,...base,'sessions',x.id));
 for(const x of plan.sessions)batch.set(doc(state.db,...base,'sessions',x.id),x);
 await batch.commit();return {replaced:old.length,added:plan.sessions.length};
}
