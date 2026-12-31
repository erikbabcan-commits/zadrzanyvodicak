/** Celá knižnica Firebase na jednom mieste. Načítava ju iba FirebaseService cez `import()`. */
import './firebase-defaults';

export { getApps, initializeApp } from 'firebase/app';
export { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
export {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
