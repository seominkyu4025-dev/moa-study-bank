(() => {
  'use strict';

  const STORAGE_KEY = 'moa-question-bank-v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const freshState = () => ({ questions: [], drawers: [], wrong: [], progress: {}, attempts: 0, correct: 0 });
  let state = loadState();
  let view = 'home';
  let session = [];
  let sessionIndex = 0;
  let selected = null;
  let checked = false;
  let revealPreview = false;
  let score = 0;
  let generatedDrafts = [];
  let toastTimer;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && Array.isArray(saved.questions)) {
        return {
          ...freshState(),
          ...saved,
          drawers: Array.isArray(saved.drawers) ? saved.drawers : [],
          wrong: Array.isArray(saved.wrong) ? saved.wrong : [],
          progress: saved.progress && typeof saved.progress === 'object' ? saved.progress : {}
        };
      }
    } catch {}
    return freshState();
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { notify('저장 공간이 부족해요.'); }
  }

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function notify(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function drawerName(question) { return question.drawer || question.category || '미분류'; }

  function setView(next) {
    view = next;
    $$('.view').forEach(section => section.classList.add('hidden'));
    $(`#${next}-view`).classList.remove('hidden');
    $$('.nav-link').forEach(button => button.classList.toggle('active', button.dataset.view === next));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (next === 'home') renderHome();
    if (next === 'wrong') renderWrong();
  }

  function updateHeader() { $('#wrong-nav-count').textContent = state.wrong.length; }

  function renderHome() {
    $('#stat-total').textContent = state.questions.length;
    $('#stat-rate').textContent = state.attempts ? `${Math.round(state.correct / state.attempts * 100)}%` : '—';
    $('#stat-attempts').textContent = state.attempts ? `${state.attempts}회 풀이` : '아직 풀이 전';
    $('#stat-wrong').textContent = state.wrong.length;
    updateHeader();

    const names = [...new Set([...state.drawers, ...state.questions.map(drawerName)])];
    const grid = $('#home-drawer-grid');
    grid.innerHTML = names.length ? names.map((name, index) => {
      const questions = state.questions.filter(question => drawerName(question) === name);
      const lastAt = questions.map(question => state.progress[question.id]?.lastAt).filter(Boolean).sort().pop();
      const date = lastAt ? new Date(lastAt).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' }) : '새 문제';
      return `<button class="drawer-card" data-study-drawer="${esc(name)}"><span class="drawer-icon drawer-tone-${index % 4}">${['▤', '✦', '⌁', '◌'][index % 4]}</span><span class="drawer-main"><b>${esc(name)}</b><small>${questions.length}문제 · ${date}</small></span><span class="drawer-arrow">풀기 ↗</span></button>`;
    }).join('') : `<div class="empty-state" style="grid-column:1/-1"><b>아직 공부한 과목이 없어요.</b>강의안을 넣으면 문제와 함께 공부 서랍이 생겨요.<br><button class="button primary" data-open-lecture>첫 강의안 넣기 ✦</button></div>`;
    $$('[data-study-drawer]', grid).forEach(button => button.onclick = () => {
      const questions = state.questions.filter(question => drawerName(question) === button.dataset.studyDrawer);
      if (questions.length) startPractice(questions, button.dataset.studyDrawer);
      else notify('이 서랍에는 아직 풀 문제가 없어요.');
    });
    $$('[data-open-lecture]', grid).forEach(button => button.onclick = openLecture);
  }

  function renderWrong() {
    const questions = state.wrong.map(id => state.questions.find(question => question.id === id)).filter(Boolean);
    const list = $('#wrong-list');
    list.innerHTML = questions.length ? questions.map(question => `
      <article class="question-row">
        <div><div class="question-meta"><span class="category-pill">${esc(question.category)}</span><span class="category-pill">${esc(drawerName(question))}</span></div>
        <h3>${esc(question.question)}</h3><p>${esc(question.explanation || '해설이 없어요.')}</p></div>
        <div class="row-actions"><button class="mini-button" data-wrong-practice="${esc(question.id)}">다시 풀기</button><button class="mini-button" data-wrong-remove="${esc(question.id)}">오답에서 지우기</button></div>
      </article>`).join('') : `<div class="empty-state"><b>오답 노트가 비어 있어요.</b>문제를 풀다 틀리면 여기에 자동으로 모여요.</div>`;
    $('#review-wrong').disabled = questions.length === 0;
    $('#review-wrong').style.opacity = questions.length ? '1' : '.5';
    $$('[data-wrong-practice]', list).forEach(button => button.onclick = () => {
      const question = state.questions.find(item => item.id === button.dataset.wrongPractice);
      if (question) startPractice([question], '오답 다시 풀기');
    });
    $$('[data-wrong-remove]', list).forEach(button => button.onclick = () => {
      state.wrong = state.wrong.filter(id => id !== button.dataset.wrongRemove);
      save(); renderWrong(); renderHome();
    });
  }

  function recordAnswer(question, isCorrect) {
    state.attempts += 1;
    if (isCorrect) state.correct += 1;
    state.progress[question.id] = {
      attempts: (state.progress[question.id]?.attempts || 0) + 1,
      lastCorrect: isCorrect,
      lastAt: new Date().toISOString()
    };
    if (isCorrect) state.wrong = state.wrong.filter(id => id !== question.id);
    else if (!state.wrong.includes(question.id)) state.wrong.push(question.id);
    save(); updateHeader();
  }

  function shuffleQuestions(questions) {
    const shuffled = [...questions];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  function startPractice(questions, label = '문제 풀기') {
    if (!questions.length) { notify('풀 문제가 아직 없어요.'); return; }
    // 한 번의 풀이 세션 안에서는 중복 없이 모든 문제를 무작위 순서로 출제합니다.
    session = shuffleQuestions(questions);
    sessionIndex = 0;
    score = 0;
    $('#practice-label').textContent = label;
    setView('practice');
    renderPractice();
  }

  function renderPractice() {
    selected = null; checked = false; revealPreview = false;
    const question = session[sessionIndex];
    $('#practice-progress').textContent = `${sessionIndex + 1} / ${session.length}`;
    $('#progress-bar').style.width = `${sessionIndex / session.length * 100}%`;
    const optionNumbers = ['1.', '2.', '3.', '4.'];
    $('#practice-card').innerHTML = `
      <span class="practice-category">${esc(question.category)} · ${esc(drawerName(question))}</span>
      <h2>${esc(question.question)}</h2>
      <div class="answer-list">${question.options.map((option, index) => `<button class="answer-option" data-option="${index}"><span class="option-letter">${optionNumbers[index]}</span><span>${esc(option)}</span></button>`).join('')}</div>
      <div id="feedback-slot"></div>
      <div class="practice-actions"><span class="keyboard-hint"><kbd>Alt+Enter</kbd> 정답 보기/숨기기 · <kbd>Alt+←/→</kbd> 이동</span><button id="check-answer" class="button primary">정답 확인 <span>✓</span></button></div>`;
    $$('.answer-option').forEach(button => button.onclick = () => {
      if (checked || revealPreview) return;
      selected = Number(button.dataset.option);
      $$('.answer-option').forEach(option => option.classList.toggle('selected', option === button));
    });
    $('#check-answer').onclick = checkCurrentAnswer;
  }

  function checkCurrentAnswer() {
    const question = session[sessionIndex];
    if (!checked) {
      if (selected === null) { notify('선택지를 먼저 골라주세요.'); return; }
      checked = true;
      const isCorrect = selected === question.answer;
      if (isCorrect) score += 1;
      recordAnswer(question, isCorrect);
      $$('.answer-option').forEach((button, index) => {
        if (index === question.answer) button.classList.add('correct');
        if (index === selected && !isCorrect) button.classList.add('incorrect');
      });
      $('#feedback-slot').innerHTML = `<div class="answer-feedback ${isCorrect ? 'good' : 'bad'}"><b>${isCorrect ? '정답이에요!' : '아쉬워요. 정답과 해설을 확인해봐요.'}</b>${question.explanation ? `<br>${esc(question.explanation)}` : ''}</div>`;
      $('#check-answer').innerHTML = sessionIndex === session.length - 1 ? '결과 보기 <span>→</span>' : '다음 문제 <span>→</span>';
      $('#progress-bar').style.width = `${(sessionIndex + 1) / session.length * 100}%`;
      return;
    }
    goNext();
  }

  function toggleAnswerPreview() {
    if (view !== 'practice') return;
    const question = session[sessionIndex];
    if (checked) {
      checked = false; selected = null; revealPreview = false;
      $$('.answer-option').forEach(button => button.classList.remove('selected', 'correct', 'incorrect'));
      $('#feedback-slot').innerHTML = '';
      $('#check-answer').innerHTML = '정답 확인 <span>✓</span>';
      return;
    }
    revealPreview = !revealPreview;
    $$('.answer-option').forEach((button, index) => {
      button.classList.toggle('correct', revealPreview && index === question.answer);
      button.classList.toggle('incorrect', revealPreview && selected !== null && index === selected && selected !== question.answer);
    });
    if (!revealPreview) {
      selected = null;
      $$('.answer-option').forEach(button => button.classList.remove('selected', 'correct', 'incorrect'));
    }
    $('#feedback-slot').innerHTML = revealPreview ? `<div class="answer-feedback good"><b>정답: ${esc(question.options[question.answer])}</b>${question.explanation ? `<br>${esc(question.explanation)}` : ''}</div>` : '';
  }

  function goNext() {
    sessionIndex += 1;
    if (sessionIndex >= session.length) { renderCompletion(); return; }
    renderPractice();
  }

  function movePractice(delta) {
    if (view !== 'practice') return;
    const next = sessionIndex + delta;
    if (next < 0) { notify('첫 번째 문제예요.'); return; }
    if (next >= session.length) { renderCompletion(); return; }
    sessionIndex = next; renderPractice();
  }

  function renderCompletion() {
    $('#practice-progress').textContent = `${session.length} / ${session.length}`;
    $('#progress-bar').style.width = '100%';
    $('#practice-card').innerHTML = `<div class="completion-card"><div class="completion-mark">✓</div><p class="eyebrow">SESSION COMPLETE</p><h2>문제 풀이를 마쳤어요!</h2><p>${session.length}문제 중 ${score}문제를 맞혔어요. 틀린 문제는 오답 노트에 모아뒀어요.</p><div class="completion-score">${score}<span style="font-size:14px;font-weight:500;color:#89938b"> / ${session.length} 정답</span></div><div style="display:flex;justify-content:center;gap:9px;margin-top:20px"><button class="button secondary" id="completion-home">대시보드</button><button class="button primary" id="completion-wrong">오답 노트 보기 <span>↗</span></button></div></div>`;
    $('#completion-home').onclick = () => setView('home');
    $('#completion-wrong').onclick = () => setView('wrong');
  }

  async function ensureScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = src;
      script.onload = resolve; script.onerror = () => reject(new Error('문서 읽기 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));
      document.head.appendChild(script);
    });
  }

  async function readLectureFile(file) {
    const extension = file.name.split('.').pop().toLowerCase();
    if (['txt', 'md', 'csv'].includes(extension)) return file.text();
    if (['html', 'htm'].includes(extension)) {
      const html = new DOMParser().parseFromString(await file.text(), 'text/html');
      return html.body.innerText;
    }
    if (extension === 'pdf') {
      const pdfjs = await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
      const pages = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        pages.push(content.items.map(item => item.str).join(' '));
      }
      return pages.join('\n');
    }
    if (extension === 'docx') {
      if (!window.mammoth) await ensureScript('https://cdn.jsdelivr.net/npm/mammoth@1.9.0/mammoth.browser.min.js');
      return (await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
    }
    throw new Error(`${file.name}: TXT, MD, CSV, HTML, PDF, DOCX 파일을 사용할 수 있어요.`);
  }

  function renderDrafts() {
    const list = $('#generated-list');
    list.innerHTML = generatedDrafts.map((question, index) => `
      <article class="generated-item" data-draft="${index}">
        <div class="generated-top"><input class="draft-include" type="checkbox" checked aria-label="문제 ${index + 1} 저장"><b>${index + 1}. ${esc(question.topic || '강의안 핵심')}</b></div>
        <p class="draft-question">${esc(question.question)}</p>
        <ol class="draft-options">${question.options.map((option, optionIndex) => `<li class="${optionIndex === question.answer ? 'draft-answer' : ''}">${esc(option)}</li>`).join('')}</ol>
        <p class="generated-explanation">해설: ${esc(question.explanation)}</p>
      </article>`).join('');
    $('#generation-summary').textContent = `문제 ${generatedDrafts.length}개가 생성됐어요!`;
  }

  async function generateFromNotes() {
    const button = $('#generate-questions');
    const files = [...$('#lecture-file').files];
    const typed = $('#lecture-text').value.trim();
    const endpoint = String(window.MOA_AI_ENDPOINT || '').trim().replace(/\/+$/, '');
    if (!endpoint || endpoint.includes('YOUR-VERCEL-PROJECT')) { alert('AI 서버 주소가 아직 연결되지 않았어요. README의 Vercel 설정을 먼저 마쳐야 해요.'); return; }
    button.disabled = true; button.textContent = '강의안을 읽고 문제를 만들고 있어요…';
    try {
      const parts = [];
      if (typed) parts.push(typed);
      for (const file of files) parts.push(`[${file.name}]\n${await readLectureFile(file)}`);
      const notes = parts.join('\n\n').trim();
      if (!notes) throw new Error('강의안 파일을 고르거나 내용을 붙여넣어 주세요.');
      if (notes.length > 50000) throw new Error('강의안이 너무 길어요. 파일을 나누거나 핵심 부분만 넣어주세요. (최대 5만 자)');
      const category = $('#lecture-category').value.trim() || (files[0]?.name.replace(/\.[^.]+$/, '') || '강의안 복습');
      const drawer = $('#lecture-drawer').value.trim() || category;
      const url = endpoint.endsWith('/generate') ? endpoint : `${endpoint}/generate`;
      const response = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes, category, drawer, questionCount: Number($('#lecture-count').value) })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || '문제를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
      if (!Array.isArray(result.questions) || !result.questions.length) throw new Error('생성된 문제를 확인할 수 없어요. 다시 시도해 주세요.');
      generatedDrafts = result.questions.map((question, index) => ({
        ...question, id: `draft-${Date.now()}-${index}`, category, drawer
      }));
      renderDrafts();
      $('#lecture-input-area').classList.add('hidden');
      $('#generation-results').classList.remove('hidden');
    } catch (error) {
      alert(error.message || '문제를 만들지 못했어요.');
    } finally {
      button.disabled = false; button.innerHTML = 'AI로 문제 만들기 <span>✦</span>';
    }
  }

  function openLecture() {
    generatedDrafts = [];
    $('#lecture-category').value = ''; $('#lecture-drawer').value = '';
    $('#lecture-file').value = ''; $('#lecture-text').value = '';
    $('#lecture-input-area').classList.remove('hidden'); $('#generation-results').classList.add('hidden');
    $('#lecture-modal').classList.remove('hidden');
    setTimeout(() => $('#lecture-category').focus(), 20);
  }

  function closeLecture() { $('#lecture-modal').classList.add('hidden'); }

  function saveAndPractice() {
    const included = $$('.generated-item').filter(item => $('.draft-include', item).checked);
    if (!included.length) { notify('풀 문제를 하나 이상 선택해 주세요.'); return; }
    const questions = included.map(item => {
      const draft = generatedDrafts[Number(item.dataset.draft)];
      return { ...draft, id: crypto.randomUUID ? crypto.randomUUID() : `question-${Date.now()}-${Math.random()}` };
    });
    state.questions.unshift(...questions);
    state.drawers = [...new Set([...state.drawers, ...questions.map(drawerName)])];
    save(); closeLecture(); renderHome();
    startPractice(questions, questions[0].drawer);
  }

  $('#generate-hero').onclick = openLecture;
  $('#random-practice').onclick = () => {
    if (!state.questions.length) {
      notify('먼저 문제를 등록해 주세요.');
      return;
    }
    startPractice(state.questions, '전체 랜덤 문제');
  };
  $('#generate-questions').onclick = generateFromNotes;
  $('#save-generated').onclick = saveAndPractice;
  $('#regenerate-questions').onclick = () => {
    $('#generation-results').classList.add('hidden'); $('#lecture-input-area').classList.remove('hidden');
  };
  $('#cancel-generated').onclick = closeLecture;
  $$('[data-close-lecture]').forEach(button => button.onclick = closeLecture);
  $('#review-wrong').onclick = () => {
    const questions = state.wrong.map(id => state.questions.find(question => question.id === id)).filter(Boolean);
    if (questions.length) startPractice(questions, '오답 다시 풀기');
  };
  $('#exit-practice').onclick = () => setView('home');
  $$('[data-view]').forEach(button => button.onclick = () => setView(button.dataset.view));
  window.addEventListener('keydown', event => {
    if (!$('#lecture-modal').classList.contains('hidden') || view !== 'practice') return;
    if (event.altKey && (event.code === 'Enter' || event.key === 'Enter')) {
      event.preventDefault(); event.stopPropagation(); toggleAnswerPreview(); return;
    }
    if (event.altKey && event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); movePractice(1); return; }
    if (event.altKey && event.key === 'ArrowLeft') { event.preventDefault(); event.stopPropagation(); movePractice(-1); }
  }, true);

  renderHome();
})();

