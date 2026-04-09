window.ConstitutionReader = (function() {
  let sidebarOpen = false;

  function render(sectionId, articleNum) {
    const main = document.getElementById('main');
    const C = CONSTITUTION;

    let html = `<button class="sidebar-toggle" id="sidebar-toggle">Оглавление</button>`;
    html += `<div class="constitution-layout">`;

    // Sidebar
    html += `<div class="constitution-sidebar" id="c-sidebar">`;
    html += `<div class="sidebar-section ${!sectionId || sectionId === 'preambule' ? 'active' : ''}" data-section="preambule">
      <span class="section-num"></span>Preambulė</div>`;
    C.sections.forEach(s => {
      const active = sectionId === s.id ? 'active' : '';
      html += `<div class="sidebar-section ${active}" data-section="${s.id}">
        <span class="section-num">${s.number}.</span> ${s.title}</div>`;
    });
    html += `</div>`;

    // Content
    html += `<div class="constitution-content" id="c-content">`;

    if (!sectionId || sectionId === 'preambule') {
      html += `<div class="section-header-block">
        <h2>Preambulė</h2>
        <div class="section-ru">Преамбула</div>
      </div>`;
      html += `<div class="article-block">
        <div class="article-text">${Translation.wrapWords(C.preamble.text)}</div>
      </div>`;
    }

    C.sections.forEach(s => {
      if (sectionId && sectionId !== s.id && sectionId !== 'preambule') return;
      if (sectionId === 'preambule') return;

      html += `<div class="section-header-block" id="sec-${s.id}">
        <h2>${s.number} skirsnis. ${s.title}</h2>
        <div class="section-ru">${s.titleRu}</div>
      </div>`;

      s.articles.forEach(a => {
        const highlight = articleNum && a.number === parseInt(articleNum) ? 'border-left:4px solid var(--primary-light);' : '';
        html += `<div class="article-block" id="art-${a.number}" style="${highlight}">
          <div class="article-number">${a.number} straipsnis</div>
          <div class="article-text">${Translation.wrapWords(a.text).replace(/\n/g, '<br>')}</div>
        </div>`;
      });
    });

    html += `</div></div>`;
    main.innerHTML = html;

    // Bind events
    document.querySelectorAll('.sidebar-section').forEach(el => {
      el.addEventListener('click', () => {
        const sid = el.dataset.section;
        location.hash = `#constitution/${sid}`;
      });
    });

    document.getElementById('sidebar-toggle')?.addEventListener('click', () => {
      sidebarOpen = !sidebarOpen;
      document.getElementById('c-sidebar').classList.toggle('open', sidebarOpen);
    });

    main.addEventListener('click', Translation.handleWordClick);

    // Scroll to article if specified
    if (articleNum) {
      setTimeout(() => {
        const el = document.getElementById('art-' + articleNum);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }

  return { render };
})();
