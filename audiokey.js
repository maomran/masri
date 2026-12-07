// Names recorded clips: audio/<voice>/<audioKey(text)>.mp3. Shared by the
// browser and tools/list-texts.mjs, so both always agree on the file name.

export const canon = (text) => String(text).replace(/\s+/g, ' ').trim();

// 64-bit FNV-1a over the UTF-8 bytes of the text, as 16 hex digits.
export function audioKey(text) {
  const bytes = new TextEncoder().encode(canon(text));
  const MASK = (1n << 64n) - 1n;
  let h = 0xcbf29ce484222325n;
  for (const b of bytes) h = ((h ^ BigInt(b)) * 0x100000001b3n) & MASK;
  return h.toString(16).padStart(16, '0');
}
