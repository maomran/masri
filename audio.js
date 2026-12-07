// Speech for the app, best first:
// 1. Recorded clips of Microsoft's Egyptian voices (Shakir and Salma), made by
//    tools/generate-audio.py: instant, free, and work offline once loaded.
// 2. Gemini text-to-speech with the learner's free key, for text with no clip
//    (the AI tutor's replies).
// 3. The best Arabic voice the device has.
import { audioKey } from './audiokey.js';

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

// ---------- Recorded clips ----------
let manifest = null;
let manifestCount = 0;
function loadManifest() {
  // A failed load is not kept, so the next line tries again.
  manifest ??= fetch('audio/manifest.json', { cache: 'no-cache' })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((m) => {
      const sets = Object.fromEntries(Object.entries(m).map(([v, keys]) => [v, new Set(keys)]));
      manifestCount = Object.values(sets).reduce((n, x) => n + x.size, 0);
      if (!manifestCount) manifest = null; // still being recorded: check again later
      return sets;
    })
    .catch(() => { manifest = null; return {}; });
  return manifest;
}
loadManifest();
// How many recorded clips are available (for Settings).
export async function recordedCount() {
  await loadManifest();
  return manifestCount;
}

// The clip for this text: the character's own Gemini voice if it has been
// recorded, else Microsoft's Egyptian voice of the same gender, else the other.
async function recordedUrl(text, gender, voice) {
  const m = await loadManifest();
  const key = audioKey(text);
  const edge = gender === 'f' ? ['salma', 'shakir'] : ['shakir', 'salma'];
  const order = voice ? [voice.toLowerCase(), ...edge] : edge;
  const v = order.find((name) => m[name]?.has(key));
  return v ? `audio/${v}/${key}.mp3` : null;
}
const VOICE_LABEL = { shakir: 'Microsoft Shakir (Egyptian)', salma: 'Microsoft Salma (Egyptian)' };
export async function hasRecording(text) {
  return !!(await recordedUrl(text));
}

const clips = new Map();
async function recordedClip(url) {
  if (!clips.has(url)) {
    clips.set(url, fetch(url).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.blob();
    }).catch((err) => { clips.delete(url); throw err; }));
  }
  return clips.get(url);
}
// Fetches clips ahead of time so the next line plays without a wait.
export async function preload(text, gender, voice) {
  const url = await recordedUrl(text, gender, voice);
  if (url) recordedClip(url).catch(() => {});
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

async function aiAudio(text, voiceName, noCache = false) {
  const slowKey = (getSettings().rate || 0.85) < 0.8 ? 'slow' : 'normal';
  const key = `https://masri.local/tts/${voiceName}/${slowKey}/${encodeURIComponent(text)}`;
  const cached = noCache ? null : await cacheGet(key);
  if (cached) return cached;

  const slow = (getSettings().rate || 0.85) < 0.8;
  const prompt = `Say this${slow ? ' slowly and clearly, for a learner,' : ''} in a natural, friendly Egyptian Arabic accent, the way people speak in Cairo (Masri, not formal Arabic: pronounce ق as a glottal stop and ج as a hard g). Read only the Arabic:\n${text}`;
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
    },
  });
  const models = [...new Set([ttsModel, ...TTS_MODELS].filter(Boolean))];
  let res = null;
  let lastErr = null;
  for (const m of models) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': getSettings().geminiKey },
      body,
    });
    if (res.ok) { ttsModel = m; break; }
    let msg = '';
    try { msg = (await res.json()).error?.message || ''; } catch { /* not JSON */ }
    lastErr = Object.assign(new Error(msg || `HTTP ${res.status}`), { status: res.status, model: m });
    // Busy, rate-limited, missing or rejected models fall through to the next one.
    if (![404, 429, 500, 503].includes(res.status) && !(res.status === 400 && /model/i.test(msg))) break;
  }
  if (!res?.ok) throw lastErr;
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

// iPhone Safari only lets sound start inside a tap, but the AI clip arrives
// a moment later. An AudioContext unlocked by any tap can play it then.
let ctx = null;
function unlockAudio() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    // Play even when the iPhone's silent switch is on (Safari 17+).
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ignore */ }
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) {
  document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}

async function playBlob(blob, speed = 1) {
  unlockAudio();
  if (!ctx) throw new Error('Web Audio not supported');
  const data = await blob.arrayBuffer();
  const buffer = await new Promise((ok, fail) => {
    const p = ctx.decodeAudioData(data, ok, fail);
    p?.catch?.(fail);
  });
  if (ctx.state !== 'running') await ctx.resume();
  return new Promise((resolve) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = speed;
    src.connect(ctx.destination);
    const done = () => resolve();
    src.onended = done;
    current = { stop: () => { try { src.stop(); } catch { /* already stopped */ } done(); } };
    src.start();
  });
}

// Plain <audio> playback, for browsers where Web Audio can't decode a clip.
function playElement(blob, speed = 1) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const a = new Audio(url);
    a.playbackRate = speed;
    const done = () => { URL.revokeObjectURL(url); resolve(); };
    a.onended = done;
    a.onerror = () => { URL.revokeObjectURL(url); reject(new Error('audio element failed')); };
    current = { stop: () => { a.pause(); done(); } };
    a.play().catch((err) => { URL.revokeObjectURL(url); reject(err); });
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
// opts.voice: a Gemini voice name for the speaker; opts.gender: 'm' or 'f',
// which picks the recorded voice; opts.onStart: called when sound starts.
export async function say(text, { voice = 'Charon', gender = 'm', onStart } = {}) {
  stopAudio();
  const rate = getSettings().rate || 0.85;
  const myTurn = (say.turn = (say.turn || 0) + 1);
  if (getSettings().voiceSource !== 'device') {
    const url = await recordedUrl(text, gender, voice);
    if (myTurn !== say.turn) return;
    if (url) {
      try {
        const blob = await recordedClip(url);
        if (myTurn !== say.turn) return;
        onStart?.();
        // Clips are recorded a little slow; the speed slider nudges them.
        // Played at natural speed: changing the speed of a clip changes its pitch.
        try {
          await playBlob(blob);
        } catch {
          if (myTurn !== say.turn) return;
          await playElement(blob);
        }
        const folder = url.split('/')[1];
        say.last = `recorded ${VOICE_LABEL[folder] || `Gemini ${folder[0].toUpperCase()}${folder.slice(1)} (Cairo accent)`}`;
        return;
      } catch {
        if (myTurn !== say.turn) return;
      }
    }
  }
  if (aiVoiceAvailable()) {
    try {
      const blob = await aiAudio(text, voice);
      if (myTurn !== say.turn) return;
      onStart?.();
      await playBlob(blob);
      say.last = `Gemini AI voice (${voice})`;
      return;
    } catch (err) {
      if (myTurn !== say.turn) return;
      if (err.status === 429) {
        aiPausedUntil = Date.now() + 10 * 60 * 1000;
        notify('The free Egyptian AI voice limit is used up for now; using the device voice instead.', 5000);
      } else if (err.status) {
        aiPausedUntil = Date.now() + 5 * 60 * 1000;
        notify(`Egyptian AI voice unavailable (${err.status}: ${err.message.slice(0, 90)}); using the device voice.`, 6000);
      } else {
        aiPausedUntil = Date.now() + 60 * 1000;
        notify('Could not load the Egyptian AI voice; using the device voice.', 3500);
      }
    }
  }
  onStart?.();
  await playDevice(text, rate);
  const dv = chosenDeviceVoice();
  say.last = dv ? `device voice: ${dv.name}` : 'no voice available';
}
// Which voice the last line was spoken with, for Settings.
export const lastVoice = () => say.last || '';

// Makes one fresh clip and plays it, for the Settings test button.
export async function testVoice() {
  try {
    const blob = await aiAudio('أهلاً وسهلاً، إزيك؟', 'Charon', true);
    await playBlob(blob);
    return { ok: true, model: ttsModel };
  } catch (err) {
    return { ok: false, model: err.model, error: `${err.status || ''} ${err.message}`.trim() };
  }
}
