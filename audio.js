// Speech for the app: an Egyptian-accented AI voice from Gemini's text-to-speech
// (using the learner's free Gemini key), or the best Arabic voice the device has.

let getSettings = () => ({});
let notify = () => {};
export function configureAudio(settingsFn, toastFn) {
  getSettings = settingsFn;
  notify = toastFn;
}

// ---------- Device voices ----------
let voices = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  voices = speechSynthesis.getVoices().filter((v) => /^ar/i.test(v.lang));
}
if ('speechSynthesis' in window) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}

// Higher is better: Egyptian voices first, then natural/neural ones.
function score(v) {
  let s = 0;
  if (/^ar[-_]EG/i.test(v.lang)) s += 100;
  if (/egypt|مصر|salma|shakir|hoda/i.test(v.name)) s += 60;
  if (/natural|neural|online|premium|enhanced/i.test(v.name)) s += 20;
  return s;
}
export function deviceVoices() {
  return [...voices].sort((a, b) => score(b) - score(a));
}
export const isEgyptianVoice = (v) => score(v) >= 60;

export function chosenDeviceVoice() {
  const want = getSettings().deviceVoice;
  return (want && voices.find((v) => v.voiceURI === want)) || deviceVoices()[0] || null;
}

// ---------- Gemini text-to-speech ----------
const TTS_MODELS = ['gemini-2.5-flash-preview-tts', 'gemini-2.5-flash-tts', 'gemini-2.5-pro-preview-tts'];
let ttsModel = null;
let aiPausedUntil = 0;
const memo = new Map();

export function aiVoiceAvailable() {
  const s = getSettings();
  return !!s.geminiKey && s.voiceSource !== 'device' && Date.now() > aiPausedUntil;
}

// Raw 16-bit mono PCM -> WAV blob the browser can play.
function pcmToWav(b64, rate = 24000) {
  const pcm = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const buf = new ArrayBuffer(44 + pcm.length);
  const v = new DataView(buf);
  const str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length, true); str(8, 'WAVE');
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, pcm.length, true);
  new Uint8Array(buf, 44).set(pcm);
  return new Blob([buf], { type: 'audio/wav' });
}

async function cacheGet(key) {
  if (memo.has(key)) return memo.get(key);
  try {
    const hit = await (await caches.open('masri-tts-v1')).match(key);
    if (hit) { const blob = await hit.blob(); memo.set(key, blob); return blob; }
  } catch { /* Cache API unavailable */ }
  return null;
}
async function cachePut(key, blob) {
  memo.set(key, blob);
  try { await (await caches.open('masri-tts-v1')).put(key, new Response(blob)); } catch { /* ignore */ }
}

async function aiAudio(text, voiceName) {
  const key = `https://masri.local/tts/${voiceName}/${encodeURIComponent(text)}`;
  const cached = await cacheGet(key);
  if (cached) return cached;

  const prompt = `Say this in a natural, friendly Egyptian Arabic accent, the way people speak in Cairo (Masri, not formal Arabic: pronounce ق as a glottal stop and ج as a hard g). Read only the Arabic:\n${text}`;
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
    },
  });
  const models = [...new Set([getSettings().ttsModel, ttsModel, ...TTS_MODELS].filter(Boolean))];
  let res;
  for (const m of models) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': getSettings().geminiKey },
      body,
    });
    if (res.status !== 404) { if (res.ok) ttsModel = m; break; }
  }
  if (!res.ok) {
    let msg = '';
    try { msg = (await res.json()).error?.message || ''; } catch { /* not JSON */ }
    const err = new Error(msg || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const part = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  if (!part) throw new Error('no audio in reply');
  const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || '')?.[1]) || 24000;
  const blob = pcmToWav(part.inlineData.data, rate);
  await cachePut(key, blob);
  return blob;
}

// ---------- Playing ----------
let current = { stop: () => {} };
export function stopAudio() {
  say.turn = (say.turn || 0) + 1; // a clip still downloading won't start
  current.stop();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function playBlob(blob, rate) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.playbackRate = Math.max(0.6, rate + 0.15);
    const done = () => { URL.revokeObjectURL(url); resolve(); };
    current = { stop: () => { a.pause(); done(); } };
    a.onended = done;
    a.onerror = done;
    a.play().catch(done);
  });
}

function playDevice(text, rate) {
  return new Promise((resolve) => {
    const fallback = setTimeout(resolve, Math.max(2500, text.length * 140));
    if (!('speechSynthesis' in window)) return;
    const v = chosenDeviceVoice();
    if (!v) {
      if (!playDevice.warned) { playDevice.warned = true; notify('No Arabic voice on this device. Add a free Gemini key in ⚙️ Settings for the Egyptian voice.', 5000); }
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v;
    u.lang = v.lang;
    u.rate = rate;
    const end = () => { clearTimeout(fallback); resolve(); };
    u.onend = end;
    u.onerror = end;
    current = { stop: end };
    speechSynthesis.speak(u);
  });
}

// Speaks Arabic text; resolves when it has finished (or failed).
// opts.voice: a Gemini voice name for the speaker; opts.onStart: called when sound starts.
export async function say(text, { voice = 'Charon', onStart } = {}) {
  stopAudio();
  const rate = getSettings().rate || 0.85;
  if (aiVoiceAvailable()) {
    const myTurn = (say.turn = (say.turn || 0) + 1);
    try {
      const blob = await aiAudio(text, voice);
      if (myTurn !== say.turn) return;
      onStart?.();
      await playBlob(blob, rate);
      return;
    } catch (err) {
      if (myTurn !== say.turn) return;
      if (err.status === 429) {
        aiPausedUntil = Date.now() + 10 * 60 * 1000;
        notify('The free Egyptian AI voice limit is used up for now; using the device voice instead.', 5000);
      } else if (err.status === 400 || err.status === 403) {
        aiPausedUntil = Date.now() + 10 * 60 * 1000;
        notify(`Egyptian AI voice unavailable (${err.message.slice(0, 80)}); using the device voice.`, 5000);
      } else {
        aiPausedUntil = Date.now() + 60 * 1000;
        notify('Could not load the Egyptian AI voice; using the device voice.', 3500);
      }
    }
  }
  onStart?.();
  await playDevice(text, rate);
}
