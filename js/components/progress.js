window.Progress = (function() {
  const KEY = 'konstitucija_progress';

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch(e) { return {}; }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function getTestResult(testId) {
    const data = load();
    return data[testId] || null;
  }

  function saveTestResult(testId, score, total, wrongIds) {
    const data = load();
    const prev = data[testId] || {};
    data[testId] = {
      lastScore: score,
      bestScore: Math.max(score, prev.bestScore || 0),
      total: total,
      attempts: (prev.attempts || 0) + 1,
      wrongQuestionIds: wrongIds,
      lastDate: new Date().toISOString()
    };
    save(data);
  }

  function getAllResults() {
    return load();
  }

  function getOverallStats() {
    const data = load();
    let testsCompleted = 0, totalAttempts = 0;
    Object.values(data).forEach(r => {
      if (r.attempts > 0) testsCompleted++;
      totalAttempts += r.attempts || 0;
    });
    return { testsCompleted, totalAttempts };
  }

  function clearAll() {
    localStorage.removeItem(KEY);
  }

  return { getTestResult, saveTestResult, getAllResults, getOverallStats, clearAll };
})();
