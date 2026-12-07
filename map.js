// The Learn map: a journey down the Nile, from Alexandria to Abu Simbel.
// Each unit is a landmark; its lessons are stops along the river.

const PLACES = {
  basics: { name: 'Alexandria', art: 'lighthouse' },
  social: { name: 'Cairo', art: 'tower' },
  daily: { name: 'Khan el-Khalili', art: 'mosque' },
  grammar: { name: 'Giza', art: 'pyramids' },
  culture: { name: 'On the Nile', art: 'felucca' },
  inter: { name: 'Luxor', art: 'temple' },
  adv: { name: 'Abu Simbel', art: 'abusimbel' },
};

// Small landmark drawings, 120 x 80.
const ART = {
  lighthouse: `
    <path d="M10 76 H110" stroke="#c9a56a" stroke-width="4"/>
    <path d="M40 76 L46 46 H74 L80 76 Z" fill="#e8d8b4" stroke="#a88a55" stroke-width="2"/>
    <path d="M48 46 L52 26 H68 L72 46 Z" fill="#f1e5c6" stroke="#a88a55" stroke-width="2"/>
    <path d="M54 26 L56 14 H64 L66 26 Z" fill="#e8d8b4" stroke="#a88a55" stroke-width="2"/>
    <circle cx="60" cy="10" r="5" fill="#f6c453"/><path d="M60 10 L18 2 M60 10 L102 2" stroke="#f6c453" stroke-width="2" opacity=".6"/>
    <g fill="#a88a55"><rect x="56" y="54" width="8" height="12" rx="4"/><rect x="57" y="32" width="6" height="8" rx="3"/></g>`,
  tower: `
    <path d="M10 76 H110" stroke="#c9a56a" stroke-width="4"/>
    <path d="M52 76 L56 22 H64 L68 76 Z" fill="#d98a5b"/>
    <path d="M54 70 L66 60 M54 60 L66 50 M55 50 L65 40 M55 40 L65 30 M66 70 L54 60 M66 60 L54 50 M65 50 L55 40 M65 40 L55 30" stroke="#a85a33" stroke-width="1.4"/>
    <path d="M48 22 Q60 6 72 22 Z" fill="#e9a77a"/><path d="M50 22 H70" stroke="#a85a33" stroke-width="3"/>
    <path d="M59 4 V10" stroke="#a85a33" stroke-width="2"/>
    <g fill="#b9c8cf"><rect x="16" y="54" width="18" height="22"/><rect x="86" y="48" width="20" height="28"/><rect x="34" y="62" width="12" height="14"/></g>`,
  mosque: `
    <path d="M10 76 H110" stroke="#c9a56a" stroke-width="4"/>
    <rect x="32" y="46" width="56" height="30" fill="#e5d2a8"/>
    <path d="M40 46 Q60 14 80 46 Z" fill="#d9b06a"/><path d="M60 22 V14" stroke="#a88a55" stroke-width="2"/><circle cx="60" cy="12" r="2.5" fill="#d9b06a"/>
    <rect x="92" y="18" width="10" height="58" fill="#e5d2a8"/><path d="M90 18 H104 L97 6 Z" fill="#d9b06a"/><rect x="90" y="34" width="14" height="4" fill="#c9a56a"/>
    <g fill="#8a6a3a"><path d="M52 76 V62 Q60 54 68 62 V76 Z"/><path d="M38 70 V60 Q42 55 46 60 V70 Z"/><path d="M74 70 V60 Q78 55 82 60 V70 Z"/></g>`,
  pyramids: `
    <circle cx="96" cy="16" r="9" fill="#f6c453"/>
    <path d="M6 76 L40 26 L74 76 Z" fill="#e2b866"/><path d="M40 26 L74 76 H52 Z" fill="#c99a45"/>
    <path d="M56 76 L82 38 L108 76 Z" fill="#e8c47a"/><path d="M82 38 L108 76 H92 Z" fill="#cda253"/>
    <path d="M92 76 L104 58 L116 76 Z" fill="#e2b866"/>
    <path d="M4 76 H116" stroke="#c9a56a" stroke-width="4"/>`,
  felucca: `
    <path d="M4 66 Q30 60 60 66 T116 66 V80 H4 Z" fill="#5fa8c9"/>
    <path d="M4 70 Q30 64 60 70 T116 70" stroke="#8ccbe3" stroke-width="2" fill="none"/>
    <path d="M32 60 H88 L80 68 H40 Z" fill="#8a5a34"/>
    <path d="M60 60 V8" stroke="#6b4425" stroke-width="2.5"/>
    <path d="M61 10 L92 56 H61 Z" fill="#fbf6ec" stroke="#d8cbb0" stroke-width="1.5"/>
    <path d="M38 20 L96 4" stroke="#6b4425" stroke-width="2"/>
    <g fill="#3f8c5a"><path d="M10 52 Q14 36 18 52 Z"/><path d="M102 50 Q106 34 110 50 Z"/></g>`,
  temple: `
    <path d="M6 76 H114" stroke="#c9a56a" stroke-width="4"/>
    <rect x="18" y="30" width="66" height="8" fill="#d9b06a"/>
    ${[22, 38, 54, 70].map((x) => `<rect x="${x}" y="38" width="10" height="38" fill="#e8d3a3"/><path d="M${x - 2} 38 H${x + 12}" stroke="#c99a45" stroke-width="3"/><path d="M${x + 2} 46 h6 M${x + 2} 56 h6 M${x + 2} 66 h6" stroke="#c9a56a" stroke-width="1.2"/>`).join('')}
    <path d="M94 76 V20 L98 12 L102 20 V76 Z" fill="#e2c07e"/><path d="M98 24 v6 M98 36 v6" stroke="#b08a45" stroke-width="1.4"/>`,
  abusimbel: `
    <path d="M4 76 H116" stroke="#c9a56a" stroke-width="4"/>
    <path d="M8 76 L14 20 H106 L112 76 Z" fill="#dcae6a"/>
    ${[24, 46, 68, 90].map((x) => `<g fill="#c38f4c"><circle cx="${x + 6}" cy="34" r="6"/><path d="M${x - 1} 30 L${x + 6} 24 L${x + 13} 30 L${x + 12} 44 H${x} Z" fill="#b57f3e"/><rect x="${x - 2}" y="44" width="16" height="22" rx="3"/><rect x="${x}" y="66" width="12" height="10"/></g>`).join('')}
    <path d="M56 76 V62 H64 V76 Z" fill="#6b4a25"/>`,
};

const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".85">
  <path d="M0 0 Q3 -22 1 -40" stroke="#8a6a3a" stroke-width="4" fill="none"/>
  <g fill="#4f9a62"><path d="M1 -40 Q-18 -44 -26 -30 Q-12 -38 1 -38 Z"/><path d="M1 -40 Q20 -46 28 -32 Q14 -38 1 -38 Z"/><path d="M1 -40 Q-10 -56 -22 -54 Q-8 -50 0 -40 Z"/><path d="M1 -40 Q12 -58 24 -54 Q10 -50 2 -40 Z"/></g></g>`;

// Deterministic "random" so the scenery doesn't jump around between visits.
const rand = (n) => { const x = Math.sin(n * 999) * 10000; return x - Math.floor(x); };

/**
 * Builds the map.
 * opts: { units, lessons, width, knownCount(l), isDone(l), currentId, esc }
 */
export function mapHTML({ units, lessons, width, knownCount, isDone, currentId, esc }) {
  const W = Math.max(300, Math.min(width, 560));
  const STEP = 108;          // space between lesson stops
  const STATION = 235;       // space for a landmark
  const riverX = (y) => W / 2 + W * 0.26 * Math.sin(y / 230);

  let y = 40;
  const stops = [];
  const stations = [];
  let n = 0;
  for (const u of units) {
    const ls = lessons.filter((l) => l.unit === u.id);
    stations.push({ u, y, ls });
    y += STATION;
    for (const l of ls) {
      const side = n % 2 ? 1 : -1;
      const x = Math.min(W - 64, Math.max(64, riverX(y) + side * W * 0.2));
      stops.push({ l, x, y, n });
      y += STEP;
      n++;
    }
  }
  const H = y + 120;

  // River: a smooth band down the whole map.
  let river = `M ${riverX(0)} 0`;
  for (let yy = 20; yy <= H; yy += 20) river += ` L ${riverX(yy).toFixed(1)} ${yy}`;
  // Trail: a dotted curve through the stops in order.
  let trail = '';
  stops.forEach((s, i) => {
    if (!i) { trail = `M ${s.x} ${s.y}`; return; }
    const p = stops[i - 1];
    const my = (p.y + s.y) / 2;
    trail += ` C ${p.x} ${my}, ${s.x} ${my}, ${s.x} ${s.y}`;
  });
  // Palms along the banks, away from the stops.
  let palms = '';
  for (let k = 0; k < H / 70; k++) {
    const yy = 60 + k * 70 + rand(k) * 30;
    const left = rand(k + 50) < 0.5;
    const x = left ? 8 + rand(k + 7) * W * 0.16 : W - 8 - rand(k + 9) * W * 0.16;
    if (stops.some((s) => Math.abs(s.y - yy) < 50 && Math.abs(s.x - x) < 60)) continue;
    palms += palm(x, yy, 0.55 + rand(k + 3) * 0.35);
  }

  const svg = `<svg class="map-bg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs><linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3e6c8"/><stop offset="1" stop-color="#ead39f"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#sand)"/>
    ${Array.from({ length: Math.ceil(H / 160) }, (_, k) => `<path d="M ${-40 + rand(k) * 60} ${120 + k * 160} q ${W * 0.3} -26 ${W * 0.6} 0 t ${W * 0.6} 0" fill="none" stroke="#e2c78f" stroke-width="2" opacity=".7"/>`).join('')}
    <path d="${river}" fill="none" stroke="#9fd0e2" stroke-width="${W * 0.2}" stroke-linecap="round" opacity=".45"/>
    <path d="${river}" fill="none" stroke="#5fa8c9" stroke-width="${W * 0.1}" stroke-linecap="round" opacity=".55"/>
    <path d="${river}" fill="none" stroke="#e9f6fb" stroke-width="2" stroke-dasharray="10 18" opacity=".8"/>
    ${palms}
    <path d="${trail}" fill="none" stroke="#a6793f" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>
  </svg>`;

  const stationHTML = stations.map(({ u, y: sy, ls }) => {
    const place = PLACES[u.id] || { name: u.title, art: 'pyramids' };
    const words = ls.reduce((s, l) => s + l.words.length, 0);
    const known = ls.reduce((s, l) => s + knownCount(l), 0);
    return `<div class="map-station" style="top:${sy}px">
      <svg class="map-art" viewBox="0 0 120 80" aria-hidden="true">${ART[place.art]}</svg>
      <div class="map-plaque">
        <small>${esc(place.name)} · ${u.level}</small>
        <b>${u.icon} ${esc(u.title)}</b>
        <span class="meter"><span style="width:${words ? (known / words) * 100 : 0}%"></span></span>
      </div>
    </div>`;
  }).join('');

  const stopHTML = stops.map(({ l, x, y: sy }) => {
    const done = isDone(l);
    const cur = l.id === currentId;
    const k = knownCount(l);
    return `<a class="map-stop ${done ? 'done' : ''} ${cur ? 'current' : ''}" href="#/lesson/${l.id}" style="left:${x}px;top:${sy}px" aria-label="${esc(l.title)}${done ? ', done' : ''}">
      ${cur ? `<span class="map-bubble">▶ ${k ? 'Continue' : 'Start'}</span>` : ''}
      <span class="map-coin">${l.icon}${done ? '<i>✓</i>' : ''}</span>
      <span class="map-label">${esc(l.title)}</span>
    </a>`;
  }).join('');

  return `<div class="map" style="width:${W}px;height:${H}px">${svg}${stationHTML}${stopHTML}
    <div class="map-end" style="top:${H - 90}px">🏁 Mabrook! You've travelled the whole Nile.</div></div>`;
}
