window.TestEngine = (function() {
  let state = {};

  function findArticle(articleNum) {
    const num = parseInt(articleNum);
    for (const s of CONSTITUTION.sections) {
      const a = s.articles.find(a => a.number === num);
      if (a) return { number: a.number, text: a.text, sectionTitle: s.titleRu };
    }
    return null;
  }

  function findSectionByArticle(articleNum) {
    const num = parseInt(articleNum);
    for (const s of CONSTITUTION.sections) {
      if (s.articles.some(a => a.number === num)) return s.id;
    }
    return null;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startTest(opts) {
    cleanup();
    let questions = opts.questions.map(q => ({...q, options: q.options.map(o => ({...o}))}));
    if (opts.shuffle) {
      questions = shuffle(questions);
      questions.forEach(q => {
        const correctText = q.options.find(o => o.letter === q.answer).text;
        q.options = shuffle(q.options);
        q.options.forEach((o, i) => o.letter = String.fromCharCode(65 + i));
        q.answer = q.options.find(o => o.text === correctText).letter;
      });
    }
    state = {
      testId: opts.testId,
      title: opts.title,
      titleRu: opts.titleRu,
      questions,
      current: 0,
      answers: {},
      passingScore: opts.passingScore,
      isExam: opts.isExam || false,
      constitutionRef: opts.constitutionRef || null,
      timer: opts.timer || null,
      timerInterval: null,
      timerSeconds: opts.timer ? opts.timer * 60 : 0,
      shuffled: opts.shuffle || false
    };
    if (state.timer) startTimer();
    render();
  }

  function startTimer() {
    const el = document.querySelector('.test-timer');
    state.timerInterval = setInterval(() => {
      state.timerSeconds--;
      if (state.timerSeconds <= 0) {
        clearInterval(state.timerInterval);
        finishTest();
        return;
      }
      updateTimerDisplay();
    }, 1000);
  }

  function updateTimerDisplay() {
    const el = document.querySelector('.test-timer');
    if (!el) return;
    const m = Math.floor(state.timerSeconds / 60);
    const s = state.timerSeconds % 60;
    el.textContent = `${m}:${s.toString().padStart(2, '0')}`;
    if (state.timerSeconds <= 300) el.classList.add('warning');
  }

  function render() {
    const main = document.getElementById('main');
    const q = state.questions[state.current];
    const answered = state.answers[state.current] !== undefined;
    const total = state.questions.length;

    let html = `<div class="test-header">
      <div>
        <div class="test-title">${state.title}</div>
        <div class="test-counter">Вопрос ${state.current + 1} / ${total}${state.shuffled ? ' <span class="shuffle-on">(перемешано)</span>' : ''}</div>
      </div>
      ${state.timer ? `<div class="test-timer">${Math.floor(state.timerSeconds/60)}:${(state.timerSeconds%60).toString().padStart(2,'0')}</div>` : ''}
    </div>`;

    html += `<div class="question-card">
      <div class="question-text"><span class="question-num">${state.current + 1}.</span> ${Translation.wrapWords(q.text)}</div>
      <div class="options">`;

    q.options.forEach(opt => {
      let cls = 'option-btn';
      if (answered) {
        cls += ' disabled';
        if (opt.letter === q.answer) cls += ' correct';
        else if (opt.letter === state.answers[state.current] && opt.letter !== q.answer) cls += ' wrong';
      }
      html += `<div class="${cls}" data-letter="${opt.letter}">
        <span class="option-letter">${opt.letter}.</span>
        <span>${Translation.wrapWords(opt.text)}</span>
      </div>`;
    });

    html += `</div>`;

    if (answered && state.answers[state.current] !== q.answer) {
      const correctOpt = q.options.find(o => o.letter === q.answer);
      html += `<div style="margin-top:12px;padding:8px 12px;background:rgba(39,174,96,0.1);border-radius:8px;font-size:0.9rem;">
        Правильный ответ: <b>${q.answer}. ${correctOpt.text}</b></div>`;
    }

    html += `<div class="question-footer">`;
    if (q.articleRef) {
      const sectionId = findSectionByArticle(q.articleRef);
      if (sectionId) {
        html += `<a href="#constitution/${sectionId}/${q.articleRef}" class="article-link">Открыть ст. ${q.articleRef}</a>`;
      } else {
        html += `<span></span>`;
      }
    } else {
      html += `<span></span>`;
    }
    html += `<div class="nav-buttons">`;
    if (state.current > 0) html += `<button class="btn btn-secondary btn-small" id="btn-prev">Назад</button>`;
    if (answered && state.current < total - 1) html += `<button class="btn btn-primary btn-small" id="btn-next">Далее</button>`;
    if (answered && state.current === total - 1) html += `<button class="btn btn-success btn-small" id="btn-finish">Результат</button>`;
    html += `</div></div></div>`;

    // Question dots
    html += `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:8px;">`;
    for (let i = 0; i < total; i++) {
      const a = state.answers[i];
      let color = '#ddd';
      if (a !== undefined) color = a === state.questions[i].answer ? 'var(--success)' : 'var(--danger)';
      const border = i === state.current ? '2px solid var(--primary)' : '2px solid transparent';
      html += `<div class="q-dot" data-idx="${i}" style="width:28px;height:28px;border-radius:6px;background:${color};border:${border};cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:0.7rem;color:#fff;font-weight:600;">${i+1}</div>`;
    }
    html += `</div>`;

    main.innerHTML = html;
    bindEvents();
  }

  function bindEvents() {
    document.querySelectorAll('.option-btn:not(.disabled)').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (e.target.closest('.translatable')) return;
        selectAnswer(btn.dataset.letter);
      });
    });
    const prev = document.getElementById('btn-prev');
    const next = document.getElementById('btn-next');
    const finish = document.getElementById('btn-finish');
    if (prev) prev.addEventListener('click', () => { state.current--; render(); });
    if (next) next.addEventListener('click', () => { state.current++; render(); });
    if (finish) finish.addEventListener('click', finishTest);

    document.querySelectorAll('.q-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        state.current = parseInt(dot.dataset.idx);
        render();
      });
    });

    // Keyboard shortcuts
    document.onkeydown = function(e) {
      if (e.target.tagName === 'INPUT') return;
      const answered = state.answers[state.current] !== undefined;
      if (!answered && e.key >= '1' && e.key <= '4') {
        const idx = parseInt(e.key) - 1;
        const q = state.questions[state.current];
        if (idx < q.options.length) selectAnswer(q.options[idx].letter);
      }
      if (e.key === 'ArrowRight' || e.key === 'Enter') {
        if (answered && state.current < state.questions.length - 1) { state.current++; render(); }
        else if (answered && state.current === state.questions.length - 1) finishTest();
      }
      if (e.key === 'ArrowLeft' && state.current > 0) { state.current--; render(); }
    };
  }

  function selectAnswer(letter) {
    if (state.answers[state.current] !== undefined) return;
    state.answers[state.current] = letter;
    render();
  }

  function finishTest() {
    if (state.timerInterval) clearInterval(state.timerInterval);
    document.onkeydown = null;

    let correct = 0;
    const wrong = [];
    state.questions.forEach((q, i) => {
      const a = state.answers[i];
      if (a === q.answer) correct++;
      else wrong.push({ idx: i, question: q, userAnswer: a });
    });

    const total = state.questions.length;
    const passed = state.passingScore ? correct >= state.passingScore : null;

    Progress.saveTestResult(state.testId, correct, total, wrong.map(w => w.question.id));
    renderResults(correct, total, passed, wrong);
  }

  function renderResults(correct, total, passed, wrong) {
    const main = document.getElementById('main');
    const errors = total - correct;

    let html = `<div class="results-card">
      <div class="results-label">${state.titleRu || state.title}</div>
      <div class="results-score ${passed === true ? 'passed' : passed === false ? 'failed' : ''}">${correct} / ${total}</div>`;

    if (passed !== null) {
      html += `<div class="results-badge ${passed ? 'passed' : 'failed'}">${passed ? 'СДАНО' : 'НЕ СДАНО'}</div>`;
      html += `<div class="results-detail">${errors} ${errors === 1 ? 'ошибка' : errors < 5 ? 'ошибки' : 'ошибок'} (допустимо: 6)</div>`;
    } else {
      html += `<div class="results-detail">${errors} ${errors === 1 ? 'ошибка' : errors < 5 ? 'ошибки' : 'ошибок'}</div>`;
    }

    html += `<div class="results-actions">
      <a href="#home" class="btn btn-secondary">На главную</a>
      <button class="btn btn-primary" id="btn-retry">Пройти заново</button>`;
    if (wrong.length > 0) {
      html += `<button class="btn btn-danger" id="btn-retry-wrong">Повторить ошибки (${wrong.length})</button>`;
    }
    html += `</div></div>`;

    if (wrong.length > 0) {
      html += `<div class="wrong-list"><h3>Ошибки:</h3>`;
      wrong.forEach(w => {
        const correctOpt = w.question.options.find(o => o.letter === w.question.answer);
        const userOpt = w.question.options.find(o => o.letter === w.userAnswer);
        html += `<div class="wrong-item">
          <div>${Translation.wrapWords(w.question.text)}</div>
          <div style="color:var(--danger);margin-top:4px;">Ваш ответ: ${w.userAnswer ? w.userAnswer + '. ' + (userOpt ? userOpt.text : '—') : 'нет ответа'}</div>
          <div class="correct-answer">Правильно: ${w.question.answer}. ${correctOpt.text}</div>`;
        if (w.question.articleRef) {
          const art = findArticle(w.question.articleRef);
          if (art) {
            html += `<div class="article-ref-block">
              <div class="article-ref-header">${art.number} straipsnis <span style="color:var(--text-light);font-weight:400;">(${art.sectionTitle})</span></div>
              <div class="article-ref-text">${Translation.wrapWords(art.text).replace(/\n/g, '<br>')}</div>
            </div>`;
          }
        }
        html += `</div>`;
      });
      html += `</div>`;
    }

    main.innerHTML = html;

    document.getElementById('btn-retry')?.addEventListener('click', () => {
      location.hash = location.hash;
      location.reload();
    });
    document.getElementById('btn-retry-wrong')?.addEventListener('click', () => {
      const wrongQs = wrong.map(w => w.question);
      startTest({
        testId: state.testId + '-retry',
        title: state.title + ' (ошибки)',
        titleRu: (state.titleRu || '') + ' (ошибки)',
        questions: wrongQs,
        passingScore: null,
        isExam: false,
        constitutionRef: state.constitutionRef,
        shuffle: state.shuffled
      });
    });
  }

  function generateRandomTest() {
    const allQuestions = [];
    const usedTexts = new Set();
    CHAPTER_TESTS.forEach(ch => {
      ch.questions.forEach(q => {
        // Same wording may appear with different answer options (different exam variants)
        const key = q.text + '|' + q.options.map(o => o.text).join('|');
        if (!usedTexts.has(key)) {
          usedTexts.add(key);
          allQuestions.push({...q, _chapterRef: ch.constitutionRef});
        }
      });
    });
    const shuffled = shuffle(allQuestions).slice(0, 20);
    return shuffled;
  }

  function cleanup() {
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
    document.onkeydown = null;
  }

  return { startTest, generateRandomTest, shuffle, cleanup };
})();
