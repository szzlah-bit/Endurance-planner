import {firebaseConfig} from '../../firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence,browserSessionPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,setDoc,deleteDoc,writeBatch} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
export {onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,setPersistence,browserLocalPersistence,browserSessionPersistence,doc,collection,onSnapshot,setDoc,deleteDoc,writeBatch};
export function connect(){if(!['apiKey','authDomain','projectId','appId'].every(k=>firebaseConfig[k]&&firebaseConfig[k]!=='VUL_IN'))return null;const app=initializeApp(firebaseConfig);return {auth:getAuth(app),db:getFirestore(app)};}
export const userDoc=(s)=>doc(s.db,'athletes',s.user.uid);
export const userCollection=(s,c)=>collection(s.db,'athletes',s.user.uid,c);
