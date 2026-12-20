/* Illustrations pédagogiques de Virage, utilisables hors ligne. */
(() => {
  'use strict';

  const app = document.querySelector('#app');
  if (!app || typeof VIRAGE_QUESTIONS === 'undefined') return;

  const panneaux = {
    'panneaux-3': {
      description: 'Panneau octogonal rouge portant le mot STOP',
      dessin: `
        <path d="M32 8h36l24 24v36L68 92H32L8 68V32z"
              fill="#bf1826" stroke="#fff" stroke-width="4"/>
        <text x="50" y="58" text-anchor="middle" fill="#fff"
              font-family="Arial,sans-serif" font-size="24"
              font-weight="bold">STOP</text>`
    },
    'priorite-2': {
      description: 'Triangle blanc pointant vers le bas, bordé de rouge',
      dessin: `
        <path d="M10 18h80L50 88z" fill="#fff" stroke="#bf1826"
              stroke-width="9" stroke-linejoin="round"/>`
    }
  };

  const questionsIllustrees = VIRAGE_QUESTIONS.filter(
    question => Object.hasOwn(panneaux, question.id)
  );

  function afficherPanneau() {
    const carte = app.querySelector('.question-card');
    if (!carte || carte.querySelector('.panneau-virage')) return;

    const titre = carte.querySelector('h1');
    const contexte = carte.querySelector('.question-context');
    if (!titre || !contexte) return;

    const question = questionsIllustrees.find(
      q => q.text === titre.textContent && q.scene === contexte.textContent
    );
    if (!question) return;

    const panneau = panneaux[question.id];
    contexte.insertAdjacentHTML('afterend', `
      <svg class="panneau-virage" viewBox="0 0 100 100"
           width="112" height="112" role="img"
           aria-label="${panneau.description}"
           style="display:block; margin:0 auto 18px">
        ${panneau.dessin}
      </svg>
    `);
  }

  new MutationObserver(afficherPanneau).observe(app, {
    childList: true,
    subtree: true
  });
  afficherPanneau();
})();
