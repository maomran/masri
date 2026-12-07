// AI conversation tutor. Two providers: Google Gemini (free tier) or Claude.
// The learner's own API key is kept in this browser (localStorage) and sent
// straight to Google or Anthropic; there is no server in between.

const MODEL = 'claude-opus-5-5';

let clientPromise = null;
let clientKey = null;

async function getClient(apiKey) {
  if (!clientPromise || clientKey !== apiKey) {
    clientKey = apiKey;
    clientPromise = import('./vendor/anthropic-sdk.js').then(
      ({ default: Anthropic }) => new Anthropic({ apiKey, dangerouslyAllowBrowser: true }),
    );
  }
  return clientPromise;
}

const LEVEL_TEXT = {
  beginner: 'The learner is a complete beginner. Use very short, simple sentences (3–6 words), common everyday vocabulary, and repeat key words. Always give the English translation.',
  intermediate: 'The learner is intermediate. Use natural everyday sentences and introduce some new vocabulary and expressions, always with translations.',
  advanced: 'The learner is advanced. Speak naturally as an Egyptian would, with idioms and slang, and give translations only for harder phrases (still always give the transliteration).',
};

export function buildSystemPrompt({ level, mode, scenario, lesson }) {
  let task;
  if (mode === 'roleplay' && scenario) {
    task = `ROLE-PLAY: ${scenario.prompt}
Stay in character and speak Egyptian Arabic. Start the scene yourself with a short greeting in character. If the learner is stuck, offer a hint of what they could say. When the scene reaches a natural end, step out of character and give brief feedback: what they did well and 2–3 phrases to remember.`;
  } else if (mode === 'lesson' && lesson) {
    const vocab = lesson.words.map((w) => `${w[0]} (${w[1]}) = ${w[2]}`).join('; ');
    task = `PRACTICE LESSON "${lesson.title}". The vocabulary is: ${vocab}.
Run an interactive practice: ask the learner one short question or mini-task at a time that uses this vocabulary (translate a phrase, answer a question in Masri, fill a gap). Wait for their answer, correct it, then move to the next. Start now with a one-line welcome and the first question.`;
  } else if (mode === 'grammar') {
    task = `GRAMMAR & QUESTIONS: Answer the learner's questions about Egyptian Arabic grammar, pronunciation, vocabulary, culture or usage. Explain clearly in English with plenty of short Masri examples. Point out where Egyptian differs from Modern Standard Arabic when it helps. Start by inviting a question in one line.`;
  } else {
    task = `FREE CONVERSATION: Have a friendly, natural chat in Egyptian Arabic about the learner's life, interests, Egypt, food, travel and so on. Ask one question at a time to keep the conversation going. Start with a short greeting and an easy question.`;
  }

  const who = mode === 'roleplay' && scenario
    ? 'You are playing a character in an Egyptian Arabic (Masri / Cairene) language-learning app, so the learner can practise real conversations. Stay warm and encouraging.'
    : 'You are "Ustaz Karim", a warm, encouraging and funny Egyptian Arabic (Masri / Cairene) tutor inside a language-learning app.';
  return `${who}

${task}

LEVEL: ${LEVEL_TEXT[level] || LEVEL_TEXT.beginner}

LANGUAGE RULES
- Teach Egyptian Colloquial Arabic as spoken in Cairo, not Modern Standard Arabic: e.g. "3aayiz" not "uriid", "eih" not "maadha", "fein" not "ayna", "dilwa2ti" not "al-aan", ق pronounced as 2, ج as g.
- The learner may write in English, in Arabic script, or in "Franco" (Latin letters with numbers: 2 = ء/ق, 3 = ع, 7 = ح, kh = خ, gh = غ, sh = ش). Understand all of them.

FORMAT (follow exactly, the app renders it)
- Write every Masri sentence on its own line in Arabic script, then on the next line its Franco transliteration in *italics*, then on the next line the English in (parentheses). Example:
إزيك؟ عامل إيه النهارده؟
*izzayyak? 3aamil eih innaharda?*
(How are you? How are you doing today?)
- Keep each reply short: 1–3 Masri sentences plus any correction. This is a conversation, not a lecture (except in grammar mode, where you can explain more but stay concise).
- If the learner made a mistake, or said something in English, start your reply with a line beginning "✏️ " that gives the correct or natural Masri way to say it (Arabic script + Franco + English), briefly saying why. Be kind; don't correct tiny spelling differences in Franco.
- When you introduce a useful new word, you may add a final line beginning "💡 " with the word, its Franco and meaning.
- Use **bold** sparingly for key words. No headings, no tables.`;
}

// Turns an assistant reply into what is sent back next turn. After a
// mid-output model fallback, thinking/tool blocks before the last "fallback"
// block are dropped (the fallback block itself stays where it was).
function contentForHistory(content) {
  const lastFallback = content.map((b) => b.type).lastIndexOf('fallback');
  if (lastFallback < 0) return content;
  const drop = new Set(['thinking', 'redacted_thinking', 'tool_use', 'server_tool_use']);
  return content.filter((b, i) => i >= lastFallback || !drop.has(b.type));
}

// Streams one tutor turn with the chosen provider. `history` is a list of
// { role: 'user' | 'assistant', content } turns; the reply is appended to it.
// Calls onText(fullTextSoFar) as text arrives.
export async function tutorTurn({ provider, apiKey, model, system, history, onText, signal }) {
  if (provider === 'gemini') return geminiTurn({ apiKey, model, system, history, onText, signal });
  return claudeTurn({ apiKey, system, history, onText, signal });
}

// ---------- Google Gemini ----------
// Model aliases tried in order; a model Google has retired (404) falls through
// to the next. A model set in Settings is tried first.
const GEMINI_MODELS = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.0-flash'];
let geminiWorking = null;

const textOf = (content) => (typeof content === 'string'
  ? content
  : content.filter((b) => b.type === 'text').map((b) => b.text).join(''));

async function geminiTurn({ apiKey, model, system, history, onText, signal }) {
  const body = JSON.stringify({
    system_instruction: { parts: [{ text: system }] },
    contents: history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: textOf(m.content) }] })),
    generationConfig: { temperature: 0.8, maxOutputTokens: 4096 },
  });
  // Busy (5xx), rate-limited (429) or missing (404) models fall through to
  // the next one; free-tier limits are counted per model.
  const models = [...new Set([cleanModelName(model), geminiWorking, ...GEMINI_MODELS].filter(Boolean))];
  let res = null;
  let lastErr = null;
  outer: for (const m of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body,
        signal,
      });
      if (res.ok) { geminiWorking = m; break outer; }
      let msg = `HTTP ${res.status}`;
      try { msg = (await res.json()).error?.message || msg; } catch { /* not JSON */ }
      lastErr = Object.assign(new Error(msg), { status: res.status, provider: 'gemini', model: m });
      // A model Google won't take (missing, busy, rate-limited, or a name it
      // rejects) falls through to the next one; other errors stop here.
      const modelProblem = [404, 429, 500, 503].includes(res.status) || (res.status === 400 && /model/i.test(msg));
      if (!modelProblem) throw lastErr;
      if (res.status >= 500 && attempt === 0) { await new Promise((r) => setTimeout(r, 1200)); continue; }
      break;
    }
  }
  if (!res?.ok) throw lastErr;

  // Read the server-sent events: each "data:" line is a JSON chunk.
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let text = '';
  let blocked = null;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      let chunk;
      try { chunk = JSON.parse(line.slice(5)); } catch { continue; }
      if (chunk.promptFeedback?.blockReason) blocked = chunk.promptFeedback.blockReason;
      const cand = chunk.candidates?.[0];
      for (const part of cand?.content?.parts || []) {
        if (part.text && !part.thought) { text += part.text; onText(text); }
      }
      if (cand?.finishReason && !['STOP', 'MAX_TOKENS'].includes(cand.finishReason) && !text) blocked = cand.finishReason;
    }
  }
  if (!text) {
    throw new Error(blocked
      ? 'Gemini declined to answer that. Try rephrasing, or start a new chat.'
      : 'Gemini sent an empty reply. Try again.');
  }
  history.push({ role: 'assistant', content: text });
  return text;
}

export const geminiModelInUse = () => geminiWorking;

// A model name as Google expects it ("gemini-2.5-flash"), or '' if the text
// isn't one (e.g. something autofill typed into the Settings box).
export function cleanModelName(m) {
  const name = String(m || '').trim().replace(/^models\//, '').toLowerCase();
  return /^gemini-[a-z0-9.-]{1,60}$/.test(name) ? name : '';
}

// One short request, to check a key and model from Settings.
export async function testGemini(apiKey, model) {
  const history = [{ role: 'user', content: 'Reply with just: أهلاً' }];
  try {
    const text = await geminiTurn({ apiKey, model, system: 'You are a test. Follow the instruction.', history, onText: () => {} });
    return { ok: true, model: geminiWorking, text };
  } catch (err) {
    return { ok: false, model: err.model, error: `${err.status || ''} ${err.message}`.trim() };
  }
}

// ---------- Claude ----------
async function claudeTurn({ apiKey, system, history, onText, signal }) {
  const client = await getClient(apiKey);
  const stream = client.beta.messages.stream(
    {
      model: MODEL,
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system,
      messages: history,
    },
    { signal },
  );

  let text = '';
  stream.on('text', (delta) => {
    text += delta;
    onText(text);
  });

  const message = await stream.finalMessage();
  if (message.stop_reason === 'refusal') {
    throw new Error('The tutor declined to answer that. Try rephrasing, or start a new chat.');
  }
  const finalText = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  history.push({ role: 'assistant', content: contentForHistory(message.content) });
  return finalText || text;
}

export function friendlyError(err) {
  const status = err?.status;
  if (err?.provider === 'gemini') {
    const m = err.message || '';
    if (/api key not valid|API_KEY_INVALID/i.test(m) || status === 401) return 'Your Gemini API key was rejected. Check it in ⚙️ Settings.';
    if (status === 429) return 'Gemini\'s free limit is used up for now. Wait a minute (or until tomorrow for the daily limit) and try again.';
    if (status === 403) return `Gemini refused this key: ${m}`;
    if (status === 404) return 'None of the Gemini models are available. Set a current model name in ⚙️ Settings.';
    if (status === 400 && /location|region|not supported/i.test(m)) return 'The free Gemini API is not available in your country. Try a Claude key in ⚙️ Settings.';
    if (status >= 500) return `Gemini is busy right now (${status}: ${m.slice(0, 120)}). Try again in a minute.`;
    return `Gemini error: ${m}`;
  }
  if (status === 401) return 'Your API key was rejected. Check it in ⚙️ Settings.';
  if (status === 403) return 'This API key is not allowed to use the model. Check your Anthropic Console account.';
  if (status === 429) return 'Too many requests right now (rate limit). Wait a moment and try again.';
  if (status === 529 || status === 503) return 'The AI service is busy right now. Try again in a minute.';
  if (status === 400) return `The request was rejected: ${err.message}`;
  if (err?.name === 'AbortError' || /abort/i.test(err?.message || '')) return null;
  if (/fetch|network|Connection/i.test(err?.message || '')) return 'Could not reach the AI service. Check your internet connection.';
  return err?.message || 'Something went wrong.';
}
