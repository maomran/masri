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
let order = 0;
// Every text gets Microsoft's Egyptian voice (shakir/salma, by the speaker's
// gender). Lines a conversation character says also get that character's own
// Gemini voice (e.g. charon), made in the order listed here.
const add = (text, who, tr, gemini = false) => {
  const t = canon(text);
  if (!/[؀-ۿ]/.test(t)) return;
  const key = audioKey(t);
  const say = pronounce(t, tr);
  const edge = CAST[who]?.g === 'f' ? 'salma' : 'shakir';
  out.set(`${edge}/${key}`, { key, voice: edge, engine: 'edge', text: t, say });
  if (!gemini || t.length < 2) return; // single letters stay with Microsoft's voice
  const gem = (CAST[who]?.voice || 'Charon').toLowerCase();
  if (!out.has(`${gem}/${key}`)) out.set(`${gem}/${key}`, { key, voice: gem, engine: 'gemini', text: t, say, order: order++ });
};

// Settings test phrase first (Ustaz Karim and Salma), so the voice test works early.
for (const who of ['karim', 'salma']) add('أهلاً وسهلاً، إزيك؟ عامل إيه النهارده؟', who, 'Ahlan wa sahlan, izzayyak? 3aamil eih innaharda?', true);

// Talk conversations, each walked from its start so the first lines come first.
for (const c of CONVERSATIONS) {
  const seen = new Set();
  const queue = ['start'];
  for (const id of Object.keys(c.nodes)) queue.push(id);
  for (const id of queue) {
    const node = c.nodes[id];
    if (!node || seen.has(id)) continue;
    seen.add(id);
    for (const g of ['m', 'f']) {
      add(forGender(node.npc[0], g), c.npc, forGender(node.npc[1], g), true);
      for (const r of node.replies || []) add(forGender(r.say[0], g), g === 'f' ? 'youf' : 'you', forGender(r.say[1], g), true);
    }
    for (const r of node.replies || []) if (r.next) queue.splice(queue.indexOf(id) + 1, 0, r.next);
  }
}


for (const l of LESSONS) {
  for (const w of l.words) add(speakable(w[0]), 'karim', w[1], true);
  const st = LESSON_STAGE[l.id] || { A: 'ahmed', B: 'nour' };
  for (const [who, ar, tr] of l.dialogue || []) add(ar, st[who], tr, true);
}


if (import.meta.url === `file://${process.argv[1]}`) process.stdout.write(JSON.stringify([...out.values()], null, 0));
