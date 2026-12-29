import {firebaseConfig} from '../../firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence, EmailAuthProvider, reauthenticateWithCredential, deleteUser} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager, terminate, clearIndexedDbPersistence, doc, collection, query, where, onSnapshot, getDoc, getDocs, setDoc, deleteDoc, writeBatch} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';

export {onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, setPersistence, browserLocalPersistence, browserSessionPersistence, EmailAuthProvider, reauthenticateWithCredential, deleteUser, query, where, onSnapshot, getDoc, getDocs, setDoc, deleteDoc, writeBatch};

export function connect() {
  const complete = ['apiKey', 'authDomain', 'projectId', 'appId'].every(k => firebaseConfig[k] && firebaseConfig[k] !== 'VUL_IN');
  if (!complete) return null;
  const app = initializeApp(firebaseConfig);
  // Bewaart gegevens op het apparaat, zodat je training ook zonder bereik te zien is.
  const db = initializeFirestore(app, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})});
  return {auth: getAuth(app), db};
}
/** Logt uit en wist de gegevens die op dit apparaat stonden. */
export async function leave(s) {
  await signOut(s.auth);
  try { await terminate(s.db); await clearIndexedDbPersistence(s.db); } catch { /* een ander tabblad gebruikt ze nog */ }
}
export const userDoc = s => doc(s.db, 'athletes', s.user.uid);
export const userCollection = (s, name) => collection(s.db, 'athletes', s.user.uid, name);
export const userItem = (s, name, id) => doc(s.db, 'athletes', s.user.uid, name, id);
