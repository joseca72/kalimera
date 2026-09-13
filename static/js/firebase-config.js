// ============================================================
// CONFIGURACIÓN DE FIREBASE
// ------------------------------------------------------------
// 1. Ve a https://console.firebase.google.com/ y abre tu proyecto.
// 2. "Compilación" > "Authentication" > pestaña "Sign-in method" >
//    activa "Correo electrónico/contraseña" (ya NO usamos "Anónimo").
// 3. "Compilación" > "Firestore Database" > crea la base de datos si
//    no la tienes creada.
// 4. En "Configuración del proyecto" (el engranaje) > "Tus apps" >
//    tu app Web (</>) > "SDK setup and configuration" > copia el
//    objeto firebaseConfig y sustituye los valores de ejemplo de
//    aquí abajo por los tuyos reales.
// 5. En "Authentication" > "Settings" > "Authorized domains", añade
//    el dominio de Render (ej. kalimera.onrender.com) si no está.
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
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
window.__firebase = {
  auth, db, doc, getDoc, setDoc,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
};

// Avisamos a app.js cuando Firebase ya está listo
window.dispatchEvent(new Event("firebase-ready"));
