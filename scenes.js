// Illustrations for conversations: scene backdrops and a cast of characters,
// drawn as inline SVG so the app needs no image files.

// ---------- Characters ----------
// skin, shirt, hair: colors. style: short | curly | long | cap | kufi | none.
// hijab: color. Extras: glasses, mustache, beard (color), coat, vest, galabeya.
// voice: the Gemini text-to-speech voice used for the character's lines.
// g: 'm' or 'f', which picks the recorded voice (Shakir or Salma).
export const CAST = {
  karim:   { g: 'm', voice: 'Charon', name: 'Ustaz Karim', role: 'Your tutor', skin: '#c68b59', hair: '#1d1410', style: 'short', glasses: true, mustache: true, shirt: '#16697a' },
  ahmed:   { g: 'm', voice: 'Puck', name: 'Ahmed', skin: '#b9794f', hair: '#1a120d', style: 'short', shirt: '#3f6fb5' },
  nour:    { g: 'f', voice: 'Kore', name: 'Nour', skin: '#e3b088', hijab: '#d9667f', shirt: '#f2a7b5' },
  mona:    { g: 'f', voice: 'Aoede', name: 'Mona', skin: '#d9a06b', hair: '#3b2214', style: 'long', shirt: '#e9b949' },
  youssef: { g: 'm', voice: 'Fenrir', name: 'Youssef', skin: '#a8683f', hair: '#140d09', style: 'curly', shirt: '#2f8f5b' },
  salma:   { g: 'f', voice: 'Leda', name: 'Salma', skin: '#c98f5f', hijab: '#2a8c8c', shirt: '#9ad1c8' },
  mark:    { g: 'm', voice: 'Orus', name: 'Mark', skin: '#f1c9a5', hair: '#a8763e', style: 'short', shirt: '#e07a3f' },
  sayed:   { g: 'm', voice: 'Charon', name: '3am Sayed', role: 'Taxi driver', skin: '#9c6440', hair: '#8d8d8d', style: 'cap', cap: '#3a3a3a', mustache: true, shirt: '#8a8f99' },
  mahmoud: { g: 'm', voice: 'Orus', name: 'el-7ag Mahmoud', role: 'Shopkeeper', skin: '#b07650', hair: '#e8e4dc', style: 'kufi', beard: '#ece8e0', mustache: true, galabeya: true, shirt: '#7a5a3c' },
  hoda:    { g: 'f', voice: 'Sulafat', name: 'Dr. Hoda', role: 'Pharmacist', skin: '#d29b70', hijab: '#4b5a8a', coat: true, shirt: '#ffffff' },
  samir:   { g: 'm', voice: 'Puck', name: 'Samir', role: 'Waiter', skin: '#a9714b', hair: '#1a120d', style: 'short', mustache: true, vest: '#9b2d2d', shirt: '#f4f1ea' },
  khaled:  { g: 'm', voice: 'Fenrir', name: 'Ustaz Khaled', role: 'Manager', skin: '#c08158', hair: '#2a2a2a', style: 'short', glasses: true, beard: '#2a2a2a', shirt: '#2c3e50', tie: '#c0392b' },
  omhassan:{ g: 'f', voice: 'Aoede', name: 'Om Hassan', role: 'Landlady', skin: '#b9825a', hijab: '#3a2b4a', shirt: '#5e4a72', glasses: true },
  youf:    { g: 'f', voice: 'Zephyr', name: 'You', skin: '#e8b896', hair: '#4a3426', style: 'long', shirt: '#7b5ea7' },
  you:     { g: 'm', voice: 'Iapetus', name: 'You', skin: '#e8b896', hair: '#4a3426', style: 'short', shirt: '#7b5ea7' },
};

export function avatar(id, cls = '') {
  const c = CAST[id] || CAST.you;
  const parts = [];
  // Body
  const shirt = c.shirt;
  parts.push(`<path d="M6 132 C8 102 30 92 60 92 C90 92 112 102 114 132 Z" fill="${shirt}"/>`);
  if (c.coat) parts.push('<path d="M60 94 L50 132 M60 94 L70 132" stroke="#c9d1d9" stroke-width="3"/><circle cx="40" cy="114" r="5" fill="none" stroke="#555" stroke-width="2"/>');
  if (c.vest) parts.push(`<path d="M24 104 C30 96 44 93 52 93 L56 132 L20 132 Z M96 104 C90 96 76 93 68 93 L64 132 L100 132 Z" fill="${c.vest}"/>`);
  if (c.galabeya) parts.push('<path d="M52 93 L60 110 L68 93" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="3"/>');
  if (c.tie) parts.push(`<path d="M55 94 L65 94 L62 100 L66 124 L60 130 L54 124 L58 100 Z" fill="${c.tie}"/><path d="M48 92 L60 100 L72 92" fill="none" stroke="#fff" stroke-width="3"/>`);
  if (c.hijab) {
    parts.push(`<path d="M22 64 C22 26 42 16 60 16 C78 16 98 26 98 64 C98 86 94 98 108 118 L12 118 C26 98 22 86 22 64 Z" fill="${c.hijab}"/>`);
  } else {
    parts.push(`<rect x="50" y="78" width="20" height="18" rx="7" fill="${c.skin}"/><rect x="50" y="84" width="20" height="6" fill="rgba(0,0,0,.08)"/>`);
    if (c.style === 'long') parts.push(`<path d="M30 56 C26 22 94 22 90 56 L95 104 C80 110 40 110 25 104 Z" fill="${c.hair}"/>`);
    parts.push(`<circle cx="35" cy="61" r="5.5" fill="${c.skin}"/><circle cx="85" cy="61" r="5.5" fill="${c.skin}"/>`);
  }
  // Face
  const rx = c.hijab ? 22 : 25;
  const ry = c.hijab ? 26 : 29;
  parts.push(`<ellipse cx="60" cy="59" rx="${rx}" ry="${ry}" fill="${c.skin}"/>`);
  if (c.hijab) parts.push(`<path d="M36 62 C36 38 46 30 60 30 C74 30 84 38 84 62" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="4"/>`);
  if (c.beard) parts.push(`<path d="M35 58 C35 86 48 94 60 94 C72 94 85 86 85 58 C83 74 74 80 60 80 C46 80 37 74 35 58 Z" fill="${c.beard}"/>`);
  // Hair on top
  const h = c.hair;
  if (!c.hijab) {
    if (c.style === 'short') parts.push(`<path d="M34 54 C31 28 48 22 60 22 C75 22 90 29 86 54 C83 41 74 36 60 37 C46 37 38 43 34 54 Z" fill="${h}"/>`);
    if (c.style === 'long') parts.push(`<path d="M34 56 C33 30 48 24 60 24 C73 24 88 31 86 56 C79 42 67 35 58 37 C49 41 42 47 34 56 Z" fill="${h}"/>`);
    if (c.style === 'curly') {
      let s = '';
      for (let x = 36; x <= 84; x += 8) s += `<circle cx="${x}" cy="${36 - Math.sin((x - 36) / 48 * Math.PI) * 8}" r="9" fill="${h}"/>`;
      parts.push(s);
    }
    if (c.style === 'cap') parts.push(`<path d="M34 50 C31 40 34 38 38 38 L38 58 Z M86 50 C89 40 86 38 82 38 L82 58 Z" fill="${h}"/><path d="M32 47 C32 22 88 22 88 47 Z" fill="${c.cap}"/><path d="M60 43 L102 46 C101 51 74 51 60 48 Z" fill="${c.cap}"/><path d="M32 47 L88 47" stroke="rgba(255,255,255,.25)" stroke-width="2"/>`);
    if (c.style === 'kufi') parts.push(`<path d="M35 48 C35 25 85 25 85 48 Z" fill="#f6f3ea"/><path d="M38 44 H82" stroke="#d8d2c4" stroke-width="2" stroke-dasharray="3 3"/>`);
  }
  // Eyes and brows
  const brow = c.hijab ? '#2a1d16' : (c.style === 'kufi' ? '#bdb7ad' : h);
  parts.push(`<g class="eyes"><ellipse cx="50" cy="59" rx="3" ry="3.6" fill="#2a1d16"/><ellipse cx="70" cy="59" rx="3" ry="3.6" fill="#2a1d16"/></g>`);
  parts.push(`<path d="M44 50 Q50 47 55 50 M65 50 Q70 47 76 50" stroke="${brow}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`);
  parts.push('<circle cx="44" cy="70" r="4.5" fill="#e8746a" opacity=".22"/><circle cx="76" cy="70" r="4.5" fill="#e8746a" opacity=".22"/>');
  // Mouth
  parts.push('<path class="mouth" d="M51 73 Q60 80 69 73" stroke="#7a3b2e" stroke-width="2.6" fill="none" stroke-linecap="round"/>');
  if (c.mustache) parts.push(`<path d="M48 69 Q54 64 60 67 Q66 64 72 69 Q66 72 60 70 Q54 72 48 69 Z" fill="${c.beard || (c.style === 'cap' ? '#5a5a5a' : h)}"/>`);
  if (c.glasses) parts.push('<g stroke="#2b2b2b" stroke-width="2" fill="rgba(255,255,255,.18)"><circle cx="50" cy="59" r="8"/><circle cx="70" cy="59" r="8"/><path d="M58 59 H62 M42 58 L36 56 M78 58 L84 56"/></g>');
  return `<svg class="avatar ${cls}" viewBox="0 0 120 132" aria-hidden="true">${parts.join('')}</svg>`;
}

// ---------- Scenes ----------
const lantern = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 -14 V0" stroke="#5a4632" stroke-width="1.5"/><path d="M-7 0 H7 L9 6 L5 20 H-5 L-9 6 Z" fill="${c}"/><path d="M-5 20 H5 L0 26 Z" fill="#5a4632"/><circle cx="0" cy="10" r="3" fill="#fff6c8" opacity=".8"/></g>`;

const SCENES = {
  cafe: `
    <rect width="400" height="200" fill="#e9c98f"/>
    <rect y="150" width="400" height="50" fill="#9b6b43"/>
    <path d="M0 150 H400" stroke="#7a5233" stroke-width="4"/>
    <g fill="#7fb7c9" stroke="#8a5a34" stroke-width="5"><path d="M40 140 V70 Q70 30 100 70 V140 Z"/><path d="M300 140 V70 Q330 30 360 70 V140 Z"/></g>
    <rect x="150" y="60" width="100" height="6" fill="#8a5a34"/><rect x="150" y="98" width="100" height="6" fill="#8a5a34"/>
    <g fill="#f6efe2"><rect x="160" y="44" width="10" height="16" rx="2"/><rect x="180" y="44" width="10" height="16" rx="2"/><rect x="200" y="40" width="12" height="20" rx="2" fill="#c0392b"/><rect x="225" y="44" width="10" height="16" rx="2"/><rect x="165" y="82" width="14" height="16" rx="3" fill="#d98c3a"/><rect x="190" y="82" width="14" height="16" rx="3" fill="#d98c3a"/><rect x="215" y="80" width="18" height="18" rx="4" fill="#5a7d3a"/></g>
    ${lantern(130, 14, '#e74c3c')}${lantern(270, 14, '#16a085')}
    <rect x="170" y="150" width="60" height="8" rx="3" fill="#5c3d24"/><rect x="196" y="156" width="8" height="40" fill="#5c3d24"/>
    <g fill="#c0392b" opacity=".85"><rect x="180" y="139" width="7" height="11" rx="1"/><rect x="212" y="139" width="7" height="11" rx="1"/></g>`,
  street: `
    <rect width="400" height="200" fill="#bfe3f2"/>
    <circle cx="340" cy="38" r="20" fill="#f9d56e"/>
    <g fill="#d7b98e"><rect x="0" y="60" width="70" height="110"/><rect x="80" y="40" width="60" height="130" fill="#c9a679"/><rect x="250" y="50" width="80" height="120" fill="#c9a679"/><rect x="335" y="75" width="65" height="95"/></g>
    <g fill="#6f8fa3" opacity=".8">${[0, 1, 2].map((r) => [0, 1].map((k) => `<rect x="${12 + k * 28}" y="${74 + r * 30}" width="14" height="18"/><rect x="${92 + k * 24}" y="${54 + r * 32}" width="12" height="18"/><rect x="${262 + k * 34}" y="${64 + r * 30}" width="16" height="18"/>`).join('')).join('')}</g>
    <g fill="#b8956a"><rect x="178" y="30" width="16" height="140"/><path d="M172 30 H200 L186 6 Z"/><rect x="172" y="70" width="28" height="6"/></g>
    <rect y="160" width="400" height="40" fill="#6b6b6b"/><path d="M0 180 H400" stroke="#f2f2f2" stroke-width="3" stroke-dasharray="20 16"/>
    <g transform="translate(240 150)"><rect width="90" height="22" rx="8" fill="#f4f4f4"/><rect x="18" y="-14" width="52" height="18" rx="6" fill="#f4f4f4"/><rect x="0" y="8" width="90" height="5" fill="#111"/><g fill="#111"><rect x="4" y="8" width="5" height="5" fill="#fff"/><rect x="14" y="8" width="5" height="5" fill="#fff"/><rect x="24" y="8" width="5" height="5" fill="#fff"/><rect x="34" y="8" width="5" height="5" fill="#fff"/><rect x="44" y="8" width="5" height="5" fill="#fff"/><rect x="54" y="8" width="5" height="5" fill="#fff"/><rect x="64" y="8" width="5" height="5" fill="#fff"/><rect x="74" y="8" width="5" height="5" fill="#fff"/></g><circle cx="20" cy="24" r="8" fill="#222"/><circle cx="70" cy="24" r="8" fill="#222"/><rect x="24" y="-10" width="18" height="12" rx="2" fill="#8ec5dc"/><rect x="46" y="-10" width="18" height="12" rx="2" fill="#8ec5dc"/></g>`,
  market: `
    <rect width="400" height="200" fill="#d9a35f"/>
    <g fill="#b97d3a"><path d="M0 0 H400 V40 H0 Z"/></g>
    <g fill="#8a5426">${[0, 1, 2, 3].map((i) => `<path d="M${i * 100 + 10} 170 V70 Q${i * 100 + 50} 30 ${i * 100 + 90} 70 V170 H${i * 100 + 80} V74 Q${i * 100 + 50} 44 ${i * 100 + 20} 74 V170 Z"/>`).join('')}</g>
    ${lantern(50, 70, '#e67e22')}${lantern(150, 64, '#c0392b')}${lantern(250, 70, '#27ae60')}${lantern(350, 64, '#2980b9')}
    <g><path d="M120 90 h22 v50 h-22 z" fill="#c0392b"/><path d="M146 90 h22 v50 h-22 z" fill="#f1c40f"/><path d="M232 90 h22 v50 h-22 z" fill="#16a085"/><path d="M258 90 h22 v50 h-22 z" fill="#8e44ad"/></g>
    <rect y="165" width="400" height="35" fill="#a8743f"/>
    <g fill="#e6c27a"><ellipse cx="60" cy="168" rx="30" ry="8"/><ellipse cx="340" cy="168" rx="30" ry="8"/></g>`,
  home: `
    <rect width="400" height="200" fill="#f3e3c8"/>
    <rect y="155" width="400" height="45" fill="#c49a6c"/>
    <rect x="150" y="30" width="100" height="80" rx="4" fill="#9fd3ea" stroke="#fff" stroke-width="6"/><path d="M200 30 V110 M150 70 H250" stroke="#fff" stroke-width="4"/>
    <path d="M140 26 Q200 40 260 26 V120 Q240 80 236 30 H164 Q160 80 140 120 Z" fill="#c0392b" opacity=".7"/>
    <rect x="40" y="50" width="56" height="42" fill="#fff" stroke="#8a5a34" stroke-width="4"/><path d="M48 84 L62 66 L72 76 L80 68 L90 84 Z" fill="#e9b949"/>
    <g transform="translate(300 100)"><rect x="0" y="30" width="80" height="30" rx="8" fill="#16697a"/><rect x="-6" y="18" width="16" height="44" rx="6" fill="#0f4c5c"/><rect x="70" y="18" width="16" height="44" rx="6" fill="#0f4c5c"/><rect x="6" y="10" width="68" height="26" rx="8" fill="#1e7f91"/></g>
    <g transform="translate(20 110)"><path d="M10 46 H34 L30 60 H14 Z" fill="#b56b3a"/><path d="M22 46 C10 30 8 14 22 4 C24 20 30 30 22 46 M22 46 C34 32 40 22 34 8 C24 22 22 32 22 46" fill="#3f8f4f"/></g>`,
  office: `
    <rect width="400" height="200" fill="#e6ebee"/>
    <rect x="30" y="20" width="160" height="100" fill="#a9d1e6" stroke="#7f8c8d" stroke-width="4"/>
    <g fill="#7f97a8"><rect x="40" y="70" width="20" height="50"/><rect x="64" y="55" width="16" height="65"/><rect x="84" y="80" width="22" height="40"/><rect x="110" y="45" width="18" height="75"/><rect x="132" y="66" width="24" height="54"/><rect x="160" y="58" width="20" height="62"/></g>
    <path d="M110 20 V120 M30 70 H190" stroke="#7f8c8d" stroke-width="3"/>
    <rect x="240" y="30" width="120" height="70" rx="4" fill="#fff" stroke="#bdc3c7" stroke-width="3"/><path d="M252 86 L278 62 L300 74 L340 44" stroke="#16697a" stroke-width="4" fill="none"/>
    <rect y="150" width="400" height="50" fill="#9aa5ab"/>
    <rect x="130" y="140" width="140" height="12" rx="3" fill="#6d4c33"/><rect x="180" y="118" width="44" height="24" rx="3" fill="#2c3e50"/><rect x="196" y="140" width="12" height="4" fill="#2c3e50"/>`,
  pharmacy: `
    <rect width="400" height="200" fill="#eef6f1"/>
    <g transform="translate(180 18)"><rect x="12" width="16" height="40" fill="#27ae60"/><rect y="12" width="40" height="16" fill="#27ae60"/></g>
    ${[0, 1, 2].map((r) => `<rect x="20" y="${30 + r * 40}" width="130" height="5" fill="#b0c4b8"/><rect x="250" y="${30 + r * 40}" width="130" height="5" fill="#b0c4b8"/>` + [0, 1, 2, 3, 4].map((k) => `<rect x="${28 + k * 24}" y="${12 + r * 40}" width="16" height="18" rx="2" fill="${['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#1abc9c'][(k + r) % 5]}"/><rect x="${258 + k * 24}" y="${14 + r * 40}" width="14" height="16" rx="2" fill="${['#ecf0f1', '#e67e22', '#2ecc71', '#e74c3c', '#3498db'][(k + r) % 5]}"/>`).join('')).join('')}
    <rect y="150" width="400" height="50" fill="#cfd8d3"/><rect x="100" y="132" width="200" height="22" rx="4" fill="#fff" stroke="#b0c4b8" stroke-width="3"/>`,
  nile: `
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6b26b"/><stop offset="1" stop-color="#fbe3b0"/></linearGradient></defs>
    <rect width="400" height="200" fill="url(#sky)"/>
    <circle cx="300" cy="96" r="26" fill="#fff1c1"/>
    <g fill="#9a7b5b" opacity=".8"><rect x="60" y="40" width="10" height="80"/><ellipse cx="65" cy="44" rx="12" ry="8"/><rect x="62" y="20" width="6" height="22"/><rect x="0" y="96" width="140" height="24"/><rect x="330" y="84" width="70" height="36"/></g>
    <rect y="118" width="400" height="50" fill="#3d8fb0"/><path d="M0 132 Q50 128 100 132 T200 132 T300 132 T400 132 M0 150 Q50 146 100 150 T200 150 T300 150 T400 150" stroke="#9fd0e3" stroke-width="2" fill="none"/>
    <g transform="translate(190 92)"><path d="M0 34 H60 L50 44 H10 Z" fill="#6b4226"/><path d="M28 34 V-20 L56 30 Z" fill="#fdf8ee"/><path d="M28 -20 V34" stroke="#4a2e1a" stroke-width="2"/></g>
    <rect y="166" width="400" height="34" fill="#7a9a4a"/>
    <g transform="translate(360 112)"><rect x="-3" y="0" width="6" height="56" fill="#7a5230"/><path d="M0 2 C-20 -6 -30 4 -34 12 M0 2 C20 -6 30 4 34 12 M0 2 C-10 -14 -20 -16 -26 -12 M0 2 C10 -14 20 -16 26 -12" stroke="#2f6b2f" stroke-width="6" fill="none" stroke-linecap="round"/></g>`,
  pyramids: `
    <rect width="400" height="200" fill="#9fd3f0"/><circle cx="70" cy="44" r="22" fill="#fbd55b"/>
    <path d="M120 160 L210 50 L300 160 Z" fill="#e2b96b"/><path d="M210 50 L300 160 H230 Z" fill="#c99a4c"/>
    <path d="M260 160 L320 90 L380 160 Z" fill="#e8c27c"/><path d="M320 90 L380 160 H340 Z" fill="#cfa257"/>
    <rect y="156" width="400" height="44" fill="#eacb8e"/>`,
  hotel: `
    <rect width="400" height="200" fill="#efe4d0"/>
    <g fill="#c9a96e">${[0, 1, 2, 3].map((i) => `<rect x="${30 + i * 100}" y="0" width="14" height="150"/>`).join('')}</g>
    <rect x="250" y="34" width="110" height="60" rx="4" fill="#7a5233"/>${[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((k) => `<circle cx="${266 + k * 20}" cy="${48 + r * 16}" r="3" fill="#e9b949"/>`).join('')).join('')}
    <path d="M120 10 V24" stroke="#8a6a3a" stroke-width="2"/><path d="M100 24 H140 L132 40 H108 Z" fill="#e9b949"/>
    <rect y="150" width="400" height="50" fill="#b8996a"/><rect x="40" y="120" width="320" height="34" rx="4" fill="#6b4226"/><rect x="40" y="118" width="320" height="6" fill="#8a5a34"/>
    <g transform="translate(80 102)"><rect width="20" height="16" rx="2" fill="#bdc3c7"/><path d="M4 -2 L10 -8 L16 -2" stroke="#e9b949" stroke-width="2" fill="none"/></g>`,
  uni: `
    <rect width="400" height="200" fill="#dfe8d4"/>
    <rect x="60" y="24" width="280" height="96" rx="4" fill="#2f4f3a" stroke="#8a5a34" stroke-width="6"/>
    <text x="200" y="66" text-anchor="middle" font-size="24" fill="#f3f3e8" font-family="Arial">مصري ✓</text>
    <text x="200" y="98" text-anchor="middle" font-size="16" fill="#cfd8c8" font-family="Arial">baktib · katabt · haktib</text>
    <rect y="150" width="400" height="50" fill="#b6a07a"/>
    <g transform="translate(30 104)"><rect width="34" height="46" fill="#8a5a34"/><rect x="4" y="4" width="6" height="18" fill="#c0392b"/><rect x="12" y="6" width="6" height="16" fill="#2980b9"/><rect x="20" y="4" width="6" height="18" fill="#27ae60"/><rect x="4" y="26" width="26" height="4" fill="#5c3d24"/></g>`,
};

export function sceneSVG(id) {
  return `<svg class="scene-bg" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENES[id] || SCENES.street}</svg>`;
}

// Who speaks in each lesson's dialogue, and where.
export const LESSON_STAGE = {
  greetings: { scene: 'street', A: 'ahmed', B: 'nour' },
  yesno: { scene: 'cafe', A: 'mark', B: 'youssef' },
  intro: { scene: 'uni', A: 'ahmed', B: 'mark' },
  family: { scene: 'home', A: 'mona', B: 'youssef' },
  feelings: { scene: 'home', A: 'salma', B: 'ahmed' },
  food: { scene: 'cafe', A: 'mark', B: 'samir' },
  shopping: { scene: 'market', A: 'mark', B: 'mahmoud' },
  directions: { scene: 'street', A: 'mark', B: 'youssef' },
  time: { scene: 'nile', A: 'nour', B: 'mona' },
  home: { scene: 'home', A: 'mona', B: 'ahmed' },
  health: { scene: 'pharmacy', A: 'mark', B: 'hoda' },
  weather: { scene: 'pyramids', A: 'youssef', B: 'salma' },
  work: { scene: 'office', A: 'nour', B: 'ahmed' },
  questions: { scene: 'uni', A: 'youssef', B: 'ahmed' },
  verbs: { scene: 'cafe', A: 'ahmed', B: 'youssef' },
  negation: { scene: 'home', A: 'mona', B: 'mark' },
  adjectives: { scene: 'uni', A: 'mark', B: 'nour' },
  expressions: { scene: 'street', A: 'mona', B: 'salma' },
  plans: { scene: 'nile', A: 'nour', B: 'youssef' },
  story: { scene: 'cafe', A: 'mona', B: 'youssef' },
  conditionals: { scene: 'nile', A: 'salma', B: 'ahmed' },
  pasthabits: { scene: 'home', A: 'nour', B: 'mahmoud' },
  objects: { scene: 'office', A: 'khaled', B: 'nour' },
  relationships: { scene: 'nile', A: 'mona', B: 'salma' },
  opinions: { scene: 'cafe', A: 'youssef', B: 'mark' },
  formal: { scene: 'office', A: 'khaled', B: 'mona' },
  news: { scene: 'cafe', A: 'sayed', B: 'ahmed' },
  slang: { scene: 'street', A: 'youssef', B: 'ahmed' },
  proverbs: { scene: 'home', A: 'omhassan', B: 'mark' },
};
