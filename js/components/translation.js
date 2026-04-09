window.Translation = (function() {
  const sessionCache = {};
  const recentWords = [];
  const MAX_RECENT = 8;

  function normalize(word) {
    return word.toLowerCase().replace(/[„""«»\.\,\;\:\!\?\(\)\[\]\–\-—\/\\]/g, '').trim();
  }

  function wrapWords(text) {
    return text.replace(/([a-ząčęėįšųūžA-ZĄČĘĖĮŠŲŪŽ]+)/g, '<span class="translatable" data-word="$1">$1</span>');
  }

  function lookup(word) {
    const w = normalize(word);
    if (!w) return null;
    if (DICTIONARY[w]) return DICTIONARY[w];
    if (sessionCache[w]) return sessionCache[w];
    return null;
  }

  async function translate(word) {
    const w = normalize(word);
    if (!w) return null;

    const cached = lookup(word);
    if (cached) return cached;

    try {
      const resp = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(w)}&langpair=lt|ru`
      );
      const data = await resp.json();
      if (data.responseStatus === 200 && data.responseData.translatedText) {
        let result = data.responseData.translatedText;
        if (result.toLowerCase() === w.toLowerCase()) {
          if (data.matches && data.matches.length > 1) {
            const alt = data.matches.find(m => m.translation.toLowerCase() !== w.toLowerCase());
            if (alt) result = alt.translation;
          }
        }
        sessionCache[w] = result;
        return result;
      }
    } catch (e) {}
    return null;
  }

  function showTooltip(el, word, translation) {
    const tooltip = document.getElementById('tooltip');
    if (!translation) {
      tooltip.innerHTML = `<span class="tt-word">${word}</span> <span class="tt-arrow">→</span> <span class="tt-loading">перевод не найден</span>`;
    } else {
      tooltip.innerHTML = `<span class="tt-word">${word}</span> <span class="tt-arrow">→</span> <span class="tt-translation">${translation}</span>`;
    }
    tooltip.classList.remove('hidden');
    const rect = el.getBoundingClientRect();
    let top = rect.bottom + 8;
    let left = rect.left;
    if (top + 60 > window.innerHeight) top = rect.top - 44;
    if (left + 280 > window.innerWidth) left = window.innerWidth - 290;
    if (left < 8) left = 8;
    tooltip.style.top = top + 'px';
    tooltip.style.left = left + 'px';
  }

  function hideTooltip() {
    document.getElementById('tooltip').classList.add('hidden');
  }

  function addRecent(word, translation) {
    if (!translation) return;
    const w = normalize(word);
    const idx = recentWords.findIndex(r => r.word === w);
    if (idx >= 0) recentWords.splice(idx, 1);
    recentWords.unshift({ word: w, display: word, translation });
    if (recentWords.length > MAX_RECENT) recentWords.pop();
    renderRecent();
  }

  function renderRecent() {
    const el = document.getElementById('recent-translations');
    if (recentWords.length === 0) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.innerHTML = recentWords.map(r =>
      `<span class="recent-item"><span class="rw">${r.display}</span><span class="ra">→</span>${r.translation}</span>`
    ).join('');
  }

  async function handleWordClick(e) {
    const span = e.target.closest('.translatable');
    if (!span) return;
    const word = span.dataset.word;
    const instant = lookup(word);
    if (instant) {
      showTooltip(span, word, instant);
      addRecent(word, instant);
    } else {
      showTooltip(span, word, null);
      const tooltip = document.getElementById('tooltip');
      tooltip.innerHTML = `<span class="tt-word">${word}</span> <span class="tt-arrow">→</span> <span class="tt-loading">загрузка...</span>`;
      tooltip.classList.remove('hidden');
      const result = await translate(word);
      showTooltip(span, word, result);
      if (result) addRecent(word, result);
    }
  }

  function init() {
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.translatable') && !e.target.closest('.tooltip')) {
        hideTooltip();
      }
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') hideTooltip();
    });
  }

  return { wrapWords, handleWordClick, init, translate, lookup };
})();
