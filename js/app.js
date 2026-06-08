(function() {
  Translation.init();
  document.getElementById('main').addEventListener('click', Translation.handleWordClick);

  function renderNav(active) {
    const nav = document.getElementById('nav-links');
    const links = [
      { hash: '#home', label: 'Тесты' },
      { hash: '#constitution/preambule', label: 'Конституция' }
    ];
    nav.innerHTML = links.map(l =>
      `<a href="${l.hash}" class="${active === l.hash ? 'active' : ''}">${l.label}</a>`
    ).join('');
  }

  function renderHome() {
    renderNav('#home');
    const main = document.getElementById('main');
    const stats = Progress.getOverallStats();
    const allResults = Progress.getAllResults();

    let html = `<div class="home-title">Тесты по Конституции Литовской Республики</div>
      <div class="home-subtitle">Подготовка к экзамену на ВНЖ. Нажмите на любое слово для перевода.</div>`;

    html += `<div class="stats-bar">
      <div class="stat-item"><div class="stat-value">${stats.testsCompleted}</div><div class="stat-label">тестов пройдено</div></div>
      <div class="stat-item"><div class="stat-value">${stats.totalAttempts}</div><div class="stat-label">попыток всего</div></div>
    </div>`;

    // Random test
    html += `<div class="section-title">Случайный тест <span class="badge">20 вопросов</span></div>
    <div class="cards">
      <a href="#random" class="card random-card">
        <div class="card-title">Случайный тест</div>
        <div class="card-sub">20 случайных вопросов из всех разделов (без повторов). Макс. 6 ошибок.</div>
      </a>
    </div>`;

    // Chapter tests
    html += `<div class="section-title">Тесты по разделам <span class="badge">${CHAPTER_TESTS.reduce((s,c)=>s+c.questions.length,0)} вопросов</span></div>`;
    html += `<div class="cards">`;
    CHAPTER_TESTS.forEach(ch => {
      const r = allResults[ch.id];
      const pct = r ? Math.round(r.bestScore / r.total * 100) : 0;
      html += `<a href="#chapter/${ch.id}" class="card">
        <div class="card-title">${ch.title}</div>
        <div class="card-sub">${ch.titleRu} — ${ch.questions.length} вопр.</div>
        ${r ? `<div class="card-progress">
          <div class="progress-bar"><div class="fill" style="width:${pct}%"></div></div>
          <span class="progress-text">${r.bestScore}/${r.total}</span>
        </div>` : ''}
      </a>`;
    });
    html += `</div>`;

    // Exam tests
    html += `<div class="section-title">Экзаменационные тесты <span class="badge">как на экзамене</span></div>`;
    html += `<div class="cards">`;
    EXAM_TESTS.forEach(ex => {
      const r = allResults[ex.id];
      const pct = r ? Math.round(r.bestScore / r.total * 100) : 0;
      html += `<a href="#exam/${ex.id}" class="card exam">
        <div class="card-title">${ex.titleRu}</div>
        <div class="card-sub">${ex.questions.length} вопросов, макс. 6 ошибок${ex.passingScore === null ? ' (для практики)' : ''}</div>
        ${r ? `<div class="card-progress">
          <div class="progress-bar"><div class="fill" style="width:${pct}%"></div></div>
          <span class="progress-text">${r.bestScore}/${r.total}</span>
        </div>` : ''}
      </a>`;
    });
    html += `</div>`;

    // Constitution link
    html += `<div class="section-title">Конституция</div>
    <div class="cards">
      <a href="#constitution/preambule" class="card constitution-card">
        <div class="card-title">Читать Конституцию</div>
        <div class="card-sub">Полный текст с переводом слов по нажатию</div>
      </a>
    </div>`;

    main.innerHTML = html;
  }

  function renderTestSetup(type, id) {
    let testData, testId, title, titleRu, passingScore, constitutionRef, isExam;

    if (type === 'chapter') {
      const ch = CHAPTER_TESTS.find(c => c.id === id);
      if (!ch) { location.hash = '#home'; return; }
      testData = ch.questions;
      testId = ch.id;
      title = ch.title;
      titleRu = ch.titleRu;
      passingScore = null;
      constitutionRef = ch.constitutionRef;
      isExam = false;
    } else if (type === 'exam') {
      const ex = EXAM_TESTS.find(e => e.id === id);
      if (!ex) { location.hash = '#home'; return; }
      testData = ex.questions;
      testId = ex.id;
      title = ex.title;
      titleRu = ex.titleRu;
      passingScore = ex.passingScore;
      constitutionRef = null;
      isExam = true;
    } else if (type === 'random') {
      testData = TestEngine.generateRandomTest();
      testId = 'random-' + Date.now();
      title = 'Atsitiktinis testas';
      titleRu = 'Случайный тест';
      passingScore = 14;
      constitutionRef = null;
      isExam = true;
    }

    renderNav('');
    const main = document.getElementById('main');

    main.innerHTML = `<div class="question-card" style="text-align:center;">
      <h2 style="margin-bottom:8px;">${titleRu || title}</h2>
      <p style="color:var(--text-light);margin-bottom:20px;">${testData.length} вопросов${passingScore ? '. Для сдачи: не более 6 ошибок.' : ''}</p>
      <div class="test-controls" style="justify-content:center;">
        <label><input type="checkbox" id="opt-shuffle" checked> Перемешать вопросы</label>
        ${isExam ? '<label><input type="checkbox" id="opt-timer"> Таймер (60 мин)</label>' : ''}
      </div>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px;">
        <a href="#home" class="btn btn-secondary">Назад</a>
        <button class="btn btn-primary" id="btn-start">Начать тест</button>
      </div>
    </div>`;

    document.getElementById('btn-start').addEventListener('click', () => {
      const doShuffle = document.getElementById('opt-shuffle')?.checked;
      const timerEl = document.getElementById('opt-timer');
      const timer = timerEl && timerEl.checked ? 60 : null;
      TestEngine.startTest({
        testId, title, titleRu, questions: testData,
        passingScore, isExam, constitutionRef,
        shuffle: doShuffle, timer
      });
    });
  }

  function route() {
    TestEngine.cleanup();
    const hash = location.hash || '#home';
    const parts = hash.slice(1).split('/');

    if (parts[0] === 'home' || parts[0] === '') {
      renderHome();
    } else if (parts[0] === 'chapter' && parts[1]) {
      renderTestSetup('chapter', parts[1]);
    } else if (parts[0] === 'exam' && parts[1]) {
      renderTestSetup('exam', parts[1]);
    } else if (parts[0] === 'random') {
      renderTestSetup('random');
    } else if (parts[0] === 'constitution') {
      renderNav('#constitution/preambule');
      ConstitutionReader.render(parts[1] || 'preambule', parts[2] || null);
    } else {
      renderHome();
    }
  }

  window.addEventListener('hashchange', route);
  route();
})();
