// 50 low-glare colour schemes, each with its own abstract background art (waves, blobs, aurora, shards...).
// Compact row: [id, name, art style, bg, accent, info, art colour 1, art colour 2, art colour 3]
// Panel, text, profit/loss colours are derived so every theme stays readable and easy on the eyes.
const RAW = [
  ['abyss', 'Abyss Waves', 'waves', '#050a24', '#5b8cff', '#6fd6ff', '#0b3bd6', '#1652ff', '#06207a'],
  ['nebula', 'Nebula Bloom', 'blobs', '#07102a', '#e070ff', '#59c9ff', '#ff4fd8', '#3aa8ff', '#7a3cff'],
  ['aurora', 'Teal Aurora', 'aurora', '#061a22', '#5fe0d0', '#8fb6ff', '#0f6b7a', '#7a1f4a', '#123a6a'],
  ['ultraviolet', 'Ultraviolet Dusk', 'glow', '#0d0f33', '#a58bff', '#7fd0ff', '#4b34d6', '#c48bff', '#1d2a7a'],
  ['amethyst', 'Amethyst Shards', 'shards', '#120724', '#c08bff', '#8fc8ff', '#3b0f6e', '#5a1a9a', '#2a0a52'],
  ['obsidian', 'Obsidian Slabs', 'shards', '#0b0b0c', '#c9c9c9', '#8fb4d0', '#2a2828', '#3d3a39', '#1a1919'],
  ['neonring', 'Neon Circuit', 'rings', '#0e0e14', '#8d7bff', '#4f8bff', '#6a4cff', '#2a5cff', '#3a3a52'],
  ['ember', 'Ember Contours', 'contour', '#0f0612', '#ff6fa8', '#9b8bff', '#e0306a', '#7a3cff', '#3a0f4a'],
  ['crimsonsilk', 'Crimson Silk', 'silk', '#0a0303', '#ff6b6b', '#e0a37a', '#b31212', '#5a0606', '#ff3a3a'],
  ['magma', 'Magma Drift', 'streaks', '#1a1414', '#ff7a5c', '#ffb36b', '#9a2a1a', '#c2412a', '#3a1d1a'],
  ['sunsetorbs', 'Sunset Orbs', 'orbs', '#1a0b2a', '#ff9f43', '#ff7ab0', '#ff8a1f', '#7a2a6a', '#3a1450'],
  ['lagoon', 'Lagoon Flow', 'waves', '#04201f', '#3fe0c0', '#6fb8ff', '#0b8a7a', '#14b39a', '#06504a'],
  ['cobalt', 'Cobalt Streams', 'streaks', '#061633', '#3fa8ff', '#7fe0ff', '#0a6cff', '#1f8fff', '#0a3a8a'],
  ['candyfloss', 'Candyfloss Dusk', 'mesh', '#1d1530', '#ff9ad5', '#9ad0ff', '#7a4cc4', '#c45aa0', '#3a6ad4'],
  ['peri', 'Periwinkle Haze', 'mesh', '#161a36', '#9fb0ff', '#c79bff', '#5a6ad4', '#9a6ad4', '#3a8ad4'],
  ['moss', 'Mossy Dunes', 'dunes', '#0c140c', '#9fd47a', '#8fc4b8', '#1f3a1a', '#2f5a24', '#46803a'],
  ['jadeblob', 'Jade Lagoon', 'blobs', '#04161a', '#4fe0a8', '#5ac8ff', '#18c48a', '#1a7aff', '#0aa0a0'],
  ['saffron', 'Saffron Night', 'aurora', '#1a1306', '#ffc24a', '#ff8f6b', '#7a5a0f', '#7a2a1a', '#3a2a0a'],
  ['copperwave', 'Copper Tide', 'waves', '#170c07', '#f09060', '#ffcf8a', '#8a3a14', '#c2601f', '#4a1f0a'],
  ['rosegold', 'Rose Gold Planet', 'planet', '#1a0d14', '#ffa3b8', '#ffd08a', '#c45a7a', '#ffb08a', '#5a2a3a'],
  ['iceplanet', 'Ice Planet', 'planet', '#080c1e', '#8ab4ff', '#c09bff', '#5a7aff', '#b08aff', '#1a2a6a'],
  ['toxic', 'Toxic Glow', 'contour', '#071208', '#8cff6b', '#4fe0d0', '#3ad41a', '#0f8a6a', '#0a3a14'],
  ['lime', 'Lime Shards', 'shards', '#0c1406', '#c4f05a', '#6fd0ff', '#2a4a0a', '#3f6a14', '#1a2a06'],
  ['steelorbs', 'Steel Bubbles', 'orbs', '#0e1520', '#7fb8ff', '#8fe0d0', '#2a5a9a', '#3a7aba', '#1a2a3a'],
  ['bordeaux', 'Bordeaux Velvet', 'silk', '#14060c', '#ff8fae', '#c4a0ff', '#7a0f3a', '#3a0620', '#c42a6a'],
  ['tangerine', 'Tangerine Blobs', 'blobs', '#140d08', '#ffa040', '#ff6f8a', '#ff8a1f', '#ff4f6a', '#c45a14'],
  ['cyanstream', 'Cyan Ribbons', 'silk', '#03141a', '#4fe8ff', '#8fa8ff', '#0a8aa0', '#03404a', '#1ad4ff'],
  ['grape', 'Grape Soda', 'waves', '#120a26', '#b07bff', '#ff8fd0', '#5a1fc4', '#8a3aff', '#2a0f6a'],
  ['sandstorm', 'Sandstorm Dunes', 'dunes', '#16110a', '#e0b06b', '#8fb8c4', '#3a2a14', '#5a4320', '#7a5c2a'],
  ['arctic', 'Arctic Aurora', 'aurora', '#06121e', '#6fe0ff', '#8fffc4', '#0f6a8a', '#1a8a5a', '#2a3a8a'],
  ['bubblegum', 'Bubblegum Space', 'blobs', '#0a0a20', '#ff7ae0', '#7affd8', '#ff5ac8', '#5affd0', '#a05aff'],
  ['slate', 'Slate Geometry', 'rings', '#12161c', '#9fb4d0', '#8fd0c4', '#3a4a5a', '#5a7a9a', '#2a323c'],
  ['ocean', 'Midnight Ocean', 'glow', '#03142a', '#4fb8ff', '#5fe8c8', '#0a4a9a', '#0f8aa0', '#06204a'],
  ['forest', 'Deep Forest', 'waves', '#06140c', '#6fd48f', '#c4d47a', '#0f4a24', '#1a6a3a', '#06301a'],
  ['coral', 'Coral Reef', 'orbs', '#0a1a22', '#ff8a7a', '#5ae0d0', '#ff6a5a', '#1ab0a0', '#0a3a4a'],
  ['mono', 'Monochrome Silk', 'silk', '#0d0d0f', '#d0d0d8', '#9fb4c8', '#3a3a42', '#1a1a1f', '#5a5a66'],
  ['indigoline', 'Indigo Topography', 'contour', '#0a0a24', '#8a9bff', '#ff8fd0', '#3a4aff', '#a03aff', '#1a1a5a'],
  ['honey', 'Honey Streaks', 'streaks', '#161006', '#ffc44f', '#ffe08a', '#7a5214', '#a07a1a', '#3a2a0a'],
  ['berry', 'Wild Berry', 'mesh', '#1a0a1e', '#ff6fb8', '#b88bff', '#7a1a5a', '#4a1a7a', '#a02a5a'],
  ['mint', 'Mint Shards', 'shards', '#06161a', '#6fffc8', '#8fc4ff', '#0a4a3a', '#0f6a50', '#06302a'],
  ['galaxy', 'Galaxy Swirl', 'aurora', '#08061a', '#c08bff', '#6fd0ff', '#4a1a8a', '#1a3a8a', '#8a1a6a'],
  ['rust', 'Rust Canyon', 'dunes', '#140806', '#ff8a5a', '#d4b07a', '#3a140a', '#5a200f', '#8a3414'],
  ['electric', 'Electric Blue', 'rings', '#050a1a', '#4f9bff', '#4fffe0', '#1a5aff', '#00c4ff', '#14205a'],
  ['wine', 'Plum Orbs', 'orbs', '#140a1a', '#e08bff', '#ffa3b8', '#8a3ab0', '#c44a8a', '#3a1a4a'],
  ['pacific', 'Pacific Mesh', 'mesh', '#071a26', '#5ad4ff', '#7affc4', '#0f5a8a', '#0f8a7a', '#1a3a7a'],
  ['solar', 'Solar Flare', 'glow', '#170a04', '#ffa040', '#ff6f5a', '#c44a0a', '#ff8a1a', '#5a1a06'],
  ['orchid', 'Orchid Planet', 'planet', '#140a1e', '#e07aff', '#7ac8ff', '#a03ad4', '#5a8aff', '#3a1a5a'],
  ['olive', 'Olive Silk', 'silk', '#0f1008', '#c8c46a', '#9fc4a8', '#4a4a14', '#20200a', '#7a7a24'],
  ['seafoam', 'Seafoam Streams', 'streaks', '#06181a', '#5ae0c4', '#a0c8ff', '#0f6a6a', '#1a8a80', '#063a3a'],
  ['dim', 'Low Light', 'glow', '#0a0a0a', '#a08a6e', '#7f95a3', '#2a2420', '#1a1a1a', '#3a3028']
];

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const x = hexToRgb(a), y = hexToRgb(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export const THEMES = RAW.map(([id, name, art, bg, accent, info, c1, c2, c3]) => ({
  id, name, art, bg, accent, info, c1, c2, c3,
  panel: mix(bg, '#ffffff', 0.065),
  text: mix('#eceef4', accent, 0.08),
  good: mix('#8fe0a8', info, 0.12),
  bad: mix('#ff8a95', accent, 0.1)
}));

// Small deterministic random so each theme's art is stable between visits
function rng(seed) {
  let s = 0;
  for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Abstract background art as an SVG (1600x1000, scaled to cover). Kept soft so text stays readable.
export function themeArtSVG(t) {
  const r = rng(t.id);
  const { bg, c1, c2, c3 } = t;
  const grad = (id, a, b, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const rad = (id, c, o = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const blob = (cx, cy, rr, fill) => {
    const n = 7, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const d = rr * (0.7 + r() * 0.5); pts.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]); }
    let d = '';
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (i === 0) d += `M${p1[0].toFixed(0)},${p1[1].toFixed(0)}`;
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(0)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(0)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(0)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(0)} ${p2[0].toFixed(0)},${p2[1].toFixed(0)}`;
    }
    return `<path d="${d}Z" fill="${fill}"/>`;
  };
  const sparkle = (x, y, s) => `<path d="M${x},${y - s}Q${x},${y} ${x + s},${y}Q${x},${y} ${x},${y + s}Q${x},${y} ${x - s},${y}Q${x},${y} ${x},${y - s}Z" fill="#fff" opacity=".7"/>`;
  let defs = '', body = '';
  switch (t.art) {
    case 'waves': {
      defs = grad('g1', c2, c3) + grad('g2', c1, bg, 0, 1);
      body = `<path d="M1600,0V420C1500,470 1380,330 1300,250C1220,170 1250,60 1150,0Z" fill="url(#g1)" opacity=".9"/><path d="M1600,0V300C1530,330 1440,240 1400,170C1360,100 1380,40 1320,0Z" fill="${c1}" opacity=".55"/>
        <path d="M0,1000V560C90,540 200,620 230,720C260,820 330,880 420,1000Z" fill="url(#g1)" opacity=".85"/><path d="M0,1000V700C70,690 140,760 160,840C180,920 230,960 280,1000Z" fill="${c1}" opacity=".5"/>`;
      break;
    }
    case 'blobs': {
      defs = grad('g1', c1, c2) + grad('g2', c2, c3, 0, 1) + grad('g3', c3, c1, 1, 0);
      body = blob(1500, 80, 200, 'url(#g1)') + blob(1300, 60, 90, 'url(#g2)') + blob(80, 900, 230, 'url(#g3)') + blob(260, 980, 110, 'url(#g1)') + blob(1450, 820, 70, 'url(#g2)') + blob(150, 120, 60, 'url(#g2)')
        + sparkle(1340, 210, 18) + sparkle(220, 760, 22) + sparkle(1180, 860, 12);
      break;
    }
    case 'aurora': {
      defs = rad('a1', c1, 0.9) + rad('a2', c2, 0.8) + rad('a3', c3, 0.7);
      body = `<ellipse cx="300" cy="80" rx="900" ry="520" fill="url(#a1)"/><ellipse cx="1100" cy="1000" rx="800" ry="420" fill="url(#a2)"/><ellipse cx="1500" cy="200" rx="600" ry="500" fill="url(#a3)"/>`;
      break;
    }
    case 'glow': {
      defs = grad('g1', bg, c1, 0, 1) + rad('a1', c2, 0.75) + rad('a2', c3, 0.6);
      body = `<rect width="1600" height="1000" fill="url(#g1)" opacity=".7"/><ellipse cx="800" cy="1050" rx="900" ry="420" fill="url(#a1)"/><ellipse cx="200" cy="100" rx="600" ry="400" fill="url(#a2)"/>`;
      break;
    }
    case 'shards': {
      defs = grad('g1', c2, c3) + grad('g2', c1, bg);
      for (let i = 0; i < 6; i++) {
        const x = 200 + i * 240 + r() * 80, y = -200 + r() * 300, w = 260 + r() * 160, h = 600 + r() * 300, rot = 12 + r() * 10;
        body += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="28" transform="rotate(${rot.toFixed(1)} ${x.toFixed(0)} ${y.toFixed(0)})" fill="url(#${i % 2 ? 'g1' : 'g2'})" opacity="${(0.35 + r() * 0.35).toFixed(2)}"/>`;
      }
      break;
    }
    case 'rings': {
      body = `<circle cx="340" cy="60" r="120" fill="${c3}" opacity=".5"/><circle cx="1250" cy="900" r="160" fill="${c3}" opacity=".45"/><circle cx="1420" cy="420" r="150" fill="none" stroke="${c1}" stroke-width="5" opacity=".7"/><circle cx="110" cy="290" r="26" fill="none" stroke="${c1}" stroke-width="5" opacity=".7"/><circle cx="1460" cy="900" r="26" fill="none" stroke="${c1}" stroke-width="5" opacity=".7"/>
        <path d="M120,700L460,360M600,140L760,0M1330,520L1580,270M0,960L130,830" stroke="${c2}" stroke-width="7" stroke-linecap="round" opacity=".7"/>${Array.from({ length: 12 }, (_, i) => `<rect x="${1000 + i * 40}" y="40" width="18" height="12" fill="${c2}" opacity=".8"/>`).join('')}<rect x="1560" y="0" width="40" height="160" fill="${c1}" opacity=".7"/>`;
      break;
    }
    case 'contour': {
      for (let k = 0; k < 18; k++) {
        let d = '';
        const base = 80 + k * 52, amp = 40 + r() * 60, ph = r() * 6;
        for (let x = 0; x <= 1600; x += 40) { const y = base + Math.sin(x / 170 + ph) * amp + Math.sin(x / 61 + k) * 14; d += `${x ? 'L' : 'M'}${x},${y.toFixed(0)}`; }
        body += `<path d="${d}" fill="none" stroke="${k % 3 ? c1 : c2}" stroke-width="2" opacity="${(0.25 + (k % 4) * 0.12).toFixed(2)}"/>`;
      }
      defs = rad('a1', c3, 0.8);
      body = `<ellipse cx="1100" cy="900" rx="900" ry="500" fill="url(#a1)"/>` + body;
      break;
    }
    case 'silk': {
      defs = grad('g1', c1, c2) + grad('g2', c3, c1, 0, 1);
      for (let k = 0; k < 26; k++) {
        const o = k * 9;
        body += `<path d="M-100,${300 + o}C300,${50 + o} 600,${700 - o} 900,${420 + o / 2}S1400,${80 + o} 1700,${260 + o}" fill="none" stroke="url(#g${k % 2 ? 1 : 2})" stroke-width="2" opacity="${(0.15 + k / 50).toFixed(2)}"/>`;
      }
      body = `<path d="M-100,360C300,110 600,760 900,480S1400,140 1700,320V-10H-100Z" fill="${c1}" opacity=".35"/>` + body;
      break;
    }
    case 'streaks': {
      defs = grad('g1', c1, c2, 1, 0) + grad('g2', c2, c3, 1, 0);
      for (let i = 0; i < 6; i++) {
        const y = 80 + i * 150, x = -200 + r() * 500, w = 900 + r() * 700;
        body += `<rect x="${x.toFixed(0)}" y="${y}" width="${w.toFixed(0)}" height="110" rx="55" transform="skewX(-28)" fill="url(#g${i % 2 ? 1 : 2})" opacity="${(0.35 + r() * 0.35).toFixed(2)}"/>`;
      }
      break;
    }
    case 'orbs': {
      defs = grad('g1', c1, c2) + grad('g2', c2, c3);
      body = `<path d="M0,1000V720C200,640 380,800 600,760S1000,600 1200,700S1500,820 1600,760V1000Z" fill="${c3}" opacity=".8"/><path d="M0,0V160C200,240 360,120 520,180S860,80 1000,0Z" fill="${c3}" opacity=".6"/>`;
      for (let i = 0; i < 7; i++) body += `<circle cx="${(100 + r() * 1400).toFixed(0)}" cy="${(120 + r() * 760).toFixed(0)}" r="${(12 + r() * 46).toFixed(0)}" fill="url(#g${i % 2 ? 1 : 2})" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`;
      break;
    }
    case 'planet': {
      defs = grad('g1', c1, c2, 1, 0) + rad('a1', c2, 0.6);
      body = `<circle cx="800" cy="2050" r="1300" fill="url(#g1)" opacity=".55"/><circle cx="800" cy="2050" r="1300" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3"/><circle cx="1500" cy="500" r="760" fill="${c3}" opacity=".4"/><ellipse cx="1400" cy="900" rx="500" ry="300" fill="url(#a1)"/>`;
      break;
    }
    case 'mesh': {
      defs = rad('a1', c1, 0.9) + rad('a2', c2, 0.85) + rad('a3', c3, 0.85);
      body = `<ellipse cx="200" cy="200" rx="800" ry="600" fill="url(#a1)"/><ellipse cx="1400" cy="300" rx="700" ry="600" fill="url(#a3)"/><ellipse cx="900" cy="1000" rx="900" ry="500" fill="url(#a2)"/>`
        + `<path d="M0,700C300,560 500,820 800,700S1300,520 1600,640V1000H0Z" fill="${c2}" opacity=".18"/>`;
      break;
    }
    case 'dunes': {
      [c1, c2, c3].forEach((c, i) => {
        const y = 520 + i * 150;
        body += `<path d="M0,${y}C260,${y - 120 + r() * 60} 520,${y + 60} 800,${y - 40}S1340,${y - 140} 1600,${y - 20}V1000H0Z" fill="${c}" opacity="${0.55 + i * 0.15}"/>`;
      });
      defs = rad('a1', c3, 0.5);
      body = `<ellipse cx="1250" cy="200" rx="500" ry="320" fill="url(#a1)"/>` + body;
      break;
    }
    default: body = '';
  }
  // Gentle looping motion per art style (uses individual translate/scale so existing rotate/skew transforms stay intact)
  const motion = { aurora: 'br', glow: 'br', mesh: 'br', planet: 'br', contour: 'sw', silk: 'sw', dunes: 'sw' }[t.art] || 'dr';
  const anim = `<style>
@keyframes dr{0%,100%{translate:0 0;scale:1}33%{translate:28px -22px;scale:1.03}66%{translate:-20px 18px;scale:.98}}
@keyframes br{0%,100%{scale:1;opacity:1}50%{scale:1.12;opacity:.7}}
@keyframes sw{0%,100%{translate:0 0}50%{translate:-46px 12px}}
.art>*{animation:${motion} 16s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
.art>*:nth-child(2n){animation-duration:21s;animation-direction:reverse}
.art>*:nth-child(3n){animation-duration:26s;animation-delay:-7s}
.art>*:nth-child(5n){animation-duration:31s;animation-delay:-13s}
@media (prefers-reduced-motion:reduce){.art>*{animation:none}}
</style>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${anim}<defs>${defs}</defs><rect width="1600" height="1000" fill="${bg}"/><g class="art">${body}</g></svg>`;
}
const ART_CACHE = new Map();
export function themeArtURL(t) {
  if (!ART_CACHE.has(t.id)) ART_CACHE.set(t.id, `url('data:image/svg+xml,${encodeURIComponent(themeArtSVG(t)).replace(/'/g, '%27')}')`);
  return ART_CACHE.get(t.id);
}

export function themeVars(t) {
  return {
    '--bg': t.bg,
    '--bg-art': themeArtURL(t),
    '--sidebar': mix(t.bg, t.panel, 0.4),
    '--panel': t.panel,
    '--panel-raised': mix(t.panel, t.text, 0.05),
    '--panel-alt': mix(t.bg, t.panel, 0.6),
    '--input': mix(t.bg, '#000000', 0.15),
    '--line': mix(t.panel, t.text, 0.14),
    '--line-soft': mix(t.panel, t.text, 0.08),
    '--text': t.text,
    '--muted': mix(t.text, t.bg, 0.3),
    '--dim': mix(t.text, t.bg, 0.48),
    '--gold': t.accent,
    '--accent-text': mix(t.accent, t.text, 0.35),
    '--accent-soft': mix(t.panel, t.accent, 0.16),
    '--accent-line': mix(t.panel, t.accent, 0.5),
    '--accent-hover': mix(t.panel, t.accent, 0.3),
    '--on-accent': luminance(t.accent) > 0.5 ? mix(t.bg, '#000000', 0.2) : '#ffffff',
    '--bg-glow': mix(t.bg, t.accent, 0.1),
    '--blue': t.info,
    '--info-soft': mix(t.panel, t.info, 0.14),
    '--info-line': mix(t.panel, t.info, 0.45),
    '--green': t.good,
    '--good-soft': mix(t.panel, t.good, 0.12),
    '--good-line': mix(t.panel, t.good, 0.4),
    '--red': t.bad,
    '--bad-soft': mix(t.panel, t.bad, 0.12),
    '--bad-line': mix(t.panel, t.bad, 0.4)
  };
}

// Pick an animated emblem element from the accent colour: red→fire, blue→water, green→nature, purple→arcane, yellow→lightning, grey→mist
export function themeElement(hex) {
  const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16);
  const r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.12) return 'mist';
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 35 || h >= 330) return 'fire';
  if (h < 65) return 'spark';
  if (h < 165) return 'nature';
  if (h < 255) return 'water';
  return 'arcane';
}
export function applyTheme(id) {
  const theme = THEMES.find((t) => t.id === id) || THEMES[0];
  const vars = themeVars(theme);
  Object.entries(vars).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
  const el = themeElement(theme.accent);
  document.documentElement.dataset.element = el;
  document.documentElement.style.setProperty('--el-dark', mix(theme.accent, '#000000', 0.45));
  document.documentElement.style.setProperty('--el-light', mix(theme.accent, '#ffffff', 0.45));
  localStorage.setItem('al_theme', theme.id);
  return theme.id;
}

export function currentThemeId() {
  return localStorage.getItem('al_theme') || THEMES[0].id;
}

// Picker sample: the theme's background art with a small mock-up of the app on top
export function themePreviewHTML(t) {
  const v = themeVars(t);
  const glass = (c) => `${c}d9`;
  return `<div class="theme-preview art" style="background:${t.bg} ${themeArtURL(t)} center/cover no-repeat">
    <div class="tp-mini" style="background:${glass(t.panel)};border-color:${v['--line']}"><span style="background:${t.text}"></span><div class="tp-row"><u style="color:${t.good}">+12,480</u><u style="color:${t.bad}">−3,210</u></div></div>
  </div>`;
}
