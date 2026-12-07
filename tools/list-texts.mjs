// Prints every Arabic text the app speaks, with the recorded voice it needs,
// as JSON: [{ key, voice, engine, text, say }]. tools/generate-audio.py records them.
// Keep the text exactly as app.js passes it to speak().
import { LESSONS } from '../lessons.js';
import { CONVERSATIONS, forGender } from '../conversations.js';
import { CAST, LESSON_STAGE } from '../scenes.js';
import { audioKey, canon } from '../audiokey.js';

export const speakable = (ar) => ar.replace(/…/g, '').replace(/[؟?]/g, '؟');

// Cairo speech says ق as a glottal stop (2ahwa, not qahwa), but the voices
// read it as a q. Unless the transliteration has a q, the text sent to the
// voice spells it the way it is said: أ at the start of a word, else ء.
export function pronounce(ar, tr = '') {
  if (/q/i.test(tr) || ar.trim().length < 2) return ar; // keep single letters as written
  return ar.replace(/(^|[\s،؟!.]|ال|وال|بال|فال|لل)ق/g, '$1أ').replace(/ق/g, 'ء');
}

const out = new Map();
// Each text is listed twice: for Microsoft's Egyptian voice (shakir/salma, by
// the speaker's gender) and for the speaker's own Gemini voice (e.g. charon).
const add = (text, who, tr) => {
  const t = canon(text);
  if (!/[؀-ۿ]/.test(t)) return;
  const key = audioKey(t);
  const edge = CAST[who]?.g === 'f' ? 'salma' : 'shakir';
  out.set(`${edge}/${key}`, { key, voice: edge, engine: 'edge', text: t, say: pronounce(t, tr) });
  const gem = (CAST[who]?.voice || 'Charon').toLowerCase();
  out.set(`${gem}/${key}`, { key, voice: gem, engine: 'gemini', text: t });
};

// Settings test phrase, read by Ustaz Karim and by Salma.
for (const who of ['karim', 'salma']) add('أهلاً وسهلاً، إزيك؟ عامل إيه النهارده؟', who, 'Ahlan wa sahlan, izzayyak? 3aamil eih innaharda?');

for (const l of LESSONS) {
  for (const w of l.words) add(speakable(w[0]), 'karim', w[1]);
  const st = LESSON_STAGE[l.id] || { A: 'ahmed', B: 'nour' };
  for (const [who, ar, tr] of l.dialogue || []) add(ar, st[who], tr);
}

for (const c of CONVERSATIONS) {
  for (const node of Object.values(c.nodes)) {
    for (const g of ['m', 'f']) {
      add(forGender(node.npc[0], g), c.npc, forGender(node.npc[1], g));
      for (const r of node.replies || []) add(forGender(r.say[0], g), g === 'f' ? 'youf' : 'you', forGender(r.say[1], g));
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) process.stdout.write(JSON.stringify([...out.values()], null, 0));
