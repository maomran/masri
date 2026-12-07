import { UNITS, LESSONS, SCENARIOS } from './lessons.js';
import { buildSystemPrompt, tutorTurn, friendlyError, testGemini, cleanModelName } from './tutor.js';
import { CAST, avatar, sceneSVG, LESSON_STAGE } from './scenes.js';
import { CONVERSATIONS, forGender } from './conversations.js';
import { configureAudio, say, stopAudio, preload, recordedCount, lastVoice, testVoice, deviceVoices, chosenDeviceVoice, isEgyptianVoice, aiVoiceAvailable } from './audio.js';

// ---------- Storage ----------
const STORE_KEY = 'masri-v1';
const defaults = {
  progress: {},          // lessonId -> { done: bool, best: 0..100 }
  srs: {},               // wordKey -> { box: 1..5, due: timestamp }
  xp: 0,
  streak: { count: 0, last: null },
  talks: {},             // conversationId -> { stars: 1..3 }
  // provider: 'gemini' (free tier) or 'claude'. apiKey is the Claude key.
  settings: { provider: 'gemini', geminiKey: '', geminiModel: '', voiceSource: 'auto', deviceVoice: '', apiKey: '', level: 'beginner', showScript: true, rate: 0.85, gender: '' },
};
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    const settings = { ...defaults.settings, ...(s?.settings || {}) };
    // People who saved a Claude key before Gemini was added keep using Claude.
    if (!s?.settings?.provider && s?.settings?.apiKey) settings.provider = 'claude';
    // Drop anything in the model box that isn't a model name (e.g. autofill).
    settings.geminiModel = cleanModelName(settings.geminiModel);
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
  [/^#\/lesson\/([\w-]+)$/, (m) => renderLesson(m[1])],
  [/^#\/quiz\/([\w-]+)$/, (m) => renderQuiz(m[1])],
  [/^#\/review$/, renderReview],
  [/^#\/talk(?:\/([\w-]+))?$/, (m) => renderTalk(m[1])],
  [/^#\/tutor(?:\/([\w-]+)(?:\/([\w-]+))?)?$/, (m) => renderTutor(m[1], m[2])],
  [/^#\/settings$/, renderSettings],
];

function route() {
  if (abortCtl) { abortCtl.abort(); abortCtl = null; }
  if (talk) { talk.token++; talk = null; stopAudio(); }
  const hash = location.hash || '#/';
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { fn(m); break; }
  }
  const tab = hash.startsWith('#/talk') ? 'talk' : hash.startsWith('#/review') ? 'review' : hash.startsWith('#/tutor') ? 'tutor' : hash.startsWith('#/settings') ? 'settings' : 'learn';
  document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
  window.scrollTo(0, 0);
  $view.focus({ preventScroll: true });
}
window.addEventListener('hashchange', route);

// ---------- Home ----------
function renderHome() {
  const done = LESSONS.filter((l) => state.progress[l.id]?.done).length;
  const pct = Math.round((done / LESSONS.length) * 100);
  const next = LESSONS.find((l) => !state.progress[l.id]?.done);
  const due = dueCards().length;

  let html = `
    <section class="hero">
      <div>
        <h1>Ahlan! <span class="ar-inline">أهلاً</span></h1>
        <p>Learn the Arabic of Cairo, step by step — then practise real conversations with Egyptians.</p>
      </div>
      <div class="ring" style="--p:${pct}"><span>${done}/${LESSONS.length}</span><small>lessons</small></div>
    </section>
    <div class="quick">
      ${next ? `<a class="card quick-card" href="#/lesson/${next.id}"><span class="qi">${next.icon}</span><div><small>${done ? 'Continue' : 'Start here'}</small><b>${esc(next.title)}</b></div></a>` : `<div class="card quick-card"><span class="qi">🏆</span><div><small>All lessons done!</small><b>Mabrook! مبروك</b></div></div>`}
      <a class="card quick-card" href="#/review"><span class="qi">🃏</span><div><small>Flashcards</small><b>${due ? `${due} due` : 'Review'}</b></div></a>
      <a class="card quick-card" href="#/talk"><span class="qi">🗣️</span><div><small>Speak</small><b>Practice conversations</b></div></a>
    </div>`;

  for (const unit of UNITS) {
    const lessons = LESSONS.filter((l) => l.unit === unit.id);
    html += `<h2 class="unit-title">${unit.icon} ${esc(unit.title)} <span class="lvl lvl-${unit.level.toLowerCase()}">${unit.level}</span></h2><div class="grid">`;
    for (const l of lessons) {
      const p = state.progress[l.id];
      html += `<a class="card lesson-card ${p?.done ? 'done' : ''}" href="#/lesson/${l.id}">
        <span class="li">${l.icon}</span>
        <b>${esc(l.title)}</b>
        <small>${l.words.length} words${p?.best != null ? ` · best ${p.best}%` : ''}</small>
        ${p?.done ? '<span class="check">✓</span>' : ''}
      </a>`;
    }
    html += '</div>';
  }
  $view.innerHTML = html;
}

// ---------- Lesson ----------
function renderLesson(id) {
  const l = lessonById(id);
  if (!l) { location.hash = '#/'; return; }
  const showAr = state.settings.showScript;
  const idx = LESSONS.indexOf(l);
  const nextL = LESSONS[idx + 1];

  $view.innerHTML = `
    <a class="back" href="#/">← All lessons</a>
    <header class="lesson-head">
      <span class="big-icon">${l.icon}</span>
      <div><small>${esc(UNITS.find((u) => u.id === l.unit).title)}</small><h1>${esc(l.title)}</h1></div>
    </header>
    <p class="intro">${l.intro}</p>
    ${l.notes?.length ? `<div class="notes">${l.notes.map(([t, b]) => `<details class="card note" open><summary>${esc(t)}</summary><p>${b}</p></details>`).join('')}</div>` : ''}

    <div class="section-head">
      <h2>Vocabulary</h2>
      <label class="switch"><input type="checkbox" id="scriptToggle" ${showAr ? 'checked' : ''}> Arabic script</label>
    </div>
    <ul class="words ${showAr ? '' : 'hide-ar'}">
      ${l.words.map((w) => `
        <li class="card word">
          <button class="say" data-say="${esc(speakable(w[0]))}" aria-label="Listen">🔊</button>
          <div class="w-main">
            <span class="ar" dir="rtl" lang="ar">${esc(w[0])}</span>
            <span class="tr">${esc(w[1])}</span>
          </div>
          <span class="en">${esc(w[2])}</span>
        </li>`).join('')}
    </ul>

    ${l.dialogue ? `
      <div class="section-head"><h2>Conversation</h2><small>Watch it, then act it out</small></div>
      <div id="stage"></div>
      <details class="transcript-wrap"><summary>Full transcript</summary>
      <div class="dialogue ${showAr ? '' : 'hide-ar'}">
        ${l.dialogue.map(([who, ar, tr, en], i) => `
          <div class="line ${who === 'A' ? 'a' : 'b'}" data-i="${i}">
            ${avatar(stageFor(l)[who], 'mini')}
            <div class="bubble">
              <span class="ar" dir="rtl" lang="ar">${esc(ar)}</span>
              <span class="tr">${esc(tr)}</span>
              <span class="en">${esc(en)}</span>
            </div>
            <button class="say" data-say="${esc(ar)}" data-who="${stageFor(l)[who]}" aria-label="Listen">🔊</button>
          </div>`).join('')}
      </div></details>` : ''}

    <div class="actions">
      <a class="btn primary" href="#/quiz/${l.id}">📝 Take the quiz</a>
      <a class="btn" href="#/tutor/lesson/${l.id}">💬 Practise with AI tutor</a>
      ${nextL ? `<a class="btn ghost" href="#/lesson/${nextL.id}">Next: ${esc(nextL.title)} →</a>` : ''}
    </div>`;

  document.getElementById('scriptToggle').addEventListener('change', (e) => {
    state.settings.showScript = e.target.checked;
    save();
    document.querySelectorAll('.words, .dialogue').forEach((el) => el.classList.toggle('hide-ar', !e.target.checked));
  });
  if (l.dialogue) mountStage(document.getElementById('stage'), l);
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
    <p class="muted">Real situations with Egyptian voices. They speak, you pick what to say back — no typing, no waiting, works offline. For free chat, try the <a href="#/tutor">AI Tutor</a>.</p>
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
  talk = { c, node: 'start', mistakes: 0, log: [], showEn: state.settings.level !== 'advanced', token: 0, said: [] };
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
          <a class="btn ghost" href="#/tutor">💬 Free chat with the AI tutor</a>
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
  const canListen = aiVoiceAvailable() || deviceVoices().length > 0;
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
      <a class="back" href="#/lesson/${l.id}">← ${esc(l.title)}</a>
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
          <a class="btn ghost" href="#/tutor/lesson/${l.id}">💬 Practise with AI tutor</a>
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
      <p>Finish a lesson quiz and its words will appear here for spaced review.</p>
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

// ---------- AI Tutor ----------
const PROVIDERS = {
  gemini: {
    name: 'Google Gemini', badge: 'Free', keyField: 'geminiKey', placeholder: 'AIza…', company: 'Google',
    steps: `<li>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> and sign in with a Google account.</li>
      <li>Click <b>Create API key</b> and copy it (it starts with <code>AIza</code>). No credit card needed.</li>
      <li>Paste it here.</li>`,
    note: 'The free tier has daily limits, and Google may use free-tier conversations to improve its products.',
  },
  claude: {
    name: 'Claude (Anthropic)', badge: 'Paid', keyField: 'apiKey', placeholder: 'sk-ant-…', company: 'Anthropic',
    steps: `<li>Create an account at <a href="https://platform.claude.com/" target="_blank" rel="noopener">platform.claude.com</a> and add some credit.</li>
      <li>Create an API key (it starts with <code>sk-ant-</code>).</li>
      <li>Paste it here.</li>`,
    note: 'Pay as you go: a typical practice chat costs a few cents to tens of cents.',
  },
};
const provider = () => (PROVIDERS[state.settings.provider] ? state.settings.provider : 'gemini');
const activeKey = () => state.settings[PROVIDERS[provider()].keyField];
const mask = (k) => (k ? `${k.slice(0, 6)}…${k.slice(-4)}` : 'not set');

let chat = null;       // { mode, scenarioId, lessonId, history: [], view: [] }
let abortCtl = null;

function renderAI(text) {
  // Escapes the reply, then lays out Arabic-script lines right-to-left.
  const lines = text.split('\n');
  let out = '';
  for (let raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    let h = esc(line)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<i>$2</i>')
      .replace(/(^|\s)_(.+?)_(?=\s|$)/g, '$1<i>$2</i>');
    let cls = 'p';
    if (/^[-•]\s/.test(line)) { h = h.replace(/^[-•]\s/, ''); cls = 'li'; }
    if (/^✏️/.test(line)) cls += ' fix';
    else if (/^💡/.test(line)) cls += ' tip';
    const arCount = (line.match(/[؀-ۿ]/g) || []).length;
    const latin = (line.match(/[A-Za-z]/g) || []).length;
    if (/fix|tip/.test(cls)) out += `<div class="${cls}" dir="auto">${h}</div>`;
    else if (arCount > latin) out +=`<div class="ar-line" dir="rtl" lang="ar">${h}</div>`;
    else if (/^\(.*\)$/.test(line)) out += `<div class="en-line">${h}</div>`;
    else out += `<div class="${cls}">${h}</div>`;
  }
  return out;
}

function arabicOf(text) {
  return text.split('\n').filter((l) => {
    const ar = (l.match(/[؀-ۿ]/g) || []).length;
    return ar && ar >= (l.match(/[A-Za-z]/g) || []).length;
  }).join('. ');
}

function renderTutor(mode, arg) {
  const key = activeKey();
  if (mode === 'lesson' && arg) startChat('lesson', { lessonId: arg });
  else if (mode === 'roleplay' && arg) startChat('roleplay', { scenarioId: arg });
  else if (mode === 'free' || mode === 'grammar') startChat(mode, {});
  else if (mode && !chat) location.hash = '#/tutor';

  if (!key) {
    renderKeySetup();
    return;
  }

  if (!chat || !mode) {
    if (!mode) chat = null;
    renderTutorHome();
    return;
  }
  renderChat();
}

function renderKeySetup() {
  const pid = provider();
  const p = PROVIDERS[pid];
  $view.innerHTML = `
    <div class="card setup">
      ${avatar('karim', 'setup-avatar')}
      <h1>Meet Ustaz Karim</h1>
      <p>Your AI tutor chats with you in Egyptian Arabic, corrects your mistakes kindly, role-plays real situations, and answers grammar questions.</p>
      <p class="muted">Choose which AI to use. You only need one key.</p>
      <div class="provider-pick">
        ${Object.entries(PROVIDERS).map(([id, x]) => `<button class="seg ${id === pid ? 'active' : ''}" data-p="${id}">${x.name} · <b>${x.badge}</b></button>`).join('')}
      </div>
      <ol>${p.steps}</ol>
      <form id="keyForm" class="row">
        <input id="keyInput" type="password" placeholder="${p.placeholder}" autocomplete="off" required>
        <button class="btn primary">Save</button>
      </form>
      <p class="muted">${p.note} Your key is saved only in this browser and sent only to ${p.company}.</p>
      <p class="muted">The lessons, conversations, quizzes and flashcards work without a key.</p>
    </div>`;
  $view.querySelectorAll('.provider-pick .seg[data-p]').forEach((b) => b.addEventListener('click', () => {
    state.settings.provider = b.dataset.p;
    save();
    renderTutor();
  }));
  document.getElementById('keyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings[p.keyField] = document.getElementById('keyInput').value.trim();
    save();
    toast('Key saved ✓');
    route();
  });
}

function renderTutorHome() {
  const lvl = state.settings.level;
  $view.innerHTML = `
    <div class="section-head"><h1>AI Tutor</h1>
      <select id="level" aria-label="Level">
        ${['beginner', 'intermediate', 'advanced'].map((l) => `<option value="${l}" ${l === lvl ? 'selected' : ''}>${l[0].toUpperCase() + l.slice(1)}</option>`).join('')}
      </select>
    </div>
    <div class="grid scen-grid">
      <a class="card scen" href="#/tutor/free"><div class="thumb">${sceneSVG('cafe')}${avatar('karim')}</div><b>🗣️ Free conversation</b><small>Chat about anything with Ustaz Karim</small></a>
      <a class="card scen" href="#/tutor/grammar"><div class="thumb">${sceneSVG('uni')}${avatar('karim')}</div><b>🧠 Ask anything</b><small>Grammar, words, culture</small></a>
    </div>
    ${['Beginner', 'Intermediate', 'Advanced'].map((lv) => `
      <h2>Role-play · <span class="lvl lvl-${lv.toLowerCase()}">${lv}</span></h2>
      <div class="grid scen-grid">
        ${SCENARIOS.filter((s) => s.level === lv).map((s) => `<a class="card scen" href="#/tutor/roleplay/${s.id}">
          <div class="thumb">${sceneSVG(s.scene)}${avatar(s.cast)}</div>
          <b>${s.icon} ${esc(s.title)}</b><small>with ${esc(CAST[s.cast].name)}</small></a>`).join('')}
      </div>`).join('')}
    <h2>Practise a lesson</h2>
    <div class="chips">
      ${LESSONS.filter((l) => l.id !== 'sounds').map((l) => `<a class="chip" href="#/tutor/lesson/${l.id}">${l.icon} ${esc(l.title)}</a>`).join('')}
    </div>`;
  document.getElementById('level').addEventListener('change', (e) => { state.settings.level = e.target.value; save(); toast(`Level: ${e.target.value}`); });
}

function chatCast() {
  if (chat?.mode === 'roleplay') return SCENARIOS.find((x) => x.id === chat.scenarioId).cast;
  return 'karim';
}
function chatScene() {
  if (chat.mode === 'roleplay') return SCENARIOS.find((x) => x.id === chat.scenarioId).scene;
  return chat.mode === 'free' ? 'cafe' : 'uni';
}

function chatTitle() {
  if (chat.mode === 'roleplay') { const s = SCENARIOS.find((x) => x.id === chat.scenarioId); return `${s.icon} ${s.title}`; }
  if (chat.mode === 'lesson') { const l = lessonById(chat.lessonId); return `${l.icon} Practise: ${l.title}`; }
  if (chat.mode === 'grammar') return '🧠 Ask anything';
  return '🗣️ Free conversation';
}

function startChat(mode, { lessonId, scenarioId }) {
  const same = chat && chat.mode === mode && chat.lessonId === lessonId && chat.scenarioId === scenarioId;
  if (same) return;
  if ((mode === 'lesson' && !lessonById(lessonId)) || (mode === 'roleplay' && !SCENARIOS.find((s) => s.id === scenarioId))) {
    chat = null;
    return;
  }
  chat = { mode, lessonId, scenarioId, level: state.settings.level, history: [], view: [], started: false };
}

function renderChat() {
  const canMic = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  $view.innerHTML = `
    <div class="chat-banner">
      ${sceneSVG(chatScene())}
      <a class="back" href="#/tutor" aria-label="Back">←</a>
      <div class="who">${avatar(chatCast())}<div><b>${esc(CAST[chatCast()].name)}</b><small>${esc(chatTitle())}</small></div></div>
      <button class="btn small" id="newChat" title="Start over">↻ New</button>
    </div>
    <div class="chat" id="chat" aria-live="polite"></div>
    <form class="composer" id="composer">
      ${canMic ? '<button type="button" class="icon-btn" id="mic" title="Speak (Arabic)">🎤</button>' : ''}
      <textarea id="msg" rows="1" placeholder="Write in English, Franco (izzayyak) or عربي…"></textarea>
      <button class="icon-btn send" id="send" title="Send">➤</button>
    </form>
    <p class="hint">Tip: type in English if you're stuck — you'll be shown how to say it in Masri.</p>`;

  const $chat = document.getElementById('chat');
  const $msg = document.getElementById('msg');
  for (const m of chat.view) $chat.appendChild(bubble(m.role, m.text));

  document.getElementById('newChat').addEventListener('click', () => {
    const { mode, lessonId, scenarioId } = chat;
    chat = null;
    startChat(mode, { lessonId, scenarioId });
    renderChat();
  });
  $msg.addEventListener('input', () => { $msg.style.height = 'auto'; $msg.style.height = Math.min($msg.scrollHeight, 140) + 'px'; });
  $msg.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); document.getElementById('composer').requestSubmit(); } });
  document.getElementById('composer').addEventListener('submit', (e) => {
    e.preventDefault();
    const text = $msg.value.trim();
    if (!text || abortCtl) return;
    $msg.value = '';
    $msg.style.height = 'auto';
    send(text);
  });
  if (canMic) setupMic(document.getElementById('mic'), $msg);

  if (!chat.started) {
    chat.started = true;
    // Opening turn: the tutor greets the learner first.
    send('(The learner has just opened this session. Begin.)', { hidden: true });
  }
  $chat.scrollTop = $chat.scrollHeight;
}

function bubble(role, text) {
  const el = document.createElement('div');
  el.className = `msg ${role}`;
  if (role === 'user') {
    el.innerHTML = `<div class="body">${esc(text)}</div>`;
  } else if (role === 'error') {
    el.innerHTML = `<div class="body">⚠️ ${esc(text)}</div>`;
  } else {
    el.innerHTML = `${avatar(chatCast(), 'mini')}<div class="col"><div class="body">${text ? renderAI(text) : '<span class="typing"><i></i><i></i><i></i></span>'}</div>
      <div class="tools"><button class="say" title="Listen to the Arabic">🔊</button></div></div>`;
    el.querySelector('.say').addEventListener('click', () => {
      const ar = arabicOf(el.dataset.text || text);
      ar ? speak(ar, chatCast(), el.querySelector('.say')) : toast('No Arabic in this message to read.');
    });
    el.dataset.text = text;
  }
  return el;
}

async function send(text, { hidden = false } = {}) {
  const $chat = document.getElementById('chat');
  const $send = document.getElementById('send');
  const current = chat;
  if (!hidden) {
    current.view.push({ role: 'user', text });
    $chat.appendChild(bubble('user', text));
  }
  current.history.push({ role: 'user', content: text });
  const ai = bubble('assistant', '');
  $chat.appendChild(ai);
  $chat.scrollTop = $chat.scrollHeight;
  $send.disabled = true;
  const ctl = new AbortController();
  abortCtl = ctl;

  const system = buildSystemPrompt({
    level: current.level,
    mode: current.mode,
    scenario: SCENARIOS.find((s) => s.id === current.scenarioId),
    lesson: lessonById(current.lessonId),
  });

  try {
    const reply = await tutorTurn({
      provider: provider(),
      apiKey: activeKey(),
      model: cleanModelName(state.settings.geminiModel),
      system,
      history: current.history,
      signal: ctl.signal,
      onText: (t) => {
        ai.querySelector('.body').innerHTML = renderAI(t);
        ai.dataset.text = t;
        $chat.scrollTop = $chat.scrollHeight;
      },
    });
    ai.querySelector('.body').innerHTML = renderAI(reply);
    ai.dataset.text = reply;
    current.view.push({ role: 'assistant', text: reply });
    if (!hidden) addXp(5);
  } catch (err) {
    // Drop the unanswered user turn so the conversation can continue.
    if (current.history.at(-1)?.role === 'user') current.history.pop();
    if (hidden) current.started = false;
    ai.remove();
    const msg = friendlyError(err);
    if (msg && chat === current) $chat.appendChild(bubble('error', msg));
  } finally {
    if (abortCtl === ctl) abortCtl = null;
    if (document.getElementById('send')) document.getElementById('send').disabled = false;
    $chat.scrollTop = $chat.scrollHeight;
  }
}

function setupMic(btn, input) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  btn.addEventListener('click', () => {
    if (rec) { rec.stop(); return; }
    rec = new SR();
    rec.lang = 'ar-EG';
    rec.interimResults = true;
    rec.onresult = (e) => {
      input.value = Array.from(e.results).map((r) => r[0].transcript).join(' ');
    };
    rec.onerror = (e) => toast(`Mic: ${e.error}`);
    rec.onend = () => { btn.classList.remove('rec'); rec = null; };
    btn.classList.add('rec');
    rec.start();
  });
}

// ---------- Settings ----------
function renderSettings() {
  const s = state.settings;
  const pid = provider();
  $view.innerHTML = `
    <h1>Settings</h1>
    <div class="card form">
      <label>AI tutor</label>
      <div class="provider-pick">
        ${Object.entries(PROVIDERS).map(([id, x]) => `<button class="seg ${id === pid ? 'active' : ''}" data-p="${id}">${x.name} · <b>${x.badge}</b></button>`).join('')}
      </div>
      ${Object.entries(PROVIDERS).map(([id, x]) => `
        <div class="key-row ${id === pid ? '' : 'inactive'}">
          <small>${x.name} key: <b>${esc(mask(s[x.keyField]))}</b></small>
          <form class="row keyForm" data-p="${id}">
            <input type="password" placeholder="${x.placeholder}" autocomplete="off">
            <button class="btn primary small">Save</button>
            ${s[x.keyField] ? `<button type="button" class="btn ghost small clearKey" data-p="${id}">Remove</button>` : ''}
          </form>
        </div>`).join('')}
      <p class="muted">Keys are stored only in this browser and sent only to Google or Anthropic. Free Gemini key: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. Claude key: <a href="https://platform.claude.com/" target="_blank" rel="noopener">platform.claude.com</a>.</p>
      ${s.geminiKey ? '<button type="button" class="btn small" id="testGemini">🔧 Test Gemini (chat + voice)</button><pre class="test-out" id="testOut" hidden></pre>' : ''}
      <details><summary class="muted">Advanced: Gemini model</summary>
        <input id="geminiModel" name="gemini-model-name" type="text" inputmode="text" placeholder="automatic (gemini-flash-latest)" value="${esc(s.geminiModel)}" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" data-1p-ignore data-lpignore="true">
        <p class="muted">Leave empty unless Google retires the default model.</p>
      </details>

      <label for="level">Tutor level</label>
      <select id="level">
        ${['beginner', 'intermediate', 'advanced'].map((l) => `<option value="${l}" ${l === s.level ? 'selected' : ''}>${l[0].toUpperCase() + l.slice(1)}</option>`).join('')}
      </select>

      <label class="switch"><input type="checkbox" id="showScript" ${s.showScript ? 'checked' : ''}> Show Arabic script in lessons</label>

      <label>You speak as</label>
      <div class="provider-pick" id="genderPick">
        <button class="seg ${s.gender === 'm' ? 'active' : ''}" data-gp="m">🧔 A man</button>
        <button class="seg ${s.gender === 'f' ? 'active' : ''}" data-gp="f">👩 A woman</button>
      </div>
      <p class="muted">Used in Talk practice, where some words change: <i>3aayiz / 3aayza</i>, <i>inta / inti</i>.</p>

      <label>Voice</label>
      <div class="provider-pick" id="voicePick">
        <button class="seg ${s.voiceSource !== 'device' ? 'active' : ''}" data-v="auto">🇪🇬 Egyptian voices</button>
        <button class="seg ${s.voiceSource === 'device' ? 'active' : ''}" data-v="device">📱 Device voice</button>
      </div>
      <p class="muted">${s.voiceSource !== 'device'
        ? `Lessons and Talk practice play recordings made ahead of time, so they start instantly with no key: Gemini voices with a Cairo accent, a different one for each character (Microsoft's Egyptian voices, Shakir and Salma, fill any gaps). The AI tutor's replies ${s.geminiKey ? 'are read with your Gemini key in a Cairo accent' : 'use the device voice (or a Cairo-accent AI voice if you add a free Gemini key)'}.`
        : 'Uses a voice installed on this device. Few devices have an Egyptian one: Microsoft Edge offers "Salma" and "Shakir (Egypt)", and Windows has "Hoda".'}</p>
      <p class="muted" id="recInfo">Recorded Egyptian clips: checking…</p>
      <select id="deviceVoice" aria-label="Device voice">
        <option value="">Automatic (best available)</option>
        ${deviceVoices().map((v) => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === s.deviceVoice ? 'selected' : ''}>${isEgyptianVoice(v) ? '🇪🇬 ' : ''}${esc(v.name)} (${esc(v.lang)})</option>`).join('')}
      </select>
      <p class="muted">Device voice now: ${chosenDeviceVoice() ? esc(`${chosenDeviceVoice().name} (${chosenDeviceVoice().lang})`) : 'none found — install an Arabic voice in your system settings, or use the Egyptian AI voice.'}</p>

      <div class="row"><button class="btn small" id="testShakir">🔊 Test a man's voice</button><button class="btn small" id="testSalma">🔊 Test a woman's voice</button></div>
      <p class="muted" id="playedWith"></p>
      <label for="rate">Device voice speed <small id="rateVal">${s.rate}×</small></label>
      <input type="range" id="rate" min="0.5" max="1.2" step="0.05" value="${s.rate}">
    </div>

    <div class="card form">
      <label>Progress</label>
      <p>${Object.values(state.progress).filter((p) => p.done).length} lessons complete · ${Object.keys(state.srs).length} flashcards · ${state.xp} points</p>
      <button class="btn danger" id="reset">Reset all progress</button>
    </div>

    <div class="card form">
      <label>How to write Masri in Latin letters</label>
      <p class="muted"><b>2</b> = ء / ق (glottal stop) · <b>3</b> = ع · <b>7</b> = ح · <b>kh</b> = خ · <b>gh</b> = غ · <b>sh</b> = ش · doubled vowels (aa, ee, oo) are long. Capital S, T, D mark the "heavy" letters ص ط ض.</p>
    </div>`;

  $view.querySelectorAll('.provider-pick .seg[data-p]').forEach((b) => b.addEventListener('click', () => {
    state.settings.provider = b.dataset.p; save(); toast(`AI tutor: ${PROVIDERS[b.dataset.p].name}`); renderSettings();
  }));
  $view.querySelectorAll('.keyForm').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = f.querySelector('input').value.trim();
    if (!v) return;
    state.settings[PROVIDERS[f.dataset.p].keyField] = v;
    state.settings.provider = f.dataset.p;
    save(); toast('Key saved ✓'); renderSettings();
  }));
  $view.querySelectorAll('.clearKey').forEach((b) => b.addEventListener('click', () => {
    state.settings[PROVIDERS[b.dataset.p].keyField] = ''; save(); toast('Key removed'); renderSettings();
  }));
  recordedCount().then((n) => {
    const el = document.getElementById('recInfo');
    if (el) el.textContent = n ? `Recorded Egyptian clips: ✓ ${n} ready` : 'Recorded Egyptian clips: not loaded (offline, or still being recorded). The other voices are used until then.';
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
  document.getElementById('testGemini')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const out = document.getElementById('testOut');
    btn.disabled = true;
    out.hidden = false;
    out.textContent = 'Testing chat…';
    const chat = await testGemini(s.geminiKey, cleanModelName(s.geminiModel));
    out.textContent = chat.ok ? `Chat: ✓ works (${chat.model})` : `Chat: ✗ ${chat.error}${chat.model ? ` [${chat.model}]` : ''}`;
    out.textContent += '\nTesting voice…';
    const v = await testVoice();
    out.textContent = out.textContent.replace('Testing voice…', v.ok ? `Voice: ✓ works (${v.model}) — you should have heard "ahlan wa sahlan"` : `Voice: ✗ ${v.error}${v.model ? ` [${v.model}]` : ''}`);
    btn.disabled = false;
  });
  document.getElementById('geminiModel').addEventListener('change', (e) => {
    const v = e.target.value.trim();
    const clean = cleanModelName(v);
    if (v && !clean) toast('That isn\'t a Gemini model name (it should look like gemini-2.5-flash). Using automatic.', 4500);
    state.settings.geminiModel = clean;
    e.target.value = clean;
    save();
  });
  document.getElementById('level').addEventListener('change', (e) => { state.settings.level = e.target.value; save(); });
  document.getElementById('showScript').addEventListener('change', (e) => { state.settings.showScript = e.target.checked; save(); });
  document.getElementById('rate').addEventListener('input', (e) => { state.settings.rate = Number(e.target.value); document.getElementById('rateVal').textContent = `${e.target.value}×`; save(); });
  document.getElementById('reset').addEventListener('click', () => {
    if (!confirm('Reset all lessons, flashcards and points? Your API key and settings are kept.')) return;
    state = { ...structuredClone(defaults), settings: state.settings };
    save(); toast('Progress reset'); renderSettings();
  });
}

renderStats();
route();
