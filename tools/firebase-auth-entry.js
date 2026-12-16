import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, OAuthProvider, signInWithPopup, signInWithRedirect, signInWithCustomToken, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDoc, setDoc, deleteField } from "firebase/firestore/lite";
const app = initializeApp({
  apiKey: "AIzaSyDaUK7ZvFLDnMX-L29zH4arTE3NuFwm7I0",
  authDomain: "auth.preamble.co.za",
  projectId: "preamble-8789e",
  appId: "1:1085764631994:web:fecbec478e3464ea9bf183",
});
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
const db = getFirestore(app);
const google = new GoogleAuthProvider(); google.setCustomParameters({ prompt: "select_account" });
const microsoft = new OAuthProvider("microsoft.com"); microsoft.setCustomParameters({ prompt: "select_account" });
const via = async (p) => {
  try { return await signInWithPopup(auth, p); }
  catch (e) { if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) return signInWithRedirect(auth, p); throw e; }
};
window.PreAuth = {
  onChange: (fn) => onAuthStateChanged(auth, fn),
  google: () => via(google),
  microsoft: () => via(microsoft),
  // WhatsApp: our Cloud Function checks the code and hands back a token for this reader's account
  whatsapp: (token) => signInWithCustomToken(auth, token),
  signOut: () => signOut(auth),
  // each reader's follows and saves: one private document, users/{uid} (Firestore rules allow only its owner)
  prefs: {
    get: async () => { const u = auth.currentUser; if (!u) return null; const d = await getDoc(doc(db, "users", u.uid)); return d.exists() ? d.data() : {}; },
    // patch like { follows: { "us-sa": { at: 1 } } }; a null value removes that entry
    set: async (patch) => {
      const u = auth.currentUser; if (!u) throw new Error("signed-out");
      const fix = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v === null ? deleteField() : (v && typeof v === "object" && !Array.isArray(v) ? fix(v) : v)]));
      await setDoc(doc(db, "users", u.uid), fix(patch), { merge: true });
    },
  },
};
document.dispatchEvent(new Event("preauth:ready"));
