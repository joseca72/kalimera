# Kalimera — Aprende griego

App web hecha en Python (Flask) + Firebase, inspirada en el diseño que mandaste.
Funciona desde el navegador, tanto en móvil como en PC, y guarda tu progreso
en la nube para que lo tengas en cualquier dispositivo.

## 1. Instalar y ejecutar en local

```bash
cd kalimera
python3 -m venv venv
source venv/bin/activate        # en Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Abre `http://localhost:5000` en el navegador (o `http://TU_IP_LOCAL:5000` desde
el móvil si estás en la misma wifi).

## 2. Configurar Firebase (para que el progreso se guarde en la nube)

1. Ve a https://console.firebase.google.com/ y crea un proyecto nuevo (gratis).
2. **Firestore Database** → "Crear base de datos" → modo prueba (puedes
   ajustar las reglas de seguridad más adelante).
3. **Authentication** → pestaña "Sign-in method" → activa **Anónimo**.
   (Así cada persona que abre la app tiene su propio progreso, sin login
   manual. Si más adelante quieres login con email/Google, se añade después.)
4. **Configuración del proyecto** (el engranaje, arriba a la izquierda) →
   "Tus apps" → icono `</>` para añadir una app Web.
5. Copia el objeto `firebaseConfig` que te da Firebase y pégalo en
   `static/js/firebase-config.js`, reemplazando los valores de ejemplo
   (`TU_API_KEY`, `TU_PROYECTO`, etc.).
6. Recarga la app — ya debería guardar tu progreso automáticamente cada vez
   que completas una lección, un ejercicio o marcas una palabra favorita.

## 3. Subir la app a internet ("tenerlo en cualquier lado")

Firebase guarda tus **datos** (Firestore), pero el propio Flask necesita
un sitio que ejecute Python. Opciones sencillas y gratuitas para empezar:

- **Render.com** (recomendado, más fácil): crea un "Web Service", conecta tu
  repo de GitHub, comando de arranque `python app.py` (o `gunicorn app:app`
  para producción).
- **PythonAnywhere**: pensado justo para apps Flask pequeñas, tiene plan gratis.
- **Railway.app**: similar a Render, despliegue directo desde GitHub.

Si en el futuro quieres tenerlo todo dentro de Firebase (sin depender de
otro hosting), se puede migrar el backend a **Cloud Functions para Python**
(2ª generación) — es un paso más avanzado, dímelo cuando llegues ahí y lo
montamos.

## 4. Estructura del proyecto

```
kalimera/
├── app.py                     # Flask: sirve la web y la API de lecciones
├── requirements.txt
├── data/
│   ├── lessons.json           # Contenido de las 8 lecciones (alfabeto, gramática...)
│   ├── vocabulary.json        # Banco de palabras para la pestaña Vocabulario
│   └── exercises.json         # Preguntas de práctica por lección
├── templates/
│   └── index.html             # Toda la interfaz (una sola página con pantallas)
├── static/
│   ├── css/style.css          # Estilo oscuro azulado, igual que las capturas
│   └── js/
│       ├── firebase-config.js # ← aquí pegas tu configuración de Firebase
│       └── app.js             # Navegación, lecciones, ejercicios, progreso...
```

## 5. Cómo añadir más contenido

Todo el contenido vive en `data/*.json`, no hace falta tocar código para
añadir palabras o lecciones:

- **Vocabulario**: añade objetos `{"greek": "...", "pron": "...", "es": "...", "category": "..."}`
  a `data/vocabulary.json`.
- **Lecciones nuevas**: añade un objeto a `data/lessons.json`. El campo
  `"type"` puede ser `"alphabet"`, `"phrases"` o `"grammar"` — cada uno usa
  una plantilla visual distinta (ver `app.js`, función `openLesson`).
- **Ejercicios**: en `data/exercises.json`, la clave debe coincidir con el
  `id` de la lección (por ejemplo `"presente"`, `"saludos"`).

Las lecciones 6, 7 y 8 están marcadas como `"type": "locked"` de ejemplo
(sin contenido todavía) — cuando quieras activarlas, cámbiales el `type` a
`"phrases"` o `"grammar"` y añade su contenido.
