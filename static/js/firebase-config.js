// ============================================================
// CONFIGURACIÓN DE FIREBASE
// ------------------------------------------------------------
// 1. Ve a https://console.firebase.google.com/ y crea un proyecto (gratis).
// 2. Dentro del proyecto: "Compilación" > "Firestore Database" > crear
//    base de datos (modo producción o prueba, da igual para empezar).
// 3. "Compilación" > "Authentication" > pestaña "Sign-in method" >
//    activa "Anónimo".
// 4. En "Configuración del proyecto" (el engranaje) > "Tus apps" >
//    crea una app Web (</>) y copia el objeto firebaseConfig que te
//    da aquí abajo, sustituyendo los valores de ejemplo.
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "TU_API_KEY",
  authDomain: "TU_PROYECTO.firebaseapp.com",
  projectId: "TU_PROYECTO",
  storageBucket: "TU_PROYECTO.appspot.com",
  messagingSenderId: "TU_SENDER_ID",
  appId: "TU_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Exponemos todo en window para que app.js (script normal) lo use
// sin tener que convertir todo el proyecto a módulos.
window.__firebase = { auth, db, doc, getDoc, setDoc, signInAnonymously, onAuthStateChanged };

// Avisamos a app.js cuando Firebase ya está listo
window.dispatchEvent(new Event("firebase-ready"));
