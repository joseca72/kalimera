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
  apiKey: "AIzaSyBsoiSUr8Cfsr7mRd8He3X-ONucwhoUVaA",
  authDomain: "kalimera-app-58ce2.firebaseapp.com",
  projectId: "kalimera-app-58ce2",
  storageBucket: "kalimera-app-58ce2.firebasestorage.app",
  messagingSenderId: "191023567716",
  appId: "1:191023567716:web:b212e9390be149e68e6071",
  measurementId: "G-40PDDKC6W7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Exponemos todo en window para que app.js (script normal) lo use
// sin tener que convertir todo el proyecto a módulos.
window.__firebase = { auth, db, doc, getDoc, setDoc, signInAnonymously, onAuthStateChanged };

// Avisamos a app.js cuando Firebase ya está listo
window.dispatchEvent(new Event("firebase-ready"));
