/* Virage — application autonome de révision. */
(() => {
  'use strict';

  const KEY = 'virage-progress-v1';
  const app = document.querySelector('#app');
  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({
    '&': '&', '<': '<', '>': '>', '"': '"', "'": '''
  })[c]);

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* Le jeu reste utilisable sans stockage. */ }
  }

  const state = Object.assign({
    xp: 0, sessions: 0, answers: 0, correct: 0, errors: [],
    topics: {}, sound: false, theme: 'jour', perfectRuns: 0
  }, read(KEY));

  let quiz = null;
  let timer = null;
  let timeLeft = 480;
  const today = () => new Date().toLocaleDateString('fr-FR');
  const xp = () => Math.max(0, Number(state.xp) || 0);
  const stats = topic => state.topics[topic] || { seen: 0, correct: 0 };
  const accuracy = s => s.seen ? s.correct / s.seen : 0;
  const setTheme = () => document.body.classList.toggle('night-mode', state.theme === 'nuit');

  const signs = new Map([
    ['panneaux-1', [
      'Triangle blanc bordé de rouge avec un point d’exclamation noir',
      `<path d="M50 10 94 88H6Z" fill="white" stroke="#c5192d" stroke-width="8" stroke-linejoin="round"/>
       <path d="M50 39v22" stroke="#111" stroke-width="7" stroke-linecap="round"/>
       <circle cx="50" cy="74" r="4" fill="#111"/>`
    ]],
    ['panneaux-2', [
      'Disque bleu avec une flèche blanche vers la droite',
      `<circle cx="50" cy="50" r="45" fill="#0057a8"/>
       <path d="M23 50h52M55 30l20 20-20 20" fill="none" stroke="white" stroke-width="9" stroke-linejoin="round"/>`
    ]],
    ['panneaux-3', [
      'Octogone rouge portant le mot STOP',
      `<path d="M32 8h36l24 24v36L68 92H32L8 68V32Z" fill="#bf1826" stroke="white" stroke-width="4"/>
       <text x="50" y="58" text-anchor="middle" fill="white" font-family="Arial,sans-serif" font-size="24" font-weight="bold">STOP</text>`
    ]],
    ['priorite-2', [
      'Triangle blanc inversé bordé de rouge',
      `<path d="M10 18h80L50 88Z" fill="white" stroke="#bf1826" stroke-width="9" stroke-linejoin="round"/>`
    ]]
  ]);

  function renderPanneau(id) {
    const sign = signs.get(id);
    if (!sign) return '';
    const [description, drawing] = sign;
    return `<svg class="panneau-virage" viewBox="0 0 100 100" width="112" height="112"
      role="img" aria-label="${esc(description)}" style="display:block;margin:12px auto 18px">
      ${drawing}
    </svg>`;
  }

  function updateHeader() {
    $('#top-xp').textContent = xp();
    const sound = $('#sound-toggle');
    sound.setAttribute('aria-pressed', state.sound);
    sound.innerHTML = `Son <span aria-hidden="true">${state.sound ? 'on' : 'off'}</span>`;
  }

  function renderHome() {
    setTheme();
    const total = state.answers ? Math.round(state.correct / state.answers * 100) : 0;
    const day = read(KEY + '-day');
    const count = day.date === today() ? Math.min(day.count || 0, 5) : 0;
    const night = xp() >= 120;
    const badges = [
      ['Premier kilomètre', state.sessions > 0],
      ['Sans faute', state.perfectRuns > 0],
      ['100 XP', xp() >= 100],
      ['Explorateur·rice', VIRAGE_TOPICS.every(t => stats(t.name).seen > 0)]
    ].map(([label, ok]) =>
      `<span class="badge ${ok ? 'earned' : ''}" title="${ok ? 'Badge obtenu' : 'À débloquer'}">${ok ? '✦' : '○'} ${label}</span>`
    ).join('');

    const cards = VIRAGE_TOPICS.map(t => {
      const s = stats(t.name);
      const pct = Math.round(accuracy(s) * 100);
      return `<article class="topic-card">
        <span class="topic-icon" aria-hidden="true">${t.icon}</span>
        <div class="topic-info"><strong>${esc(t.name)}</strong>
          <small>${s.seen ? `${pct}% de réussite · ${s.seen} réponse${s.seen > 1 ? 's' : ''}` : 'Pas encore exploré'}</small>
          <div class="mini-track" aria-label="Progression ${pct}%"><span style="width:${pct}%"></span></div>
        </div>
        <button class="topic-play" type="button" data-topic="${esc(t.name)}" aria-label="Réviser : ${esc(t.name)}">→</button>
      </article>`;
    }).join('');

    const modes = [
      ['diagnostic', '⌁', 'Diagnostic', 'Un parcours qui cible les thèmes à renforcer.'],
      ['practice', '↺', 'Révision libre', 'Des questions variées, sans pression.'],
      ['errors', '✎', 'Mes erreurs', 'Revoir les questions qui vous ont posé problème.'],
      ['exam', '◷', 'Examen blanc', 'Une simulation courte pour se situer.']
    ].map(([action, icon, title, description]) =>
      `<button class="mode-card" type="button" data-action="${action}">
        <span class="mode-arrow" aria-hidden="true">↗</span>
        <span class="mode-icon" aria-hidden="true">${icon}</span>
        <h3>${title}</h3><p>${description}</p>
      </button>`
    ).join('');

    app.innerHTML = `
      <section class="home-grid">
        <div class="hero"><div class="hero-copy">
          <div class="eyebrow">Carnet de route · ${state.sessions ? `étape ${String(state.sessions + 1).padStart(2, '0')}` : 'départ'}</div>
          <h1>Le bon réflexe<br>au bon moment.</h1>
          <p>Un entraînement pour faire du code de la route une seconde nature.</p>
          <button class="primary-btn" type="button" data-action="diagnostic">${state.sessions ? 'Reprendre la route' : 'Faire mon diagnostic'} <span aria-hidden="true">↗</span></button>
        </div><svg class="hero-art" viewBox="0 0 190 200" aria-hidden="true">
          <path d="M98 205 C78 153 124 139 93 108 C62 77 114 63 94 0" fill="none" stroke="#d8e7d6" stroke-width="35"/>
          <path d="M98 205 C78 153 124 139 93 108 C62 77 114 63 94 0" fill="none" stroke="#315a48" stroke-width="2" stroke-dasharray="11 12"/>
          <circle cx="105" cy="122" r="25" fill="#e66f42"/>
          <path d="M96 122h18m-9-9 9 9-9 9" stroke="white" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M137 40h29v29h-29z" fill="#edc96b"/>
          <path d="M151.5 45v19m-8-9.5h16" stroke="#315a48" stroke-width="2"/>
        </svg></div>
        <section class="daily-card" aria-label="Objectif du jour"><div>
          <div class="daily-top"><span class="eyebrow">La petite étape du jour</span><div class="stamp" aria-hidden="true">${count}/5</div></div>
          <h2>Cinq questions.<br>Un bon départ.</h2>
          <p>${count === 5 ? 'Étape accomplie : bravo !' : 'Quelques minutes suffisent pour avancer.'}</p>
          <div class="daily-progress" role="progressbar" aria-label="Objectif quotidien" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="5"><span style="width:${count * 20}%"></span></div>
        </div><button class="secondary-btn" type="button" data-action="practice">Continuer ma révision</button></section>
        <div class="stats-strip" aria-label="Vos statistiques">
          <div class="stat-cell"><div class="stat-num">${xp()}</div><div class="stat-label">XP gagnés</div></div>
          <div class="stat-cell"><div class="stat-num">${total}%</div><div class="stat-label">Réussite globale</div></div>
          <div class="stat-cell"><div class="stat-num">${state.sessions}</div><div class="stat-label">Sessions terminées</div></div>
        </div>
      </section>
      <div class="section-head"><div><div class="eyebrow">Choisissez votre parcours</div><h2>On prend quelle route ?</h2></div><p>À vous de choisir le rythme.</p></div>
      <section class="mode-grid" aria-label="Modes de révision">${modes}</section>
      <div class="section-head"><div><div class="eyebrow">Six repères à explorer</div><h2>Ma progression par thème</h2></div></div>
      <section class="topics" aria-label="Progression par thème">${cards}</section>
      <section class="bottom-grid">
        <div class="panel"><h3>Mes petits jalons</h3><div class="badge-row">${badges}</div></div>
        <div class="panel"><h3>Un peu de style</h3><div class="cosmetic">
          <span>${night ? 'Ambiance nuit débloquée ✦' : 'Ambiance nuit dès 120 XP'}</span>
          <select id="theme-select" aria-label="Choisir le thème" ${night ? '' : 'disabled'}>
            <option value="jour" ${state.theme === 'jour' ? 'selected' : ''}>Jour</option>
            ${night ? `<option value="nuit" ${state.theme === 'nuit' ? 'selected' : ''}>Nuit</option>` : ''}
          </select>
        </div></div>
      </section>
      <p class="safety-note"><strong>Rappel sécurité :</strong> ne jouez jamais en conduisant, même à l’arrêt temporaire dans la circulation.</p>
      <p class="notice">Ces questions d’entraînement ne sont ni exhaustives ni officielles. Vérifiez les règles en vigueur auprès des sources officielles.</p>`;
    updateHeader();
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function start(mode, topic) {
    stopTimer();
    let pool = VIRAGE_QUESTIONS.slice();
    let count = 8;

    if (mode === 'topic') {
      pool = pool.filter(q => q.topic === topic);
      count = Math.min(6, pool.length);
    } else if (mode === 'errors') {
      const ids = new Set(state.errors);
      pool = shuffle(pool.filter(q => ids.has(q.id)));
      count = pool.length;
    } else if (mode === 'exam') {
      count = 10;
    } else if (mode === 'practice') {
      pool = shuffle(pool);
    } else if (mode === 'diagnostic') {
      const priority = VIRAGE_TOPICS.slice().sort((a, b) => {
        const aa = stats(a.name), bb = stats(b.name);
        if (Boolean(aa.seen) !== Boolean(bb.seen)) return aa.seen ? 1 : -1;
        return accuracy(aa) - accuracy(bb);
      }).map(t => t.name);
      pool.sort((a, b) => priority.indexOf(a.topic) - priority.indexOf(b.topic));
    }

    const questions = pool.slice(0, count);
    if (!questions.length) {
      quiz = null;
      renderEmpty(mode);
      return;
    }

    quiz = { mode, questions, index: 0, correct: 0, missed: [], answered: false };
    timeLeft = 480;
    renderQuestion();
    if (mode === 'exam') {
      timer = setInterval(() => {
        timeLeft--;
        const node = $('#timer');
        if (node) node.textContent = formatTime(timeLeft);
        if (timeLeft <= 0) finish();
      }, 1000);
    }
  }

  function formatTime(seconds) {
    const s = Math.max(0, seconds);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function renderEmpty(mode) {
    const errors = mode === 'errors';
    app.innerHTML = `<div class="screen-head"><button class="back-button" data-action="home">← Retour à l’accueil</button></div>
      <div class="empty-state"><div class="empty-icon">${errors ? '✎' : '↗'}</div>
        <h2>${errors ? 'Aucune erreur à revoir' : 'Aucune question disponible'}</h2>
        <p>${errors ? 'Vous n’avez pas encore d’erreur enregistrée.' : 'Essayez une autre activité.'}</p>
        <button class="primary-btn" data-action="diagnostic">Commencer un diagnostic</button>
      </div>`;
  }

  function renderQuestion() {
    if (!quiz) return;
    const q = quiz.questions[quiz.index];
    const total = quiz.questions.length;
    const pct = Math.round(quiz.index / total * 100);
    const label = {
      diagnostic: 'Diagnostic adaptatif', practice: 'Révision libre',
      errors: 'Carnet d’erreurs', exam: 'Examen blanc', topic: q.topic
    }[quiz.mode] || q.topic;

    app.innerHTML = `
      <div class="screen-head"><button class="back-button" data-action="quit">← Quitter</button><span class="eyebrow">${esc(label)}</span></div>
      <section class="quiz-shell">
        <div class="quiz-meta"><span>Question ${quiz.index + 1} sur ${total}</span>
          ${quiz.mode === 'exam'
            ? `<strong aria-label="Temps restant" id="timer">${formatTime(timeLeft)}</strong>`
            : `<span>${quiz.correct} bonne${quiz.correct > 1 ? 's' : ''} réponse${quiz.correct > 1 ? 's' : ''}</span>`}
        </div>
        <div class="quiz-track" role="progressbar" aria-label="Avancement du quiz" aria-valuenow="${quiz.index}" aria-valuemin="0" aria-valuemax="${total}"><span style="width:${pct}%"></span></div>
        <article class="question-card">
          <div class="question-kicker">${esc(q.topic)}</div>
          <h1>${esc(q.text)}</h1>
          <div class="question-context">${esc(q.scene)}</div>
          ${renderPanneau(q.id)}
          <div class="answers" role="group" aria-label="Choisissez une réponse">
            ${q.answers.map((a, i) => `<button class="answer-option" data-answer="${i}" type="button">
              <span class="answer-letter">${String.fromCharCode(65 + i)}</span><span>${esc(a)}</span>
            </button>`).join('')}
          </div>
          <div id="feedback" aria-live="assertive"></div>
          <div class="quiz-footer"><small>Choisissez la réponse la plus sûre et adaptée.</small>
            <button id="next" class="secondary-btn" type="button" disabled>${quiz.index === total - 1 ? 'Voir mon bilan' : 'Suivante'} →</button>
          </div>
        </article>
      </section>`;
    $('.answer-option')?.focus({ preventScroll: true });
  }

  function playTone(ok) {
    if (!state.sound) return;
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      const ctx = new C(), oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = ok ? 660 : 220;
      gain.gain.value = 0.055;
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.11);
      oscillator.onended = () => ctx.close();
    } catch { /* Audio optionnel. */ }
  }

  function answer(index) {
    if (!quiz || quiz.answered) return;
    quiz.answered = true;
    const q = quiz.questions[quiz.index];
    const ok = index === q.correct;
    if (ok) quiz.correct++;
    else quiz.missed.push(q.id);
    playTone(ok);

    app.querySelectorAll('.answer-option').forEach((button, i) => {
      button.disabled = true;
      if (i === q.correct) button.classList.add('correct');
      if (i === index && !ok) button.classList.add('wrong');
    });
    $('#feedback').innerHTML = `<div class="feedback ${ok ? '' : 'is-wrong'}">
      <strong>${ok ? 'Bien vu !' : 'On retient pour la prochaine fois.'}</strong>${esc(q.explanation)}
    </div>`;
    $('#next').disabled = false;
    $('#next').focus();
  }

  function next() {
    if (!quiz || !quiz.answered) return;
    if (quiz.index === quiz.questions.length - 1) finish();
    else {
      quiz.index++;
      quiz.answered = false;
      renderQuestion();
    }
  }

  function finish() {
    if (!quiz) return;
    stopTimer();
    const questions = quiz.questions;
    const missed = new Set(quiz.missed);

    if (quiz.mode === 'exam') {
      const firstUnanswered = quiz.index + (quiz.answered ? 1 : 0);
      for (let i = firstUnanswered; i < questions.length; i++) missed.add(questions[i].id);
    }

    for (const q of questions) {
      const s = state.topics[q.topic] ||= { seen: 0, correct: 0 };
      state.answers++;
      s.seen++;
      if (!missed.has(q.id)) {
        state.correct++;
        s.correct++;
      }
    }

    const played = new Set(questions.map(q => q.id));
    state.errors = [...new Set([...state.errors.filter(id => !played.has(id)), ...missed])];
    const perfect = quiz.correct === questions.length;
    const earned = quiz.correct * 10 + (perfect ? 15 : 0);
    state.xp += earned;
    state.sessions++;
    if (perfect) state.perfectRuns++;
    const dayKey = KEY + '-day';
    const day = read(dayKey);
    const date = today();
    write(dayKey, { date, count: (day.date === date ? day.count || 0 : 0) + questions.length });
    write(KEY, state);

    const result = { score: quiz.correct, total: questions.length, xp: earned, missed: [...missed] };
    quiz = null;
    renderResult(result);
  }

  function renderResult(result) {
    setTheme();
    const ratio = result.score / result.total;
    const title = ratio === 1 ? 'Impeccable !' : ratio >= 0.7 ? 'Belle avancée !'
      : ratio >= 0.4 ? 'Vous progressez.' : 'Chaque essai compte.';
    const missed = result.missed.map(id => VIRAGE_QUESTIONS.find(q => q.id === id)).filter(Boolean);
    app.innerHTML = `<section class="result-card">
      <div class="result-medal" aria-hidden="true">${ratio === 1 ? '✦' : ratio >= 0.7 ? '↗' : '⌁'}</div>
      <div class="eyebrow">Carnet de route mis à jour</div>
      <h1>${title}</h1><p>Votre entraînement est terminé.</p>
      <div class="result-score">${result.score}<span style="font-size:25px;color:var(--muted)"> / ${result.total}</span></div>
      <p>+${result.xp} XP · ${Math.round(ratio * 100)} % de réussite</p>
      ${missed.length ? `<div class="result-errors"><strong>À revoir tranquillement</strong><ul>
        ${missed.map(q => `<li>${esc(q.topic)} — ${esc(q.explanation)}</li>`).join('')}
      </ul></div>` : ''}
      <div class="result-actions">
        <button class="primary-btn" data-action="home">Retour au tableau de bord</button>
        <button class="secondary-btn" data-action="diagnostic">Nouvelle session</button>
      </div>
      <p class="notice">Ces exemples d’entraînement ne remplacent pas les supports officiels.</p>
    </section>`;
    updateHeader();
  }

  app.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.id === 'next') return next();
    if (button.hasAttribute('data-answer')) return answer(Number(button.dataset.answer));
    if (button.hasAttribute('data-topic')) return start('topic', button.dataset.topic);
    const action = button.dataset.action;
    if (action === 'home' || action === 'quit') {
      stopTimer();
      quiz = null;
      renderHome();
    } else if (['diagnostic', 'practice', 'errors', 'exam'].includes(action)) {
      start(action);
    }
  });

  app.addEventListener('change', event => {
    if (event.target.id !== 'theme-select') return;
    state.theme = event.target.value;
    write(KEY, state);
    setTheme();
  });

  $('#sound-toggle').addEventListener('click', () => {
    state.sound = !state.sound;
    write(KEY, state);
    updateHeader();
  });

  renderHome();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
})();
