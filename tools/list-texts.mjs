// Prints every Arabic text the app speaks, with the recorded voice it needs,
// as JSON: [{ key, voice, text }]. tools/generate-audio.py records them.
// Keep the text exactly as app.js passes it to speak().
import { LESSONS } from '../lessons.js';
import { CONVERSATIONS, forGender } from '../conversations.js';
import { CAST, LESSON_STAGE } from '../scenes.js';
import { audioKey, canon } from '../audiokey.js';

export const speakable = (ar) => ar.replace(/…/g, '').replace(/[؟?]/g, '؟');
const voiceOf = (who) => (CAST[who]?.g === 'f' ? 'salma' : 'shakir');

const out = new Map();
const add = (text, voice) => {
  const t = canon(text);
  if (!/[؀-ۿ]/.test(t)) return;
  const key = audioKey(t);
  out.set(`${voice}/${key}`, { key, voice, text: t });
};

// Settings test phrase, read by Ustaz Karim.
add('أهلاً وسهلاً، إزيك؟ عامل إيه النهارده؟', 'shakir');

for (const l of LESSONS) {
  for (const w of l.words) add(speakable(w[0]), 'shakir');
  const st = LESSON_STAGE[l.id] || { A: 'ahmed', B: 'nour' };
  for (const [who, ar] of l.dialogue || []) add(ar, voiceOf(st[who]));
}

for (const c of CONVERSATIONS) {
  for (const node of Object.values(c.nodes)) {
    for (const g of ['m', 'f']) {
      add(forGender(node.npc[0], g), voiceOf(c.npc));
      for (const r of node.replies || []) add(forGender(r.say[0], g), g === 'f' ? 'salma' : 'shakir');
    }
  }
}

process.stdout.write(JSON.stringify([...out.values()], null, 0));
