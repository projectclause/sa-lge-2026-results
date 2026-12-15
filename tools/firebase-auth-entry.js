import { initializeApp } from "firebase/app";
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  GoogleAuthProvider, signInWithPopup, signInWithRedirect, signOut, onAuthStateChanged } from "firebase/auth";
const app = initializeApp({
  apiKey: "AIzaSyDaUK7ZvFLDnMX-L29zH4arTE3NuFwm7I0",
  authDomain: "preamble-8789e.firebaseapp.com",
  projectId: "preamble-8789e",
  appId: "1:1085764631994:web:fecbec478e3464ea9bf183",
});
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
const google = new GoogleAuthProvider(); google.setCustomParameters({ prompt: "select_account" });
window.PreAuth = {
  onChange: (fn) => onAuthStateChanged(auth, fn),
  google: async () => {
    try { return await signInWithPopup(auth, google); }
    catch (e) { if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) return signInWithRedirect(auth, google); throw e; }
  },
  signOut: () => signOut(auth),
};
document.dispatchEvent(new Event("preauth:ready"));
