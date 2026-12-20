/* Virage — application autonome de révision. Aucune donnée ne quitte cet appareil. */
(() => {
  'use strict';
  const KEY='virage-progress-v1';
  const app=document.querySelector('#app');
  const $=(s,root=document)=>root.querySelector(s);
  const esc=(s)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fresh=()=>({xp:0,sessions:0,answers:0,correct:0,errors:[],topics:{},sound:false,theme:'jour',perfectRuns:0});
  let state=load(); let quiz=null; let timer=null; let timeLeft=480;
  function load(){try{const saved=JSON.parse(localStorage.getItem(KEY));return Object.assign(fresh(),saved||{});}catch(_){return fresh();}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(_){/* Le jeu reste utilisable si le stockage est indisponible. */}}
  function setTheme(){document.body.classList.toggle('night-mode',state.theme==='nuit');}
  function xp(){return Math.max(0,Number(state.xp)||0)}
  function statsFor(topic){return state.topics[topic]||{seen:0,correct:0};}
  function accuracy(topic){const s=statsFor(topic);return s.seen?s.correct/s.seen:0;}
  function earned(){return [{label:'Premier kilomètre',ok:state.sessions>0},{label:'Sans faute',ok:state.perfectRuns>0},{label:'100 XP',ok:xp()>=100},{label:'Explorateur·rice',ok:VIRAGE_TOPICS.every(t=>statsFor(t.name).seen>0)}];}
  function renderHome(){
    setTheme();
    const total=state.answers?Math.round(state.correct/state.answers*100):0;
    const today=JSON.parse(localStorage.getItem(KEY+'-day')||'{}');
    const date=new Date().toLocaleDateString('fr-FR');
    const todayCount=today.date===date?today.count||0:0;
    const topicCards=VIRAGE_TOPICS.map(t=>{const s=statsFor(t.name);const pct=s.seen?Math.round(s.correct/s.seen*100):0;return `<article class="topic-card"><span class="topic-icon" aria-hidden="true">${t.icon}</span><div class="topic-info"><strong>${esc(t.name)}</strong><small>${s.seen?`${pct}% de réussite · ${s.seen} réponse${s.seen>1?'s':''}`:'Pas encore exploré'}</small><div class="mini-track" aria-label="Progression ${pct}%"><span style="width:${pct}%"></span></div></div><button class="topic-play" type="button" data-topic="${esc(t.name)}" aria-label="Réviser : ${esc(t.name)}">→</button></article>`}).join('');
    const badges=earned().map(b=>`<span class="badge ${b.ok?'earned':''}" ${b.ok?'title="Badge obtenu"':'title="À débloquer"'}>${b.ok?'✦':'○'} ${b.label}</span>`).join('');
    const nightUnlocked=xp()>=120;
    app.innerHTML=`<section class="home-grid">
      <div class="hero"><div class="hero-copy"><div class="eyebrow">Carnet de route · ${state.sessions?`étape ${String(state.sessions+1).padStart(2,'0')}`:'départ'}</div><h1>Le bon réflexe<br>au bon moment.</h1><p>Un entraînement tranquille pour faire du code de la route une seconde nature.</p><button class="primary-btn" type="button" data-action="diagnostic">${state.sessions?'Reprendre la route':'Faire mon diagnostic'} <span aria-hidden="true">↗</span></button></div><svg class="hero-art" viewBox="0 0 190 200" aria-hidden="true"><path d="M98 205 C78 153 124 139 93 108 C62 77 114 63 94 0" fill="none" stroke="#d8e7d6" stroke-width="35"/><path d="M98 205 C78 153 124 139 93 108 C62 77 114 63 94 0" fill="none" stroke="#315a48" stroke-width="2" stroke-dasharray="11 12"/><circle cx="105" cy="122" r="25" fill="#e66f42"/><path d="M96 122h18m-9-9 9 9-9 9" stroke="white" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M137 40h29v29h-29z" fill="#edc96b"/><path d="M151.5 45v19m-8-9.5h16" stroke="#315a48" stroke-width="2"/></svg></div>
      <section class="daily-card" aria-label="Objectif du jour"><div><div class="daily-top"><span class="eyebrow">La petite étape du jour</span><div class="stamp" aria-hidden="true">${Math.min(todayCount,5)}/5</div></div><h2>Cinq questions.<br>Un bon départ.</h2><p>${todayCount>=5?'Étape accomplie : bravo !':'Quelques minutes suffisent pour avancer.'}</p><div class="daily-progress" role="progressbar" aria-label="Objectif quotidien" aria-valuenow="${Math.min(todayCount,5)}" aria-valuemin="0" aria-valuemax="5"><span style="width:${Math.min(todayCount*20,100)}%"></span></div></div><button class="secondary-btn" type="button" data-action="practice">Continuer ma révision</button></section>
      <div class="stats-strip" aria-label="Vos statistiques"><div class="stat-cell"><div class="stat-num">${xp()}</div><div class="stat-label">XP gagnés</div></div><div class="stat-cell"><div class="stat-num">${total}%</div><div class="stat-label">Réussite globale</div></div><div class="stat-cell"><div class="stat-num">${state.sessions}</div><div class="stat-label">Sessions terminées</div></div></div>
    </section>
    <div class="section-head"><div><div class="eyebrow">Choisissez votre parcours</div><h2>On prend quelle route ?</h2></div><p>À vous de choisir le rythme.</p></div>
    <section class="mode-grid" aria-label="Modes de révision">
      <button class="mode-card" data-action="diagnostic"><span class="mode-arrow" aria-hidden="true">↗</span><span class="mode-icon" aria-hidden="true">⌁</span><h3>Diagnostic</h3><p>Un parcours qui cible les thèmes à renforcer.</p></button>
      <button class="mode-card" data-action="practice"><span class="mode-arrow" aria-hidden="true">↗</span><span class="mode-icon" aria-hidden="true">↺</span><h3>Révision libre</h3><p>Des questions variées, sans pression.</p></button>
      <button class="mode-card" data-action="errors"><span class="mode-arrow" aria-hidden="true">↗</span><span class="mode-icon" aria-hidden="true">✎</span><h3>Mes erreurs</h3><p>Revoir précisément ce qui mérite une pause.</p></button>
      <button class="mode-card" data-action="exam"><span class="mode-arrow" aria-hidden="true">↗</span><span class="mode-icon" aria-hidden="true">◷</span><h3>Examen blanc</h3><p>Une simulation courte pour se situer.</p></button>
    </section>
    <div class="section-head"><div><div class="eyebrow">Six repères à explorer</div><h2>Ma progression par thème</h2></div></div><section class="topics" aria-label="Progression par thème">${topicCards}</section>
    <section class="bottom-grid"><div class="panel"><h3>Mes petits jalons</h3><div class="badge-row">${badges}</div></div><div class="panel"><h3>Un peu de style</h3><div class="cosmetic"><span>${nightUnlocked?'Ambiance nuit débloquée ✦':'Ambiance nuit dès 120 XP'}</span><select id="theme-select" aria-label="Choisir le thème" ${nightUnlocked?'':'disabled'}><option value="jour" ${state.theme==='jour'?'selected':''}>Jour</option>${nightUnlocked?`<option value="nuit" ${state.theme==='nuit'?'selected':''}>Nuit</option>`:''}</select></div></div></section>
    <p class="safety-note"><strong>Rappel sécurité :</strong> cette application est faite pour réviser à l’arrêt. Ne jouez jamais en conduisant, même à l’arrêt temporaire dans la circulation.</p>
    <p class="notice">Questions d’exemple conçues pour la démonstration : elles ne sont ni exhaustives ni officielles. Vérifiez toujours les règles en vigueur auprès de sources officielles à jour.</p>`;
    $('#top-xp').textContent=xp();$('#sound-toggle').setAttribute('aria-pressed',state.sound);$('#sound-toggle').innerHTML=`Son <span aria-hidden="true">${state.sound?'on':'off'}</span>`;
  }
  function shuffle(a){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
  function start(mode,topic){clearInterval(timer);let pool=VIRAGE_QUESTIONS.slice();let count=8;
    if(mode==='topic')pool=pool.filter(q=>q.topic===topic),count=Math.min(6,pool.length);
    if(mode==='errors'){const ids=new Set(state.errors);pool=pool.filter(q=>ids.has(q.id));count=pool.length;}
    if(mode==='exam')count=10;
    if(mode==='diagnostic'){const priority=VIRAGE_TOPICS.slice().sort((a,b)=>{const aa=statsFor(a.name),bb=statsFor(b.name);if(!aa.seen&&bb.seen)return -1;if(aa.seen&&!bb.seen)return 1;return accuracy(a.name)-accuracy(b.name);}).map(x=>x.name);pool.sort((a,b)=>priority.indexOf(a.topic)-priority.indexOf(b.topic));}
    if(mode==='practice')pool=shuffle(pool);
    const questions=mode==='errors'?shuffle(pool):pool.slice(0,count);
    if(!questions.length){renderEmpty(mode);return;}
    quiz={mode,questions,index:0,correct:0,missed:[],answered:false};timeLeft=480;renderQuestion();
    if(mode==='exam')timer=setInterval(()=>{timeLeft--;const node=$('#timer');if(node)node.textContent=formatTime(timeLeft);if(timeLeft<=0)finish();},1000);
  }
  function formatTime(s){return `${Math.floor(Math.max(0,s)/60)}:${String(Math.max(0,s)%60).padStart(2,'0')}`;}
  function renderEmpty(mode){app.innerHTML=`<div class="screen-head"><button class="back-button" data-action="home">← Retour à l’accueil</button></div><div class="empty-state"><div class="empty-icon">${mode==='errors'?'✎':'↗'}</div><h2>${mode==='errors'?'Aucune erreur à revoir':'Aucune question disponible'}</h2><p>${mode==='errors'?'Vous n’avez pas encore d’erreur enregistrée. Faites une session pour créer votre carnet de révision.':'Essayez une autre activité.'}</p><button class="primary-btn" data-action="diagnostic">Commencer un diagnostic</button></div>`;}
  function renderQuestion(){if(!quiz)return;const q=quiz.questions[quiz.index];const pct=Math.round(quiz.index/quiz.questions.length*100);const modeLabel={diagnostic:'Diagnostic adaptatif',practice:'Révision libre',errors:'Carnet d’erreurs',exam:'Examen blanc',topic:q.topic}[quiz.mode]||q.topic;
    app.innerHTML=`<div class="screen-head"><button class="back-button" data-action="quit">← Quitter</button><span class="eyebrow">${esc(modeLabel)}</span></div><section class="quiz-shell"><div class="quiz-meta"><span>Question ${quiz.index+1} sur ${quiz.questions.length}</span>${quiz.mode==='exam'?`<strong aria-label="Temps restant" id="timer">${formatTime(timeLeft)}</strong>`:`<span>${quiz.correct} bonne${quiz.correct>1?'s':''} réponse${quiz.correct>1?'s':''}</span>`}</div><div class="quiz-track" role="progressbar" aria-label="Avancement du quiz" aria-valuenow="${quiz.index}" aria-valuemin="0" aria-valuemax="${quiz.questions.length}"><span style="width:${pct}%"></span></div><article class="question-card"><div class="question-kicker">${esc(q.topic)}</div><h1>${esc(q.text)}</h1><div class="question-context">${esc(q.scene)}</div><div class="answers" role="group" aria-label="Choisissez une réponse">${q.answers.map((a,i)=>`<button class="answer-option" data-answer="${i}" type="button"><span class="answer-letter">${String.fromCharCode(65+i)}</span><span>${esc(a)}</span></button>`).join('')}</div><div id="feedback" aria-live="assertive"></div><div class="quiz-footer"><small>Choisissez la réponse la plus sûre et adaptée.</small><button id="next" class="secondary-btn" type="button" disabled>${quiz.index===quiz.questions.length-1?'Voir mon bilan':'Suivante'} →</button></div></article></section>`;
    $('.answer-option').focus();
  }
  function playTone(ok){if(!state.sound)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=ok?660:220;g.gain.value=.055;o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.11);o.onended=()=>ctx.close();}catch(_){/* Audio optionnel. */}}
  function answer(index){if(!quiz||quiz.answered)return;quiz.answered=true;const q=quiz.questions[quiz.index],ok=index===q.correct;if(ok)quiz.correct++;else quiz.missed.push(q.id);playTone(ok);
    document.querySelectorAll('.answer-option').forEach((b,i)=>{b.disabled=true;if(i===q.correct)b.classList.add('correct');if(i===index&&!ok)b.classList.add('wrong');});
    $('#feedback').innerHTML=`<div class="feedback ${ok?'':'is-wrong'}"><strong>${ok?'Bien vu !':'On retient pour la prochaine fois.'}</strong>${esc(q.explanation)}</div>`;$('#next').disabled=false;$('#next').focus();
  }
  function next(){if(!quiz||!quiz.answered)return;if(quiz.index<quiz.questions.length-1){quiz.index++;quiz.answered=false;renderQuestion();}else finish();}
  function finish(){if(!quiz)return;clearInterval(timer);timer=null;
    const qlist=quiz.questions;
    // À l'expiration du chrono, la question active et celles à venir comptent comme non réussies.
    if(quiz.mode==='exam'&&!quiz.answered)for(let i=quiz.index;i<qlist.length;i++)if(!quiz.missed.includes(qlist[i].id))quiz.missed.push(qlist[i].id);
    for(let i=0;i<qlist.length;i++){const q=qlist[i],wasCorrect=!quiz.missed.includes(q.id);state.answers++;if(wasCorrect)state.correct++;if(!state.topics[q.topic])state.topics[q.topic]={seen:0,correct:0};state.topics[q.topic].seen++;if(wasCorrect)state.topics[q.topic].correct++;}
    const missedSet=new Set(quiz.missed); // Retirer les erreurs réussies et conserver celles qui restent à revoir.
    state.errors=[...new Set([...state.errors.filter(id=>!qlist.some(q=>q.id===id)),...quiz.missed])];
    const earnedXp=quiz.correct*10+(quiz.correct===qlist.length?15:0);state.xp+=earnedXp;state.sessions++;if(quiz.correct===qlist.length)state.perfectRuns++;const dayKey=KEY+'-day';let day;try{day=JSON.parse(localStorage.getItem(dayKey)||'{}')}catch(_){day={}}const date=new Date().toLocaleDateString('fr-FR');day={date,count:(day.date===date?day.count||0:0)+qlist.length};try{localStorage.setItem(dayKey,JSON.stringify(day))}catch(_){}save();const result={score:quiz.correct,total:qlist.length,xp:earnedXp,missed:quiz.missed.slice()};quiz=null;renderResult(result);
  }
  function renderResult(r){setTheme();const ratio=r.score/r.total;const title=ratio===1?'Impeccable !':ratio>=.7?'Belle avancée !':ratio>=.4?'Vous progressez.':'Chaque essai compte.';const missedQuestions=r.missed.map(id=>VIRAGE_QUESTIONS.find(q=>q.id===id)).filter(Boolean);app.innerHTML=`<section class="result-card"><div class="result-medal" aria-hidden="true">${ratio===1?'✦':ratio>=.7?'↗':'⌁'}</div><div class="eyebrow">Carnet de route mis à jour</div><h1>${title}</h1><p>Votre entraînement est terminé.</p><div class="result-score">${r.score}<span style="font-size:25px;color:var(--muted)"> / ${r.total}</span></div><p>+${r.xp} XP · ${Math.round(r.score/r.total*100)} % de réussite</p>${missedQuestions.length?`<div class="result-errors"><strong>À revoir tranquillement</strong><ul>${missedQuestions.map(q=>`<li>${esc(q.topic)} — ${esc(q.explanation)}</li>`).join('')}</ul></div>`:''}<div class="result-actions"><button class="primary-btn" data-action="home">Retour au tableau de bord</button><button class="secondary-btn" data-action="diagnostic">Nouvelle session</button></div><p class="notice">Ces exemples d’entraînement ne remplacent pas les supports officiels.</p></section>`;$('#top-xp').textContent=xp();}
  app.addEventListener('click',e=>{const answerBtn=e.target.closest('[data-answer]');if(answerBtn){answer(Number(answerBtn.dataset.answer));return}const topicBtn=e.target.closest('[data-topic]');if(topicBtn){start('topic',topicBtn.dataset.topic);return}const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;
    if(action==='home'){clearInterval(timer);quiz=null;renderHome();return;}if(action==='quit'){clearInterval(timer);quiz=null;renderHome();return;}if(action==='diagnostic'||action==='practice'||action==='errors'||action==='exam'){start(action);return;}if(action==='next'){next();return;}
  });
  app.addEventListener('change',e=>{if(e.target.id==='theme-select'){state.theme=e.target.value;save();setTheme();}});
  app.addEventListener('click',e=>{if(e.target.id==='next')next();});
  document.querySelector('#sound-toggle').addEventListener('click',e=>{state.sound=!state.sound;save();e.currentTarget.setAttribute('aria-pressed',state.sound);e.currentTarget.innerHTML=`Son <span aria-hidden="true">${state.sound?'on':'off'}</span>`;});
  renderHome();
  if('serviceWorker'in navigator && location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();
