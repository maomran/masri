// Speech for the app, best first:
// 1. Recorded clips (Microsoft's Egyptian voices Shakir and Salma, or a
//    character's Gemini voice), made by tools/generate-audio.py: instant,
//    free, and work offline once loaded.
// 2. The best Arabic voice the device has.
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
// How many clips of each kind: { microsoft, gemini }.
export async function recordedKinds() {
  const m = await loadManifest();
  const n = (names) => Object.entries(m).filter(([v]) => names(v)).reduce((t, [, x]) => t + x.size, 0);
  return { microsoft: n((v) => v === 'shakir' || v === 'salma'), gemini: n((v) => v !== 'shakir' && v !== 'salma') };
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
      if (!playDevice.warned) { playDevice.warned = true; notify('No recording for this line and no Arabic voice on this device.', 5000); }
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
  onStart?.();
  await playDevice(text, rate);
  const dv = chosenDeviceVoice();
  say.last = dv ? `device voice: ${dv.name}` : 'no voice available';
}
// Which voice the last line was spoken with, for Settings.
export const lastVoice = () => say.last || '';
