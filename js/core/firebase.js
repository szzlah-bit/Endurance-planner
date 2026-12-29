import {firebaseConfig} from '../../firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore, doc, collection, onSnapshot, getDocs, setDoc, deleteDoc, writeBatch} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';

export {onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence, doc, onSnapshot, getDocs, setDoc, deleteDoc, writeBatch};

export function connect() {
  const complete = ['apiKey', 'authDomain', 'projectId', 'appId'].every(k => firebaseConfig[k] && firebaseConfig[k] !== 'VUL_IN');
  if (!complete) return null;
  const app = initializeApp(firebaseConfig);
  return {auth: getAuth(app), db: getFirestore(app)};
}
export const userDoc = s => doc(s.db, 'athletes', s.user.uid);
export const userCollection = (s, name) => collection(s.db, 'athletes', s.user.uid, name);
export const userItem = (s, name, id) => doc(s.db, 'athletes', s.user.uid, name, id);
