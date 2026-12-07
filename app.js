import { UNITS, LESSONS } from './lessons.js';
import { CAST, avatar, sceneSVG, LESSON_STAGE } from './scenes.js';
import { CONVERSATIONS, forGender } from './conversations.js';
import { configureAudio, say, stopAudio, preload, recordedCount, lastVoice, deviceVoices, chosenDeviceVoice, isEgyptianVoice } from './audio.js';

// ---------- Storage ----------
const STORE_KEY = 'masri-v1';
const defaults = {
  progress: {},          // lessonId -> { done: bool, best: 0..100 }
  srs: {},               // wordKey -> { box: 1..5, due: timestamp }
  xp: 0,
  streak: { count: 0, last: null },
  talks: {},             // conversationId -> { stars: 1..3 }
  known: {},             // wordKey -> true once a flashcard is marked "I know it"
  // unit: the unit open on the Learn tab. gender: how the learner is addressed in Talk.
  settings: { unit: 'basics', voiceSource: 'auto', deviceVoice: '', showScript: true, rate: 0.85, gender: '' },
};
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    const settings = { ...defaults.settings, ...(s?.settings || {}) };
    // Keys and options of the old AI tutor are no longer used.
    for (const k of ['provider', 'geminiKey', 'geminiModel', 'apiKey', 'level']) delete settings[k];
    return { ...defaults, ...s, settings };
  } catch {
    return structuredClone(defaults);
  }
}
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
  renderStats();
}

function today() { return new Date().toISOString().slice(0, 10); }
function addXp(n) {
  state.xp += n;
  const t = today();
  if (state.streak.last !== t) {
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    state.streak.count = state.streak.last === y ? state.streak.count + 1 : 1;
    state.streak.last = t;
  }
  save();
}

// ---------- Helpers ----------
const $view = document.getElementById('view');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lessonById = (id) => LESSONS.find((l) => l.id === id);
const wordKey = (lessonId, i) => `${lessonId}:${i}`;
const ARABIC_RE = /[؀-ۿ]/;

function toast(msg, ms = 2600) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), ms);
}

function renderStats() {
  document.getElementById('streak').textContent = `🔥 ${state.streak.count}`;
  document.getElementById('xp').textContent = `⭐ ${state.xp}`;
}

// ---------- Speech ----------
configureAudio(() => state.settings, toast);
// Plays Arabic text. `who` is a character id from scenes.js (default: Ustaz Karim).
function speak(text, who = 'karim', btn = null) {
  btn?.classList.add('loading');
  return say(text, { voice: CAST[who]?.voice, gender: CAST[who]?.g, onStart: () => btn?.classList.remove('loading') })
    .finally(() => btn?.classList.remove('loading'));
}
// Arabic-script words usually come out of TTS better than the slash-variants.
const speakable = (ar) => ar.replace(/…/g, '').replace(/[؟?]/g, '؟');

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-say]');
  if (b) { e.preventDefault(); speak(b.dataset.say, b.dataset.who || 'karim', b); }
});

// ---------- Router ----------
const routes = [
  [/^#?\/?$/, renderHome],
  [/^#\/lesson\/([\w-]+)(?:\/(talk|notes))?$/, (m) => renderLesson(m[1], m[2])],
  [/^#\/quiz\/([\w-]+)$/, (m) => renderQuiz(m[1])],
  [/^#\/review$/, renderReview],
  [/^#\/talk(?:\/([\w-]+))?$/, (m) => renderTalk(m[1])],
  [/^#\/settings$/, renderSettings],
];

function route() {
  if (talk) { talk.token++; talk = null; stopAudio(); }
  const hash = location.hash || '#/';
  const hit = routes.find(([re]) => re.test(hash));
  if (!hit) { location.replace('#/'); return; }
  hit[1](hash.match(hit[0]));
  const tab = hash.startsWith('#/talk') ? 'talk' : hash.startsWith('#/review') ? 'review' : hash.startsWith('#/settings') ? 'settings' : 'learn';
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
  window.scrollTo(0, 0);
  $view.focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);

// ---------- Learn ----------
const knownCount = (l) => l.words.reduce((n, _, i) => n + (state.known?.[wordKey(l.id, i)] ? 1 : 0), 0);

const LEVELS = [
  ['Beginner', 'Your first words and everyday Masri'],
  ['Intermediate', 'Stories, wishes and feelings'],
  ['Advanced', 'Opinions, polite Masri, slang and proverbs'],
];
const lessonNo = (l) => LESSONS.indexOf(l) + 1;
const lessonArt = (l) => {
  const st = stageFor(l);
  return `${sceneSVG(st.scene)}${avatar(st.A, 'art-a')}${avatar(st.B, 'art-b')}`;
};

function renderHome() {
  const level = UNITS.find((u) => u.id === state.settings.unit)?.level || 'Beginner';
  const due = dueCards().length;
  const allWords = LESSONS.reduce((n, l) => n + l.words.length, 0);
  const allKnown = LESSONS.reduce((n, l) => n + knownCount(l), 0);
  $view.innerHTML = `
    <header class="page-head">
      <div><h1>Learn</h1><p>Egyptian Arabic, word by word</p></div>
      <span class="total-pill"><b>${allKnown}</b> / ${allWords} learned</span>
    </header>
    <div class="seg-switch" role="tablist">
      ${LEVELS.map(([lv]) => `<button role="tab" aria-selected="${lv === level}" class="seg-item ${lv === level ? 'active' : ''}" data-lv="${lv}">${lv}</button>`).join('')}
    </div>
    <p class="seg-hint">${LEVELS.find(([lv]) => lv === level)[1]}</p>
    ${due ? `<a class="due-pill" href="#/review">🃏 ${due} card${due > 1 ? 's' : ''} to review</a>` : ''}
    ${UNITS.filter((u) => u.level === level).map((u) => `
      <h2 class="unit-title">${u.icon} ${esc(u.title)}</h2>
      <ul class="lesson-list">
        ${LESSONS.filter((l) => l.unit === u.id).map((l) => {
          const k = knownCount(l);
          const done = k === l.words.length || state.progress[l.id]?.done;
          return `<li><a class="lesson-card" href="#/lesson/${l.id}">
            <span class="lc-art">${lessonArt(l)}${done ? '<span class="lc-done">✓</span>' : ''}</span>
            <span class="lc-body">
              <span class="lc-kicker">Lesson ${lessonNo(l)}</span>
              <span class="lc-title">${esc(l.title)}</span>
              <span class="meter"><span style="width:${(k / l.words.length) * 100}%"></span></span>
              <span class="lc-meta">${k}/${l.words.length} learned · Study</span>
            </span>
            <span class="lc-chev">›</span>
          </a></li>`;
        }).join('')}
      </ul>`).join('')}`;
  $view.querySelectorAll('.seg-item').forEach((b) => b.addEventListener('click', () => {
    state.settings.unit = UNITS.find((u) => u.level === b.dataset.lv).id;
    save();
    renderHome();
  }));
}

// ---------- Lesson: flashcards first ----------
function lessonHeader(l, sub) {
  const unit = UNITS.find((u) => u.id === l.unit);
  const k = knownCount(l);
  return `
    <header class="lesson-head">
      <a class="icon-button" href="${sub ? `#/lesson/${l.id}` : '#/'}" aria-label="Back">←</a>
      <div class="lh-text">
        <span class="lh-kicker">${esc(unit.title)} · Lesson ${lessonNo(l)}${sub ? ` · ${esc(sub)}` : ''}</span>
        <span class="lh-title">${esc(l.title)}</span>
        ${sub ? '' : `<span class="meter"><span id="lhMeter" style="width:${(k / l.words.length) * 100}%"></span></span>`}
      </div>
      ${sub ? '' : `<span class="lh-count" id="lhCount">${k}/${l.words.length}</span>`}
    </header>`;
}
function lessonLinks(l, here) {
  const links = [
    ['', '🃏 Words'],
    ...(l.dialogue ? [['talk', '🎭 Conversation']] : []),
    ['quiz', '📝 Quiz'],
    ...(l.notes?.length ? [['notes', '💡 Tips']] : []),
  ];
  return `<nav class="lesson-links">${links.map(([k, t]) => `<a class="chip ${k === here ? 'active' : ''}" href="${k === 'quiz' ? `#/quiz/${l.id}` : `#/lesson/${l.id}${k ? `/${k}` : ''}`}">${t}</a>`).join('')}</nav>`;
}

function renderLesson(id, part) {
  const l = lessonById(id);
  if (!l) { location.hash = '#/'; return; }
  if (part === 'talk' && l.dialogue) {
    $view.innerHTML = `${lessonHeader(l, 'Conversation')}${lessonLinks(l, 'talk')}<div id="stage"></div>
      <details class="transcript-wrap"><summary>Transcript</summary>
      <div class="dialogue ${state.settings.showScript ? '' : 'hide-ar'}">
        ${l.dialogue.map(([who, ar, tr, en], i) => `
          <div class="line ${who === 'A' ? 'a' : 'b'}" data-i="${i}">
            ${avatar(stageFor(l)[who], 'mini')}
            <div class="bubble"><span class="ar" dir="rtl" lang="ar">${esc(ar)}</span><span class="tr">${esc(tr)}</span><span class="en">${esc(en)}</span></div>
            <button class="say" data-say="${esc(ar)}" data-who="${stageFor(l)[who]}" aria-label="Listen">🔊</button>
          </div>`).join('')}
      </div></details>`;
    mountStage(document.getElementById('stage'), l);
    return;
  }
  if (part === 'notes' && l.notes?.length) {
    $view.innerHTML = `${lessonHeader(l, 'Tips')}${lessonLinks(l, 'notes')}
      <div class="notes">${l.notes.map(([t, b]) => `<div class="card note"><b>${esc(t)}</b><p>${b}</p></div>`).join('')}</div>`;
    return;
  }
  renderDeck(l);
}

// One card at a time: hear it, flip it, then "I know it" or "Still learning".
function renderDeck(l, only) {
  let queue = only ? [...only] : l.words.map((_, i) => i);
  const total = queue.length;
  let knownNow = 0;
  const again = new Set();

  $view.innerHTML = `${lessonHeader(l)}${lessonLinks(l, '')}
    <div id="deck"></div>`;
  const $deck = document.getElementById('deck');

  const show = () => {
    const kc = knownCount(l);
    document.getElementById('lhMeter').style.width = `${(kc / l.words.length) * 100}%`;
    document.getElementById('lhCount').textContent = `${kc}/${l.words.length}`;
    if (!queue.length) return finish();
    const i = queue[0];
    const w = l.words[i];
    const ar = state.settings.showScript ? `<span class="ar" dir="rtl" lang="ar">${esc(w[0])}</span>` : '';
    $deck.innerHTML = `
      <div class="flash" id="flash" tabindex="0" role="button" aria-label="Flip card">
        <div class="face front">${ar}<span class="tr">${esc(w[1])}</span>
          <button class="say big" data-say="${esc(speakable(w[0]))}" aria-label="Listen">🔊</button>
          <small>Tap to see the meaning</small></div>
        <div class="face rear">${ar}<span class="tr">${esc(w[1])}</span><span class="en">${esc(w[2])}</span>
          <button class="say big" data-say="${esc(speakable(w[0]))}" aria-label="Listen">🔊</button></div>
      </div>
      <div class="grade two">
        <button class="btn again" id="gAgain">😕 Still learning</button>
        <button class="btn good" id="gKnow">✅ I know it</button>
      </div>`;
    const flash = document.getElementById('flash');
    const flip = () => flash.classList.toggle('flipped');
    flash.addEventListener('click', (e) => { if (!e.target.closest('.say')) flip(); });
    flash.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
    speak(speakable(w[0]));
    const k = wordKey(l.id, i);
    document.getElementById('gKnow').addEventListener('click', () => {
      state.known = { ...(state.known || {}), [k]: true };
      // Known words go into the Review deck to come back later.
      if (!state.srs[k]) state.srs[k] = { box: again.has(i) ? 1 : 2, due: Date.now() + (again.has(i) ? 1 : 3) * 864e5 };
      queue.shift();
      knownNow++;
      addXp(2);
      show();
    });
    document.getElementById('gAgain').addEventListener('click', () => {
      again.add(i);
      state.srs[k] = { box: 1, due: Date.now() + 864e5 };
      queue.push(queue.shift());
      save();
      show();
    });
  };

  const finish = () => {
    const idx = LESSONS.indexOf(l);
    const nextL = LESSONS[idx + 1];
    if (knownCount(l) === l.words.length) {
      state.progress[l.id] = { ...(state.progress[l.id] || {}), done: true };
      save();
    }
    $deck.innerHTML = `
      <div class="card result">
        <span class="big-icon">🎉</span>
        <h1>Shaater! شاطر</h1>
        <p>${total} word${total > 1 ? 's' : ''} done${again.size ? ` · ${again.size} needed another look` : ''}.</p>
        <div class="actions">
          ${l.dialogue ? `<a class="btn primary" href="#/lesson/${l.id}/talk">🎭 Hear them in a conversation</a>` : ''}
          <a class="btn" href="#/quiz/${l.id}">📝 Quiz</a>
          ${again.size ? '<button class="btn" id="redoHard">↻ Practise the tricky ones</button>' : '<button class="btn" id="redoAll">↻ Go through again</button>'}
          ${nextL ? `<a class="btn ghost" href="#/lesson/${nextL.id}">Next: ${nextL.icon} ${esc(nextL.title)} →</a>` : ''}
        </div>
      </div>`;
    document.getElementById('redoHard')?.addEventListener('click', () => renderDeck(l, [...again]));
    document.getElementById('redoAll')?.addEventListener('click', () => renderDeck(l));
  };
  show();
}

// ---------- Illustrated conversation player ----------
function stageFor(l) {
  return LESSON_STAGE[l.id] || { scene: 'street', A: 'ahmed', B: 'nour' };
}

// Speaks a line as a character, then calls done.
function speakThen(text, who, done) {
  speak(text, who).then(done);
}

function mountStage(root, l) {
  const st = stageFor(l);
  const lines = l.dialogue;
  const st8 = { i: -1, act: false, auto: false, showEn: true, token: 0 };

  root.innerHTML = `
    <div class="stage">
      ${sceneSVG(st.scene)}
      <div class="actor left" data-who="A">${avatar(st.A)}<span class="tag">${esc(CAST[st.A].name)}</span></div>
      <div class="actor right" data-who="B">${avatar(st.B)}<span class="tag" id="tagB">${esc(CAST[st.B].name)}</span></div>
      <div class="speech hidden" id="speech"></div>
      <div class="stage-progress">${lines.map(() => '<i></i>').join('')}</div>
    </div>
    <div class="stage-options" id="stageOpts"></div>
    <div class="stage-controls">
      <button class="icon-btn" id="stRestart" title="Start again">⏮</button>
      <button class="icon-btn" id="stPrev" title="Previous line">◀</button>
      <button class="btn primary" id="stPlay">▶ Play</button>
      <button class="icon-btn" id="stNext" title="Next line">▶</button>
      <button class="icon-btn" id="stSay" title="Hear this line again">🔊</button>
    </div>
    <div class="stage-modes">
      <button class="seg active" id="modeWatch">👀 Watch</button>
      <button class="seg" id="modeAct">🎭 Your turn: play ${esc(CAST[st.B].name)}</button>
      <label class="switch"><input type="checkbox" id="stEn" checked> English</label>
    </div>`;

  const $speech = root.querySelector('#speech');
  const $opts = root.querySelector('#stageOpts');
  const $play = root.querySelector('#stPlay');
  const actors = { A: root.querySelector('.actor.left'), B: root.querySelector('.actor.right') };
  const dots = root.querySelectorAll('.stage-progress i');

  const lineHTML = ([, ar, tr, en]) => `
    ${state.settings.showScript ? `<span class="ar" dir="rtl" lang="ar">${esc(ar)}</span>` : ''}
    <span class="tr">${esc(tr)}</span>
    ${st8.showEn ? `<span class="en">${esc(en)}</span>` : ''}`;

  function setSpeaker(who) {
    for (const k of ['A', 'B']) {
      actors[k].classList.toggle('talking', k === who);
      actors[k].classList.toggle('dim', !!who && k !== who);
    }
  }

  function show(i, { speakIt = true } = {}) {
    const token = ++st8.token;
    st8.i = i;
    $opts.innerHTML = '';
    dots.forEach((d, k) => { d.classList.toggle('done', k < i); d.classList.toggle('now', k === i); });
    root.closest('main')?.querySelectorAll('.dialogue .line').forEach((el) => el.classList.toggle('now', Number(el.dataset.i) === i));
    if (i < 0 || i >= lines.length) {
      setSpeaker(null);
      $speech.className = 'speech center';
      $speech.innerHTML = i < 0
        ? `<b>▶ Press Play</b><small>${esc(CAST[st.A].name)} and ${esc(CAST[st.B].name)} · ${lines.length} lines</small>`
        : `<b>${st8.act ? 'Shaater! شاطر 👏' : 'The end — khalaaS!'}</b><small>${st8.act ? 'You played your part. Try the quiz next.' : 'Now try 🎭 Your turn to act it out.'}</small>`;
      if (i >= lines.length && st8.act) addXp(10);
      stopAuto();
      return;
    }
    const line = lines[i];
    const who = line[0];
    setSpeaker(who);
    if (st8.act && who === 'B') {
      // The learner picks what their character says.
      $speech.className = 'speech right ask';
      $speech.innerHTML = `<b>🎭 Your turn!</b><small>What does ${esc(CAST[st.B].name)} say next?</small>`;
      askChoice(i, token);
      return;
    }
    $speech.className = `speech ${who === 'A' ? 'left' : 'right'}`;
    $speech.innerHTML = lineHTML(line);
    if (!speakIt) return;
    speakThen(line[1], st[who], () => {
      if (token !== st8.token || !st8.auto) return;
      show(i + 1);
    });
  }

  function askChoice(i, token) {
    const right = lines[i];
    const pool = shuffle([
      ...lines.filter((x, k) => k !== i && x[0] === 'B'),
      ...LESSONS.filter((x) => x.id !== l.id && x.dialogue).flatMap((x) => x.dialogue),
    ]).filter((x) => x[2] !== right[2]);
    const choices = shuffle([right, ...pool.slice(0, 2)]);
    $opts.innerHTML = choices.map((c, k) => `
      <button class="opt" data-k="${k}">
        <span class="tr">${esc(c[2])}</span>
        ${state.settings.showScript ? `<span class="ar small" dir="rtl" lang="ar">${esc(c[1])}</span>` : ''}
      </button>`).join('');
    $opts.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
      if (token !== st8.token) return;
      const c = choices[Number(b.dataset.k)];
      if (c !== right) {
        b.classList.add('wrong');
        b.disabled = true;
        toast(st8.showEn ? `That means: "${c[3]}"` : 'Not quite — try another');
        return;
      }
      b.classList.add('right');
      $opts.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
      $speech.className = 'speech right';
      $speech.innerHTML = lineHTML(right);
      speakThen(right[1], st.B, () => { if (token === st8.token) show(i + 1); });
    }));
  }

  function stopAuto() {
    st8.auto = false;
    $play.textContent = st8.i >= lines.length ? '↻ Again' : '▶ Play';
  }
  function play() {
    if (st8.auto) { st8.auto = false; st8.token++; stopAudio(); stopAuto(); return; }
    st8.auto = true;
    $play.textContent = '⏸ Pause';
    const from = st8.i < 0 || st8.i >= lines.length ? 0 : st8.i + (st8.started ? 1 : 0);
    st8.started = true;
    show(from);
  }

  $play.addEventListener('click', play);
  root.querySelector('#stRestart').addEventListener('click', () => { stopAuto(); st8.started = false; show(-1); });
  root.querySelector('#stPrev').addEventListener('click', () => { stopAuto(); show(Math.max(0, st8.i - 1)); });
  root.querySelector('#stNext').addEventListener('click', () => {
    if (st8.act && lines[st8.i]?.[0] === 'B' && $opts.innerHTML) return;
    stopAuto(); st8.started = true; show(Math.min(lines.length, st8.i + 1));
  });
  root.querySelector('#stSay').addEventListener('click', () => { const ln = lines[st8.i]; if (ln) speak(ln[1], st[ln[0]]); });
  root.querySelector('#stEn').addEventListener('change', (e) => { st8.showEn = e.target.checked; if (lines[st8.i] && !(st8.act && lines[st8.i][0] === 'B' && $opts.innerHTML)) show(st8.i, { speakIt: false }); });
  const setMode = (act) => {
    st8.act = act;
    root.querySelector('#modeWatch').classList.toggle('active', !act);
    root.querySelector('#modeAct').classList.toggle('active', act);
    root.querySelector('#tagB').textContent = act ? `You (${CAST[st.B].name})` : CAST[st.B].name;
    st8.started = false;
    stopAuto();
    show(-1);
    if (act) play();
  };
  root.querySelector('#modeWatch').addEventListener('click', () => setMode(false));
  root.querySelector('#modeAct').addEventListener('click', () => setMode(true));
  document.querySelectorAll('.dialogue .line').forEach((el) => el.addEventListener('click', (e) => {
    if (e.target.closest('.say')) return;
    stopAuto(); st8.started = true; show(Number(el.dataset.i));
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  show(-1);
}

// ---------- Practice conversations (scripted, no AI) ----------
let talk = null; // the conversation being played

const youId = () => (state.settings.gender === 'f' ? 'youf' : 'you');
const starsOf = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

function genderPicker(after) {
  return `<div class="card gender-pick">
      <b>Are you speaking as a man or a woman?</b>
      <p class="muted">Egyptian Arabic changes some words for the person you're talking to: <i>3aayiz</i> / <i>3aayza</i> (I want), <i>inta</i> / <i>inti</i> (you). Your lines and the characters' replies will match.</p>
      <div class="row">
        <button class="btn primary" data-g="m" data-after="${after}">🧔 Man</button>
        <button class="btn primary" data-g="f" data-after="${after}">👩 Woman</button>
      </div>
    </div>`;
}
function wireGenderPicker(onPick) {
  $view.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
    state.settings.gender = b.dataset.g;
    save();
    onPick();
  }));
}

function renderTalk(id) {
  if (id) return playTalk(id);
  const g = state.settings.gender;
  $view.innerHTML = `
    <div class="section-head"><h1>Practice conversations</h1>
      ${g ? `<button class="btn ghost small" id="switchG">${g === 'f' ? '👩 Speaking as a woman' : '🧔 Speaking as a man'} · change</button>` : ''}
    </div>
    <p class="muted">They speak, you pick what to say back.</p>
    ${g ? '' : genderPicker('')}
    ${['Beginner', 'Intermediate', 'Advanced'].map((lv) => {
      const list = CONVERSATIONS.filter((c) => c.level === lv);
      if (!list.length) return '';
      return `<h2><span class="lvl lvl-${lv.toLowerCase()}">${lv}</span></h2>
      <div class="grid scen-grid">
        ${list.map((c) => {
          const best = state.talks?.[c.id]?.stars;
          return `<a class="card scen" href="#/talk/${c.id}">
            <div class="thumb">${sceneSVG(c.scene)}${avatar(c.npc)}</div>
            <b>${c.icon} ${esc(c.title)}</b><small>with ${esc(CAST[c.npc].name)}${best ? ` · <span class="stars">${starsOf(best)}</span>` : ''}</small></a>`;
        }).join('')}
      </div>`;
    }).join('')}`;
  wireGenderPicker(() => renderTalk());
  document.getElementById('switchG')?.addEventListener('click', () => {
    state.settings.gender = state.settings.gender === 'f' ? 'm' : 'f';
    save();
    renderTalk();
  });
}

function playTalk(id) {
  const c = CONVERSATIONS.find((x) => x.id === id);
  if (!c) { location.hash = '#/talk'; return; }
  if (!state.settings.gender) {
    $view.innerHTML = `<a class="back" href="#/talk">← Conversations</a><h1>${c.icon} ${esc(c.title)}</h1>${genderPicker(id)}`;
    wireGenderPicker(() => playTalk(id));
    return;
  }
  const g = state.settings.gender;
  const me = youId();
  const L = (line) => line.map((x) => forGender(x, g)); // [ar, tr, en] for this learner
  talk = { c, node: 'start', mistakes: 0, log: [], showEn: true, token: 0, said: [] };
  const t = talk;

  $view.innerHTML = `
    <a class="back" href="#/talk">← Conversations</a>
    <div class="section-head"><h1>${c.icon} ${esc(c.title)}</h1><span class="lvl lvl-${c.level.toLowerCase()}">${c.level}</span></div>
    <p class="muted">${esc(c.intro)}</p>
    <div class="stage">
      ${sceneSVG(c.scene)}
      <div class="actor left">${avatar(c.npc)}<span class="tag">${esc(CAST[c.npc].name)}</span></div>
      <div class="actor right">${avatar(me)}<span class="tag">You</span></div>
      <div class="speech hidden" id="speech"></div>
    </div>
    <div class="talk-hint" id="hint" hidden></div>
    <div class="stage-options" id="opts"></div>
    <div class="stage-controls">
      <button class="icon-btn" id="tRestart" title="Start again">⏮</button>
      <button class="icon-btn" id="tSay" title="Hear it again">🔊</button>
      <label class="switch"><input type="checkbox" id="tEn" ${t.showEn ? 'checked' : ''}> English</label>
    </div>
    <details class="talk-log-wrap" open><summary>Transcript</summary><div class="talk-log" id="log"></div></details>`;

  const $speech = document.getElementById('speech');
  const $opts = document.getElementById('opts');
  const $hint = document.getElementById('hint');
  const $log = document.getElementById('log');
  const actors = { npc: $view.querySelector('.actor.left'), me: $view.querySelector('.actor.right') };
  let lastSaid = null; // [text, who] for the 🔊 button

  const lineHTML = ([ar, tr, en]) => `
    ${state.settings.showScript ? `<span class="ar" dir="rtl" lang="ar">${esc(ar)}</span>` : ''}
    <span class="tr">${esc(tr)}</span>
    ${t.showEn ? `<span class="en">${esc(en)}</span>` : ''}`;

  function setSpeaker(who) {
    actors.npc.classList.toggle('talking', who === 'npc');
    actors.me.classList.toggle('talking', who === 'me');
    actors.npc.classList.toggle('dim', who === 'me');
    actors.me.classList.toggle('dim', who === 'npc');
  }
  function bubble(who, line) {
    $speech.className = `speech ${who === 'npc' ? 'left' : 'right'}`;
    $speech.innerHTML = lineHTML(line);
  }
  function logLine(who, line) {
    t.log.push({ who, line });
    renderLog();
  }
  function renderLog() {
    $log.innerHTML = t.log.map(({ who, line }) => `
      <div class="talk-line ${who}">
        <button class="say" data-say="${esc(line[0])}" data-who="${who === 'npc' ? c.npc : me}" aria-label="Listen">🔊</button>
        <div><b>${who === 'npc' ? esc(CAST[c.npc].name) : 'You'}</b>
          ${state.settings.showScript ? `<span class="ar" dir="rtl" lang="ar">${esc(line[0])}</span>` : ''}
          <span class="tr">${esc(line[1])}</span>${t.showEn ? `<span class="en">${esc(line[2])}</span>` : ''}</div>
      </div>`).join('');
  }
  function speakAs(who, line, done) {
    const id = who === 'npc' ? c.npc : me;
    lastSaid = [line[0], id];
    setSpeaker(who);
    const token = t.token;
    speak(line[0], id).then(() => { if (token === t.token && t === talk) done?.(); });
  }

  function showNode(key) {
    t.node = key;
    const node = c.nodes[key];
    const npcLine = L(node.npc);
    $opts.innerHTML = '';
    $hint.hidden = true;
    bubble('npc', npcLine);
    logLine('npc', npcLine);
    // Fetch the learner's possible replies while the character talks.
    (node.replies || []).forEach((r) => preload(forGender(r.say[0], g), CAST[me].g, CAST[me].voice));
    speakAs('npc', npcLine, () => (node.end ? finish() : showReplies(node)));
    if (!node.end) setTimeout(() => { if (t.node === key && !$opts.innerHTML && t === talk) showReplies(node); }, 400);
  }

  function showReplies(node) {
    if ($opts.innerHTML) return;
    const replies = shuffle(node.replies);
    replies.forEach((r) => { if (r.next) preload(forGender(c.nodes[r.next].npc[0], g), CAST[c.npc].g, CAST[c.npc].voice); });
    $opts.innerHTML = `<p class="hint">What do you say?</p>` + replies.map((r, k) => {
      const [ar, tr, en] = L(r.say);
      return `<button class="opt" data-k="${k}">
        <span class="tr">${esc(tr)}</span>
        ${state.settings.showScript ? `<span class="ar small" dir="rtl" lang="ar">${esc(ar)}</span>` : ''}
        ${t.showEn ? `<span class="en small">${esc(en)}</span>` : ''}
      </button>`;
    }).join('');
    $opts.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
      const r = replies[Number(b.dataset.k)];
      const line = L(r.say);
      if (r.bad) {
        t.mistakes++;
        b.classList.add('wrong');
        b.disabled = true;
        $hint.hidden = false;
        $hint.innerHTML = `💡 ${esc(forGender(r.bad, g))}`;
        return;
      }
      b.classList.add('right');
      $opts.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
      $hint.hidden = true;
      t.said.push(line);
      bubble('me', line);
      logLine('me', line);
      speakAs('me', line, () => { $opts.innerHTML = ''; showNode(r.next); });
    }));
  }

  function finish() {
    setSpeaker(null);
    const stars = t.mistakes === 0 ? 3 : t.mistakes <= 2 ? 2 : 1;
    const prev = state.talks?.[c.id]?.stars || 0;
    state.talks = { ...(state.talks || {}), [c.id]: { stars: Math.max(prev, stars) } };
    addXp(10 + stars * 5);
    const others = CONVERSATIONS.filter((x) => x.id !== c.id && !state.talks[x.id]).slice(0, 2);
    $opts.innerHTML = `
      <div class="card result talk-end">
        <div class="stars big">${starsOf(stars)}</div>
        <b>${stars === 3 ? 'Mumtaaz! ممتاز' : stars === 2 ? 'Shaater! شاطر' : 'Kwayyis! كويس'}</b>
        <p class="muted">${t.mistakes ? `${t.mistakes} slip${t.mistakes > 1 ? 's' : ''} along the way` : 'No mistakes!'} · +${10 + stars * 5} points</p>
        <h3>Phrases you used</h3>
        <ul class="missed">${t.said.map((l) => `<li><button class="say" data-say="${esc(l[0])}" data-who="${me}">🔊</button><b>${esc(l[1])}</b><span>${esc(l[2])}</span></li>`).join('')}</ul>
        <div class="actions">
          <button class="btn" id="tAgain">↻ Try another path</button>
          ${others.map((x) => `<a class="btn primary" href="#/talk/${x.id}">${x.icon} ${esc(x.title)}</a>`).join('')}
        </div>
      </div>`;
    document.getElementById('tAgain').addEventListener('click', () => playTalk(id));
  }

  document.getElementById('tRestart').addEventListener('click', () => { stopAudio(); t.token++; playTalk(id); });
  document.getElementById('tSay').addEventListener('click', () => { if (lastSaid) speak(lastSaid[0], lastSaid[1]); });
  document.getElementById('tEn').addEventListener('change', (e) => {
    t.showEn = e.target.checked;
    renderLog();
    const node = c.nodes[t.node];
    if ($opts.querySelector('.opt:not([disabled])')) { $opts.innerHTML = ''; showReplies(node); }
    const last = t.log[t.log.length - 1];
    if (last) bubble(last.who, last.line);
  });

  preload(forGender(c.nodes.start.npc[0], g), CAST[c.npc].g, CAST[c.npc].voice);
  $speech.className = 'speech center';
  $speech.innerHTML = `<b>▶ Ready?</b><small>${esc(CAST[c.npc].name)} speaks first</small>`;
  $opts.innerHTML = '<button class="btn primary big-start" id="tStart">▶ Start the conversation</button>';
  document.getElementById('tStart').addEventListener('click', () => { $opts.innerHTML = ''; showNode('start'); });
}

// ---------- Quiz ----------
function buildQuestions(l) {
  const n = Math.min(10, l.words.length);
  const picks = shuffle(l.words.map((w, i) => i)).slice(0, n);
  const canListen = true; // every word has a recording
  return picks.map((i, k) => {
    const w = l.words[i];
    const others = shuffle(l.words.map((_, j) => j).filter((j) => j !== i && l.words[j][2] !== w[2])).slice(0, 3);
    const options = shuffle([i, ...others]);
    let type = ['toEn', 'toMasri', 'listen'][k % 3];
    if (l.noReverseQuiz && type === 'toMasri') type = 'toEn';
    if (type === 'listen' && !canListen) type = 'toEn';
    return { i, type, options };
  });
}

function renderQuiz(id) {
  const l = lessonById(id);
  if (!l) { location.hash = '#/'; return; }
  const qs = buildQuestions(l);
  let at = 0;
  let correct = 0;
  const missed = [];

  const show = () => {
    if (at >= qs.length) return finish();
    const q = qs[at];
    const w = l.words[q.i];
    let prompt;
    if (q.type === 'toEn') {
      prompt = `<p class="q-label">What does this mean?</p>
        <div class="q-word"><span class="ar" dir="rtl" lang="ar">${esc(w[0])}</span><span class="tr">${esc(w[1])}</span>
        <button class="say big" data-say="${esc(speakable(w[0]))}">🔊</button></div>`;
    } else if (q.type === 'toMasri') {
      prompt = `<p class="q-label">How do you say this in Masri?</p><div class="q-word"><span class="en big">${esc(w[2])}</span></div>`;
    } else {
      prompt = `<p class="q-label">Listen and choose the meaning</p>
        <div class="q-word"><button class="say huge" data-say="${esc(speakable(w[0]))}">🔊</button><small>Tap to listen again</small></div>`;
    }
    const opts = q.options.map((j) => {
      const o = l.words[j];
      const label = q.type === 'toMasri'
        ? `<span class="tr">${esc(o[1])}</span>${state.settings.showScript ? `<span class="ar small" dir="rtl" lang="ar">${esc(o[0])}</span>` : ''}`
        : `<span>${esc(o[2])}</span>`;
      return `<button class="opt" data-j="${j}">${label}</button>`;
    }).join('');

    $view.innerHTML = `
      ${lessonHeader(l, 'Quiz')}
      <div class="progress"><div style="width:${(at / qs.length) * 100}%"></div></div>
      <div class="card quiz">${prompt}<div class="opts">${opts}</div><div id="feedback"></div></div>`;
    if (q.type === 'listen') setTimeout(() => speak(speakable(w[0])), 250);

    $view.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
      const j = Number(b.dataset.j);
      const ok = j === q.i;
      $view.querySelectorAll('.opt').forEach((x) => {
        x.disabled = true;
        if (Number(x.dataset.j) === q.i) x.classList.add('right');
      });
      if (!ok) { b.classList.add('wrong'); missed.push(q.i); } else correct++;
      if (q.type !== 'listen') speak(speakable(w[0]));
      document.getElementById('feedback').innerHTML = `
        <p class="fb ${ok ? 'ok' : 'no'}">${ok ? ['Shaater! شاطر 👏', 'Tamaam! تمام ✨', 'Momtaaz! ممتاز 🎉'][Math.floor(Math.random() * 3)] : `Not quite — <b>${esc(w[1])}</b> = ${esc(w[2])}`}</p>
        <button class="btn primary" id="nextQ">${at + 1 < qs.length ? 'Next →' : 'See results'}</button>`;
      document.getElementById('nextQ').addEventListener('click', () => { at++; show(); });
      document.getElementById('nextQ').focus();
    }));
  };

  const finish = () => {
    const pct = Math.round((correct / qs.length) * 100);
    const prev = state.progress[l.id] || {};
    const passed = pct >= 70;
    state.progress[l.id] = { done: prev.done || passed, best: Math.max(prev.best || 0, pct) };
    // Add the lesson's words to flashcards; missed ones are due now.
    l.words.forEach((_, i) => {
      const k = wordKey(l.id, i);
      if (!state.srs[k]) state.srs[k] = { box: 1, due: Date.now() + 864e5 };
      if (missed.includes(i)) state.srs[k] = { box: 1, due: Date.now() };
    });
    addXp(correct * 10 + (passed ? 20 : 0));
    const idx = LESSONS.indexOf(l);
    const nextL = LESSONS[idx + 1];
    $view.innerHTML = `
      <div class="card result">
        <div class="ring big" style="--p:${pct}"><span>${pct}%</span></div>
        <h1>${passed ? 'Mabrook! مبروك 🎉' : 'Kammel! Keep going 💪'}</h1>
        <p>You got ${correct} of ${qs.length} right${passed ? ' — lesson complete.' : '. Score 70% or more to complete the lesson.'}</p>
        ${missed.length ? `<h3>Words to review</h3><ul class="missed">${[...new Set(missed)].map((i) => `<li><button class="say" data-say="${esc(speakable(l.words[i][0]))}">🔊</button><b>${esc(l.words[i][1])}</b> — ${esc(l.words[i][2])}</li>`).join('')}</ul>` : ''}
        <div class="actions">
          <a class="btn" href="#/quiz/${l.id}" id="retry">↻ Try again</a>
          ${nextL ? `<a class="btn primary" href="#/lesson/${nextL.id}">Next lesson →</a>` : ''}
        </div>
      </div>`;
    document.getElementById('retry').addEventListener('click', (e) => { e.preventDefault(); renderQuiz(l.id); });
  };

  show();
}

// ---------- Review (flashcards, Leitner boxes) ----------
const BOX_DAYS = [0, 1, 3, 7, 16, 35];
function dueCards() {
  const now = Date.now();
  return Object.entries(state.srs).filter(([, c]) => c.due <= now).map(([k]) => k);
}
function wordFromKey(k) {
  const [lid, i] = k.split(':');
  const l = lessonById(lid);
  return l ? { l, w: l.words[Number(i)] } : null;
}

function renderReview() {
  let queue = shuffle(dueCards().filter(wordFromKey));
  const total = Object.keys(state.srs).length;

  if (!total) {
    $view.innerHTML = `<div class="card empty"><span class="big-icon">🃏</span><h1>Flashcards</h1>
      <p>Words you learn in a lesson come back here, spaced out over days, so they stick.</p>
      <a class="btn primary" href="#/">Go to lessons</a></div>`;
    return;
  }
  if (!queue.length) {
    $view.innerHTML = `<div class="card empty"><span class="big-icon">✅</span><h1>All caught up!</h1>
      <p>You have ${total} words in your deck. Nothing is due right now — come back tomorrow.</p>
      <button class="btn" id="cram">Review all ${total} anyway</button></div>`;
    document.getElementById('cram').addEventListener('click', () => { queue = shuffle(Object.keys(state.srs).filter(wordFromKey)); show(); });
    return;
  }

  let reviewed = 0;
  const show = () => {
    if (!queue.length) {
      addXp(reviewed * 2);
      $view.innerHTML = `<div class="card empty"><span class="big-icon">🎉</span><h1>Khalaas! خلاص</h1><p>You reviewed ${reviewed} cards.</p><a class="btn primary" href="#/">Back to lessons</a></div>`;
      return;
    }
    const k = queue[0];
    const { l, w } = wordFromKey(k);
    const front = Math.random() < 0.5 ? 'en' : 'masri';
    $view.innerHTML = `
      <div class="section-head"><h1>Review</h1><small>${queue.length} left · ${esc(l.title)}</small></div>
      <div class="flash" id="flash" tabindex="0" role="button" aria-label="Flip card">
        <div class="face front">${front === 'en'
          ? `<span class="en big">${esc(w[2])}</span><small>Say it in Masri, then tap to check</small>`
          : `<span class="ar" dir="rtl" lang="ar">${esc(w[0])}</span><span class="tr">${esc(w[1])}</span><small>What does it mean? Tap to check</small>`}</div>
        <div class="face rear">
          <span class="ar" dir="rtl" lang="ar">${esc(w[0])}</span><span class="tr">${esc(w[1])}</span><span class="en">${esc(w[2])}</span>
          <button class="say" data-say="${esc(speakable(w[0]))}">🔊</button>
        </div>
      </div>
      <div class="grade hidden" id="grade">
        <button class="btn again" data-g="0">Again</button>
        <button class="btn good" data-g="1">Good</button>
        <button class="btn easy" data-g="2">Easy</button>
      </div>`;
    const flash = document.getElementById('flash');
    const flip = () => {
      if (flash.classList.contains('flipped')) return;
      flash.classList.add('flipped');
      document.getElementById('grade').classList.remove('hidden');
      speak(speakable(w[0]));
    };
    flash.addEventListener('click', (e) => { if (!e.target.closest('.say')) flip(); });
    flash.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
    document.querySelectorAll('#grade button').forEach((b) => b.addEventListener('click', () => {
      const g = Number(b.dataset.g);
      const c = state.srs[k];
      c.box = g === 0 ? 1 : Math.min(5, c.box + g);
      c.due = Date.now() + BOX_DAYS[g === 0 ? 0 : c.box] * 864e5;
      queue.shift();
      if (g === 0) queue.push(k);
      reviewed++;
      save();
      show();
    }));
  };
  show();
}

// ---------- Settings ----------
function renderSettings() {
  const s = state.settings;
  $view.innerHTML = `
    <h1>Settings</h1>
    <div class="card form">
      <label>You speak as</label>
      <div class="provider-pick" id="genderPick">
        <button class="seg ${s.gender === 'm' ? 'active' : ''}" data-gp="m">🧔 A man</button>
        <button class="seg ${s.gender === 'f' ? 'active' : ''}" data-gp="f">👩 A woman</button>
      </div>
      <p class="muted">Used in Talk, where some words change: <i>3aayiz / 3ayza</i>, <i>inta / inti</i>.</p>

      <label class="switch"><input type="checkbox" id="showScript" ${s.showScript ? 'checked' : ''}> Show Arabic script</label>

      <label>Voice</label>
      <div class="provider-pick" id="voicePick">
        <button class="seg ${s.voiceSource !== 'device' ? 'active' : ''}" data-v="auto">🇪🇬 Egyptian voices</button>
        <button class="seg ${s.voiceSource === 'device' ? 'active' : ''}" data-v="device">📱 Device voice</button>
      </div>
      <p class="muted">${s.voiceSource !== 'device'
        ? 'Recordings of Microsoft\'s Egyptian voices: Shakir for men, Salma for women.'
        : 'Uses a voice installed on this device. Few devices have an Egyptian one.'}</p>
      <p class="muted" id="recInfo">Recorded Egyptian clips: checking…</p>
      <div class="row"><button class="btn small" id="testShakir">🔊 Test a man's voice</button><button class="btn small" id="testSalma">🔊 Test a woman's voice</button></div>
      <p class="muted" id="playedWith"></p>
      <details><summary class="muted">Device voice</summary>
        <select id="deviceVoice" aria-label="Device voice">
          <option value="">Automatic (best available)</option>
          ${deviceVoices().map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === s.deviceVoice ? 'selected' : ''}>${isEgyptianVoice(v) ? '🇪🇬 ' : ''}${esc(v.name)} (${esc(v.lang)})</option>`).join('')}
        </select>
        <p class="muted">Now: ${chosenDeviceVoice() ? esc(`${chosenDeviceVoice().name} (${chosenDeviceVoice().lang})`) : 'none found'}</p>
        <label for="rate">Device voice speed <small id="rateVal">${s.rate}×</small></label>
        <input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="${s.rate}">
      </details>
    </div>

    <div class="card form">
      <label>Progress</label>
      <p>${Object.keys(state.known || {}).length} words known · ${Object.values(state.progress).filter((p) => p.done).length} lessons complete · ${state.xp} points</p>
      <button class="btn danger" id="reset">Reset all progress</button>
    </div>

    <div class="card form">
      <label>How to read the Latin spelling</label>
      <p class="muted"><b>2</b> = ء / ق (glottal stop) · <b>3</b> = ع · <b>7</b> = ح · <b>kh</b> = خ · <b>gh</b> = غ · <b>sh</b> = ش · doubled vowels (aa, ee, oo) are long. Capital S, T, D mark the "heavy" letters ص ط ض.</p>
    </div>`;

  recordedCount().then((n) => {
    const el = document.getElementById('recInfo');
    if (el) el.textContent = n ? `Recorded Egyptian clips: ✓ ${n} ready` : 'Recorded Egyptian clips: not loaded (offline?). The device voice is used until then.';
  });
  for (const [id, who] of [['testShakir', 'karim'], ['testSalma', 'salma']]) {
    document.getElementById(id).addEventListener('click', (e) => {
      speak('أهلاً وسهلاً، إزيك؟ عامل إيه النهارده؟', who, e.currentTarget).then(() => {
        document.getElementById('playedWith').textContent = `Played with: ${lastVoice()}`;
      });
    });
  }
  $view.querySelectorAll('#genderPick .seg').forEach((b) => b.addEventListener('click', () => { state.settings.gender = b.dataset.gp; save(); renderSettings(); }));
  $view.querySelectorAll('#voicePick .seg').forEach((b) => b.addEventListener('click', () => { state.settings.voiceSource = b.dataset.v; save(); renderSettings(); }));
  document.getElementById('deviceVoice').addEventListener('change', (e) => { state.settings.deviceVoice = e.target.value; save(); renderSettings(); });
  document.getElementById('showScript').addEventListener('change', (e) => { state.settings.showScript = e.target.checked; save(); });
  document.getElementById('rate').addEventListener('input', (e) => { state.settings.rate = Number(e.target.value); document.getElementById('rateVal').textContent = `${e.target.value}×`; save(); });
  document.getElementById('reset').addEventListener('click', () => {
    if (!confirm('Reset all lessons, flashcards and points? Your settings are kept.')) return;
    state = { ...structuredClone(defaults), settings: state.settings };
    save(); toast('Progress reset'); renderSettings();
  });
}

renderStats();
route();
