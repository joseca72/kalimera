// ============================================================
// Kalimera - lógica de la app
// ============================================================

let TOTAL_LESSONS = 41; // se recalcula al cargar lessons.json

let LESSONS = [];
let VOCAB = [];
let TRAVEL = [];
let currentTravelCategory = null;
let currentTravelPhraseIndex = null;

function defaultState() {
  return {
    completedLessons: [],
    favorites: [],
    stats: { wordsLearned: 0, exercisesCompleted: 0, studyMinutes: 0 },
    streak: { activeDates: [] },
    travelMastered: []
  };
}

let state = defaultState();

let uid = null;
let currentUser = null;
let db, doc, getDoc, setDoc;
let currentLessonId = null;
let currentExerciseList = [];
let currentExerciseIndex = 0;
let vocabFilter = "todos";
let exerciseOrigin = "leccion";       // "leccion" o "practica"
let practiceModuleNumber = null;

// ---------------- Navegación ----------------
function goTo(screenName) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById("screen-" + screenName).classList.add("active");

  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  const navBtn = document.querySelector(`.nav-item[data-nav="${screenName}"]`);
  if (navBtn) navBtn.classList.add("active");

  if (screenName === "progreso") renderProgress();
  if (screenName === "lecciones") renderLessonList();
  if (screenName === "practica") renderPracticeList();
  if (screenName === "vocabulario") renderVocab();
  if (screenName === "viajes") renderViajesHome();
  if (screenName === "perfil") renderPerfil();
  if (screenName === "ajustes") renderAjustes();
  window.scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  const backBtn = e.target.closest("#btn-ejercicio-back");
  if (backBtn) { exitExercises(); return; }
  const navEl = e.target.closest("[data-nav]");
  if (!navEl) return;
  goTo(navEl.dataset.nav);
});

// ---------------- Carga de datos estáticos ----------------
async function loadData() {
  const [lessonsRes, vocabRes] = await Promise.all([
    fetch("/api/lessons"), fetch("/api/vocabulary")
  ]);
  LESSONS = (await lessonsRes.json()).lessons;
  VOCAB = (await vocabRes.json()).words;
  TOTAL_LESSONS = LESSONS.length;
  renderHome();
  renderLessonList();
}

// ---------------- Inicio ----------------
function nextLesson() {
  return LESSONS.find(l => l.type !== "locked" && !state.completedLessons.includes(l.id));
}

function renderHome() {
  const percent = Math.round((state.completedLessons.length / TOTAL_LESSONS) * 100);
  document.getElementById("hero-percent").textContent = percent + "% completado";
  document.getElementById("hero-progress-fill").style.width = percent + "%";

  const nl = nextLesson();
  if (nl) {
    document.getElementById("continue-sub").textContent = `Lección ${nl.number} · ${nl.title}`;
    document.getElementById("btn-continue").onclick = () => openLesson(nl.id);
  } else {
    document.getElementById("continue-sub").textContent = "¡Has completado todas las lecciones disponibles!";
    document.getElementById("btn-continue").onclick = () => goTo("lecciones");
  }
}

// ---------------- Lecciones (lista) ----------------
// Todas las lecciones están siempre disponibles: se puede entrar a
// cualquiera en el orden que se quiera. "done" y "current" son solo
// indicadores visuales, no restricciones.
function lessonStatus(lesson) {
  if (state.completedLessons.includes(lesson.id)) return "done";
  const nl = nextLesson();
  if (nl && nl.id === lesson.id) return "current";
  return "available";
}

function getModules() {
  const modules = [];
  const byNumber = {};
  LESSONS.forEach(lesson => {
    let mod = byNumber[lesson.module_number];
    if (!mod) {
      mod = {
        number: lesson.module_number,
        title: lesson.module_title,
        desc: lesson.module_desc,
        sublevel: lesson.module_sublevel,
        icon: lesson.module_icon,
        color: lesson.module_color,
        image: lesson.module_image,
        lessons: []
      };
      byNumber[lesson.module_number] = mod;
      modules.push(mod);
    }
    mod.lessons.push(lesson);
  });
  return modules;
}

// Pantalla 1: las 6 tarjetas de módulo
function renderLessonList() {
  const list = document.getElementById("lesson-list");
  list.innerHTML = "";

  getModules().forEach(mod => {
    const done = mod.lessons.filter(l => state.completedLessons.includes(l.id)).length;
    const total = mod.lessons.length;

    const card = document.createElement("button");
    card.className = `module-card module-${mod.color}`;
    card.type = "button";
    card.innerHTML = `
      <span class="module-icon"><i data-lucide="${mod.icon}"></i></span>
      <span class="module-body">
        <span class="module-title-row">
          <span class="module-badge">${mod.number}</span>
          <strong>${mod.title}</strong>
        </span>
        <small class="module-meta">${total} lecciones · ${mod.sublevel}</small>
        <small class="module-desc">${mod.desc}</small>
        <span class="module-progress"><span class="module-progress-fill" style="width:${Math.round((done/total)*100)}%"></span></span>
      </span>
      <span class="module-chev">&rsaquo;</span>
    `;
    card.addEventListener("click", () => openModule(mod.number));
    list.appendChild(card);
  });

  if (window.lucide) lucide.createIcons();
}

// Pantalla 2: dentro de un módulo, con cabecera y sus lecciones
function openModule(moduleNumber) {
  const mod = getModules().find(m => m.number === moduleNumber);
  if (!mod) return;

  document.getElementById("modulo-titulo").textContent = mod.title;

  const done = mod.lessons.filter(l => state.completedLessons.includes(l.id)).length;
  const total = mod.lessons.length;

  const header = document.getElementById("modulo-header");
  header.className = `module-hero module-${mod.color}`;
  header.style.backgroundImage =
    `url('/static/img/modules/${mod.image}')`;
  header.innerHTML = `
    <div class="module-hero-overlay">
      <span class="module-icon"><i data-lucide="${mod.icon}"></i></span>
      <div class="module-hero-text">
        <small>Módulo ${mod.number}</small>
        <strong>${mod.title}</strong>
        <small>${total} lecciones · ${mod.sublevel}</small>
      </div>
    </div>
  `;

  document.getElementById("modulo-desc").textContent = mod.desc;
  document.getElementById("modulo-progress-fill").style.width =
    Math.round((done / total) * 100) + "%";

  const wrap = document.getElementById("modulo-lecciones");
  wrap.innerHTML = "";
  mod.lessons.forEach(lesson => {
    const status = lessonStatus(lesson);
    const item = document.createElement("div");
    item.className = `lesson-item ${status}`;
    const icon = status === "done" ? "&#9989;" : "&rsaquo;";
    item.innerHTML = `
      <div class="lesson-num">${status === "done" ? "&#10003;" : lesson.number}</div>
      <div class="lesson-text"><strong>${lesson.title}</strong><small>${lesson.subtitle || ""}</small></div>
      <div class="lesson-status">${icon}</div>
    `;
    item.addEventListener("click", () => openLesson(lesson.id));
    wrap.appendChild(item);
  });

  if (window.lucide) lucide.createIcons();
  goTo("modulo");
}


function exitExercises() {
  if (exerciseOrigin === "practica" && practiceModuleNumber !== null) {
    openPracticeModule(practiceModuleNumber);
  } else {
    goTo("lecciones");
  }
  exerciseOrigin = "leccion";
  practiceModuleNumber = null;
}

// ---------------- Ejercicios (modo práctica) ----------------
// Pantalla: las 6 tarjetas de módulo, igual que en Lecciones
function renderPracticeList() {
  const list = document.getElementById("practica-list");
  list.innerHTML = "";

  getModules().forEach(mod => {
    const card = document.createElement("button");
    card.className = `module-card module-${mod.color}`;
    card.type = "button";
    card.innerHTML = `
      <span class="module-icon"><i data-lucide="${mod.icon}"></i></span>
      <span class="module-body">
        <span class="module-title-row">
          <span class="module-badge">${mod.number}</span>
          <strong>${mod.title}</strong>
        </span>
        <small class="module-meta">${mod.lessons.length} lecciones · ${mod.sublevel}</small>
        <small class="module-desc">${mod.desc}</small>
      </span>
      <span class="module-chev">&rsaquo;</span>
    `;
    card.addEventListener("click", () => openPracticeModule(mod.number));
    list.appendChild(card);
  });

  if (window.lucide) lucide.createIcons();
}

// Pantalla: lecciones de un módulo; al tocar una, va DIRECTO a sus ejercicios
function openPracticeModule(moduleNumber) {
  const mod = getModules().find(m => m.number === moduleNumber);
  if (!mod) return;

  document.getElementById("practica-modulo-titulo").textContent = mod.title;

  const header = document.getElementById("practica-modulo-header");
  header.className = `module-hero module-${mod.color}`;
  header.style.backgroundImage = `url('/static/img/modules/${mod.image}')`;
  header.innerHTML = `
    <div class="module-hero-overlay">
      <span class="module-icon"><i data-lucide="${mod.icon}"></i></span>
      <div class="module-hero-text">
        <small>Módulo ${mod.number}</small>
        <strong>${mod.title}</strong>
        <small>${mod.lessons.length} lecciones · ${mod.sublevel}</small>
      </div>
    </div>
  `;

  const wrap = document.getElementById("practica-modulo-lecciones");
  wrap.innerHTML = "";
  mod.lessons.forEach(lesson => {
    const item = document.createElement("div");
    item.className = "lesson-item available";
    item.innerHTML = `
      <div class="lesson-num">${lesson.number}</div>
      <div class="lesson-text"><strong>${lesson.title}</strong><small>${lesson.subtitle || ""}</small></div>
      <div class="lesson-status">&rsaquo;</div>
    `;
    item.addEventListener("click", () => startPracticeExercises(lesson, moduleNumber));
    wrap.appendChild(item);
  });

  if (window.lucide) lucide.createIcons();
  goTo("practica-modulo");
}

async function startPracticeExercises(lesson, moduleNumber) {
  const res = await fetch(`/api/exercises/${lesson.id}`);
  const exercises = await res.json();
  if (exercises.length === 0) return; // esta lección no tiene ejercicios propios
  exerciseOrigin = "practica";
  practiceModuleNumber = moduleNumber;
  startExercises(exercises);
}

// ---------------- Detalle de lección ----------------
function openLesson(id) {
  currentLessonId = id;
  const lesson = LESSONS.find(l => l.id === id);
  document.getElementById("leccion-progreso-label").textContent =
    `Lección ${lesson.number} de ${TOTAL_LESSONS}`;
  const percent = Math.round((lesson.number / TOTAL_LESSONS) * 100);
  document.getElementById("leccion-progress-fill").style.width = percent + "%";

  const body = document.getElementById("leccion-body");
  let html = `<h3>${lesson.title}</h3><p class="subtitle">${lesson.subtitle || ""}</p>`;
  if (lesson.intro) html += `<p class="subtitle">${lesson.intro}</p>`;

  if (lesson.type === "alphabet") {
    html += `<div class="alpha-list">` + lesson.alphabet.map(a => `
      <div class="alpha-row">
        <div class="alpha-letter">${a.letter}</div>
        <div class="alpha-info">
          <span class="alpha-name">${a.name}</span>
          <span class="alpha-sound">suena como: "${a.sound_es}"</span>
          <span class="alpha-example">${a.example}</span>
        </div>
      </div>`).join("") + `</div>`;
  } else if (lesson.type === "phrases") {
    html += `<div class="phrase-list">` + lesson.phrases.map(p => `
      <div class="phrase-row">
        <div>
          <div class="phrase-greek">${p.greek}</div>
          <div class="phrase-pron">${p.pron}</div>
        </div>
        <div class="phrase-es">${p.es}</div>
      </div>`).join("") + `</div>`;
  } else if (lesson.type === "grammar") {
    if (lesson.concept) {
      html += `<div class="concept-card">
        <div class="concept-title">&#128161; Concepto clave</div>
        <p>${lesson.concept}</p>
      </div>`;
    }
    const renderTable = (t) => `
      ${t.title ? `<p class="subtitle" style="margin-top:18px; font-weight:700; color:var(--text);">${t.title}</p>` : ""}
      <table class="simple-table"><thead><tr>${
        t.headers.map(h => `<th>${h}</th>`).join("")
      }</tr></thead><tbody>${
        t.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")
      }</tbody></table>`;

    if (lesson.tables) {
      html += lesson.tables.map(renderTable).join("");
    } else if (lesson.table) {
      html += renderTable(lesson.table);
    }
  }
  body.innerHTML = html;
  goTo("leccion");
}

document.getElementById("btn-leccion-siguiente").addEventListener("click", async () => {
  if (!state.completedLessons.includes(currentLessonId)) {
    state.completedLessons.push(currentLessonId);
    markActiveToday();
    await saveState();
  }
  renderHome();
  renderLessonList();

  const res = await fetch(`/api/exercises/${currentLessonId}`);
  const exercises = await res.json();
  if (exercises.length > 0) {
    startExercises(exercises);
  } else {
    goTo("lecciones");
  }
});

// ---------------- Ejercicios ----------------
function startExercises(exercises) {
  currentExerciseList = exercises;
  currentExerciseIndex = 0;
  renderExercise();
  goTo("ejercicio");
}

function shuffle(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function renderExercise() {
  const total = currentExerciseList.length;
  const ex = currentExerciseList[currentExerciseIndex];
  document.getElementById("ejercicio-titulo").textContent =
    `Ejercicio ${currentExerciseIndex + 1} de ${total}`;
  document.getElementById("ejercicio-progress-fill").style.width =
    Math.round(((currentExerciseIndex) / total) * 100) + "%";
  document.getElementById("exercise-prompt").textContent = ex.prompt;
  document.getElementById("exercise-phrase").textContent = ex.phrase || "";

  const content = document.getElementById("exercise-content");
  content.innerHTML = "";
  const nextBtn = document.getElementById("btn-exercise-siguiente");
  nextBtn.disabled = true;

  const type = ex.type || "multiple_choice";
  if (type === "listening") renderListeningExercise(ex, content, nextBtn);
  else if (type === "translate") renderTranslateExercise(ex, content, nextBtn);
  else if (type === "arrange") renderArrangeExercise(ex, content, nextBtn);
  else if (type === "matching") renderMatchingExercise(ex, content, nextBtn);
  else renderMultipleChoiceExercise(ex, content, nextBtn);
}

// ---- Tipo 1: opción múltiple (el de siempre) ----
function renderMultipleChoiceExercise(ex, content, nextBtn) {
  const optsWrap = document.createElement("div");
  optsWrap.className = "exercise-options";
  content.appendChild(optsWrap);

  // Barajamos las opciones cada vez, para que la posición correcta no sea
  // siempre la misma y no se pueda memorizar por sitio en vez de contenido.
  const shuffled = shuffle(
    ex.options.map((opt, i) => ({ text: opt, correct: i === ex.correct }))
  );

  shuffled.forEach((item) => {
    const btn = document.createElement("button");
    btn.className = "exercise-option";
    btn.textContent = item.text;
    btn.addEventListener("click", () => {
      if (btn.classList.contains("locked-choice")) return;
      optsWrap.querySelectorAll(".exercise-option").forEach(b => {
        b.classList.add("locked-choice");
      });
      if (item.correct) {
        btn.classList.add("correct");
      } else {
        btn.classList.add("wrong");
        const correctIndex = shuffled.findIndex(it => it.correct);
        optsWrap.children[correctIndex].classList.add("correct");
      }
      nextBtn.disabled = false;
    });
    optsWrap.appendChild(btn);
  });
}

// ---- Tipo 2: escucha (audio + opción múltiple) ----
function renderListeningExercise(ex, content, nextBtn) {
  const circle = document.createElement("button");
  circle.type = "button";
  circle.className = "exercise-listen-circle";
  circle.innerHTML = '<i data-lucide="volume-2"></i>';
  circle.addEventListener("click", () => speakGreek(ex.audio));
  content.appendChild(circle);

  renderMultipleChoiceExercise(ex, content, nextBtn);
  if (window.lucide) lucide.createIcons();

  // Se reproduce sola la primera vez, para no obligar a pulsar dos veces
  speakGreek(ex.audio);
}

// ---- Tipo 3: escribir la traducción ----
function renderTranslateExercise(ex, content, nextBtn) {
  const sourceEl = document.createElement("p");
  sourceEl.className = "exercise-translate-source";
  sourceEl.textContent = ex.source;
  content.appendChild(sourceEl);

  const input = document.createElement("input");
  input.type = "text";
  input.className = "exercise-translate-input";
  input.placeholder = ex.direction === "el_to_es" ? "Escribe en español…" : "Escribe en griego…";
  input.autocomplete = "off";
  input.autocapitalize = "off";
  content.appendChild(input);

  const checkBtn = document.createElement("button");
  checkBtn.type = "button";
  checkBtn.className = "btn-primary exercise-check-btn";
  checkBtn.textContent = "Comprobar";
  content.appendChild(checkBtn);

  const feedback = document.createElement("p");
  feedback.className = "exercise-translate-feedback";
  content.appendChild(feedback);

  const doCheck = () => {
    if (input.disabled) return;
    const norm = ex.direction === "el_to_es" ? normalizeSpanish : normalizeGreek;
    const userN = norm(input.value);
    const best = Math.max(
      0,
      ...ex.accepted.map(acc => textSimilarity(userN, norm(acc)))
    );
    const isCorrect = userN.length > 0 && best >= 0.82;

    input.disabled = true;
    checkBtn.disabled = true;
    if (isCorrect) {
      input.classList.add("correct");
      feedback.textContent = "¡Correcto!";
      feedback.classList.add("good");
    } else {
      input.classList.add("wrong");
      feedback.textContent = `La respuesta es: ${ex.accepted[0]}`;
      feedback.classList.add("bad");
    }
    nextBtn.disabled = false;
  };

  checkBtn.addEventListener("click", doCheck);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") doCheck();
  });
}

// ---- Tipo 4: ordenar la frase ----
function renderArrangeExercise(ex, content, nextBtn) {
  const hint = document.createElement("p");
  hint.className = "exercise-translate-source";
  hint.textContent = ex.translation;
  content.appendChild(hint);

  const answerStrip = document.createElement("div");
  answerStrip.className = "arrange-answer-strip";
  content.appendChild(answerStrip);

  const bank = document.createElement("div");
  bank.className = "arrange-word-bank";
  content.appendChild(bank);

  const checkBtn = document.createElement("button");
  checkBtn.type = "button";
  checkBtn.className = "btn-primary exercise-check-btn";
  checkBtn.textContent = "Comprobar";
  content.appendChild(checkBtn);

  const feedback = document.createElement("p");
  feedback.className = "exercise-translate-feedback";
  content.appendChild(feedback);

  const placed = [];
  const shuffledWords = shuffle(ex.words.map((w, i) => ({ text: w, id: i })));

  function renderTiles() {
    bank.innerHTML = "";
    shuffledWords
      .filter(w => !placed.includes(w.id))
      .forEach(w => {
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = "arrange-tile";
        tile.textContent = w.text;
        tile.addEventListener("click", () => {
          placed.push(w.id);
          renderTiles();
          renderStrip();
        });
        bank.appendChild(tile);
      });
  }

  function renderStrip() {
    answerStrip.innerHTML = "";
    placed.forEach(id => {
      const word = shuffledWords.find(w => w.id === id);
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "arrange-tile placed";
      tile.textContent = word.text;
      tile.addEventListener("click", () => {
        placed.splice(placed.indexOf(id), 1);
        renderTiles();
        renderStrip();
      });
      answerStrip.appendChild(tile);
    });
  }

  renderTiles();
  renderStrip();

  checkBtn.addEventListener("click", () => {
    if (checkBtn.disabled) return;
    const userOrder = placed.map(id => shuffledWords.find(w => w.id === id).text);
    const isCorrect = JSON.stringify(userOrder) === JSON.stringify(ex.words);

    checkBtn.disabled = true;
    bank.querySelectorAll(".arrange-tile").forEach(t => t.disabled = true);
    answerStrip.querySelectorAll(".arrange-tile").forEach(t => t.disabled = true);

    if (isCorrect) {
      answerStrip.classList.add("correct");
      feedback.textContent = "¡Correcto!";
      feedback.classList.add("good");
    } else {
      answerStrip.classList.add("wrong");
      feedback.textContent = `El orden correcto es: ${ex.words.join(" ")}`;
      feedback.classList.add("bad");
    }
    nextBtn.disabled = false;
  });
}

// ---- Tipo 5: emparejar palabras ----
function renderMatchingExercise(ex, content, nextBtn) {
  const grid = document.createElement("div");
  grid.className = "match-grid";
  content.appendChild(grid);

  const leftCol = document.createElement("div");
  leftCol.className = "match-col";
  const rightCol = document.createElement("div");
  rightCol.className = "match-col";
  grid.appendChild(leftCol);
  grid.appendChild(rightCol);

  const leftItems = shuffle(ex.pairs.map((p, i) => ({ text: p.greek, pairId: i })));
  const rightItems = shuffle(ex.pairs.map((p, i) => ({ text: p.es, pairId: i })));

  let selectedLeft = null;
  let selectedRight = null;
  let matchedCount = 0;

  function makeTile(item) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "match-tile";
    btn.textContent = item.text;
    btn.dataset.pairId = item.pairId;
    return btn;
  }

  function checkMatch() {
    const isMatch = selectedLeft.dataset.pairId === selectedRight.dataset.pairId;
    const l = selectedLeft, r = selectedRight;
    if (isMatch) {
      l.classList.remove("selected");
      r.classList.remove("selected");
      l.classList.add("matched");
      r.classList.add("matched");
      l.disabled = true;
      r.disabled = true;
      matchedCount++;
      selectedLeft = null;
      selectedRight = null;
      if (matchedCount === ex.pairs.length) {
        nextBtn.disabled = false;
      }
    } else {
      l.classList.add("wrong");
      r.classList.add("wrong");
      setTimeout(() => {
        l.classList.remove("selected", "wrong");
        r.classList.remove("selected", "wrong");
      }, 450);
      selectedLeft = null;
      selectedRight = null;
    }
  }

  leftItems.forEach(item => {
    const tile = makeTile(item);
    tile.addEventListener("click", () => {
      if (tile.disabled || tile.classList.contains("selected")) return;
      if (selectedLeft) selectedLeft.classList.remove("selected");
      selectedLeft = tile;
      tile.classList.add("selected");
      if (selectedLeft && selectedRight) checkMatch();
    });
    leftCol.appendChild(tile);
  });

  rightItems.forEach(item => {
    const tile = makeTile(item);
    tile.addEventListener("click", () => {
      if (tile.disabled || tile.classList.contains("selected")) return;
      if (selectedRight) selectedRight.classList.remove("selected");
      selectedRight = tile;
      tile.classList.add("selected");
      if (selectedLeft && selectedRight) checkMatch();
    });
    rightCol.appendChild(tile);
  });
}

document.getElementById("btn-exercise-siguiente").addEventListener("click", async () => {
  currentExerciseIndex++;
  if (currentExerciseIndex >= currentExerciseList.length) {
    state.stats.exercisesCompleted += currentExerciseList.length;
    state.stats.studyMinutes += 5;
    await saveState();
    exitExercises();
  } else {
    renderExercise();
  }
});

document.getElementById("btn-exercise-saltar").addEventListener("click", async () => {
  currentExerciseIndex++;
  if (currentExerciseIndex >= currentExerciseList.length) {
    state.stats.studyMinutes += 5;
    await saveState();
    exitExercises();
  } else {
    renderExercise();
  }
});

// ---------------- Vocabulario ----------------
const CATEGORY_META = {
  "saludos": {
    "label": "Saludos",
    "icon": "hand"
  },
  "viaje": {
    "label": "Viaje",
    "icon": "plane"
  },
  "basico": {
    "label": "Básico",
    "icon": "circle-help"
  },
  "numeros": {
    "label": "Números",
    "icon": "hash"
  },
  "colores": {
    "label": "Colores",
    "icon": "palette"
  },
  "dias": {
    "label": "Días",
    "icon": "calendar-days"
  },
  "meses": {
    "label": "Meses",
    "icon": "calendar"
  },
  "familia": {
    "label": "Familia",
    "icon": "users"
  },
  "comida": {
    "label": "Comida",
    "icon": "utensils"
  },
  "bebidas": {
    "label": "Bebidas",
    "icon": "coffee"
  },
  "casa": {
    "label": "Casa",
    "icon": "home"
  },
  "cuerpo": {
    "label": "Cuerpo",
    "icon": "user"
  },
  "ropa": {
    "label": "Ropa",
    "icon": "shirt"
  },
  "animales": {
    "label": "Animales",
    "icon": "paw-print"
  },
  "transporte": {
    "label": "Transporte",
    "icon": "bus"
  },
  "lugares": {
    "label": "Lugares",
    "icon": "map-pin"
  },
  "clima": {
    "label": "Clima",
    "icon": "cloud-sun"
  },
  "adjetivos": {
    "label": "Adjetivos",
    "icon": "sparkles"
  },
  "verbos": {
    "label": "Verbos",
    "icon": "zap"
  },
  "emociones": {
    "label": "Emociones",
    "icon": "heart"
  },
  "trabajo": {
    "label": "Trabajo",
    "icon": "briefcase"
  },
  "tiempo": {
    "label": "Tiempo",
    "icon": "clock"
  },
  "deportes": {
    "label": "Deportes",
    "icon": "trophy"
  },
  "tecnologia": {
    "label": "Tecnología",
    "icon": "smartphone"
  },
  "naturaleza": {
    "label": "Naturaleza",
    "icon": "trees"
  }
};

let openCategories = new Set();     // categorías desplegadas en "Por temas"
let pendingVocabCats = null;        // categorías a abrir al entrar (ej. desde "Viaje")

document.getElementById("vocab-tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;
  document.querySelectorAll("#vocab-tabs .tab").forEach(t => t.classList.remove("active"));
  btn.classList.add("active");
  vocabFilter = btn.dataset.filter;
  renderVocab();
});

document.getElementById("vocab-search").addEventListener("input", renderVocab);

function renderVocab() {
  const query = document.getElementById("vocab-search").value.trim().toLowerCase();
  const list = document.getElementById("vocab-list");
  list.innerHTML = "";

  // Si hay una categoría pendiente por abrir (llegamos desde "Viaje"), la aplicamos una vez
  if (pendingVocabCats) {
    openCategories = new Set(pendingVocabCats);
    pendingVocabCats = null;
  }

  const matches = (w) =>
    w.greek.toLowerCase().includes(query) ||
    w.es.toLowerCase().includes(query) ||
    w.pron.toLowerCase().includes(query);

  // La búsqueda manda siempre: en cuanto hay texto, se acaban las tarjetas
  // y se muestra un listado plano de resultados, sea cual sea la pestaña.
  if (query) {
    let words = VOCAB.filter(matches);
    if (vocabFilter === "favoritos") {
      words = words.filter(w => state.favorites.includes(w.greek));
    }
    words.forEach(w => list.appendChild(vocabRow(w)));
    if (words.length === 0) list.appendChild(emptyMessage());
    return;
  }

  if (vocabFilter === "favoritos") {
    const words = VOCAB.filter(w => state.favorites.includes(w.greek));
    words.forEach(w => list.appendChild(vocabRow(w)));
    if (words.length === 0) list.appendChild(emptyMessage());
    return;
  }

  if (vocabFilter === "temas") {
    renderCategoryCards(list);
    return;
  }

  // "Todos"
  VOCAB.forEach(w => list.appendChild(vocabRow(w)));
}

function renderCategoryCards(list) {
  const byCat = {};
  VOCAB.forEach(w => { (byCat[w.category] ||= []).push(w); });

  Object.keys(CATEGORY_META).forEach(cat => {
    const items = byCat[cat] || [];
    if (items.length === 0) return;
    const meta = CATEGORY_META[cat];
    const isOpen = openCategories.has(cat);

    const card = document.createElement("div");
    card.className = "vocab-cat-card" + (isOpen ? " open" : "");
    card.innerHTML = `
      <button class="vocab-cat-head" type="button">
        <span class="vocab-cat-icon"><i data-lucide="${meta.icon}"></i></span>
        <span class="vocab-cat-text">
          <strong>${meta.label}</strong>
          <small>${items.length} palabras</small>
        </span>
        <span class="vocab-cat-chev">&rsaquo;</span>
      </button>
      <div class="vocab-cat-body"></div>
    `;
    const body = card.querySelector(".vocab-cat-body");
    items.forEach(w => body.appendChild(vocabRow(w)));

    card.querySelector(".vocab-cat-head").addEventListener("click", () => {
      card.classList.toggle("open");
      if (card.classList.contains("open")) openCategories.add(cat);
      else openCategories.delete(cat);
    });

    list.appendChild(card);
  });

  if (window.lucide) lucide.createIcons();
}

function emptyMessage() {
  const empty = document.createElement("p");
  empty.style.color = "var(--text-dim)";
  empty.style.textAlign = "center";
  empty.style.marginTop = "24px";
  empty.textContent = "No se encontraron palabras.";
  return empty;
}

function vocabRow(w) {
  const row = document.createElement("div");
  row.className = "vocab-item";
  const isFav = state.favorites.includes(w.greek);
  row.innerHTML = `
    <div class="vocab-word">
      <strong>${w.greek}</strong>
      <span class="pron">(${w.pron})</span>
      <span class="es">${w.es}</span>
    </div>
    <div class="vocab-actions">
      <button class="fav-btn ${isFav ? "active" : ""}">&#9829;</button>
    </div>
  `;
  row.querySelector(".fav-btn").addEventListener("click", async () => {
    if (state.favorites.includes(w.greek)) {
      state.favorites = state.favorites.filter(g => g !== w.greek);
    } else {
      state.favorites.push(w.greek);
      if (!state.stats.wordsLearned || state.stats.wordsLearned < state.favorites.length) {
        state.stats.wordsLearned = Math.max(state.stats.wordsLearned, state.favorites.length);
      }
    }
    await saveState();
    renderVocab();
  });
  return row;
}

// ---------------- Viajes ----------------
let greekVoiceChecked = false;

function pickGreekVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find(v => v.lang && v.lang.toLowerCase().startsWith("el"));
}

function showToast(message) {
  const existing = document.getElementById("app-toast");
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.id = "app-toast";
  toast.className = "app-toast";
  toast.textContent = message;
  document.querySelector(".phone").appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

function speakGreek(text) {
  if (!("speechSynthesis" in window)) {
    alert("Tu navegador no permite reproducir voz. Prueba desde Chrome o Edge.");
    return;
  }

  const trySpeak = () => {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "el-GR";
    utter.rate = 0.9;

    const voice = pickGreekVoice();
    if (voice) {
      utter.voice = voice;
    } else if (!greekVoiceChecked) {
      // Solo avisamos la primera vez, para no ser pesados
      greekVoiceChecked = true;
      console.warn("No se encontró ninguna voz griega instalada en este dispositivo.");
      showToast("Este dispositivo no tiene una voz griega instalada, así que \"Escuchar\" no puede sonar aquí.");
    }
    window.speechSynthesis.speak(utter);
  };

  // En algunos navegadores (sobre todo de escritorio) la lista de voces se
  // carga de forma asíncrona: si aún está vacía la primera vez, esperamos
  // a que termine de cargar antes de intentar hablar.
  if (window.speechSynthesis.getVoices().length === 0) {
    let spoken = false;
    const speakOnce = () => {
      if (spoken) return;
      spoken = true;
      trySpeak();
    };
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.onvoiceschanged = null;
      speakOnce();
    };
    // pequeño margen por si el navegador nunca dispara el evento
    setTimeout(speakOnce, 300);
  } else {
    trySpeak();
  }
}

function travelKey(catId, phrase) {
  return `${catId}::${phrase.greek}`;
}

function totalTravelPhrases() {
  return TRAVEL.reduce((sum, cat) => sum + cat.phrases.length, 0);
}

async function ensureTravelLoaded() {
  if (TRAVEL.length > 0) return;
  const res = await fetch("/api/travel");
  TRAVEL = (await res.json()).categories;
}

async function renderViajesHome() {
  await ensureTravelLoaded();

  const total = totalTravelPhrases();
  const mastered = state.travelMastered.length;
  document.getElementById("viajes-progress-count").textContent =
    `${mastered} / ${total} frases dominadas`;
  document.getElementById("viajes-progress-fill").style.width =
    total ? Math.round((mastered / total) * 100) + "%" : "0%";

  const grid = document.getElementById("viajes-grid");
  grid.innerHTML = "";
  TRAVEL.forEach(cat => {
    const tile = document.createElement("button");
    tile.className = "tile viajes-cat-tile";
    tile.type = "button";
    tile.innerHTML = `
      <span class="tile-icon tile-icon-blue"><i data-lucide="${cat.icon}"></i></span>
      <strong>${cat.title}</strong>
    `;
    tile.addEventListener("click", () => openViajesCategory(cat.id));
    grid.appendChild(tile);
  });

  // Frase del día: siempre la misma durante el mismo día, cambia cada 24h
  const dayIndex = Math.floor(Date.now() / 86400000);
  const flat = TRAVEL.flatMap(cat => cat.phrases.map(p => ({ cat, p })));
  if (flat.length > 0) {
    const pick = flat[dayIndex % flat.length];
    document.getElementById("viajes-daily-greek").textContent = pick.p.greek;
    document.getElementById("viajes-daily-pron").textContent = pick.p.pron;
    document.getElementById("viajes-daily-es").textContent = pick.p.es;
    document.getElementById("viajes-daily-card").onclick = () => {
      const idx = pick.cat.phrases.indexOf(pick.p);
      openViajesFrase(pick.cat.id, idx);
    };
  }

  if (window.lucide) lucide.createIcons();
}

function openViajesCategory(catId) {
  const cat = TRAVEL.find(c => c.id === catId);
  if (!cat) return;
  currentTravelCategory = catId;

  document.getElementById("viajes-cat-titulo").textContent = cat.title;
  document.getElementById("viajes-cat-subtitulo").textContent = cat.subtitle || "";

  const list = document.getElementById("viajes-cat-lista");
  list.innerHTML = "";
  cat.phrases.forEach((p, i) => {
    const isMastered = state.travelMastered.includes(travelKey(cat.id, p));
    const row = document.createElement("div");
    row.className = "vocab-item viajes-phrase-row";
    row.innerHTML = `
      <div class="vocab-word">
        <strong>${p.greek}</strong>
        <span class="pron">(${p.pron})</span>
        <span class="es">${p.es}</span>
      </div>
      <div class="vocab-actions">
        ${isMastered ? '<i data-lucide="check-circle" class="viajes-mastered-check"></i>' : ""}
        <span class="chev">&rsaquo;</span>
      </div>
    `;
    row.addEventListener("click", () => openViajesFrase(catId, i));
    list.appendChild(row);
  });

  if (window.lucide) lucide.createIcons();
  goTo("viajes-categoria");
}

function openViajesFrase(catId, index) {
  const cat = TRAVEL.find(c => c.id === catId);
  if (!cat) return;
  const phrase = cat.phrases[index];
  currentTravelCategory = catId;
  currentTravelPhraseIndex = index;

  document.getElementById("viajes-frase-greek").textContent = phrase.greek;
  document.getElementById("viajes-frase-pron").textContent = phrase.pron;
  document.getElementById("viajes-frase-es").textContent = phrase.es;
  updateMarcarButton();
  hidePronunResult();

  goTo("viajes-frase");
}

function updateMarcarButton() {
  const cat = TRAVEL.find(c => c.id === currentTravelCategory);
  const phrase = cat.phrases[currentTravelPhraseIndex];
  const isMastered = state.travelMastered.includes(travelKey(cat.id, phrase));
  document.getElementById("viajes-marcar-label").textContent =
    isMastered ? "Dominada" : "Marcar";
  document.getElementById("btn-viajes-marcar").classList.toggle("active", isMastered);
}

document.getElementById("btn-viajes-escuchar").addEventListener("click", () => {
  speakGreek(document.getElementById("viajes-frase-greek").textContent);
});
document.getElementById("btn-viajes-escuchar-2").addEventListener("click", () => {
  speakGreek(document.getElementById("viajes-frase-greek").textContent);
});

document.getElementById("btn-viajes-marcar").addEventListener("click", async () => {
  const cat = TRAVEL.find(c => c.id === currentTravelCategory);
  const phrase = cat.phrases[currentTravelPhraseIndex];
  const key = travelKey(cat.id, phrase);
  if (state.travelMastered.includes(key)) {
    state.travelMastered = state.travelMastered.filter(k => k !== key);
  } else {
    state.travelMastered.push(key);
  }
  await saveState();
  updateMarcarButton();
});

// ---------------- Pronunciación (transcripción + comparación de texto) ----------------
// No usa Azure Pronunciation Assessment: el griego (el-GR) no está confirmado como
// soportado por esa función en concreto. En su lugar, transcribimos lo que dice el
// usuario con el reconocimiento de voz del propio navegador y comparamos el texto
// con la frase esperada. Es una comprobación aproximada de las palabras, no una
// puntuación fonética real — y así lo decimos en la interfaz, sin dar una falsa
// sensación de precisión.
const PRONUNCIATION_THRESHOLDS = { excellent: 0.8, good: 0.55 };

function normalizeGreek(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")   // quita tildes/diacríticos
    .replace(/[^\u03b1-\u03c9\s]/g, "") // solo letras griegas y espacios
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeSpanish(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita tildes
    .replace(/[^a-z0-9\s]/g, "")     // solo letras/números latinos y espacios
    .replace(/\s+/g, " ")
    .trim();
}

function levenshtein(a, b) {
  const dp = [];
  for (let i = 0; i <= a.length; i++) dp.push([i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function textSimilarity(a, b) {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

function getSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR();
  rec.lang = "el-GR";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  return rec;
}

function showPronunResult(kind, title, detail) {
  const box = document.getElementById("pronun-result");
  box.hidden = false;
  box.className = "pronun-result pronun-" + kind;
  document.getElementById("pronun-result-title").textContent = title;
  document.getElementById("pronun-result-detail").textContent = detail;
}

function hidePronunResult() {
  document.getElementById("pronun-result").hidden = true;
}

function evaluatePronunciation(heard, expected) {
  const a = normalizeGreek(heard);
  const b = normalizeGreek(expected);
  if (!a) {
    showPronunResult("bad", "No he podido entenderte",
      "Inténtalo otra vez, hablando un poco más alto y claro.");
    return;
  }
  const score = textSimilarity(a, b);
  if (score >= PRONUNCIATION_THRESHOLDS.excellent) {
    showPronunResult("good", "🟢 ¡Muy bien!", `Has dicho: "${heard}"`);
  } else if (score >= PRONUNCIATION_THRESHOLDS.good) {
    showPronunResult("ok", "🟡 Casi",
      `Has dicho: "${heard}" — la frase es "${expected}"`);
  } else {
    showPronunResult("bad", "🔴 Inténtalo de nuevo",
      `Has dicho: "${heard}" — no se parece mucho a "${expected}"`);
  }
}

document.getElementById("btn-viajes-pronunciar").addEventListener("click", () => {
  const btn = document.getElementById("btn-viajes-pronunciar");
  const label = document.getElementById("viajes-pronunciar-label");
  const rec = getSpeechRecognition();

  if (!rec) {
    showPronunResult("bad", "No disponible",
      "Tu navegador no admite reconocimiento de voz. Prueba desde Chrome o Edge, en ordenador o Android.");
    return;
  }

  hidePronunResult();
  btn.disabled = true;
  label.textContent = "Escuchando…";

  const expected = document.getElementById("viajes-frase-greek").textContent;
  let done = false;
  const safety = setTimeout(() => { if (!done) rec.stop(); }, 8000);

  rec.onresult = (e) => {
    done = true;
    clearTimeout(safety);
    evaluatePronunciation(e.results[0][0].transcript, expected);
  };
  rec.onerror = (e) => {
    done = true;
    clearTimeout(safety);
    const messages = {
      "not-allowed": "Necesitamos acceso al micrófono para practicar la pronunciación.",
      "service-not-allowed": "Necesitamos acceso al micrófono para practicar la pronunciación.",
      "no-speech": "No he podido entenderte. Inténtalo otra vez.",
      "audio-capture": "No se ha detectado ningún micrófono.",
      "network": "Fallo de red. Comprueba tu conexión e inténtalo de nuevo."
    };
    showPronunResult("bad", "Vaya…", messages[e.error] || "Ha ocurrido un error. Inténtalo de nuevo.");
  };
  rec.onend = () => {
    label.textContent = "Pronunciar";
    btn.disabled = false;
  };

  try {
    rec.start();
  } catch (err) {
    label.textContent = "Pronunciar";
    btn.disabled = false;
  }
});

document.getElementById("btn-pronun-retry").addEventListener("click", () => {
  document.getElementById("btn-viajes-pronunciar").click();
});

document.getElementById("btn-viajes-frase-back").addEventListener("click", () => {
  if (currentTravelCategory) {
    openViajesCategory(currentTravelCategory);
  } else {
    goTo("viajes");
  }
});

// ---------------- Progreso ----------------
function levelTag(percent) {
  if (percent >= 90) return "Experto";
  if (percent >= 60) return "Avanzado";
  if (percent >= 25) return "Intermedio";
  return "Principiante";
}

function renderProgress() {
  const percent = Math.round((state.completedLessons.length / TOTAL_LESSONS) * 100);
  document.getElementById("ring-percent").textContent = percent + "%";

  const nl = nextLesson();
  const currentSublevel = nl ? nl.module_sublevel : (LESSONS[LESSONS.length - 1]?.module_sublevel || "A1.1");
  document.getElementById("ring-level").textContent = currentSublevel;
  document.getElementById("level-tag").textContent = levelTag(percent);

  const circumference = 326.7;
  const offset = circumference * (1 - percent / 100);
  document.getElementById("progress-ring-fill").style.strokeDashoffset = offset;

  const { streakCount, weekMap } = computeStreak();
  document.getElementById("streak-count").textContent = streakCount;

  const dayLabels = ["L", "M", "X", "J", "V", "S", "D"];
  const row = document.getElementById("streak-row");
  row.innerHTML = "";
  dayLabels.forEach((label, i) => {
    const el = document.createElement("div");
    el.className = "streak-day" + (weekMap[i] ? " done" : "");
    el.innerHTML = weekMap[i] ? "&#10003;" : label;
    row.appendChild(el);
  });

  document.getElementById("stat-lessons").textContent = state.completedLessons.length;
  document.getElementById("stat-words").textContent = state.favorites.length;
  document.getElementById("stat-exercises").textContent = state.stats.exercisesCompleted;
  const mins = state.stats.studyMinutes;
  document.getElementById("stat-time").textContent =
    mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}min` : `${mins} min`;

  renderModuleProgressList();
  if (window.lucide) lucide.createIcons();
}

function renderModuleProgressList() {
  const wrap = document.getElementById("module-progress-list");
  wrap.innerHTML = "";
  getModules().forEach(mod => {
    const done = mod.lessons.filter(l => state.completedLessons.includes(l.id)).length;
    const total = mod.lessons.length;
    const percent = Math.round((done / total) * 100);

    const row = document.createElement("button");
    row.type = "button";
    row.className = `module-progress-row module-${mod.color}`;
    row.innerHTML = `
      <span class="module-progress-icon"><i data-lucide="${mod.icon}"></i></span>
      <span class="module-progress-text">
        <span class="module-progress-title">
          <strong>${mod.number}. ${mod.title}</strong>
          <small>${done}/${total}</small>
        </span>
        <span class="module-progress-bar"><span class="module-progress-bar-fill" style="width:${percent}%"></span></span>
      </span>
    `;
    row.addEventListener("click", () => openModule(mod.number));
    wrap.appendChild(row);
  });
}

function markActiveToday() {
  const today = new Date().toISOString().slice(0, 10);
  if (!state.streak.activeDates.includes(today)) {
    state.streak.activeDates.push(today);
  }
}

function computeStreak() {
  const dates = new Set(state.streak.activeDates);
  let streakCount = 0;
  let cursor = new Date();
  // cuenta hacia atrás desde hoy mientras haya actividad consecutiva
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streakCount++;
    cursor.setDate(cursor.getDate() - 1);
  }

  // mapa de la semana actual (lunes=0 ... domingo=6)
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // convierte domingo=0 a domingo=6
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);

  const weekMap = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    weekMap.push(dates.has(d.toISOString().slice(0, 10)));
  }
  return { streakCount, weekMap };
}

// ---------------- Perfil ----------------
function renderPerfil() {
  const guestView = document.getElementById("perfil-guest");
  const userView = document.getElementById("perfil-user");

  if (uid && currentUser) {
    guestView.hidden = true;
    userView.hidden = false;

    const name = currentUser.displayName || "Sin nombre";
    const email = currentUser.email || "";
    document.getElementById("profile-name").textContent = name;
    document.getElementById("profile-email").textContent = email;
    document.getElementById("profile-avatar").textContent =
      (name || email || "?").trim().charAt(0).toUpperCase();
    document.getElementById("profile-lessons").textContent = state.completedLessons.length;
    document.getElementById("profile-words").textContent = state.favorites.length;
  } else {
    guestView.hidden = false;
    userView.hidden = true;
  }
}

function authErrorMessage(code) {
  const map = {
    "auth/invalid-email": "El email no es válido.",
    "auth/user-not-found": "No existe ninguna cuenta con ese email.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/invalid-credential": "Email o contraseña incorrectos.",
    "auth/email-already-in-use": "Ya existe una cuenta con ese email.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
    "auth/missing-password": "Escribe una contraseña.",
    "auth/too-many-requests": "Demasiados intentos. Espera un momento y vuelve a intentarlo."
  };
  return map[code] || "Ha ocurrido un error. Inténtalo de nuevo.";
}

document.querySelectorAll("[data-auth-tab]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-auth-tab]").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const isLogin = btn.dataset.authTab === "login";
    document.getElementById("form-login").hidden = !isLogin;
    document.getElementById("form-register").hidden = isLogin;
  });
});

document.getElementById("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const errorEl = document.getElementById("login-error");
  errorEl.textContent = "";
  try {
    const cred = await window.__firebase.signInWithEmailAndPassword(
      window.__firebase.auth, email, password
    );
    currentUser = cred.user;
    uid = currentUser.uid;
    await loadState();
    renderHome();
    renderLessonList();
    renderPerfil();
  } catch (err) {
    errorEl.textContent = authErrorMessage(err.code);
  }
});

document.getElementById("form-register").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("register-name").value.trim();
  const email = document.getElementById("register-email").value.trim();
  const password = document.getElementById("register-password").value;
  const errorEl = document.getElementById("register-error");
  errorEl.textContent = "";
  try {
    const cred = await window.__firebase.createUserWithEmailAndPassword(
      window.__firebase.auth, email, password
    );
    if (name) {
      await window.__firebase.updateProfile(cred.user, { displayName: name });
    }
    currentUser = window.__firebase.auth.currentUser;
    uid = currentUser.uid;
    renderPerfil();
  } catch (err) {
    errorEl.textContent = authErrorMessage(err.code);
  }
});

// ---------------- Ajustes ----------------
function renderAjustes() {
  const logoutBtn = document.getElementById("btn-logout");
  logoutBtn.style.display = uid ? "flex" : "none";
}

document.getElementById("btn-logout").addEventListener("click", async () => {
  await window.__firebase.signOut(window.__firebase.auth);
  uid = null;
  currentUser = null;
  state = defaultState();
  renderHome();
  renderLessonList();
  goTo("perfil");
});

document.getElementById("btn-reset-progress").addEventListener("click", async () => {
  const ok = confirm("¿Seguro que quieres reiniciar todo tu progreso? Esta acción no se puede deshacer.");
  if (!ok) return;
  state = defaultState();
  await saveState();
  renderHome();
  renderLessonList();
  renderProgress();
  renderPerfil();
});

// ---------------- Firebase: carga y guardado de estado ----------------
async function saveState() {
  if (!uid || !db) return;
  try {
    await setDoc(doc(db, "users", uid), state, { merge: false });
  } catch (err) {
    console.error("Error guardando en Firestore:", err);
  }
}

async function loadState() {
  if (!uid || !db) return;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      state = { ...defaultState(), ...snap.data() };
    } else {
      state = defaultState();
    }
  } catch (err) {
    console.error("Error leyendo Firestore:", err);
  }
}

async function initFirebase() {
  const fb = window.__firebase;
  db = fb.db;
  doc = fb.doc;
  getDoc = fb.getDoc;
  setDoc = fb.setDoc;

  fb.onAuthStateChanged(fb.auth, async (user) => {
    if (user) {
      uid = user.uid;
      currentUser = user;
      await loadState();
    } else {
      uid = null;
      currentUser = null;
      state = defaultState();
    }
    renderHome();
    renderLessonList();
    renderPerfil();
  });
}

// ---------------- Arranque ----------------
// Si firebase-config.js ya terminó de cargar (y ya disparó el evento
// "firebase-ready" antes de que esta línea se ejecutara), window.__firebase
// ya existe: lo detectamos e iniciamos directamente en vez de esperar
// un evento que ya pasó y que nunca volveríamos a recibir.
if (window.__firebase) {
  initFirebase();
} else {
  window.addEventListener("firebase-ready", initFirebase);
}
loadData();
