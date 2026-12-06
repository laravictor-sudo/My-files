// Visual polish layer: heat-mapped profit cells, 7-day sparklines, change flashes,
// count-up KPI numbers and shimmer loading states. Runs after every render via a MutationObserver.
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NUM_RE = /[-−]?\d[\d,]*(?:\.\d+)?/;
const parseNum = (s) => { const m = String(s).replace(/\+/g, '').match(NUM_RE); return m ? Number(m[0].replace('−', '-').replace(/,/g, '')) : null; };

const prevCells = new Map();
const prevKpis = new Map();

function heatTables(root) {
  root.querySelectorAll('table.data-table').forEach((table) => {
    const cols = new Map();
    table.querySelectorAll('tbody tr').forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (!td.classList.contains('pos') && !td.classList.contains('neg')) return;
        const v = parseNum(td.textContent);
        if (v == null || !isFinite(v)) return;
        if (!cols.has(i)) cols.set(i, []);
        cols.get(i).push([td, v]);
      });
    });
    cols.forEach((cells) => {
      if (cells.length < 2) return;
      const max = Math.max(...cells.map(([, v]) => Math.abs(v))) || 1;
      cells.forEach(([td, v]) => {
        td.classList.add('heat', v >= 0 ? 'heat-pos' : 'heat-neg');
        td.style.setProperty('--heat', (0.15 + 0.85 * Math.min(1, Math.abs(v) / max)).toFixed(2));
      });
    });
  });
}

function sparkSVG(pts) {
  const w = 64, h = 20, min = Math.min(...pts), max = Math.max(...pts), span = max - min || 1;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, h - 2 - ((p - min) / span) * (h - 4)]);
  const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  const up = pts[pts.length - 1] >= pts[0];
  const pct = pts[0] ? ((pts[pts.length - 1] / pts[0] - 1) * 100).toFixed(1) : '0';
  return `<span class="spark-wrap ${up ? 'up' : 'down'}" title="7-day avg price ${up ? '+' : ''}${pct}%"><svg class="spark ${up ? 'up' : 'down'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path class="spark-area" d="${line}L${w},${h}L0,${h}Z"/><path class="spark-line" d="${line}"/><circle cx="${xy[xy.length - 1][0].toFixed(1)}" cy="${xy[xy.length - 1][1].toFixed(1)}" r="1.8"/></svg><em class="spark-pct">${up ? '▲ +' : '▼ '}${pct}%</em></span>`;
}

function sparklines(root, getSpark) {
  root.querySelectorAll('tr[data-craft-item], tr[data-open-item], tr[data-sat-pick]').forEach((tr) => {
    const cell = tr.querySelector('.profit-item');
    if (!cell || cell.querySelector('.spark')) return;
    const id = tr.dataset.craftItem || tr.dataset.openItem || tr.dataset.satPick;
    const pts = getSpark(id);
    if (pts && pts.length >= 2) cell.insertAdjacentHTML('beforeend', sparkSVG(pts));
  });
}

function flashChanges(root) {
  const seen = new Set();
  root.querySelectorAll('tr[data-craft-item], tr[data-open-item], tr[data-sat-pick]').forEach((tr) => {
    const id = tr.dataset.craftItem || tr.dataset.openItem || tr.dataset.satPick;
    [...tr.children].forEach((td, i) => {
      if (td.querySelector('.profit-item, input')) return;
      const key = `${id}|${i}`;
      const text = td.textContent.trim();
      if (parseNum(text) == null) return;
      seen.add(key);
      const old = prevCells.get(key);
      if (old != null && old !== text && !reduced()) {
        const up = (parseNum(text) || 0) >= (parseNum(old) || 0);
        td.classList.remove('flash-up', 'flash-down'); void td.offsetWidth;
        td.classList.add(up ? 'flash-up' : 'flash-down');
      }
      prevCells.set(key, text);
    });
  });
  if (prevCells.size > 6000) [...prevCells.keys()].slice(0, 2000).forEach((k) => prevCells.delete(k));
}

function countUp(root) {
  root.querySelectorAll('.lab-kpis > div, .calc-trio > div, .calc-hero').forEach((box) => {
    const label = box.querySelector('small')?.textContent.trim();
    const el = box.querySelector('b, strong');
    if (!label || !el || el.dataset.counting) return;
    const text = el.firstChild?.nodeType === 3 ? el.firstChild.textContent : null;
    if (text == null) return;
    const m = text.match(NUM_RE);
    if (!m) return;
    const target = Number(m[0].replace('−', '-').replace(/,/g, ''));
    const from = prevKpis.get(label);
    prevKpis.set(label, target);
    if (from == null || from === target || reduced() || !isFinite(target)) return;
    const decimals = (m[0].split('.')[1] || '').length;
    const node = el.firstChild, pre = text.slice(0, m.index), post = text.slice(m.index + m[0].length);
    const start = performance.now(), dur = 650;
    el.dataset.counting = '1';
    const step = (now) => {
      if (!node.isConnected) return;
      const t = Math.min(1, (now - start) / dur), e = 1 - (1 - t) ** 3;
      const v = from + (target - from) * e;
      node.textContent = pre + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + post;
      if (t < 1) requestAnimationFrame(step); else { node.textContent = text; delete el.dataset.counting; }
    };
    requestAnimationFrame(step);
  });
}

function shimmer(root) {
  root.querySelectorAll('.subtle, .calc-empty, small, b, span').forEach((el) => {
    if (el.childElementCount) return;
    el.classList.toggle('shimmer-text', /^(loading|scanning|fetching|refreshing)/i.test(el.textContent.trim()));
  });
  root.querySelectorAll('.calc-empty').forEach((el) => {
    el.classList.toggle('skeleton', /^(loading|scanning|fetching)/i.test(el.textContent.trim()));
  });
}

export function initUiFx(root, getSpark) {
  if (!root) return;
  let queued = false;
  const run = () => {
    queued = false;
    observer.disconnect();
    try {
      heatTables(root);
      sparklines(root, getSpark);
      flashChanges(root);
      countUp(root);
      shimmer(root);
    } catch (e) { console.warn('ui-fx', e); }
    observer.observe(root, { childList: true, subtree: true });
  };
  const observer = new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } });
  observer.observe(root, { childList: true, subtree: true });
  run();
}
