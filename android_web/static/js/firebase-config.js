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

const firebaseConfig = {
  apiKey: "AIzaSyBsoiSUr8Cfsr7mRd8He3X-ONucwhoUVaA",
  authDomain: "kalimera-app-58ce2.firebaseapp.com",
  projectId: "kalimera-app-58ce2",
  storageBucket: "kalimera-app-58ce2.firebasestorage.app",
  messagingSenderId: "191023567716",
  appId: "1:191023567716:web:b212e9390be149e68e6071",
  measurementId: "G-40PDDKC6W7"
};

async function setupFirebase() {
  try {
    const [
      { initializeApp },
      { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, onAuthStateChanged },
      { getFirestore, doc, getDoc, setDoc }
    ] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js")
    ]);

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);

    window.__firebase = {
      auth, db, doc, getDoc, setDoc,
      createUserWithEmailAndPassword,
      signInWithEmailAndPassword,
      signOut,
      updateProfile,
      onAuthStateChanged
    };

    window.dispatchEvent(new Event("firebase-ready"));
  } catch (err) {
    console.warn("Firebase no disponible (modo offline):", err);
  }
}

setupFirebase();