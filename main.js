import { THEMES, applyTheme, currentThemeId, themePreviewHTML } from './themes.js';
import { initUiFx } from './ui-fx.js';
applyTheme(currentThemeId());
const CITIES = ['Caerleon', 'Bridgewatch', 'Fort Sterling', 'Lymhurst', 'Martlock', 'Thetford', 'Brecilien', 'Black Market'];
const CITY_COLORS = ['#f2a928', '#f15d61', '#9de7ff', '#48bd89', '#4da1ff', '#ce78ed', '#5ce0ce', '#a25b32'];
const ROYAL_CITIES = CITIES.slice(0, 6);
const HOSTS = { west: 'Americas', europe: 'Europe', east: 'Asia' };
const QUALITIES = { 1: 'Normal', 2: 'Good', 3: 'Outstanding', 4: 'Excellent', 5: 'Masterpiece' };
const CALCULATORS = {
  craft: { title: 'Crafting Calculator', label: 'GENERAL CRAFTING', noun: 'item', plural: 'Crafting', cats: ['weapon', 'armor', 'offhand', 'accessory'] },
  refining: { title: 'Refining Calculator', label: 'REFINING WORKBENCH', noun: 'resource', plural: 'Refining', cats: ['refining'] },
  food: { title: 'Food Calculator', label: 'FOOD PRODUCTION', noun: 'food', plural: 'Food', cats: ['food'] },
  potion: { title: 'Potion Calculator', label: 'POTION PRODUCTION', noun: 'potion', plural: 'Potion', cats: ['potion'] }
};
const PROFIT_CATEGORIES = { food: 'Food', potion: 'Potions', weapon: 'Weapons', armor: 'Armor', offhand: 'Off-hands', accessory: 'Accessories', refining: 'Refining' };
const CATALOG = [
  ['T4_BAG', "Journeyman's Bag", 'Accessories'], ['T5_BAG', "Expert's Bag", 'Accessories'],
  ['T4_CAPE', "Journeyman's Cape", 'Accessories'], ['T5_CAPE', "Expert's Cape", 'Accessories'],
  ['T4_MAIN_SWORD', "Broadsword", 'Weapons'], ['T5_MAIN_SWORD', "Claymore", 'Weapons'],
  ['T4_2H_BOW', 'Warbow', 'Weapons'], ['T5_2H_BOW', 'Longbow', 'Weapons'],
  ['T4_MAIN_SPEAR', 'Spear', 'Weapons'], ['T4_MAIN_FIRE', 'Fire Staff', 'Weapons'],
  ['T4_ARMOR_LEATHER_SET1', 'Mercenary Jacket', 'Armor'], ['T4_HEAD_CLOTH_SET1', 'Scholar Cowl', 'Armor'],
  ['T4_SHOES_LEATHER_SET1', 'Mercenary Shoes', 'Armor'], ['T5_ARMOR_PLATE_SET1', 'Knight Armor', 'Armor'],
  ['T4_CLOTH', 'Cotton Cloth', 'Resources'], ['T5_CLOTH', 'Linen Cloth', 'Resources'],
  ['T4_LEATHER', 'Thick Leather', 'Resources'], ['T5_LEATHER', 'Worked Leather', 'Resources'],
  ['T4_PLANKS', 'Chestnut Planks', 'Resources'], ['T5_PLANKS', 'Pine Planks', 'Resources'],
  ['T4_METALBAR', 'Steel Bar', 'Resources'], ['T5_METALBAR', 'Titanium Steel Bar', 'Resources'],
  ['T4_STONEBLOCK', 'Limestone Block', 'Resources'], ['T4_FIBER', 'Cotton', 'Resources'],
  ['T4_ORE', 'Iron Ore', 'Resources'], ['T4_HIDE', 'Thin Hide', 'Resources'],
  ['T3_PLANKS', 'Birch Planks', 'Resources'], ['T4_WOOD', 'Chestnut Logs', 'Resources'],
  ['T5_CABBAGE', 'Cabbage', 'Ingredients'], ['T3_WHEAT', 'Sheaf of Wheat', 'Ingredients'],
  ['T4_BURDOCK', 'Crenellated Burdock', 'Ingredients'], ['T6_FOXGLOVE', 'Elusive Foxglove', 'Ingredients'],
  ['T5_MEAL_SOUP', 'Cabbage Soup', 'Food'], ['T5_MEAL_OMELETTE', 'Goose Omelette', 'Food'],
  ['T7_MEAL_ROAST', 'Roast Pork', 'Food'], ['T4_POTION_HEAL', 'Healing Potion', 'Potions']
].map(([id, name, category]) => ({ id, name, category }));

// Full in-game item database (all tiers, artifacts, food, potions, etc.) loaded from ao-bin-dumps.
let ITEM_DB = [];
let ITEM_MAP = new Map();
let itemDbStatus = 'loading';
function itemCategory(id) {
  const u = id.toUpperCase();
  if (u.includes('ARTEFACT')) return 'Artifact';
  if (u.includes('_MEAL_') || u.includes('_FISHSAUCE') || u.includes('FOOD')) return 'Food';
  if (/_(CARROT|BEAN|WHEAT|TURNIP|CABBAGE|POTATO|CORN|PUMPKIN|AGARIC|COMFREY|BURDOCK|TEASEL|FOXGLOVE|MULLEIN|YARROW|MILK|EGG|BUTTER|FLOUR|ALCOHOL|FISHSAUCE)/.test(u) || u.includes('ALCHEMY_EXTRACT')) return 'Ingredient';
  if (u.includes('POTION') || u.includes('ALCHEMY')) return 'Potion';
  if (/_(MAIN|2H|OFF)_/.test(u)) return 'Weapon';
  if (/_(ARMOR|HEAD|SHOES)_/.test(u)) return 'Armor';
  if (/_(BAG|CAPE)/.test(u)) return 'Accessory';
  if (u.includes('MOUNT')) return 'Mount';
  if (/_(WOOD|ORE|HIDE|FIBER|ROCK|PLANKS|METALBAR|LEATHER|CLOTH|STONEBLOCK)(_|$)/.test(u)) return 'Resource';
  if (u.includes('JOURNAL')) return 'Journal';
  if (u.includes('FARM') || u.includes('FISH')) return 'Farming & Fish';
  return 'Item';
}
function normalizeSearch(text) {
  return String(text).toLowerCase().replace(/[_'’]/g, ' ').replace(/\s+/g, ' ').trim();
}
function tierOf(id) {
  const tier = id.match(/^T(\d+)/)?.[1];
  const ench = id.match(/@(\d)/)?.[1] || id.match(/_LEVEL(\d)/)?.[1];
  return tier ? `T${tier}${ench ? '.' + ench : ''}` : '';
}
function buildEntry(id, name) {
  const entry = { id, name, category: itemCategory(id), tier: tierOf(id) };
  entry.search = normalizeSearch(name);
  return entry;
}
async function loadItemDatabase() {
  try {
    const response = await fetch('https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/formatted/items.txt');
    if (!response.ok) throw new Error(String(response.status));
    const text = await response.text();
    const list = [];
    const map = new Map();
    for (const line of text.split('\n')) {
      const m = line.match(/^\s*\d+:\s*(\S+)\s*:\s*(.+?)\s*$/);
      if (!m || map.has(m[1])) continue;
      const entry = buildEntry(m[1], m[2]);
      map.set(m[1], entry);
      if (!m[1].includes('@')) list.push(entry);
    }
    if (!list.length) throw new Error('empty');
    ITEM_DB = list;
    ITEM_MAP = map;
    ITEM_FAMILIES = null;
    itemDbStatus = 'ready';
  } catch {
    itemDbStatus = 'failed';
  }
}
function allItems() {
  const items = new Map(ITEM_DB.map((item) => [item.id, item]));
  CATALOG.forEach((item) => { if (!items.has(item.id)) items.set(item.id, buildEntry(item.id, item.name)); });
  return [...items.values()];
}
let ITEM_FAMILIES = null;
function itemFamilyKey(id) {
  return String(id || '').split('@')[0].replace(/_LEVEL\d+$/, '').replace(/^T\d+_/, '');
}
function cleanGeneralItemName(name) {
  return String(name || '').replace(/^(?:Novice|Journeyman|Adept|Expert|Master|Grandmaster|Elder)(?:'s)?\s+/i, '').trim();
}
function getItemFamilies() {
  if (ITEM_FAMILIES) return ITEM_FAMILIES;
  const groups = new Map();
  for (const item of allItems()) {
    const key = itemFamilyKey(item.id);
    if (!key) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  ITEM_FAMILIES = [...groups.entries()].map(([key, entries]) => {
    entries.sort((a, b) => Number(tierOf(a.id).match(/\d+/)?.[0] || 99) - Number(tierOf(b.id).match(/\d+/)?.[0] || 99) || a.id.localeCompare(b.id));
    const aliases = [...new Set(entries.flatMap((entry) => {
      const catalogName = CATALOG.find((item) => item.id === entry.id)?.name;
      return [cleanGeneralItemName(catalogName || entry.name), cleanGeneralItemName(entry.name)];
    }).filter(Boolean))];
    const family = { key, entries, name: aliases[0] || key.replaceAll('_', ' '), aliases };
    family.search = normalizeSearch(`${family.name} ${aliases.join(' ')} ${key.replaceAll('_', ' ')}`);
    return family;
  });
  return ITEM_FAMILIES;
}
function findItemFamily(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const rawId = raw.toUpperCase().match(/^T\d+_[A-Z0-9_]+(?:@\d)?$/)?.[0];
  const families = getItemFamilies();
  if (rawId) return families.find((family) => family.key === itemFamilyKey(rawId)) || null;
  const needle = normalizeSearch(raw);
  if (needle.length < 3) return null;
  let best = null;
  let score = Infinity;
  for (const family of families) {
    let familyScore = Infinity;
    if (family.aliases.some((alias) => normalizeSearch(alias) === needle)) familyScore = 0;
    else if (family.aliases.some((alias) => normalizeSearch(alias).startsWith(needle))) familyScore = 1;
    else if (family.aliases.some((alias) => needle.split(' ').every((word) => normalizeSearch(alias).includes(word)))) familyScore = 2;
    else if (family.search.includes(needle)) familyScore = 3;
    if (familyScore < score || (familyScore === score && family.name.localeCompare(best?.name || '') < 0)) {
      best = family;
      score = familyScore;
    }
  }
  return score < Infinity ? best : null;
}
function tierSelectOptions(family, selectedId = '') {
  if (!family) return '<option value="">Tier</option>';
  const tiers = new Map();
  family.entries.forEach((entry) => {
    const tier = tierOf(entry.id) || 'Base';
    if (!tiers.has(tier)) tiers.set(tier, entry);
  });
  const selectedTier = tierOf(selectedId);
  return [...tiers.entries()].map(([tier, entry]) => `<option value="${escapeHtml(entry.id)}" ${entry.id === selectedId || (selectedTier && selectedTier === tier) ? 'selected' : ''}>${escapeHtml(tier)}</option>`).join('');
}
function calculatorItemControl(id, nameClass, tierClass, label) {
  const family = findItemFamily(id);
  const entry = itemInfo(id);
  const name = cleanGeneralItemName(entry.name) || family?.name || '';
  const options = tierSelectOptions(family, id);
  const isOutput = nameClass === 'c-out-name';
  return `<div class="calculator-item-field ${isOutput ? '' : 'resource-name-field field-grow'}"><label for="${nameClass}">${label}</label><div class="item-tier-control"><div class="calculator-name-wrap"><input id="${nameClass}" class="control-input calculator-item-name" type="text" autocomplete="off" value="${escapeHtml(name)}" placeholder="Search in-game item name" data-initial-id="${escapeHtml(id)}"><div class="calculator-item-suggestions hidden"></div></div><select id="${tierClass}" class="control-input calculator-item-tier" aria-label="${escapeHtml(label)} tier">${options}</select></div></div>`;
}
function updateCalculatorTier(input, select, preferredId = '') {
  const family = findItemFamily(input.value);
  const currentId = preferredId || select.value || input.dataset.initialId || '';
  const currentTier = tierOf(currentId);
  select.innerHTML = tierSelectOptions(family, currentId);
  if (!family) return;
  const matching = family.entries.find((entry) => entry.id === currentId) || family.entries.find((entry) => currentTier && tierOf(entry.id) === currentTier) || family.entries[0];
  if (matching) select.value = matching.id;
}
function calculatorItemMatches(term, selectedTier = '') {
  const needle = normalizeSearch(term);
  if (needle.length < 2) return [];
  const words = needle.split(' ');
  return allItems().map((item) => {
    if (selectedTier && tierOf(item.id) !== selectedTier) return null;
    const name = normalizeSearch(item.name);
    let score = Infinity;
    if (name === needle) score = 0;
    else if (name.startsWith(needle)) score = 1;
    else if (words.every((word) => name.includes(word))) score = 2;
    else if (name.includes(needle)) score = 3;
    return Number.isFinite(score) ? { item, score } : null;
  }).filter(Boolean).sort((a, b) => a.score - b.score || a.item.name.localeCompare(b.item.name) || a.item.id.localeCompare(b.item.id)).slice(0, 10).map((match) => match.item);
}
function renderCalculatorSuggestions(input, select, suggestions) {
  const term = input.value.trim();
  if (term.length < 2) {
    suggestions.classList.add('hidden');
    suggestions.innerHTML = '';
    return;
  }
  const matches = calculatorItemMatches(term, tierOf(select.value));
  suggestions.innerHTML = matches.length
    ? matches.map((item) => `<button type="button" class="calculator-item-option" data-calculator-item="${escapeHtml(item.id)}"><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(tierOf(item.id) || 'Base')} · ${escapeHtml(item.category)}</small></span><span class="card-arrow">↵</span></button>`).join('')
    : `<div class="calculator-item-empty">No in-game items match “${escapeHtml(term)}”${tierOf(select.value) ? ` at ${escapeHtml(tierOf(select.value))}` : ''}.</div>`;
  suggestions.classList.remove('hidden');
}
function refreshCalculatorItemControls() {
  document.querySelectorAll('.calculator-item-name').forEach((input) => {
    const control = input.closest('.item-tier-control');
    const select = control?.querySelector('.calculator-item-tier');
    if (select) updateCalculatorTier(input, select);
    const suggestions = control?.querySelector('.calculator-item-suggestions');
    if (suggestions && document.activeElement === input) renderCalculatorSuggestions(input, select, suggestions);
  });
}
function selectedCalculatorItem(input, select) {
  if (input.dataset.selectedItemId === select.value) return select.value;
  const family = findItemFamily(input.value);
  const exactName = normalizeSearch(input.value);
  if (!family || !family.aliases.some((alias) => normalizeSearch(alias) === exactName)) return '';
  return family.entries.some((entry) => entry.id === select.value) ? select.value : family.entries[0]?.id || '';
}

// ---- Tier-in-name item picker (used by watchlist and ledger): suggestions read "T4 Bag", "T6.1 Pine Planks" ----
function itemLabel(id) {
  const name = cleanGeneralItemName(itemInfo(id).name) || id;
  const tier = tierOf(id);
  return tier ? `${tier} ${name}` : name;
}
let PICKER_INDEX = null;
let pickerIndexSize = -1;
function pickerIndex() {
  const size = ITEM_MAP.size;
  if (PICKER_INDEX && pickerIndexSize === size) return PICKER_INDEX;
  const source = size ? [...ITEM_MAP.values()] : allItems();
  PICKER_INDEX = source.map((item) => {
    const label = itemLabel(item.id);
    return { id: item.id, label, enchanted: item.id.includes('@'), category: item.category, search: normalizeSearch(`${label} ${item.name}`) };
  });
  pickerIndexSize = size;
  return PICKER_INDEX;
}
function pickerMatches(term) {
  const needle = normalizeSearch(term);
  if (needle.length < 2) return [];
  const words = needle.split(' ');
  const wantsEnchant = /\bt?\d\.\d\b/.test(needle);
  const found = [];
  for (const entry of pickerIndex()) {
    if (entry.enchanted && !wantsEnchant) continue;
    let score = -1;
    if (entry.search.startsWith(needle)) score = 0;
    else if (words.every((w) => entry.search.split(' ').some((part) => part.startsWith(w)))) score = 1;
    else if (words.every((w) => entry.search.includes(w))) score = 2;
    if (score >= 0) found.push([score, entry]);
  }
  found.sort((a, b) => a[0] - b[0] || a[1].label.replace(/^T[\d.]+ /, '').localeCompare(b[1].label.replace(/^T[\d.]+ /, '')) || a[1].id.localeCompare(b[1].id, undefined, { numeric: true }));
  return found.slice(0, 30).map((f) => f[1]);
}
function itemPickerHTML(id, placeholder, value = '') {
  return `<div class="item-picker" id="${id}"><input class="control-input picker-input" type="text" autocomplete="off" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(value ? itemLabel(value) : '')}" ${value ? `data-item-id="${escapeHtml(value)}"` : ''}><div class="calculator-item-suggestions hidden"></div></div>`;
}
function bindItemPicker(id, onPick) {
  const box = document.getElementById(id);
  const input = box.querySelector('.picker-input');
  const list = box.querySelector('.calculator-item-suggestions');
  const render = () => {
    const term = input.value.trim();
    if (term.length < 2) { list.classList.add('hidden'); return; }
    const found = pickerMatches(term);
    list.innerHTML = found.length ? found.map((e) => `<button type="button" class="calculator-item-option" data-pick="${escapeHtml(e.id)}"><img class="picker-icon" src="${itemIconUrl(e.id)}" alt="" loading="lazy"><span><b>${escapeHtml(e.label)}</b><small>${escapeHtml(e.category)}</small></span></button>`).join('') : `<div class="calculator-item-empty">No in-game item matches “${escapeHtml(term)}”. Tip: add a tier like “t6 bag”.</div>`;
    list.classList.remove('hidden');
  };
  input.addEventListener('input', () => { delete input.dataset.itemId; render(); });
  input.addEventListener('focus', render);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); list.querySelector('[data-pick]')?.click(); }
    if (event.key === 'Escape') list.classList.add('hidden');
  });
  list.addEventListener('mousedown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const option = event.target.closest('[data-pick]');
    if (!option) return;
    input.value = itemLabel(option.dataset.pick);
    input.dataset.itemId = option.dataset.pick;
    list.classList.add('hidden');
    onPick?.(option.dataset.pick, input);
  });
  input.addEventListener('blur', () => setTimeout(() => list.classList.add('hidden'), 120));
}
function pickedItemId(id) {
  const input = document.querySelector(`#${id} .picker-input`);
  if (!input) return '';
  if (input.dataset.itemId) return input.dataset.itemId;
  const exact = pickerIndex().find((e) => normalizeSearch(e.label) === normalizeSearch(input.value));
  return exact?.id || '';
}

const root = document.getElementById('game-container');
let region = localStorage.getItem('al_region') || 'west';
let ledger = readStorage('al_ledger', []);
let watchlist = readStorage('al_watch', []);
// One-time cleanup: drop the old built-in starter items so the watchlist starts blank
if (!localStorage.getItem('al_watch_clean')) {
  watchlist = (Array.isArray(watchlist) ? watchlist : []).filter((id) => !['T4_BAG', 'T5_PLANKS', 'T6_METALBAR'].includes(id));
  localStorage.setItem('al_watch', JSON.stringify(watchlist));
  localStorage.setItem('al_watch_clean', '1');
}
let activeView = 'home';
let selectedItem = '';
let selectedHistoryCity = '';
let requestSerial = 0;

function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
function fmt(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number).toLocaleString('en-US') : '—';
}
function cls(value) { return Number(value) >= 0 ? 'pos' : 'neg'; }
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function itemInfo(id) {
  const plainId = id.split('@')[0];
  const known = ITEM_MAP.get(id) || ITEM_MAP.get(plainId);
  if (known) return known;
  return CATALOG.find((item) => item.id === plainId) || { id: plainId, name: plainId.replace(/^T\d+_/, '').replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), category: 'Item' };
}
function getTotalProfit() {
  return ledger.reduce((sum, trade) => sum + trade.sell * trade.qty * (1 - trade.tax / 100) - trade.buy * trade.qty, 0);
}
let marketApiQueue = Promise.resolve();
let marketApiNextAt = 0;
// Fast pacing that stays under the API's published limits (180/min, 300/5min) with headroom
const MARKET_API_GAP_MS = 250;
const MARKET_API_LIMITS = [[60000, 165], [300000, 285]];
const marketApiLog = [];
function marketApiWindowWait() {
  const now = Date.now();
  while (marketApiLog.length && now - marketApiLog[0] > 300000) marketApiLog.shift();
  let wait = 0;
  for (const [win, max] of MARKET_API_LIMITS) {
    const inWin = marketApiLog.filter((t) => now - t < win);
    if (inWin.length >= max) wait = Math.max(wait, inWin[inWin.length - max] + win - now + 50);
  }
  return wait;
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function requestMarketApi(url) {
  const previous = marketApiQueue;
  let release;
  marketApiQueue = new Promise((resolve) => { release = resolve; });
  await previous;
  try {
    let response;
    for (let attempt = 0; attempt <= 4; attempt++) {
      const wait = marketApiNextAt - Date.now();
      if (wait > 0) await sleep(wait);
      const windowWait = marketApiWindowWait();
      if (windowWait > 0) await sleep(windowWait);
      marketApiLog.push(Date.now());
      response = await fetch(url);
      marketApiNextAt = Date.now() + MARKET_API_GAP_MS;
      if (response.status !== 429 || attempt === 4) break;
      const retryHeader = response.headers.get('Retry-After') || '';
      const retrySeconds = Number(retryHeader);
      const retryDateMs = Number.isFinite(retrySeconds) && retryHeader.trim() ? retrySeconds * 1000 : Date.parse(retryHeader) - Date.now();
      const backoff = Math.min(30000, Math.max(2500 * (2 ** attempt), Number.isFinite(retryDateMs) ? retryDateMs : 0));
      marketApiNextAt = Math.max(marketApiNextAt, Date.now() + backoff);
    }
    return response;
  } finally {
    release();
  }
}
async function fetchPrices(ids, quality = 1, locations = CITIES) {
  const cleanIds = [...new Set(ids)].filter(Boolean);
  const params = new URLSearchParams({ locations: locations.join(',') });
  if (quality) params.set('qualities', String(quality));
  const response = await requestMarketApi(`https://${region}.albion-online-data.com/api/v2/stats/prices/${cleanIds.map(encodeURIComponent).join(',')}.json?${params}`);
  if (!response.ok) throw new Error(`Market API returned ${response.status}`);
  return response.json();
}
async function fetchHistory(id, quality = 1) {
  const end = new Date();
  const start = new Date(end.getTime() - 27 * 24 * 60 * 60 * 1000);
  const asDate = (date) => date.toISOString().slice(0, 10);
  const params = new URLSearchParams({ locations: CITIES.join(','), date: asDate(start), end_date: asDate(end), 'time-scale': '24', qualities: String(quality) });
  const response = await requestMarketApi(`https://${region}.albion-online-data.com/api/v2/stats/history/${encodeURIComponent(id)}.json?${params}`);
  if (!response.ok) throw new Error(`History API returned ${response.status}`);
  return response.json();
}
function bestBuy(data, id) {
  return data.filter((row) => row.item_id === id && row.sell_price_min > 0 && row.city !== 'Black Market').reduce((best, row) => !best || row.sell_price_min < best.sell_price_min ? row : best, null);
}

function shell() {
  root.innerHTML = `
    <aside class="sidebar">
      <button class="brand" data-view="home"><span class="brand-mark"><i class="fx fx1"></i><i class="fx fx2"></i><i class="fx fx3"></i><em>A</em></span><span><b>ALBION</b><small>CLIENT</small></span></button>
      <div class="side-label">WORKSPACE</div>
      <nav class="side-nav">
        <button data-view="home"><span>🏠</span> Overview</button>
        <button data-view="market"><span>🔍</span> Market Search</button>
        <button data-view="craft"><span>⚒️</span> Crafting Profit</button>
        <button data-view="refining"><span>🪵</span> Refining</button>
        <button data-view="food"><span>🍲</span> Food Crafting</button>
        <button data-view="potion"><span>⚗️</span> Potion Crafting</button>
        <button data-view="top"><span>🏆</span> Top Crafts</button>
        <button data-view="bm"><span>💀</span> Black Market</button>
        <button data-view="ledger"><span>📒</span> Profit Ledger</button>
        <button data-view="lab"><span>🧪</span> Test Lab <em class="beta-tag">BETA</em></button>
      </nav>
      <div class="sidebar-bottom"><span class="live-dot"></span> PRIVATE CLIENT <small>Saved on this device</small></div>
    </aside>
    <main class="main-shell">
      <header class="topbar">
        <div class="crumb"><span>ALBION CLIENT</span><i>/</i><b id="crumb-title">Overview</b></div>
        <div class="top-actions"><span class="connection"><i class="live-dot"></i> DATA CLIENT</span><button class="button theme-button" id="theme-open" title="Change colour scheme">🎨 <span>Color scheme</span></button><button class="button refresh-button" id="global-refresh" title="Fetch the latest available market snapshots">↻ <span>Refresh prices</span></button><label class="server-picker">SERVER <select id="region">${Object.entries(HOSTS).map(([key, name]) => `<option value="${key}" ${key === region ? 'selected' : ''}>${name}</option>`).join('')}</select></label></div>
      </header>
      <div id="view-root" class="view-root"></div>
    </main>`;
  document.getElementById('region').onchange = (event) => {
    region = event.target.value;
    localStorage.setItem('al_region', region);
    if (activeView === 'history') loadHistoryView(selectedItem);
    if (activeView === 'market') loadWatchlist();
  };
  document.getElementById('global-refresh').onclick = refreshCurrentPrices;
  document.getElementById('theme-open').onclick = openThemePicker;
  root.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => showView(button.dataset.view)));
  initUiFx(document.getElementById('view-root'), (id) => labHist(id)?.spark || null);
}

function showView(view, itemId = '') {
  activeView = view;
  if (itemId && itemId !== selectedItem) selectedHistoryCity = '';
  if (itemId) selectedItem = itemId;
  const names = { home: 'Overview', market: 'Market Search', craft: 'Crafting Profit', refining: 'Refining', food: 'Food Crafting', potion: 'Potion Crafting', ledger: 'Profit Ledger', history: 'Item Sales History', top: 'Top Crafts', bm: 'Black Market', lab: 'Test Lab' };
  document.getElementById('crumb-title').textContent = names[view] || names.home;
  root.querySelectorAll('.side-nav [data-view]').forEach((button) => button.classList.toggle('active', button.dataset.view === view || (view === 'history' && button.dataset.view === 'market')));
  const target = document.getElementById('view-root');
  target.classList.remove('view-enter'); void target.offsetWidth; target.classList.add('view-enter');
  if (view === 'home') {
    target.innerHTML = homeHTML();
    bindSearch('home-search');
    target.querySelectorAll('[data-open-view]').forEach((button) => button.onclick = () => showView(button.dataset.openView));
    target.querySelectorAll('[data-home-item]').forEach((button) => button.onclick = () => showView('history', button.dataset.homeItem));
    document.getElementById('gold-refresh').onclick = () => loadGoldTicker(true);
    loadGoldTicker(false);
  } else if (view === 'market') {
    target.innerHTML = marketHTML();
    bindSearch('market-search');
    bindWatchlist();
    document.getElementById('watch-save').onclick = saveWatchlist;
    document.getElementById('watch-load').onclick = loadWatchlist;
    loadWatchlist();
  } else if (view === 'history') {
    target.innerHTML = historyShellHTML(itemId || selectedItem);
    bindHistory(itemId || selectedItem);
  } else if (CALCULATORS[view]) {
    target.innerHTML = craftHTML(view);
    bindCraft(view);
  } else if (view === 'top') {
    target.innerHTML = topHTML();
    bindTop();
  } else if (view === 'bm') {
    target.innerHTML = bmHTML();
    bindBM();
  } else if (view === 'ledger') {
    target.innerHTML = ledgerHTML();
    bindLedger();
  } else if (view === 'lab') {
    target.innerHTML = labHTML();
    bindLab();
  }
}

function homeHTML() {
  const trades = ledger.length;
  const profit = getTotalProfit();
  const cards = [
    { icon: '🔍', title: 'Prices & Market', text: 'Search items, compare all city listings and inspect 4-week price and sale-rate history.', badge: 'MARKET SEARCH', view: 'market', tone: 'blue' },
    { icon: '⚒️', title: 'Crafting Profit', text: 'Estimate recipe input costs, station fees and return rates with or without bonus.', badge: 'GENERAL CRAFTING', view: 'craft', tone: 'gold' },
    { icon: '🪵', title: 'Refining', text: 'Compare raw material costs, refined output value and refining return bonuses.', badge: 'REFINING CALCULATOR', view: 'refining', tone: 'blue' },
    { icon: '🍲', title: 'Food Crafting', text: 'Work out food ingredient costs, market fees and expected crafting profit.', badge: 'FOOD CALCULATOR', view: 'food', tone: 'green' },
    { icon: '⚗️', title: 'Potion Crafting', text: 'Estimate potion margins from editable ingredients, station fees and returns.', badge: 'POTION CALCULATOR', view: 'potion', tone: 'gold' },
    { icon: '📒', title: 'Profit Ledger', text: 'Keep a private record of trades, costs, taxes and realized silver returns.', badge: 'TRADE TRACKER', view: 'ledger', tone: 'green' }
  ];
  return `<div class="page-heading"><div><div class="eyebrow">PRIVATE MARKET WORKSPACE</div><h1>Trading overview <span style="display:inline-block;vertical-align:middle;margin-left:10px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.06em;color:var(--accent,#f2a928);border:1px solid currentColor;background:rgba(242,169,40,.1)">v1.0</span></h1><p>Live market intelligence and profit tools for your Albion economy.</p><p class="maker-credit">Made by <b style="color:var(--accent, #f2a928)">Mystic2133</b> <small style="opacity:.7">(in-game name)</small></p></div><button class="button button-primary" data-open-view="market">⌕ &nbsp;Search an item</button></div>
    <section class="stat-strip">
      <div class="stat-card"><span class="stat-icon gold">💰</span><div><small>REALIZED PROFIT</small><strong class="${cls(profit)}">${fmt(profit)} <em>silver</em></strong></div><span class="stat-note">from recorded trades</span></div>
      <div class="stat-card"><span class="stat-icon blue">📊</span><div><small>RECORDED TRADES</small><strong>${fmt(trades)} <em>entries</em></strong></div><span class="stat-note">stored locally</span></div>
      <div class="stat-card"><span class="stat-icon green">🌎</span><div><small>ACTIVE SERVER</small><strong>${HOSTS[region]}</strong></div><span class="stat-note">Albion Online Data</span></div>
    </section>
    <section class="gold-ticker" id="gold-ticker"><span class="gold-coin"></span><small class="gold-label">GOLD PRICE</small><strong id="gold-price">—</strong><em>silver / gold</em><span class="gold-change" id="gold-change">…</span><div class="gold-stat"><b class="pos" id="gold-high">—</b><small>24H HIGH</small></div><div class="gold-stat"><b class="neg" id="gold-low">—</b><small>24H LOW</small></div><div class="gold-stat"><b id="gold-updated">—</b><small>UPDATED</small></div><svg id="gold-spark" class="gold-spark" viewBox="0 0 140 30" preserveAspectRatio="none"></svg><button class="icon-button" id="gold-refresh" title="Refresh gold price">↻</button></section>
    <section class="home-search-block"><div><div class="eyebrow">QUICK ITEM LOOKUP</div><h2>What are you trading today?</h2><p>Search an item to compare cities and review its sales pace.</p></div>${searchBox('home-search', 'Search item name or item ID…')}</section>
    <div class="section-title"><div><div class="eyebrow">YOUR TOOLKIT</div><h2>Market operations</h2></div><span class="subtle">Choose a workspace to get started</span></div>
    <section class="tool-grid">${cards.map((card) => `<button class="tool-card" data-open-view="${card.view}"><div class="tool-card-top"><span class="tool-icon ${card.tone}">${card.icon}</span><span class="card-arrow">↗</span></div><h3>${card.title}</h3><p>${card.text}</p><span class="tool-badge">${card.badge}</span></button>`).join('')}</section>
    <section class="dashboard-bottom"><div class="panel quick-panel"><div class="panel-head"><div><div class="eyebrow">QUICK ACTIONS</div><h2>Pick up where you left off</h2></div></div><div class="quick-actions"><button class="button" data-open-view="market">⌕ &nbsp;Search markets</button><button class="button" data-open-view="craft">⚒ &nbsp;Open calculator</button><button class="button" data-open-view="ledger">＋ &nbsp;Record a trade</button></div></div>
    <div class="panel watch-panel"><div class="panel-head"><div><div class="eyebrow">SAVED ITEMS</div><h2>Watchlist</h2></div><button class="text-button" data-open-view="market">View market →</button></div><div class="mini-watch">${watchlist.slice(0, 4).map((id) => `<button data-home-item="${escapeHtml(id)}"><span class="mini-item-icon">◈</span><span><b>${escapeHtml(itemLabel(id))}</b><small>${escapeHtml(itemInfo(id).category)}</small></span><span class="card-arrow">↗</span></button>`).join('')}</div></div></section>`;
}

// ---- Gold price ticker (silver per gold) ----
let goldCache = { region: '', at: 0, data: [] };
async function loadGoldTicker(force) {
  const box = document.getElementById('gold-ticker');
  if (!box) return;
  try {
    if (force || goldCache.region !== region || Date.now() - goldCache.at > 5 * 60 * 1000) {
      const response = await requestMarketApi(`https://${region}.albion-online-data.com/api/v2/stats/gold.json?count=720`);
      if (!response.ok) throw new Error(`Gold API returned ${response.status}`);
      const data = (await response.json()).filter((p) => p.price > 0).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      goldCache = { region, at: Date.now(), data };
    }
    renderGoldTicker(goldCache.data);
  } catch (error) {
    const change = document.getElementById('gold-change');
    if (change) { change.textContent = 'Unavailable'; change.className = 'gold-change'; }
  }
}
function renderGoldTicker(data) {
  if (!document.getElementById('gold-ticker') || !data.length) return;
  const latest = data[data.length - 1];
  const day = data.slice(-24);
  const avg = data.reduce((s, p) => s + p.price, 0) / data.length;
  const pct = ((latest.price - avg) / avg) * 100;
  const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  set('gold-price', fmt(latest.price));
  set('gold-high', fmt(Math.max(...day.map((p) => p.price))));
  set('gold-low', fmt(Math.min(...day.map((p) => p.price))));
  const mins = Math.round((Date.now() - new Date(latest.timestamp + (latest.timestamp.endsWith('Z') ? '' : 'Z'))) / 60000);
  set('gold-updated', mins < 2 ? 'Just now' : mins < 60 ? `${mins}m ago` : `${Math.round(mins / 60)}h ago`);
  const change = document.getElementById('gold-change');
  change.textContent = `${pct >= 0 ? '▲ +' : '▼ '}${pct.toFixed(1)}% vs 30d avg`;
  change.className = `gold-change ${pct >= 0 ? 'up' : 'down'}`;
  const spark = data.slice(-72);
  const min = Math.min(...spark.map((p) => p.price)), max = Math.max(...spark.map((p) => p.price));
  const pts = spark.map((p, i) => `${(i / Math.max(1, spark.length - 1)) * 140},${28 - ((p.price - min) / Math.max(1, max - min)) * 26}`).join(' ');
  document.getElementById('gold-spark').innerHTML = `<polyline points="${pts}" fill="none" stroke="${pct >= 0 ? 'var(--green)' : 'var(--red)'}" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`;
}

// ---- Colour scheme picker ----
function openThemePicker() {
  document.getElementById('theme-modal')?.remove();
  const current = currentThemeId();
  const modal = document.createElement('div');
  modal.id = 'theme-modal';
  modal.className = 'theme-modal';
  modal.innerHTML = `<div class="theme-dialog"><div class="theme-head"><div><div class="eyebrow">APPEARANCE</div><h2>Color scheme</h2><p>${THEMES.length} low-glare themes, each with its own background art. Your choice is saved on this device.</p></div><button class="icon-button" id="theme-close" title="Close">✕</button></div>
    <div class="theme-grid">${THEMES.map((t, i) => `<button class="theme-card ${t.id === current ? 'active' : ''}" data-theme="${t.id}">${themePreviewHTML(t)}<span class="theme-name"><b>${i + 1}. ${escapeHtml(t.name)}</b><span class="theme-dots"><i style="background:${t.accent}"></i><i style="background:${t.info}"></i><i style="background:${t.good}"></i><i style="background:${t.bad}"></i></span></span></button>`).join('')}</div></div>`;
  document.body.appendChild(modal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal || event.target.closest('#theme-close')) { modal.remove(); return; }
    const card = event.target.closest('[data-theme]');
    if (!card) return;
    applyTheme(card.dataset.theme);
    modal.querySelectorAll('.theme-card').forEach((c) => c.classList.toggle('active', c === card));
  });
}

function searchBox(id, placeholder) {
  return `<div class="item-search" id="${id}"><div class="search-input-wrap"><span class="search-glyph">⌕</span><input class="search-input" type="search" placeholder="${placeholder}" autocomplete="off" aria-label="Search items"><button class="search-submit" aria-label="Open item">↵</button></div><div class="search-suggestions hidden"></div><div class="search-help">Type the in-game name, e.g. <code>broadsword</code>, <code>carrot soup</code>, <code>healing potion</code> — every tier is listed</div></div>`;
}
function marketHTML() {
  return `<div class="page-heading"><div><div class="eyebrow">PRICE DATABASE · ${HOSTS[region].toUpperCase()}</div><h1>Market search</h1><p>Search an item to compare current prices and its 28-day sales history in every city.</p></div><span class="data-badge"><i class="live-dot"></i> COMMUNITY MARKET DATA</span></div>
    <section class="panel search-panel"><div class="panel-head"><div><div class="eyebrow">ITEM LOOKUP</div><h2>Search the market</h2></div><span class="subtle">Choose an item for city details</span></div>${searchBox('market-search', 'Search any item by its in-game name…')}</section>
    <section class="panel watch-panel"><div class="panel-head"><div><div class="eyebrow">PERSONAL LIST</div><h2>Watchlist</h2></div><span class="subtle">Your list is saved in this browser</span></div><div class="watch-controls">${itemPickerHTML('watch-picker', 'Add an item, e.g. “t6 bag” or “pine planks”…')}<button class="button button-primary" id="watch-save">＋ Add</button><button class="button button-primary" id="watch-load">↻ Refresh all saved prices</button></div><div class="watch-chips" id="watch-chips">${watchChipsHTML()}</div><div id="watch-results" class="table-wrap"><div class="empty-state compact">Refresh to load the latest available watchlist prices.</div></div></section>
    <div class="data-footnote">Price and history records are community-submitted to Albion Online Data. Coverage depends on player uploads; a blank city means no recent data was submitted.</div>`;
}
function bindSearch(id) {
  const component = document.getElementById(id);
  const input = component.querySelector('.search-input');
  const suggestions = component.querySelector('.search-suggestions');
  const matches = (term) => {
    const needle = normalizeSearch(term);
    if (!needle) return allItems().filter((item) => CATALOG.some((c) => c.id === item.id)).slice(0, 7);
    const words = needle.split(' ');
    const idNeedle = term.trim().toUpperCase().replace(/\s+/g, '_');
    const found = [];
    for (const item of allItems()) {
      let score = -1;
      if (item.search === needle) score = 0;
      else if (item.search.startsWith(needle)) score = 1;
      else if (item.search.split(' ').some((w) => w.startsWith(needle))) score = 2;
      else if (words.every((w) => item.search.includes(w))) score = 3;
      else if (idNeedle.length > 2 && item.id.includes(idNeedle)) score = 4;
      if (score >= 0) found.push([score, item]);
    }
    found.sort((a, b) => a[0] - b[0] || a[1].search.replace(/^\S+ /, '').localeCompare(b[1].search.replace(/^\S+ /, '')) || a[1].id.localeCompare(b[1].id, undefined, { numeric: true }));
    return found.slice(0, 40).map((f) => f[1]);
  };
  const renderSuggestions = () => {
    const found = matches(input.value);
    if (!input.value.trim()) {
      suggestions.innerHTML = `<div class="suggestion-caption">POPULAR SEARCHES</div>${found.map(suggestionHTML).join('')}`;
      suggestions.classList.remove('hidden');
      return;
    }
    const idMatch = /^T\d+_[A-Z0-9_]+(?:@\d)?$/i.test(input.value.trim());
    suggestions.innerHTML = `${found.map(suggestionHTML).join('')}${found.length || !idMatch ? '' : `<button class="suggestion-row raw-suggestion" data-raw="${escapeHtml(input.value.trim().toUpperCase())}"><span class="suggestion-icon">ID</span><span><b>Open ${escapeHtml(input.value.trim().toUpperCase())}</b><small>Search this Albion item ID</small></span><span class="card-arrow">↵</span></button>`}${found.length || idMatch ? '' : '<div class="suggestion-empty">No catalog match. Paste a valid item ID such as T6_BAG.</div>'}`;
    suggestions.classList.remove('hidden');
  };
  input.addEventListener('focus', renderSuggestions);
  input.addEventListener('input', renderSuggestions);
  suggestions.addEventListener('click', (event) => {
    const row = event.target.closest('[data-item-id], [data-raw]');
    if (!row) return;
    const idValue = row.dataset.itemId || row.dataset.raw;
    input.value = itemInfo(idValue).name;
    suggestions.classList.add('hidden');
    showView('history', idValue);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') suggestions.classList.add('hidden');
    if (event.key === 'Enter') {
      event.preventDefault();
      const exactId = input.value.match(/T\d+_[A-Z0-9_]+(?:@\d)?/i)?.[0];
      const selected = matches(input.value)[0];
      const idValue = exactId || selected?.id;
      if (idValue) showView('history', idValue.toUpperCase());
    }
  });
  component.querySelector('.search-submit').onclick = () => {
    const exactId = input.value.match(/T\d+_[A-Z0-9_]+(?:@\d)?/i)?.[0];
    const selected = matches(input.value)[0];
    if (exactId || selected) showView('history', (exactId || selected.id).toUpperCase());
    else input.focus();
  };
  component.addEventListener('focusout', (event) => {
    if (!component.contains(event.relatedTarget)) {
      setTimeout(() => suggestions.classList.add('hidden'), 100);
    }
  });
}
function suggestionHTML(item) {
  return `<button class="suggestion-row" data-item-id="${escapeHtml(item.id)}"><span class="suggestion-icon">◈</span><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.tier || '')}${item.tier ? ' <i>·</i> ' : ''}${escapeHtml(item.category)}</small></span><span class="card-arrow">↵</span></button>`;
}
function watchChipsHTML() {
  return watchlist.map((id) => `<span class="watch-chip"><img src="${itemIconUrl(id)}" alt="" loading="lazy">${escapeHtml(itemLabel(id))}<button type="button" data-unwatch="${escapeHtml(id)}" title="Remove">×</button></span>`).join('') || '<span class="subtle">No saved items yet.</span>';
}
function bindWatchlist() {
  const add = (id) => {
    if (!id) return;
    if (!watchlist.includes(id)) watchlist.push(id);
    localStorage.setItem('al_watch', JSON.stringify(watchlist));
    const input = document.querySelector('#watch-picker .picker-input');
    input.value = '';
    delete input.dataset.itemId;
    document.getElementById('watch-chips').innerHTML = watchChipsHTML();
    loadWatchlist();
  };
  bindItemPicker('watch-picker', (id) => add(id));
  document.getElementById('watch-chips').addEventListener('click', (event) => {
    const button = event.target.closest('[data-unwatch]');
    if (!button) return;
    watchlist = watchlist.filter((id) => id !== button.dataset.unwatch);
    localStorage.setItem('al_watch', JSON.stringify(watchlist));
    document.getElementById('watch-chips').innerHTML = watchChipsHTML();
    loadWatchlist();
  });
  return add;
}
function saveWatchlist() {
  const id = pickedItemId('watch-picker');
  if (id && !watchlist.includes(id)) {
    watchlist.push(id);
    localStorage.setItem('al_watch', JSON.stringify(watchlist));
  }
  const input = document.querySelector('#watch-picker .picker-input');
  if (input) { input.value = ''; delete input.dataset.itemId; }
  const chips = document.getElementById('watch-chips');
  if (chips) chips.innerHTML = watchChipsHTML();
  loadWatchlist();
}
async function loadWatchlist() {
  const output = document.getElementById('watch-results');
  if (!output) return;
  if (!watchlist.length) {
    output.innerHTML = '<div class="empty-state compact">Your watchlist is empty. Add item IDs above.</div>';
    return;
  }
  output.innerHTML = '<div class="loading-line">Pulling the latest available city prices…</div>';
  try {
    const data = await fetchPrices(watchlist, 1);
    const refreshedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    output.innerHTML = `<div class="refresh-meta"><span><i class="live-dot"></i> Refreshed ${refreshedAt}</span><small>Latest records available from Albion Online Data</small></div><table class="data-table"><thead><tr><th>ITEM</th><th>LOWEST SELL</th><th>BEST BUY ORDER</th><th>EST. FLIP / UNIT</th><th>LAST PRICE UPDATE</th><th></th></tr></thead><tbody>${watchlist.map((id) => {
      const rows = data.filter((row) => row.item_id === id);
      const buy = bestBuy(rows, id);
      const sell = rows.reduce((best, row) => row.buy_price_max > (best?.buy_price_max || 0) ? row : best, null);
      const profit = buy && sell?.buy_price_max ? sell.buy_price_max * 0.935 - buy.sell_price_min : null;
      const dates = rows.flatMap((row) => [row.sell_price_min_date, row.buy_price_max_date]).filter((date) => date && !date.startsWith('0001')).sort();
      const updated = dates.length ? dates[dates.length - 1].slice(0, 16).replace('T', ' ') : '—';
      return `<tr><td><button class="item-link" data-open-item="${escapeHtml(id)}"><b>${escapeHtml(itemLabel(id))}</b><small>${escapeHtml(itemInfo(id).category)}</small></button></td><td>${buy ? `${fmt(buy.sell_price_min)} <small>· ${escapeHtml(buy.city)}</small>` : '—'}</td><td>${sell?.buy_price_max ? `${fmt(sell.buy_price_max)} <small>· ${escapeHtml(sell.city)}</small>` : '—'}</td><td class="${profit === null ? '' : cls(profit)}">${profit === null ? '—' : `${profit >= 0 ? '+' : ''}${fmt(profit)}`}</td><td>${escapeHtml(updated)}</td><td><button class="icon-button" data-open-item="${escapeHtml(id)}">↗</button></td></tr>`;
    }).join('')}</tbody></table>`;
    output.querySelectorAll('[data-open-item]').forEach((button) => button.onclick = () => showView('history', button.dataset.openItem));
  } catch (error) {
    output.innerHTML = `<div class="empty-state compact error-state">${escapeHtml(error.message)}. Check your connection and server selection.</div>`;
  }
}

function historyShellHTML(id) {
  const item = itemInfo(id);
  return `<section class="panel history-workspace">
    <div class="history-toolbar"><div class="history-product"><button class="back-link" id="back-market" title="Back to market">‹</button><div class="item-art"><span>◈</span><img id="history-item-icon" src="https://render.albiononline.com/v1/item/${encodeURIComponent(id)}.png" alt="" loading="lazy"></div><div><h1>${escapeHtml(item.name)}</h1><small>${escapeHtml(id)} · ${HOSTS[region]}</small></div><span class="history-stamp" id="history-stamp">28 DAY HISTORY</span></div>
      <div class="history-controls"><label>QUALITY<select id="history-quality">${Object.entries(QUALITIES).map(([quality, name]) => `<option value="${quality}">${name}</option>`).join('')}</select></label><label>ENCHANTMENT<select id="history-ench">${[0, 1, 2, 3, 4].map((e) => `<option value="${e}" ${e === Number(String(id).match(/@(\d)/)?.[1] || 0) ? 'selected' : ''}>.${e}${e ? '' : ' (base)'}</option>`).join('')}</select></label><label>RANGE<select id="history-range"><option value="28" selected>Last 4 weeks</option></select></label><label class="volume-toggle"><input id="history-volume-toggle" type="checkbox" checked> Volume</label><span class="history-server">Server: ${HOSTS[region]}</span><button class="icon-button history-refresh" id="history-refresh" title="Refresh item prices and history">↻</button></div>
    </div>
    <div id="history-content" data-item="${escapeHtml(id)}"><div class="loading-panel">Fetching prices and 28 days of city history…</div></div>
  </section>`;
}
function bindHistory(id) {
  document.getElementById('back-market').onclick = () => showView('market');
  const icon = document.getElementById('history-item-icon');
  icon.onerror = () => { icon.hidden = true; };
  document.getElementById('history-quality').onchange = () => loadHistoryView(id);
  document.getElementById('history-ench').onchange = (event) => {
    const quality = document.getElementById('history-quality').value;
    showView('history', enchantedId(id, Number(event.target.value)));
    const q = document.getElementById('history-quality');
    if (q && q.value !== quality) { q.value = quality; loadHistoryView(selectedItem); }
  };
  document.getElementById('history-refresh').onclick = () => loadHistoryView(id);
  document.getElementById('history-volume-toggle').onchange = (event) => {
    document.querySelector('.volume-track')?.classList.toggle('hidden', !event.target.checked);
  };
  loadHistoryView(id);
}
async function refreshCurrentPrices(auto = false) {
  const button = document.getElementById('global-refresh');
  if (button?.disabled) return;
  if (auto instanceof Event) auto = false;
  const label = (text) => { const s = button?.querySelector('span'); if (s) s.textContent = text; };
  if (button) {
    button.disabled = true;
    button.classList.add('is-refreshing');
  }
  label('Loading recipes…');
  try {
    await loadRecipeDatabase();
    const allCats = Object.keys(PROFIT_CATEGORIES);
    const ids = new Set(watchlist);
    profitVariantItems(allCats).forEach((item) => { ids.add(item.id); RECIPES.get(item.id)?.resources.forEach((r) => ids.add(r.id)); });
    const stats = await fetchPricesCached([...ids], 'smart', (done, total) => label(`${auto ? 'Auto ' : ''}Scanning ${done}/${total}…`));
    allCats.forEach((cat) => { topScanned[`${region}:${cat}`] = true; });
    Object.keys(BM_CATS).forEach((cat) => { bmScanned[`${region}:${cat}`] = true; });
    // Re-render whatever is open using the fresh cache (skip if nothing changed)
    if (activeView === 'history') { if (!auto) await loadHistoryView(selectedItem); }
    else if (activeView === 'market') await loadWatchlist();
    else if (!stats.changed && !stats.fetched) { /* nothing new */ }
    else if (activeView === 'top') { renderTopCrafts(); const s = document.getElementById('top-status'); if (s) s.textContent = 'Updated just now'; }
    else if (activeView === 'bm') { renderBM(); const s = document.getElementById('bm-status'); if (s) s.textContent = 'Updated just now'; }
    else if (CALCULATORS[activeView] && calcState) {
      calcState.scanned = true;
      renderCalculatorAllProfits();
      if (calcState.recipe) { renderCalculatorPriceList(); renderCalculatorResults(); }
      const s = document.getElementById('cx-all-status'); if (s) s.textContent = 'Updated just now';
    }
    checkLabAlerts();
    if (activeView === 'lab') renderLab();
    label(`Updated · ${stats.changed} changed, ${stats.skipped} skipped`);
    await sleep(2500);
  } catch (error) {
    label('Scan failed');
    await sleep(2000);
  } finally {
    if (button) {
      button.disabled = false;
      button.classList.remove('is-refreshing');
      button.querySelector('span').textContent = 'Refresh prices';
    }
  }
}
async function loadHistoryView(id) {
  const serial = ++requestSerial;
  const content = document.getElementById('history-content');
  if (!content) return;
  const quality = Number(document.getElementById('history-quality').value);
  content.innerHTML = '<div class="loading-panel">Fetching latest prices and 28 days of city history…</div>';
  const [priceResult, historyResult] = await Promise.allSettled([fetchPrices([id], quality), fetchHistory(id, quality)]);
  if (serial !== requestSerial || !document.getElementById('history-content')) return;
  if (priceResult.status === 'rejected' && historyResult.status === 'rejected') {
    content.innerHTML = `<div class="error-state history-error">Unable to load market data: ${escapeHtml(priceResult.reason.message)} · ${escapeHtml(historyResult.reason.message)}</div>`;
    return;
  }
  const historyData = historyResult.status === 'fulfilled' ? historyResult.value : [];
  renderHistory(content, id, priceResult.status === 'fulfilled' ? priceResult.value : [], historyData, historyResult.status === 'rejected' ? historyResult.reason.message : '');
  const stamp = document.getElementById('history-stamp');
  if (stamp) stamp.textContent = `UPDATED ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}
function compactSilver(value) {
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}m`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return Math.round(value).toLocaleString('en-US');
}
function compactQuantity(value) {
  const count = Math.max(0, Math.round(Number(value) || 0));
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}m`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(count);
}
function makeDailySeries(points) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const days = Array.from({ length: 28 }, (_, index) => {
    const date = new Date(today.getTime() - (27 - index) * 86400000);
    return { date, key: date.toISOString().slice(0, 10), priceSum: 0, priceWeight: 0, volume: 0 };
  });
  const byDate = new Map(days.map((day) => [day.key, day]));
  points.forEach((point) => {
    const dateKey = String(point.timestamp || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    const entry = byDate.get(dateKey);
    if (!entry) return;
    const count = Math.max(0, Number(point.item_count) || 0);
    const price = Math.max(0, Number(point.avg_price) || 0);
    entry.volume += count;
    if (price > 0) {
      entry.priceSum += price * Math.max(count, 1);
      entry.priceWeight += Math.max(count, 1);
    }
  });
  return days.map((day) => ({ ...day, price: day.priceWeight ? day.priceSum / day.priceWeight : 0 }));
}
function historyChartSvg(city, showVolume) {
  const chartColor = CITY_COLORS[CITIES.indexOf(city?.city)] || '#5ce0ce';
  const width = 1000;
  const height = 590;
  const plot = { x: 76, y: 25, w: 890, h: 360 };
  const vol = { y: 445, h: 91 };
  const days = city?.daily || [];
  const prices = days.map((day) => day.price).filter((price) => price > 0);
  const low = prices.length ? Math.min(...prices) : 0;
  const high = prices.length ? Math.max(...prices) : 1;
  const span = Math.max(high - low, high * 0.08, 1);
  const minPrice = Math.max(0, low - span * 0.12);
  const maxPrice = high + span * 0.12;
  const pointX = (index) => plot.x + index / Math.max(1, days.length - 1) * plot.w;
  const pointY = (price) => plot.y + (maxPrice - price) / Math.max(1, maxPrice - minPrice) * plot.h;
  const grid = Array.from({ length: 5 }, (_, index) => {
    const y = plot.y + index * plot.h / 4;
    const value = maxPrice - index * (maxPrice - minPrice) / 4;
    return `<line x1="${plot.x}" y1="${y}" x2="${plot.x + plot.w}" y2="${y}" class="chart-grid"/><text x="${plot.x - 10}" y="${y + 4}" class="chart-axis" text-anchor="end">${compactSilver(value)}</text>`;
  }).join('');
  const valid = days.map((day, index) => day.price > 0 ? { x: pointX(index), y: pointY(day.price), index, day } : null).filter(Boolean);
  const line = valid.map((point, index) => `${index ? 'L' : 'M'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  const area = valid.length ? `${line} L ${valid[valid.length - 1].x.toFixed(1)} ${plot.y + plot.h} L ${valid[0].x.toFixed(1)} ${plot.y + plot.h} Z` : '';
  const maxVol = Math.max(1, ...days.map((day) => day.volume));
  const barWidth = Math.max(5, plot.w / 28 * 0.64);
  const bars = showVolume ? days.map((day, index) => {
    const barHeight = day.volume / maxVol * vol.h;
    const x = pointX(index) - barWidth / 2;
    const label = compactQuantity(day.volume);
    const labelX = pointX(index).toFixed(1);
    return `<rect x="${x.toFixed(1)}" y="${(vol.y + vol.h - barHeight).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="1.5" class="volume-bar" style="fill:${chartColor}"><title>${day.key}: ${fmt(day.volume)} units</title></rect><text x="${labelX}" y="${vol.y + vol.h + 16}" class="volume-label" text-anchor="middle"><title>${day.key}: ${fmt(day.volume)} units sold</title>${label}</text>`;
  }).join('') : '';
  const xLabels = [0, 7, 14, 21, 27].map((index) => {
    const day = days[index];
    if (!day) return '';
    return `<text x="${pointX(index)}" y="${plot.y + plot.h + 22}" class="chart-axis" text-anchor="middle">${day.date.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric', timeZone: 'UTC' })}</text>`;
  }).join('');
  const last = valid[valid.length - 1];
  return `<svg class="history-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(city?.city || 'City')} 28-day average sale price and item volume chart"><defs><linearGradient id="price-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${chartColor}" stop-opacity=".23"/><stop offset="100%" stop-color="${chartColor}" stop-opacity=".01"/></linearGradient></defs>${grid}${area ? `<path d="${area}" fill="url(#price-area)"/>` : ''}${line ? `<path d="${line}" class="price-line" style="stroke:${chartColor}"/>` : ''}${last ? `<circle cx="${last.x}" cy="${last.y}" r="5" class="chart-current-dot" style="fill:${chartColor}"/><rect x="${Math.min(last.x + 9, plot.x + plot.w - 70)}" y="${last.y - 10}" width="62" height="20" rx="4" class="current-price-pill" style="fill:${chartColor}"/><text x="${Math.min(last.x + 40, plot.x + plot.w - 39)}" y="${last.y + 4}" text-anchor="middle" class="current-price-label">${compactSilver(last.day.price)}</text>` : `<text x="${plot.x + plot.w / 2}" y="${plot.y + plot.h / 2}" text-anchor="middle" class="no-chart-data">No price history submitted for this city</text>`}${xLabels}<text x="${plot.x}" y="${plot.y + plot.h + 43}" class="volume-caption">ITEMS TRADED / DAY</text><line x1="${plot.x}" y1="${vol.y + vol.h}" x2="${plot.x + plot.w}" y2="${vol.y + vol.h}" class="chart-grid"/><g class="volume-track">${bars}</g></svg>`;
}
function renderHistory(target, id, priceData, historyData, historyError = '') {
  const item = itemInfo(id);
  const series = Array.isArray(historyData) ? historyData : [];
  const historyRows = series.filter((row) => row.item_id === id || !row.item_id).map((row) => {
    const data = Array.isArray(row.data) ? row.data : [];
    const daily = makeDailySeries(data);
    const units = daily.reduce((sum, point) => sum + point.volume, 0);
    const weighted = daily.reduce((sum, point) => sum + point.price * point.volume, 0);
    const weight = daily.reduce((sum, point) => sum + (point.price > 0 ? point.volume : 0), 0);
    const pricedDays = daily.filter((point) => point.price > 0);
    const first = pricedDays[0]?.price || 0;
    const latest = pricedDays[pricedDays.length - 1]?.price || 0;
    return { city: row.location || row.city || 'Unknown', units, avgPrice: weight ? weighted / weight : 0, days: daily.filter((point) => point.volume > 0).length, daily, change: first && latest ? (latest - first) / first * 100 : 0 };
  });
  const byCity = new Map(historyRows.map((row) => [row.city, row]));
  const stats = CITIES.map((city) => byCity.get(city) || { city, units: 0, avgPrice: 0, days: 0, daily: [], change: 0 }).sort((a, b) => b.units - a.units);
  if (!stats.some((city) => city.city === selectedHistoryCity)) selectedHistoryCity = stats.find((city) => city.units > 0)?.city || CITIES[0];
  const selectedCity = stats.find((city) => city.city === selectedHistoryCity) || stats[0];
  const liveByCity = new Map(priceData.filter((row) => row.item_id === id).map((row) => [row.city, row]));
  const totalUnits = stats.reduce((sum, city) => sum + city.units, 0);
  const active = stats.filter((city) => city.units > 0);
  const weightedAverage = totalUnits ? stats.reduce((sum, city) => sum + city.avgPrice * city.units, 0) / totalUnits : 0;
  const rankedPrice = [...active].filter((city) => city.avgPrice > 0).sort((a, b) => a.avgPrice - b.avgPrice);
  const best = rankedPrice[rankedPrice.length - 1];
  const worst = rankedPrice[0];
  const priceSpread = best && worst?.avgPrice ? (best.avgPrice - worst.avgPrice) / worst.avgPrice * 100 : 0;
  const liquid = [...stats].sort((a, b) => b.units - a.units)[0];
  const palette = CITY_COLORS;
  const cityList = stats.map((city, index) => {
    const price = city.avgPrice || liveByCity.get(city.city)?.sell_price_min || 0;
    const color = palette[CITIES.indexOf(city.city)] || '#8190a4';
    return `<button class="history-city-choice ${city.city === selectedHistoryCity ? 'selected' : ''} ${city.units ? '' : 'no-sales'}" data-history-city="${escapeHtml(city.city)}" style="--city-color:${color}" ${city.units ? '' : 'disabled'}><span class="city-choice-dot"></span><span class="city-choice-main"><b>${escapeHtml(city.city)}</b><strong>${city.units ? compactSilver(price) : 'No data'}</strong><small class="${city.change >= 0 ? 'pos' : 'neg'}">${city.units ? `${city.change >= 0 ? '+' : ''}${city.change.toFixed(0)}%` : 'No sales uploaded'}</small></span><span class="city-choice-rate">${city.units ? `${compactSilver(city.units / 28)}<small>/day</small>` : ''}</span></button>`;
  }).join('');
  const priceRows = CITIES.map((city) => {
    const price = liveByCity.get(city);
    return `<tr><td><b>${escapeHtml(city)}</b></td><td>${price?.sell_price_min ? fmt(price.sell_price_min) : '—'}</td><td>${price?.buy_price_max ? fmt(price.buy_price_max) : '—'}</td><td>${price?.sell_price_min_date ? escapeHtml(price.sell_price_min_date.slice(0, 16).replace('T', ' ')) : '—'}</td></tr>`;
  }).join('');
  target.innerHTML = `${historyError ? `<div class="notice warning">History could not be loaded (${escapeHtml(historyError)}). Showing any current market data available.</div>` : ''}
    <div class="history-main-grid"><aside class="history-city-rail"><div class="rail-title">CITY · 28 DAY AVERAGE</div>${cityList}<div class="rail-note">Rate = item_count per day</div></aside>
      <div class="history-chart-column"><div class="chart-heading"><div><div class="eyebrow">${escapeHtml(selectedCity.city).toUpperCase()} · LAST 28 DAYS</div><h2>Average sale price</h2></div><div class="chart-legend"><span class="legend-price"></span> Price <span class="legend-volume"></span> Daily volume</div></div><div class="chart-canvas">${historyChartSvg(selectedCity, document.getElementById('history-volume-toggle')?.checked !== false)}</div>
        <div class="history-metrics"><div><small>BEST CITY</small><b style="color:${best ? palette[CITIES.indexOf(best.city)] : '#e4e9f1'}">${best ? compactSilver(best.avgPrice) : '—'}</b><span>${best ? escapeHtml(best.city) : 'No price data'}</span></div><div><small>WORST CITY</small><b style="color:${worst ? palette[CITIES.indexOf(worst.city)] : '#e4e9f1'}">${worst ? compactSilver(worst.avgPrice) : '—'}</b><span>${worst ? escapeHtml(worst.city) : 'No price data'}</span></div><div><small>CROSS-CITY AVG</small><b>${weightedAverage ? compactSilver(weightedAverage) : '—'}</b><span>${active.length} cities</span></div><div><small>PRICE SPREAD</small><b class="metric-orange">${best && worst ? `${priceSpread.toFixed(0)}%` : '—'}</b><span>${best && worst ? `${escapeHtml(best.city)} vs ${escapeHtml(worst.city)}` : 'No comparison'}</span></div><div><small>MOST LIQUID</small><b style="color:${palette[CITIES.indexOf(liquid.city)]}">${liquid.units ? `${compactSilver(liquid.units / 28)}/d` : '—'}</b><span>${liquid.units ? escapeHtml(liquid.city) : 'No sales data'}</span></div><div><small>CITIES W/ DATA</small><b class="metric-blue">${active.length} / ${CITIES.length}</b><span>28-day view</span></div></div>
      </div></div>
    <section class="panel current-prices-panel"><div class="panel-head"><div><div class="eyebrow">LATEST AVAILABLE SNAPSHOT</div><h2>Current order prices by city</h2></div><span class="subtle">Prices refresh from the latest API records</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>CITY</th><th>SELL FROM</th><th>BUY UP TO</th><th>LAST SELL DATA UPDATE</th></tr></thead><tbody>${priceRows}</tbody></table></div><div class="data-footnote">History sales rate is calculated from Albion Online Data's daily item_count values. It estimates units traded, not the number of individual orders; city coverage depends on player uploads.</div></section>`;
  target.querySelectorAll('[data-history-city]').forEach((button) => button.onclick = () => {
    selectedHistoryCity = button.dataset.historyCity;
    renderHistory(target, id, priceData, historyData, historyError);
  });
}

function ledgerHTML() {
  const total = getTotalProfit();
  const invested = ledger.reduce((sum, trade) => sum + trade.buy * trade.qty, 0);
  const rows = ledger.map((trade, index) => {
    const profit = trade.sell * trade.qty * (1 - trade.tax / 100) - trade.buy * trade.qty;
    return `<tr><td>${escapeHtml(trade.date)}</td><td><b>${escapeHtml(itemLabel(trade.item))}</b><small class="table-sub">${escapeHtml(itemInfo(trade.item).category)}</small></td><td>${fmt(trade.qty)}</td><td>${fmt(trade.buy)}</td><td>${fmt(trade.sell)}</td><td>${trade.tax}%</td><td class="${cls(profit)}">${profit >= 0 ? '+' : ''}${fmt(profit)}</td><td><button class="icon-button" data-delete="${index}" title="Delete trade">×</button></td></tr>`;
  }).join('');
  return `<div class="page-heading"><div><div class="eyebrow">PRIVATE TRADE JOURNAL</div><h1>Profit ledger</h1><p>Trade records remain in this browser and are not sent to a server.</p></div></div>
    <section class="history-stats ledger-stats"><div class="history-stat panel"><small>REALIZED NET PROFIT</small><strong class="${cls(total)}">${fmt(total)} <em>silver</em></strong><span>after recorded market tax</span></div><div class="history-stat panel"><small>CAPITAL INVESTED</small><strong>${fmt(invested)} <em>silver</em></strong><span>total recorded acquisition cost</span></div><div class="history-stat panel"><small>RETURN ON INVESTMENT</small><strong>${invested ? (total / invested * 100).toFixed(1) : '0.0'}<em>%</em></strong><span>${ledger.length} logged trades</span></div></section>
    <section class="panel ledger-panel"><div class="panel-head"><div><div class="eyebrow">ADD A TRANSACTION</div><h2>Record market activity</h2></div></div><div class="ledger-form"><label>Item<span class="ledger-picker">${itemPickerHTML('l-item', 'e.g. t4 bag')}</span></label><label>Quantity<input id="l-qty" type="number" min="1" value="1" class="control-input"></label><label>Buy / unit<input id="l-buy" type="number" min="0" class="control-input" placeholder="0"></label><label>Sell / unit<input id="l-sell" type="number" min="0" class="control-input" placeholder="0"></label><label>Market fee<select id="l-tax" class="control-input"><option value="6.5">6.5% · Premium</option><option value="10.5">10.5% · No Premium</option><option value="4">4% · Instant, Premium</option><option value="8">8% · Instant, No Premium</option></select></label><button class="button button-primary" id="l-add">＋ Add trade</button></div></section>
    <section class="panel ledger-panel"><div class="panel-head"><div><div class="eyebrow">TRADE HISTORY</div><h2>Recent activity</h2></div>${ledger.length ? '<button class="text-button danger-text" id="l-clear">Clear ledger</button>' : ''}</div><div class="table-wrap"><table class="data-table"><thead><tr><th>DATE</th><th>ITEM</th><th>QTY</th><th>BUY / UNIT</th><th>SELL / UNIT</th><th>FEE</th><th>NET PROFIT</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="8"><div class="empty-state">No trades recorded yet. Add a transaction above to start tracking realized profit.</div></td></tr>'}</tbody></table></div></section>`;
}
function bindLedger() {
  bindItemPicker('l-item');
  document.getElementById('l-add').onclick = () => {
    const item = pickedItemId('l-item');
    if (!item) { document.querySelector('#l-item .picker-input').focus(); return; }
    const qty = Number(document.getElementById('l-qty').value);
    const buy = Number(document.getElementById('l-buy').value);
    const sell = Number(document.getElementById('l-sell').value);
    const tax = Number(document.getElementById('l-tax').value);
    if (!item || qty <= 0 || buy < 0 || sell < 0 || !Number.isFinite(qty + buy + sell)) return;
    ledger.unshift({ date: new Date().toLocaleDateString(), item, qty, buy, sell, tax });
    localStorage.setItem('al_ledger', JSON.stringify(ledger));
    showView('ledger');
  };
  document.getElementById('l-clear')?.addEventListener('click', () => {
    if (confirm('Delete every saved trade from this browser?')) {
      ledger = [];
      localStorage.setItem('al_ledger', JSON.stringify(ledger));
      showView('ledger');
    }
  });
  document.querySelectorAll('[data-delete]').forEach((button) => button.onclick = () => {
    ledger.splice(Number(button.dataset.delete), 1);
    localStorage.setItem('al_ledger', JSON.stringify(ledger));
    showView('ledger');
  });
}

// ---- Recipe database (ao-bin-dumps items.json, loaded lazily the first time a calculator opens) ----
let RECIPES = null;
let recipeDbPromise = null;
let RECIPE_ITEMS = [];
function recipeCategory(uid, item = {}) {
  if (/UNIQUE|NONTRADABLE|TOKEN|QUEST|TUTORIAL|VANITY|PROTOTYPE|_DEBUG|SKIN/.test(uid)) return '';
  if (/^T\d_MEAL_/.test(uid)) return 'food';
  if (/^T\d_POTION_/.test(uid)) return 'potion';
  if (/^T\d_(PLANKS|METALBAR|LEATHER|CLOTH|STONEBLOCK)$/.test(uid)) return 'refining';
  if (/^T\d_(MAIN|2H)_/.test(uid)) return 'weapon';
  if (/^T\d_OFF_/.test(uid)) return 'offhand';
  if (/^T\d_(HEAD|ARMOR|SHOES)_/.test(uid)) return 'armor';
  if (/^T\d_(BAG|CAPE)/.test(uid)) return 'accessory';
  // Fallback on the game's own shop categories for items with unusual IDs
  if (!/^T\d_/.test(uid)) return '';
  const shop = String(item['@shopcategory'] || '').toLowerCase();
  const sub = String(item['@shopsubcategory1'] || '').toLowerCase();
  if (shop === 'consumables' && sub.includes('food')) return 'food';
  if (shop === 'consumables' && sub.includes('potion')) return 'potion';
  if (['melee', 'ranged', 'magic', 'tools'].includes(shop)) return 'weapon';
  if (shop === 'offhand') return 'offhand';
  if (shop === 'armor' || shop === 'gatherergear') return 'armor';
  if (shop === 'accessories') return 'accessory';
  return '';
}
const ARMOR_SETS = { CLOTH: ['Scholar', 'Cleric', 'Mage', 'Royal'], LEATHER: ['Mercenary', 'Hunter', 'Assassin', 'Royal'], PLATE: ['Soldier', 'Knight', 'Guardian', 'Royal'] };
function setNameOf(id, cat, group) {
  const base = String(id).split('@')[0].replace(/_LEVEL\d+$/, '');
  if (cat === 'armor') {
    const m = base.match(/_(CLOTH|LEATHER|PLATE)_SET(\d)/);
    if (m && ARMOR_SETS[m[1]][Number(m[2]) - 1]) return `${ARMOR_SETS[m[1]][Number(m[2]) - 1]} Set`;
    const g = base.match(/_GATHERER_([A-Z]+)/);
    if (g) return `${prettyLabel(g[1].toLowerCase())} Gatherer Set`;
    const name = cleanGeneralItemName(itemInfo(base).name).replace(/\s+(Armor|Jacket|Robe|Helmet|Hood|Cowl|Boots|Shoes|Sandals|Garb|Cap|Workboots|Workwear|Coat|Vest|Mask)$/i, '');
    return name ? `${name} Set` : 'Other';
  }
  return String(group || '').replace(/^[^·]*·\s*/, '') || 'Other';
}
const FOOD_GROUPS = { SOUP: '🥣 Soups', SALAD: '🥗 Salads', PIE: '🥧 Pies', ROAST: '🍗 Roasts', OMELETTE: '🍳 Omelettes', STEW: '🍲 Stews', SANDWICH: '🥪 Sandwiches' };
function recipeGroup(uid, cat, sub) {
  if (cat === 'food') { const w = uid.match(/_MEAL_([A-Z]+)/)?.[1] || ''; return FOOD_GROUPS[w] || `🍽 ${prettyLabel(w.toLowerCase())}`; }
  if (cat === 'potion') { const w = uid.match(/_POTION_([A-Z]+)/)?.[1] || ''; return `⚗ ${prettyLabel(w.toLowerCase())} Potions`; }
  if (cat === 'refining') return `↻ ${prettyLabel(uid.replace(/^T\d_/, '').toLowerCase())}`;
  return `${PROFIT_CATEGORIES[cat]} · ${prettyLabel(sub) || 'Other'}`;
}

// ---- Shared price cache so calculators and profit lists reuse the same market data ----
let PRICE_CACHE = new Map();
let PRICE_META = new Map(); // id -> { at, empty, sig } used to skip idle/unchanged items
let priceCacheRegion = '';
function cacheRows(id) { return PRICE_CACHE.get(id) || []; }
function priceSig(rows) { return rows.map((r) => `${r.city}:${r.sell_price_min}:${r.buy_price_max}`).sort().join('|'); }
// force: false = only missing, true = everything, 'smart' = skip items fetched <1 min ago
// and items with no listings anywhere (re-checked every 30 min)
async function fetchPricesCached(ids, force = false, onProgress) {
  if (priceCacheRegion !== region) { PRICE_CACHE = new Map(); PRICE_META = new Map(); priceCacheRegion = region; }
  const now = Date.now();
  const unique = [...new Set(ids)].filter(Boolean);
  const need = unique.filter((id) => {
    if (!PRICE_CACHE.has(id) || force === true) return true;
    if (force !== 'smart') return false;
    const meta = PRICE_META.get(id);
    if (!meta) return true;
    // Adaptive: every unchanged check doubles the wait (2, 4, 8, 16 min, max 30); a change resets it
    const wait = meta.empty ? 30 * 60000 : Math.min(30, 2 * 2 ** (meta.stable || 0)) * 60000;
    return now - meta.at >= wait;
  });
  const stats = { fetched: need.length, skipped: unique.length - need.length, changed: 0 };
  // Batch by encoded URL length (long enchanted IDs overflow server URL limits)
  const MAX_IDS_CHARS = 3800;
  const chunks = [];
  let cur = [], len = 0;
  for (const id of need) {
    const l = encodeURIComponent(id).length + 1;
    if (cur.length && (len + l > MAX_IDS_CHARS || cur.length >= 250)) { chunks.push(cur); cur = []; len = 0; }
    cur.push(id); len += l;
  }
  if (cur.length) chunks.push(cur);
  let total = chunks.length;
  let done = 0, failed = 0;
  const store = (chunk, data) => {
    const fresh = new Map(chunk.map((id) => [id, []]));
    data.forEach((row) => fresh.get(row.item_id)?.push(row));
    const at = Date.now();
    fresh.forEach((rows, id) => {
      const sig = priceSig(rows);
      const old = PRICE_META.get(id);
      const empty = !rows.some((r) => r.sell_price_min > 0 || r.buy_price_max > 0);
      const same = old && old.sig === sig;
      PRICE_META.set(id, { at, empty, sig, stable: same ? Math.min(4, (old.stable || 0) + 1) : 0 });
      if (same && PRICE_CACHE.has(id)) return; // unchanged: leave item untouched
      if (old) stats.changed++;
      PRICE_CACHE.set(id, rows);
    });
  };
  while (chunks.length) {
    const chunk = chunks.shift();
    try {
      store(chunk, await fetchPrices(chunk, 1));
    } catch (error) {
      if (chunk.length > 1) {
        // Split a failing batch and retry the halves instead of aborting the whole scan
        const mid = Math.ceil(chunk.length / 2);
        chunks.unshift(chunk.slice(0, mid), chunk.slice(mid));
        total += 1;
        continue;
      }
      failed++;
      console.warn(`Price fetch failed for ${chunk[0]}:`, error);
    }
    done++;
    onProgress?.(done, total);
  }
  if (failed && failed === need.length) throw new Error('Market API unavailable — no prices could be loaded');
  return stats;
}
function buyQuote(id) {
  const row = bestBuy(cacheRows(id), id);
  return { price: row?.sell_price_min || 0, city: row?.city || 'No price data' };
}
function sellQuoteFor(id, opts) {
  const rows = cacheRows(id).filter((row) => row.sell_price_min > 0 && row.city !== 'Black Market');
  const row = opts.autoSell ? rows.reduce((best, r) => !best || r.sell_price_min > best.sell_price_min ? r : best, null) : rows.find((r) => r.city === opts.sellCity);
  return { price: row?.sell_price_min || 0, city: row?.city || (opts.autoSell ? 'No price data' : opts.sellCity) };
}
const DEFAULT_PROFIT_OPTS = { bonus: 18, buyFee: 0, sellFee: 4, stationTax: 0, autoSell: true, sellCity: 'Caerleon' };
function craftProfit(id, recipe, opts, overrides = {}) {
  const rrr = 1 - 1 / (1 + opts.bonus / 100);
  const lines = recipe.resources.map((r) => {
    const quote = overrides[r.id] != null ? { price: overrides[r.id], city: 'Manual' } : buyQuote(r.id);
    return { ...r, ...quote, cost: r.count * quote.price * (r.returns ? 1 - rrr : 1) * (1 + opts.buyFee / 100) };
  });
  const sell = overrides.__output != null ? { price: overrides.__output, city: 'Manual' } : sellQuoteFor(id, opts);
  const totalCost = lines.reduce((sum, line) => sum + line.cost, 0) + stationFeeFor(id, recipe, opts.stationTax || 0) + recipe.silver;
  const value = recipe.amount * sell.price * (1 - opts.sellFee / 100);
  const net = value - totalCost;
  return { rrr, lines, sell, totalCost, value, net, margin: totalCost ? (net / totalCost) * 100 : 0, missing: lines.filter((l) => !l.price).length + (sell.price ? 0 : 1) };
}
function categoryRecipeItems(cats) { return RECIPE_ITEMS.filter((item) => cats.includes(item.cat)); }
// Base items plus every enchanted variant (.1–.4) that has its own recipe
function profitVariantItems(cats) {
  const out = [];
  for (const item of categoryRecipeItems(cats)) {
    out.push(item);
    for (let lvl = 1; lvl <= 4; lvl++) {
      const id = enchantedId(item.id, lvl);
      if (RECIPES?.has(id)) out.push({ ...item, id });
    }
  }
  return out;
}
// Flag suspicious listings: huge margin, or sell price far above the other cities
function manipulationRisk(r) {
  const others = cacheRows(r.id).filter((row) => row.sell_price_min > 0 && row.city !== 'Black Market' && row.city !== r.sell.city).map((row) => row.sell_price_min).sort((a, b) => a - b);
  const median = others.length ? others[Math.floor(others.length / 2)] : 0;
  return r.margin >= 150 || (median > 0 && r.sell.price >= median * 3);
}
async function scanCategoryPrices(cats, force, onProgress) {
  await loadRecipeDatabase();
  const items = profitVariantItems(cats);
  const ids = new Set();
  items.forEach((item) => { ids.add(item.id); RECIPES.get(item.id)?.resources.forEach((r) => ids.add(r.id)); });
  await fetchPricesCached([...ids], force, onProgress);
  return items;
}
function profitRows(cats, opts) {
  return profitVariantItems(cats).map((item) => {
    const recipe = RECIPES.get(item.id);
    if (!recipe) return null;
    const result = craftProfit(item.id, recipe, opts);
    const row = { ...item, recipe, ...result };
    row.risky = !result.missing && manipulationRisk(row);
    return row;
  }).filter(Boolean);
}
function tierPillHTML(id) {
  const [t, ench] = tierOf(id).split('.');
  const e = Number(ench || 0);
  return `<span class="tier-pill">${escapeHtml(t)}</span>`;
}
function enchPillHTML(id) {
  const e = Number(tierOf(id).split('.')[1] || 0);
  return `<span class="ench-pill ench-${e}">.${e}</span>`;
}
function tierFilterHTML(id) {
  return `<select id="${id}" class="calc-input"><option value="">All tiers</option>${[1, 2, 3, 4, 5, 6, 7, 8].map((t) => `<option value="T${t}">Tier ${t}</option>`).join('')}</select>`;
}
function enchFilterHTML(id) {
  return `<select id="${id}" class="calc-input"><option value="">All enchants</option>${[0, 1, 2, 3, 4].map((e) => `<option value="${e}">Enchant .${e}</option>`).join('')}</select>`;
}
function profitTableHTML(rows, { sort = 'profit', showLosses = true, limit = Infinity, showCat = false, tier = '', ench = '', pageKey = '', pageSize = 25 } = {}) {
  if (tier) rows = rows.filter((r) => tierOf(r.id).split('.')[0] === tier);
  if (ench !== '') rows = rows.filter((r) => String(Number(tierOf(r.id).split('.')[1] || 0)) === ench);
  let list = showLosses ? rows : rows.filter((r) => !r.missing && r.net > 0);
  const completeFirst = (a, b) => Number(Boolean(a.missing)) - Number(Boolean(b.missing));
  const sorters = { profit: (a, b) => completeFirst(a, b) || b.net - a.net, margin: (a, b) => completeFirst(a, b) || b.margin - a.margin, name: (a, b) => itemLabel(a.id).replace(/^T[\d.]+ /, '').localeCompare(itemLabel(b.id).replace(/^T[\d.]+ /, '')), tier: (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }) };
  list = [...list].sort(sorters[sort] || sorters.profit).slice(0, limit);
  if (!list.length) return `<div class="calc-empty big">${rows.length ? 'No profitable crafts at current prices. Enable “Show losses” to include negative-profit items.' : 'No priced crafts match these filters yet. Check the tier/enchantment selection or scan prices again.'}</div>`;
  let pager = '';
  let offset = 0;
  if (pageKey) {
    const total = list.length;
    const pages = Math.ceil(total / pageSize);
    const page = Math.min(Math.max(0, profitPages[pageKey] || 0), pages - 1);
    profitPages[pageKey] = page;
    offset = page * pageSize;
    list = list.slice(offset, offset + pageSize);
    pager = pagerHTML(pageKey, page, pages, total);
  }
  return pager + profitTableBody(list, showCat, offset) + pager;
}
function profitTableBody(list, showCat, offset) {
  return `<table class="data-table profit-table"><thead><tr><th>#</th><th>TIER</th><th>ENCHANTMENT LEVEL</th><th>ITEM</th>${showCat ? '<th>SET</th>' : ''}<th>COST / BATCH</th><th>SELL</th><th>PROFIT / BATCH</th><th>MARGIN</th></tr></thead><tbody>${list.map((r, i) => `<tr class="profit-row" data-craft-item="${escapeHtml(r.id)}" data-craft-cat="${r.cat}"><td>${offset + i + 1}</td><td>${tierPillHTML(r.id)}</td><td>${enchPillHTML(r.id)}</td><td><span class="profit-item"><img src="${itemIconUrl(r.id)}" alt="" loading="lazy"><span><b>${escapeHtml(itemLabel(r.id))}</b><small>×${r.recipe.amount} per batch</small></span></span></td>${showCat ? `<td><b>${escapeHtml(r.set || r.group)}</b>${r.group && r.set && String(r.group).trim().toLowerCase() !== String(r.set).trim().toLowerCase() ? `<small class="table-sub">${escapeHtml(r.group)}</small>` : ''}</td>` : ''}<td>${r.missing ? '—' : fmt(r.totalCost)}</td><td>${r.sell.price ? `${fmt(r.sell.price)} <small>${escapeHtml(r.sell.city)}</small>` : '—'}</td><td class="${r.missing ? '' : cls(r.net)}">${r.missing ? '—' : `${r.net >= 0 ? '+' : ''}${fmt(r.net)}`}</td><td class="${r.missing ? '' : cls(r.margin)}">${r.missing ? `<span class="price-missing" title="Missing live prices for ${r.missing} recipe component${r.missing === 1 ? '' : 's'}">No price</span>` : `${r.margin.toFixed(1)}%${r.risky ? '<span class="risk-pill" title="Margin or sell price is unusually high compared to other cities. This listing may be manipulated or very thin — check volume before crafting.">⚠ Possible manipulation</span>' : ''}`}</td></tr>`).join('')}</tbody></table>`;
}
const CAT_TO_MODE = { food: 'food', potion: 'potion', refining: 'refining', weapon: 'craft', armor: 'craft', offhand: 'craft', accessory: 'craft' };
let pendingCalcItem = '';
function asList(value) { return value == null ? [] : Array.isArray(value) ? value : [value]; }
// ---- Station usage fee, as the game computes it (item values from ao-bin-dumps items.json) ----
// Nutrition used per craft = item value × 0.1125; the station tax is silver per 100 nutrition.
const ITEM_VALUES = new Map();
const ITEM_WEIGHTS = new Map();
function resourceItemValue(id) {
  const [base, lvlStr] = String(id).split('@');
  const lvl = Number(lvlStr || 0);
  if (ITEM_VALUES.has(id)) return ITEM_VALUES.get(id);
  const plain = base.replace(/_LEVEL\d+$/, '');
  if (ITEM_VALUES.has(plain)) return ITEM_VALUES.get(plain) * 2 ** lvl;
  const tier = Number(base.match(/^T(\d)/)?.[1] || 0);
  return tier ? 2 ** (tier + lvl) : 0; // refined resources: T4 = 16, doubling per tier/enchant
}
function recipeItemValue(id, recipe) {
  // Item value is per unit; a batch that yields N units costs N × value (e.g. Roast Pork ×10 @ 576).
  const amount = Math.max(1, recipe.amount || 1);
  if (ITEM_VALUES.has(id)) return ITEM_VALUES.get(id) * amount;
  // Enchanted food/potions keep the base item's value in game (Roast Pork .0 and .1 are both 576),
  // so the extra enchant ingredient doesn't raise the station fee.
  const baseId = String(id).split('@')[0].replace(/_LEVEL\d+$/, '');
  if (baseId !== id && /_(MEAL|POTION|FISHSAUCE|ALCHEMY)/.test(baseId) && ITEM_VALUES.has(baseId)) return ITEM_VALUES.get(baseId) * amount;
  return recipe.resources.reduce((sum, r) => sum + r.count * resourceItemValue(r.id), 0);
}
function stationFeeFor(id, recipe, stationTax) {
  return recipeItemValue(id, recipe) * 0.1125 * (Math.max(0, stationTax) / 100);
}
let profitPages = {};
function pagerHTML(key, page, pages, total) {
  if (pages <= 1) return '';
  const btn = (p, label, dis = false) => `<button type="button" class="button pager-btn ${p === page ? 'active' : ''}" data-page="${p}" data-pager="${key}" ${dis ? 'disabled' : ''}>${label}</button>`;
  const nums = [];
  for (let p = 0; p < pages; p++) if (p === 0 || p === pages - 1 || Math.abs(p - page) <= 2) nums.push(p); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return `<div class="pager">${btn(page - 1, '‹ Prev', page === 0)}${nums.map((p) => p === '…' ? '<span class="pager-gap">…</span>' : btn(p, p + 1)).join('')}${btn(page + 1, 'Next ›', page >= pages - 1)}<span class="subtle">${fmt(total)} items</span></div>`;
}
function parseRecipe(requirements) {
  const req = asList(requirements).find((entry) => entry && entry.craftresource);
  if (!req) return null;
  const resources = asList(req.craftresource).filter((res) => res && res['@uniquename']).map((res) => {
    const lvl = Number(res['@enchantmentlevel']) || 0;
    const uid = res['@uniquename'];
    return { id: uid.includes('@') || !lvl ? uid : `${uid}@${lvl}`, count: Number(res['@count']) || 1, returns: res['@maxreturnamount'] !== '0' };
  });
  if (!resources.length) return null;
  return { amount: Number(req['@amountcrafted']) || 1, silver: Number(req['@silver']) || 0, focus: Number(req['@craftingfocus']) || 0, resources };
}
function loadRecipeDatabase() {
  if (RECIPES) return Promise.resolve(RECIPES);
  if (!recipeDbPromise) {
    recipeDbPromise = fetch('https://raw.githubusercontent.com/ao-data/ao-bin-dumps/master/items.json')
      .then((response) => { if (!response.ok) throw new Error(`Recipe data returned ${response.status}`); return response.json(); })
      .then((data) => {
        const map = new Map();
        const list = [];
        for (const [key, value] of Object.entries(data?.items || {})) {
          if (key.startsWith('@')) continue;
          for (const item of asList(value)) {
            const uid = item?.['@uniquename'];
            if (!uid) continue;
            if (Number(item['@itemvalue']) > 0) ITEM_VALUES.set(uid, Number(item['@itemvalue']));
            if (Number(item['@weight']) > 0) ITEM_WEIGHTS.set(uid, Number(item['@weight']));
            const meta = { station: item['@craftingcategory'] || item['@shopsubcategory1'] || item['@shopcategory'] || '', sub: item['@shopsubcategory1'] || '' };
            const base = parseRecipe(item.craftingrequirements);
            if (base) {
              map.set(uid, { ...base, ...meta });
              const cat = recipeCategory(uid, item);
              if (cat && !uid.includes('@')) { const group = recipeGroup(uid, cat, meta.sub); list.push({ id: uid, cat, group, set: setNameOf(uid, cat, group) }); }
            }
            for (const ench of asList(item.enchantments?.enchantment)) {
              const lvl = ench?.['@enchantmentlevel'];
              const recipe = parseRecipe(ench?.craftingrequirements);
              if (Number(lvl) > 0 && Number(ench['@itemvalue']) > 0) ITEM_VALUES.set(`${uid}@${lvl}`, Number(ench['@itemvalue']));
              if (!lvl || !recipe) continue;
              map.set(`${uid}@${lvl}`, { ...recipe, ...meta });
              if (!uid.includes('_LEVEL')) map.set(`${uid}_LEVEL${lvl}@${lvl}`, { ...recipe, ...meta });
            }
          }
        }
        list.sort((a, b) => a.group.localeCompare(b.group) || Number(a.id.match(/^T(\d)/)?.[1] || 0) - Number(b.id.match(/^T(\d)/)?.[1] || 0) || itemLabel(a.id).localeCompare(itemLabel(b.id)));
        RECIPE_ITEMS = list;
        RECIPES = map;
        return map;
      })
      .catch((error) => { recipeDbPromise = null; throw error; });
  }
  return recipeDbPromise;
}
function enchantedId(baseId, level) {
  const base = String(baseId).split('@')[0].replace(/_LEVEL\d+$/, '');
  if (!level) return base;
  const levelId = `${base}_LEVEL${level}@${level}`;
  return ITEM_MAP.has(levelId) ? levelId : `${base}@${level}`;
}
function prettyLabel(text) { return String(text || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()); }
function signedCompact(value) {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  const body = abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(2)}m` : abs >= 1_000 ? `${(abs / 1_000).toFixed(1)}k` : Math.round(abs).toLocaleString('en-US');
  return `${n < 0 ? '−' : '+'}${body}`;
}
function itemIconUrl(id) { return `https://render.albiononline.com/v1/item/${encodeURIComponent(id)}.png?size=64`; }

let calcState = null;
const CALC_WORDS = { craft: { verb: 'Craft', place: 'Crafting Station City', city: 'Craft city' }, refining: { verb: 'Refine', place: 'Refining Station City', city: 'Refine city' }, food: { verb: 'Cook', place: 'Cooking Station City', city: 'Cook city' }, potion: { verb: 'Brew', place: 'Alchemy Station City', city: 'Brew city' } };
function calcToggle(id, label, sub = '', checked = false) {
  return `<label class="calc-toggle"><input type="checkbox" id="${id}" ${checked ? 'checked' : ''}><i class="calc-knob"></i><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><em class="calc-onoff"></em></label>`;
}
function calcSeg(id, options, active) {
  return `<div class="calc-seg" id="${id}">${options.map(([value, label]) => `<button type="button" data-v="${value}" class="${String(value) === String(active) ? 'active' : ''}">${label}</button>`).join('')}</div>`;
}
function craftHTML(mode = 'craft') {
  const config = CALCULATORS[mode] || CALCULATORS.craft;
  const markets = CITIES.filter((city) => city !== 'Black Market');
  const cityOptions = (selected) => markets.map((city) => `<option ${city === selected ? 'selected' : ''}>${city}</option>`).join('');
  return `<div class="calc-page">
    <div class="calc-head"><div><div class="eyebrow">${config.label}</div><h1>${config.title}</h1></div><div class="calc-head-actions"><span class="data-badge">LIVE · ${HOSTS[region].toUpperCase()}</span><button class="calc-scan" id="cx-scan" type="button">↻ Scan Prices</button></div></div>
    <div class="calc-grid"><div class="calc-left">
      <section class="calc-card"><div class="calc-label">SELECT ${config.noun.toUpperCase()} TO CRAFT</div><div class="calc-combo" id="cx-combo"><input type="hidden" id="cx-item" value=""><input id="cx-item-search" class="calc-input" type="text" autocomplete="off" placeholder="Loading ${config.noun} list…"><span class="calc-combo-caret">▾</span><div class="calc-combo-list hidden" id="cx-item-list"></div></div>
        <div class="calc-label">ENCHANTMENT LEVEL</div>${calcSeg('cx-ench', [[0, '.0'], [1, '.1'], [2, '.2'], [3, '.3']], 0)}
        <div class="calc-info" id="cx-info">Pick an item to load its recipe.</div></section>
      <section class="calc-card"><div class="calc-label">SETTINGS</div>
        ${calcToggle('cx-focus', 'Use Focus', 'Adds the focus resource return bonus')}
        <div class="calc-field-title">Focus Cost Efficiency</div><input id="cx-fce" class="calc-input" type="number" min="0" max="60000" step="100" value="0" placeholder="e.g. 25000">
        <small class="subtle">From your Destiny Board mastery + specs. Every 10,000 points halves focus cost.</small>
        <div class="calc-field-title">Quantity (batches)</div><div class="calc-qty">${calcSeg('cx-qty-seg', [[1, '1'], [10, '10'], [100, '100']], 100)}<input id="cx-qty" class="calc-input" type="number" min="1" value="100"></div>
        <label class="calc-check"><input type="checkbox" id="cx-autosell"><span>⚡ Auto Best Sell</span><small>auto-picks best sell city</small></label>
        <div class="calc-small-label">${CALC_WORDS[mode].place}</div><select id="cx-cook" class="calc-input">${cityOptions('Brecilien')}</select>
        <div class="calc-small-label">City specialty bonus</div>${calcSeg('cx-spec', mode === 'refining' ? [[0, 'None'], [40, '+40% refining city']] : [[0, 'None'], [15, '+15% specialty city']], 0)}
        <div class="calc-small-label">Sell Output To</div><select id="cx-sell" class="calc-input">${cityOptions('Brecilien')}</select>
        <div class="calc-field-title">Station Tax</div><div class="calc-fee"><input id="cx-fee" class="calc-input" type="number" min="0" value="0" placeholder="e.g. 400"><span>per 100 nutrition</span></div>
        <small class="subtle" id="cx-fee-note">Enter the tax shown on the station in-game. The silver fee per batch is calculated from the item's value automatically.</small>
        <div class="calc-box"><b>☀ Daily Crafting Bonus</b>${calcSeg('cx-daily', [[0, 'None'], [10, '+10%'], [20, '+20%']], 0)}<small id="cx-rrr-note">Adds +10% or +20% production bonus, which raises your resource return rate.</small></div>
        <div class="calc-fees-head"><span class="calc-field-title">Market Order Fees</span><label class="calc-mini-toggle"><input type="checkbox" id="cx-premium" checked><i class="calc-knob"></i>Premium</label></div>
        ${calcToggle('cx-buyfee', 'Buy Order Fee (2.5%)')}
        ${calcToggle('cx-sellfee', '<span id="cx-sellfee-label">Sell Order Fee (4% + 2.5%)</span>')}
      </section>
      <section class="calc-card"><div class="calc-card-head"><h3>Prices</h3><button class="calc-icon-btn" id="cx-refresh" type="button" title="Refresh prices">↻</button></div><div id="cx-prices"><div class="calc-empty">Pick an item to load its ingredients.</div></div></section>
    </div><div class="calc-right"><section class="calc-card" id="cx-results"></section></div></div>
    <section class="calc-card calc-all"><div class="calc-all-head"><h3>📊 All ${config.plural} Profits</h3><select id="cx-all-sort" class="calc-input"><option value="profit">Best Profit ↓</option><option value="margin">Best Margin ↓</option><option value="tier">Tier</option><option value="name">Name</option></select>${tierFilterHTML('cx-all-tier')}${enchFilterHTML('cx-all-ench')}<label class="calc-mini-check"><input type="checkbox" id="cx-all-losses" checked> Show losses</label><span class="calc-all-status" id="cx-all-status"></span></div><div id="cx-all" class="table-wrap"><div class="calc-empty big">Click <b>Scan Prices</b> to load profit data.</div></div></section></div>`;
}
function bindCalculatorItemFields(container = document) {
  container.querySelectorAll('.calculator-item-name').forEach((input) => {
    const control = input.closest('.item-tier-control');
    const select = control?.querySelector('.calculator-item-tier');
    const suggestions = control?.querySelector('.calculator-item-suggestions');
    if (!select || !suggestions || input.dataset.tierBound) return;
    input.dataset.tierBound = 'true';
    input.addEventListener('input', () => {
      delete input.dataset.selectedItemId;
      updateCalculatorTier(input, select);
      renderCalculatorSuggestions(input, select, suggestions);
    });
    input.addEventListener('focus', () => renderCalculatorSuggestions(input, select, suggestions));
    input.addEventListener('keydown', (event) => {
      const firstOption = suggestions.querySelector('[data-calculator-item]');
      if (event.key === 'ArrowDown' && firstOption && !suggestions.classList.contains('hidden')) {
        event.preventDefault();
        firstOption.focus();
      } else if (event.key === 'Enter' && firstOption && !suggestions.classList.contains('hidden')) {
        event.preventDefault();
        firstOption.click();
      } else if (event.key === 'Escape') suggestions.classList.add('hidden');
    });
    input.addEventListener('change', () => {
      updateCalculatorTier(input, select);
      renderCalculatorSuggestions(input, select, suggestions);
    });
    select.addEventListener('change', () => {
      delete input.dataset.selectedItemId;
      renderCalculatorSuggestions(input, select, suggestions);
    });
    suggestions.addEventListener('mousedown', (event) => event.preventDefault());
    suggestions.addEventListener('click', (event) => {
      const option = event.target.closest('[data-calculator-item]');
      if (!option) return;
      const item = allItems().find((entry) => entry.id === option.dataset.calculatorItem);
      if (!item) return;
      const family = findItemFamily(item.id);
      input.value = cleanGeneralItemName(item.name);
      input.dataset.selectedItemId = item.id;
      select.innerHTML = tierSelectOptions(family, item.id);
      select.value = item.id;
      suggestions.classList.add('hidden');
      input.dispatchEvent(new CustomEvent('itempicked'));
    });
    input.closest('.calculator-name-wrap')?.addEventListener('focusout', (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setTimeout(() => suggestions.classList.add('hidden'), 100);
    });
    updateCalculatorTier(input, select, input.dataset.initialId || '');
  });
}
function bindCraft(mode) {
  const view = document.getElementById('view-root');
  const byId = (id) => document.getElementById(id);
  calcState = { mode, ench: 0, spec: 0, daily: 0, recipe: null, itemId: '', overrides: {}, serial: 0, loadingPrices: false, error: '', scanned: false };
  const search = byId('cx-item-search');
  const list = byId('cx-item-list');
  const openList = (term) => { if (!RECIPES) return; renderCalculatorItemList(mode, term); list.classList.remove('hidden'); };
  search.addEventListener('focus', () => { search.select(); openList(''); list.querySelector('.calc-combo-option.active')?.scrollIntoView({ block: 'center' }); });
  search.addEventListener('input', () => { openList(search.value); list.scrollTop = 0; });
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') { event.preventDefault(); list.querySelector('[data-combo-item]')?.click(); }
    if (event.key === 'Escape') { list.classList.add('hidden'); search.blur(); }
  });
  search.addEventListener('blur', () => setTimeout(() => {
    list.classList.add('hidden');
    if (byId('cx-item')?.value) search.value = itemLabel(byId('cx-item').value);
  }, 150));
  byId('cx-combo').querySelector('.calc-combo-caret').addEventListener('click', () => search.focus());
  list.addEventListener('mousedown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const option = event.target.closest('[data-combo-item]');
    if (option) { selectCalculatorItem(option.dataset.comboItem); search.blur(); }
  });
  ['cx-all-sort', 'cx-all-losses', 'cx-all-tier', 'cx-all-ench'].forEach((id) => byId(id).addEventListener('change', () => { profitPages[`cx-${mode}`] = 0; renderCalculatorAllProfits(); }));
  byId('cx-all').addEventListener('click', (event) => {
    const pg = event.target.closest('[data-pager]');
    if (pg) { profitPages[pg.dataset.pager] = Number(pg.dataset.page); renderCalculatorAllProfits(); byId('cx-all').closest('.calc-all')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    const row = event.target.closest('[data-craft-item]');
    if (!row) return;
    selectCalculatorItem(row.dataset.craftItem);
    view.scrollTo?.({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  loadRecipeDatabase().then(() => {
    if (calcState?.mode !== mode || !byId('cx-item')) return;
    populateCalculatorItems(mode);
    if (pendingCalcItem && RECIPES.has(pendingCalcItem)) { const id = pendingCalcItem; pendingCalcItem = ''; selectCalculatorItem(id); }
    scanCalculatorCategory(false);
  }).catch((error) => {
    if (byId('cx-item-search')) byId('cx-item-search').placeholder = `Couldn't load recipes (${error.message})`;
  });
  const bindSeg = (id, onPick) => view.querySelectorAll(`#${id} button`).forEach((button) => button.addEventListener('click', () => {
    view.querySelectorAll(`#${id} button`).forEach((other) => other.classList.toggle('active', other === button));
    onPick(Number(button.dataset.v));
  }));
  bindSeg('cx-ench', (v) => { calcState.ench = v; loadCalculatorRecipe(); });
  bindSeg('cx-spec', (v) => { calcState.spec = v; renderCalculatorPriceList(); renderCalculatorResults(); });
  bindSeg('cx-daily', (v) => { calcState.daily = v; renderCalculatorPriceList(); renderCalculatorResults(); });
  byId('cx-focus').addEventListener('change', updateReturnNote);
  byId('cx-fce').addEventListener('input', renderCalculatorResults);
  updateReturnNote();
  bindSeg('cx-qty-seg', (v) => { byId('cx-qty').value = String(v); renderCalculatorResults(); });
  byId('cx-qty').addEventListener('input', () => {
    view.querySelectorAll('#cx-qty-seg button').forEach((b) => b.classList.toggle('active', b.dataset.v === byId('cx-qty').value));
    renderCalculatorResults();
  });
  byId('cx-fee').addEventListener('input', () => renderCalculatorResults());
  byId('cx-cook').addEventListener('change', applyAutoCityBonus);
  ['cx-focus', 'cx-autosell', 'cx-cook', 'cx-sell', 'cx-premium', 'cx-buyfee', 'cx-sellfee'].forEach((id) => byId(id).addEventListener('change', () => {
    byId('cx-sellfee-label').textContent = `Sell Order Fee (${byId('cx-premium').checked ? 4 : 8}% + 2.5%)`;
    byId('cx-sell').disabled = byId('cx-autosell').checked;
    renderCalculatorPriceList();
    renderCalculatorResults();
  }));
  byId('cx-refresh').onclick = () => fetchCalculatorPrices(true);
  byId('cx-scan').onclick = () => { fetchCalculatorPrices(true); scanCalculatorCategory(true); };
  byId('cx-prices').addEventListener('input', (event) => {
    const field = event.target.closest('[data-price-for]');
    if (!field) return;
    if (field.value === '') delete calcState.overrides[field.dataset.priceFor];
    else calcState.overrides[field.dataset.priceFor] = Math.max(0, Number(field.value) || 0);
    renderCalculatorResults();
  });
  renderCalculatorResults();
}
function populateCalculatorItems(mode) {
  const search = document.getElementById('cx-item-search');
  if (!search) return;
  search.placeholder = `— Type or pick a ${CALCULATORS[mode].noun} —`;
  const current = document.getElementById('cx-item').value;
  if (current && document.activeElement !== search) search.value = itemLabel(current);
  renderCalculatorItemList(mode, '');
}
function renderCalculatorItemList(mode, term) {
  const list = document.getElementById('cx-item-list');
  if (!list) return;
  const needle = normalizeSearch(term);
  const words = needle ? needle.split(' ') : [];
  const current = document.getElementById('cx-item').value;
  const groups = new Map();
  categoryRecipeItems(CALCULATORS[mode].cats).forEach((item) => {
    if (words.length) {
      const hay = normalizeSearch(`${itemLabel(item.id)} ${item.group} ${itemInfo(item.id).name}`);
      if (!words.every((w) => hay.includes(w))) return;
    }
    if (!groups.has(item.group)) groups.set(item.group, []);
    groups.get(item.group).push(item);
  });
  list.innerHTML = groups.size ? [...groups.entries()].map(([group, items]) => `<div class="calc-combo-group">${escapeHtml(group)}</div>${items.map((item) => `<button type="button" class="calc-combo-option ${item.id === current ? 'active' : ''}" data-combo-item="${escapeHtml(item.id)}"><img src="${itemIconUrl(item.id)}" alt="" loading="lazy">${escapeHtml(itemLabel(item.id))}</button>`).join('')}`).join('') : `<div class="calc-combo-empty">No ${escapeHtml(CALCULATORS[mode].noun)} matches “${escapeHtml(term)}”.</div>`;
}
function selectCalculatorItem(id) {
  const lvl = Number(String(id).match(/@(\d)/)?.[1] || 0);
  id = String(id).split('@')[0].replace(/_LEVEL\d+$/, '');
  if (calcState) calcState.ench = lvl;
  document.querySelectorAll('#cx-ench button').forEach((b) => b.classList.toggle('active', Number(b.dataset.v) === lvl));
  document.getElementById('cx-item').value = id;
  document.getElementById('cx-item-search').value = itemLabel(id);
  document.getElementById('cx-item-list').classList.add('hidden');
  loadCalculatorRecipe();
}
function calcOptsFromDom() {
  const byId = (id) => document.getElementById(id);
  const st = calcState;
  return {
    bonus: 18 + (byId('cx-focus').checked ? 59 : 0) + (st?.spec || 0) + (st?.daily || 0),
    buyFee: byId('cx-buyfee').checked ? 2.5 : 0,
    sellFee: (byId('cx-premium').checked ? 4 : 8) + (byId('cx-sellfee').checked ? 2.5 : 0),
    stationTax: Math.max(0, Number(byId('cx-fee').value) || 0),
    autoSell: byId('cx-autosell').checked,
    sellCity: byId('cx-sell').value
  };
}
function updateReturnNote() {
  const note = document.getElementById('cx-rrr-note');
  if (!note || !calcState) return;
  const opts = calcOptsFromDom();
  const parts = ['18% city', document.getElementById('cx-focus').checked ? '59% focus' : '', calcState.spec ? `${calcState.spec}% specialty` : '', calcState.daily ? `${calcState.daily}% daily` : ''].filter(Boolean);
  note.innerHTML = `Production bonus <b>${opts.bonus}%</b> (${parts.join(' + ')}) → resource return rate <b class="pos">${((1 - 1 / (1 + opts.bonus / 100)) * 100).toFixed(1)}%</b>`;
}
function calcSellQuote(st) {
  if (st.overrides.__output != null) return { price: st.overrides.__output, city: 'Manual' };
  return sellQuoteFor(st.itemId, calcOptsFromDom());
}
function calcIngredientQuote(st, id) {
  if (st.overrides[id] != null) return { price: st.overrides[id], city: 'Manual' };
  return buyQuote(id);
}
async function scanCalculatorCategory(force) {
  const st = calcState;
  if (!st) return;
  const status = document.getElementById('cx-all-status');
  const cats = CALCULATORS[st.mode].cats;
  if (status) status.textContent = 'Scanning prices…';
  try {
    await scanCategoryPrices(cats, force, (done, total) => { const s = document.getElementById('cx-all-status'); if (s && calcState === st) s.textContent = `Scanning ${done}/${total}…`; });
    if (calcState !== st) return;
    st.scanned = true;
    const s = document.getElementById('cx-all-status');
    if (s) s.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    renderCalculatorAllProfits();
    if (st.recipe) { renderCalculatorPriceList(); renderCalculatorResults(); }
  } catch (error) {
    const s = document.getElementById('cx-all-status');
    if (s && calcState === st) s.textContent = `Scan failed: ${error.message}`;
  }
}
function renderCalculatorAllProfits() {
  const st = calcState;
  const box = document.getElementById('cx-all');
  if (!st || !box || !st.scanned) return;
  const rows = profitRows(CALCULATORS[st.mode].cats, calcOptsFromDom());
  box.innerHTML = profitTableHTML(rows, { tier: document.getElementById('cx-all-tier').value, ench: document.getElementById('cx-all-ench').value, sort: document.getElementById('cx-all-sort').value, showLosses: document.getElementById('cx-all-losses').checked, showCat: true, pageKey: `cx-${st.mode}` });
}
// Local production bonuses (royal cities + Caerleon/Brecilien). Refining = +40%, crafting = +15%.
const CITY_BONUS_RULES = [
  ['Fort Sterling', 40, /^planks$|_PLANKS/], ['Lymhurst', 40, /^cloth$|_CLOTH(_|$|@)/], ['Bridgewatch', 40, /^stoneblock$|_STONEBLOCK/], ['Martlock', 40, /^leather$|_LEATHER(_|$|@)/], ['Thetford', 40, /^metalbar$|_METALBAR/],
  ['Martlock', 15, /^(axe|quarterstaff|froststaff|plate_shoes|shield|book|orb|torch|totem|horn)$/], ['Bridgewatch', 15, /^(crossbow|dagger|cursestaff|plate_armor|cloth_shoes)$/],
  ['Lymhurst', 15, /^(sword|bow|arcanestaff|leather_helmet|leather_shoes)$/], ['Fort Sterling', 15, /^(hammer|spear|holystaff|plate_helmet|cloth_armor)$/],
  ['Thetford', 15, /^(mace|naturestaff|firestaff|leather_armor|cloth_helmet)$/], ['Caerleon', 15, /^(knuckles|shapeshifterstaff|tools|gatherergear)$|_MEAL_|^cooked/],
  ['Brecilien', 15, /^(cape|bag|potion)$|_POTION_|_CAPE|_BAG/],
];
function cityBonusFor(id, recipe, city) {
  const sub = String(recipe?.sub || '').toLowerCase();
  for (const [c, bonus, re] of CITY_BONUS_RULES) {
    if ((bonus === 40) !== (calcState?.mode === 'refining')) continue;
    if (re.test(sub) || re.test(String(id))) return c === city ? bonus : 0;
  }
  return 0;
}
function bestCityFor(id, recipe) {
  for (const [c, bonus, re] of CITY_BONUS_RULES) {
    if ((bonus === 40) !== (calcState?.mode === 'refining')) continue;
    if (re.test(String(recipe?.sub || '').toLowerCase()) || re.test(String(id))) return c;
  }
  return '';
}
function applyAutoCityBonus() {
  const st = calcState;
  if (!st?.recipe) return;
  st.spec = cityBonusFor(st.itemId, st.recipe, document.getElementById('cx-cook').value);
  document.querySelectorAll('#cx-spec button').forEach((b) => b.classList.toggle('active', Number(b.dataset.v) === st.spec));
  const best = bestCityFor(st.itemId, st.recipe);
  const info = document.getElementById('cx-info');
  if (info && best) { info.querySelector('.calc-bonus-hint')?.remove(); info.insertAdjacentHTML('beforeend', `<div class="calc-bonus-hint subtle">★ Bonus city: <b>${best}</b>${st.spec ? ' (applied)' : ''}</div>`); }
  updateReturnNote();
  renderCalculatorPriceList();
  renderCalculatorResults();
}
async function loadCalculatorRecipe() {
  const st = calcState;
  if (!st) return;
  const serial = ++st.serial;
  const info = document.getElementById('cx-info');
  const prices = document.getElementById('cx-prices');
  const baseId = document.getElementById('cx-item')?.value;
  if (!baseId) { st.recipe = null; info.innerHTML = 'Pick an item to load its recipe.'; renderCalculatorResults(); return; }
  const id = enchantedId(baseId, st.ench);
  const name = itemLabel(id);
  Object.assign(st, { itemId: id, recipe: null, overrides: {}, error: '' });
  info.innerHTML = `<b>${escapeHtml(name)}</b> — loading recipe…`;
  prices.innerHTML = '<div class="calc-empty">Loading recipe data… the first load downloads the full Albion item file, so give it a few seconds.</div>';
  renderCalculatorResults();
  try { await loadRecipeDatabase(); } catch (error) {
    if (calcState !== st || serial !== st.serial) return;
    info.innerHTML = `<b>${escapeHtml(name)}</b> — couldn't load recipe data.`;
    prices.innerHTML = `<div class="calc-empty">${escapeHtml(error.message)}. Try again with ↻.</div>`;
    return;
  }
  if (calcState !== st || serial !== st.serial) return;
  const recipe = RECIPES.get(id);
  if (!recipe) {
    info.innerHTML = `<b>${escapeHtml(name)}</b> — ${tierOf(id) || ''} · no crafting recipe found${st.ench ? ' at this enchantment' : ''}.`;
    prices.innerHTML = '<div class="calc-empty">This item can’t be crafted, or has no recipe in the game data.</div>';
    renderCalculatorResults();
    return;
  }
  st.recipe = recipe;
  setTimeout(applyAutoCityBonus, 0);
  info.innerHTML = `<b>${escapeHtml(name)}</b> — ${escapeHtml(tierOf(id))} · ${escapeHtml(prettyLabel(recipe.station) || 'Crafting station')} · ${recipe.amount} per batch${recipe.silver ? ` · ${fmt(recipe.silver)} silver craft cost` : ''}<small>${recipe.resources.map((r) => `${escapeHtml(itemInfo(r.id).name)} ×${r.count}`).join(' · ')}</small>`;
  renderCalculatorPriceList();
  renderCalculatorResults();
  await fetchCalculatorPrices();
}
async function fetchCalculatorPrices(force = false) {
  const st = calcState;
  if (!st?.recipe) return;
  const serial = st.serial;
  st.loadingPrices = true;
  st.error = '';
  renderCalculatorPriceList();
  try {
    await fetchPricesCached([st.itemId, ...st.recipe.resources.map((r) => r.id)], force === true);
    if (calcState !== st || serial !== st.serial) return;
  } catch (error) {
    if (calcState !== st || serial !== st.serial) return;
    st.error = error.message;
  }
  st.loadingPrices = false;
  renderCalculatorPriceList();
  renderCalculatorResults();
}
function renderCalculatorPriceList() {
  const st = calcState;
  const box = document.getElementById('cx-prices');
  if (!st?.recipe || !box) return;
  const opts = calcOptsFromDom();
  const rrr = 1 - 1 / (1 + opts.bonus / 100);
  const effective = (r, quote) => quote.price ? ` · <span class="calc-eff">effective ${fmt(quote.price * (r.returns ? 1 - rrr : 1))} after ${r.returns ? (rrr * 100).toFixed(1) : 0}% return</span>` : '';
  const row = (key, id, label, quote, extra = '') => `<div class="calc-price-row"><img src="${itemIconUrl(id)}" alt="" loading="lazy"><div><b>${escapeHtml(label)}</b><small>${escapeHtml(quote.city)}${extra}</small></div><input class="calc-input calc-price-input" type="number" min="0" data-price-for="${escapeHtml(key)}" value="${quote.price || ''}" placeholder="—"></div>`;
  const sell = calcSellQuote(st);
  box.innerHTML = `${st.loadingPrices ? '<div class="calc-empty">Fetching live prices…</div>' : ''}${st.error ? `<div class="calc-empty warn">${escapeHtml(st.error)} — type prices manually.</div>` : ''}
    ${st.recipe.resources.map((r) => row(r.id, r.id, `${itemLabel(r.id)} ×${r.count}`, calcIngredientQuote(st, r.id), effective(r, calcIngredientQuote(st, r.id)))).join('')}
    <div class="calc-price-sep">OUTPUT SELL PRICE</div>${row('__output', st.itemId, `${itemLabel(st.itemId)} ×${st.recipe.amount}`, sell)}`;
}
function renderCalculatorResults() {
  const st = calcState;
  const box = document.getElementById('cx-results');
  if (!st || !box) return;
  updateReturnNote();
  clearTimeout(st.allTimer);
  st.allTimer = setTimeout(renderCalculatorAllProfits, 150);
  if (!st.recipe) {
    box.innerHTML = `<div class="calc-label">PROFIT ANALYSIS</div><div class="calc-empty big"><b>Select a ${escapeHtml(CALCULATORS[st.mode].noun)} to calculate</b><br>Its recipe, live ingredient prices and profit load automatically.</div>`;
    return;
  }
  const byId = (id) => document.getElementById(id);
  const batches = Math.max(1, Math.floor(Number(byId('cx-qty').value) || 1));
  const premium = byId('cx-premium').checked;
  const sellFee = (premium ? 4 : 8) + (byId('cx-sellfee').checked ? 2.5 : 0);
  const buyFee = byId('cx-buyfee').checked ? 2.5 : 0;
  const focus = byId('cx-focus').checked;
  const bonus = 18 + (focus ? 59 : 0) + st.spec + st.daily;
  const rrr = 1 - 1 / (1 + bonus / 100);
  const lines = st.recipe.resources.map((r) => {
    const quote = calcIngredientQuote(st, r.id);
    return { ...r, ...quote, cost: r.count * quote.price * (r.returns ? 1 - rrr : 1) * (1 + buyFee / 100) };
  });
  const stationTax = Math.max(0, Number(byId('cx-fee').value) || 0);
  const stationFee = stationFeeFor(st.itemId, st.recipe, stationTax);
  const feeNote = byId('cx-fee-note');
  if (feeNote) feeNote.innerHTML = `Item value <b>${fmt(recipeItemValue(st.itemId, st.recipe))}</b> → <b>${fmt(stationFee)}</b> silver per batch at this tax.`;
  const totalCost = lines.reduce((sum, line) => sum + line.cost, 0) + stationFee + st.recipe.silver;
  const sell = calcSellQuote(st);
  const outputValue = st.recipe.amount * sell.price * (1 - sellFee / 100);
  const net = outputValue - totalCost;
  const total = net * batches;
  const margin = totalCost ? (net / totalCost) * 100 : 0;
  const missing = lines.filter((line) => !line.price).length + (sell.price ? 0 : 1);
  const tone = net >= 0 ? 'pos' : 'neg';
  const r = (label, value, extra = '') => `<div class="calc-row ${extra}"><span>${label}</span><b>${value}</b></div>`;
  box.innerHTML = `<div class="calc-label">PROFIT ANALYSIS</div>
    <div class="calc-hero"><small>Total Profit (×${fmt(batches)} batches)</small><strong class="${tone}">${signedCompact(total)}</strong></div>
    <div class="calc-trio"><div><b class="${tone}">${signedCompact(net)}</b><small>PER BATCH</small></div><div><b class="${tone}">${margin >= 0 ? '+' : ''}${margin.toFixed(1)}%</b><small>MARGIN</small></div><div><b class="blue">${fmt(st.recipe.amount)} units</b><small>OUTPUT/BATCH</small></div></div>
    <div class="calc-breakdown"><h4>Breakdown (per batch)</h4>
      ${lines.map((line) => r(`${escapeHtml(itemLabel(line.id))} ×${line.count}${line.returns ? '' : ' <em>no return</em>'}`, fmt(line.cost))).join('')}
      ${stationFee ? r(`Station fee (tax ${fmt(stationTax)})`, fmt(stationFee)) : ''}${st.recipe.silver ? r('Craft silver cost', fmt(st.recipe.silver)) : ''}
      <div class="calc-gap"></div>${r('Total Cost/Batch', fmt(totalCost))}${r(`Output Value (${st.recipe.amount}×${compactSilver(sell.price)} − ${sellFee}% fees)`, fmt(outputValue))}
      <div class="calc-gap"></div>${r('Net Profit/Batch', fmt(net), tone)}
      ${st.recipe.focus ? (() => {
        const fce = Math.max(0, Number(byId('cx-fce')?.value) || 0);
        const focusPerBatch = Math.round(st.recipe.focus * 0.5 ** (fce / 10000));
        const noFocusRrr = 1 - 1 / (1 + (18 + st.spec + st.daily) / 100);
        const saved = lines.reduce((s, l) => s + (l.returns ? l.count * (l.price || 0) * (rrr - noFocusRrr) * (1 + buyFee / 100) : 0), 0);
        return `<div class="calc-gap"></div>${r(`Focus/batch (base ${fmt(st.recipe.focus)})`, fmt(focusPerBatch))}${r('Total focus', fmt(focusPerBatch * batches))}${focus && focusPerBatch ? r('Silver per focus point', fmt(Math.round(saved / focusPerBatch))) : ''}`;
      })() : ''}
      <div class="calc-meta">${r('Total batches', fmt(batches))}${r('Total output', `${fmt(batches * st.recipe.amount)} units`)}${r('Buy city', '<span class="blue">Best per ingredient</span>')}${r('Sell city', escapeHtml(sell.city))}${r(CALC_WORDS[st.mode].city, escapeHtml(byId('cx-cook').value))}${r('Return rate', `<span class="pos">${(rrr * 100).toFixed(1)}%</span>`)}${r('Total cost', fmt(totalCost * batches))}</div>
    </div>
    ${missing ? `<div class="calc-banner warn"><b>⚠ ${missing} price${missing > 1 ? 's' : ''} missing</b><small>Enter them in the Prices panel for an accurate result.</small></div>` : ''}
    <div class="calc-banner ${tone}"><b>${net >= 0 ? '📈 Profitable!' : '📉 Not profitable'}</b><small>${signedCompact(total)} total across ${fmt(batches)} batches</small></div>`;
}
// ---- Top Crafts tab: most profitable crafts per category ----
let topCat = 'food';
let topScanned = {};
function topHTML() {
  return `<div class="calc-page wide"><div class="calc-head"><div><div class="eyebrow">PROFIT FINDER · ${HOSTS[region].toUpperCase()}</div><h1>Top Crafts</h1></div><div class="calc-head-actions"><button class="calc-scan" id="top-scan" type="button">↻ Scan Prices</button></div></div>
    <section class="calc-card"><div class="calc-seg top-cats" id="top-cats">${Object.entries(PROFIT_CATEGORIES).map(([key, label]) => `<button type="button" data-cat="${key}" class="${key === topCat ? 'active' : ''}">${label}</button>`).join('')}</div>
    <div class="top-settings">${calcToggle('top-focus', 'Use Focus')}${calcToggle('top-premium', 'Premium', '', true)}<select id="top-set" class="calc-input"><option value="">All sets</option></select><select id="top-sub" class="calc-input"><option value="">All items</option></select>${tierFilterHTML('top-tier')}${enchFilterHTML('top-ench')}<label class="calc-mini-check"><input type="checkbox" id="top-losses" checked> Show losses</label><select id="top-sort" class="calc-input"><option value="profit">Best Profit ↓</option><option value="margin">Best Margin ↓</option><option value="tier">Tier</option><option value="name">Name</option></select><span class="calc-all-status" id="top-status"></span></div>
    <div id="top-table" class="table-wrap"><div class="calc-empty big">Loading recipes…</div></div><div class="data-footnote">Buys each ingredient at its cheapest city and sells at the best city (no Black Market). Uses 15.2% base return rate (or focus), no station fee. Click a row to open it in its calculator.</div></section></div>`;
}
function topOpts() {
  return { ...DEFAULT_PROFIT_OPTS, bonus: 18 + (document.getElementById('top-focus').checked ? 59 : 0), sellFee: document.getElementById('top-premium').checked ? 4 : 8 };
}
function renderTopCrafts() {
  const box = document.getElementById('top-table');
  if (!box || !RECIPES) return;
  if (!topScanned[`${region}:${topCat}`]) return;
  let rows = profitRows([topCat], topOpts());
  const setSel = document.getElementById('top-set');
  const sets = [...new Set(rows.map((r) => r.set || 'Other'))].sort((a, b) => a.localeCompare(b));
  const chosen = sets.includes(setSel.value) ? setSel.value : '';
  setSel.innerHTML = `<option value="">All sets (${sets.length})</option>${sets.map((s) => `<option ${s === chosen ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}`;
  if (chosen) rows = rows.filter((r) => (r.set || 'Other') === chosen);
  const subName = (r) => cleanGeneralItemName(itemInfo(r.id.split('@')[0].replace(/_LEVEL\d+$/, '')).name) || r.id;
  const subSel = document.getElementById('top-sub');
  const subs = [...new Set(rows.map(subName))].sort((a, b) => a.localeCompare(b));
  const chosenSub = subs.includes(subSel.value) ? subSel.value : '';
  subSel.innerHTML = `<option value="">All ${chosen ? escapeHtml(chosen) + ' ' : ''}items (${subs.length})</option>${subs.map((s) => `<option ${s === chosenSub ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}`;
  if (chosenSub) rows = rows.filter((r) => subName(r) === chosenSub);
  box.innerHTML = profitTableHTML(rows, { tier: document.getElementById('top-tier').value, ench: document.getElementById('top-ench').value, sort: document.getElementById('top-sort').value, showLosses: document.getElementById('top-losses').checked, showCat: true, pageKey: `top-${topCat}` });
}
async function scanTop(force) {
  const cat = topCat;
  const status = document.getElementById('top-status');
  if (status) status.textContent = 'Loading recipes…';
  try {
    await scanCategoryPrices([cat], force, (done, total) => { const s = document.getElementById('top-status'); if (s && topCat === cat) s.textContent = `Scanning ${done}/${total}…`; });
    topScanned[`${region}:${cat}`] = true;
    if (topCat !== cat || activeView !== 'top') return;
    document.getElementById('top-status').textContent = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    renderTopCrafts();
  } catch (error) {
    const s = document.getElementById('top-status');
    if (s) s.textContent = `Scan failed: ${error.message}`;
  }
}
function bindTop() {
  document.querySelectorAll('#top-cats button').forEach((button) => button.onclick = () => {
    topCat = button.dataset.cat;
    document.querySelectorAll('#top-cats button').forEach((b) => b.classList.toggle('active', b === button));
    document.getElementById('top-set').value = '';
    document.getElementById('top-sub').value = '';
    document.getElementById('top-table').innerHTML = '<div class="calc-empty big">Scanning prices…</div>';
    scanTop(false);
  });
  document.getElementById('top-set').addEventListener('change', () => { document.getElementById('top-sub').value = ''; renderTopCrafts(); });
  ['top-focus', 'top-premium', 'top-losses', 'top-sort', 'top-tier', 'top-ench', 'top-sub', 'top-set'].forEach((id) => document.getElementById(id).addEventListener('change', () => { profitPages[`top-${topCat}`] = 0; renderTopCrafts(); }));
  document.getElementById('top-scan').onclick = () => scanTop(true);
  document.getElementById('top-table').addEventListener('click', (event) => {
    const pg = event.target.closest('[data-pager]');
    if (pg) { profitPages[pg.dataset.pager] = Number(pg.dataset.page); renderTopCrafts(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    const row = event.target.closest('[data-craft-item]');
    if (!row) return;
    pendingCalcItem = row.dataset.craftItem;
    showView(CAT_TO_MODE[row.dataset.craftCat] || 'craft');
  });
  scanTop(false);
}

// ---- Black Market tab: best margins selling into Black Market buy orders ----
const BM_CATS = { all: 'All gear', weapon: 'Weapons', armor: 'Armor', offhand: 'Off-hands', accessory: 'Accessories' };
let bmCat = 'all';
let bmScanned = {};
function bmCatList() { return bmCat === 'all' ? ['weapon', 'armor', 'offhand', 'accessory'] : [bmCat]; }
function bmHTML() {
  return `<div class="calc-page wide"><div class="calc-head"><div><div class="eyebrow">BLACK MARKET FINDER · ${HOSTS[region].toUpperCase()}</div><h1>Black Market Margins</h1></div><div class="calc-head-actions"><button class="calc-scan" id="bm-scan" type="button">↻ Scan Prices</button></div></div>
    <section class="calc-card"><div class="calc-seg top-cats" id="bm-cats">${Object.entries(BM_CATS).map(([key, label]) => `<button type="button" data-cat="${key}" class="${key === bmCat ? 'active' : ''}">${label}</button>`).join('')}</div>
    <div class="top-settings"><select id="bm-source" class="calc-input"><option value="best">Best of flip / craft</option><option value="flip">Flip (buy in city)</option><option value="craft">Craft</option></select>${calcToggle('bm-focus', 'Use Focus')}${calcToggle('bm-premium', 'Premium', '', true)}${tierFilterHTML('bm-tier')}${enchFilterHTML('bm-ench')}<label class="calc-mini-check"><input type="checkbox" id="bm-losses"> Show losses</label><select id="bm-sort" class="calc-input"><option value="margin">Best Margin ↓</option><option value="profit">Best Profit ↓</option></select><span class="calc-all-status" id="bm-status"></span></div>
    <div id="bm-table" class="table-wrap"><div class="calc-empty big">Loading recipes…</div></div><div class="data-footnote">Sells instantly into the highest Black Market buy order (Normal quality) with ${'4%'}/8% sales tax. Flip buys the cheapest royal-city listing; Craft buys each ingredient at its cheapest city. Black Market orders are thin, so check the order age before committing.</div></section></div>`;
}
function bmRows() {
  const premium = document.getElementById('bm-premium').checked;
  const tax = premium ? 4 : 8;
  const opts = { ...DEFAULT_PROFIT_OPTS, bonus: 18 + (document.getElementById('bm-focus').checked ? 59 : 0), sellFee: tax };
  const source = document.getElementById('bm-source').value;
  return profitVariantItems(bmCatList()).map((item) => {
    const bmRow = cacheRows(item.id).filter((r) => r.city === 'Black Market' && r.buy_price_max > 0)[0];
    if (!bmRow) return null;
    const bm = bmRow.buy_price_max;
    const options = [];
    if (source !== 'craft') {
      const q = buyQuote(item.id);
      if (q.price) {
        const net = bm * (1 - tax / 100) - q.price;
        options.push({ how: 'Flip', from: q.city, cost: q.price, net, margin: net / q.price * 100 });
      }
    }
    const recipe = RECIPES.get(item.id);
    if (source !== 'flip' && recipe) {
      const c = craftProfit(item.id, recipe, opts, { __output: bm });
      if (!c.missing && c.totalCost > 0) options.push({ how: 'Craft', from: 'Cheapest inputs', cost: c.totalCost / recipe.amount, net: c.net / recipe.amount, margin: c.margin });
    }
    if (!options.length) return null;
    const best = options.sort((a, b) => b.margin - a.margin)[0];
    return { id: item.id, bm, date: bmRow.buy_price_max_date, ...best };
  }).filter(Boolean);
}
function renderBM() {
  const box = document.getElementById('bm-table');
  if (!box || !RECIPES || !bmScanned[`${region}:${bmCat}`]) return;
  const tier = document.getElementById('bm-tier').value;
  const ench = document.getElementById('bm-ench').value;
  let rows = bmRows();
  if (tier) rows = rows.filter((r) => tierOf(r.id).split('.')[0] === tier);
  if (ench !== '') rows = rows.filter((r) => String(Number(tierOf(r.id).split('.')[1] || 0)) === ench);
  if (!document.getElementById('bm-losses').checked) rows = rows.filter((r) => r.net > 0);
  const key = document.getElementById('bm-sort').value === 'profit' ? 'net' : 'margin';
  rows.sort((a, b) => b[key] - a[key]);
  rows = rows.slice(0, 200);
  if (!rows.length) { box.innerHTML = '<div class="calc-empty big">No profitable Black Market sellables at current prices for these filters.</div>'; return; }
  box.innerHTML = `<table class="data-table profit-table"><thead><tr><th>#</th><th>TIER</th><th>ENCHANTMENT LEVEL</th><th>ITEM</th><th>SOURCE</th><th>COST / UNIT</th><th>BM BUY ORDER</th><th>PROFIT / UNIT</th><th>MARGIN</th></tr></thead><tbody>${rows.map((r, i) => `<tr class="profit-row" data-open-item="${escapeHtml(r.id)}"><td>${i + 1}</td><td>${tierPillHTML(r.id)}</td><td>${enchPillHTML(r.id)}</td><td><span class="profit-item"><img src="${itemIconUrl(r.id)}" alt="" loading="lazy"><span><b>${escapeHtml(itemLabel(r.id))}</b><small>${r.date && !r.date.startsWith('0001') ? escapeHtml(r.date.slice(0, 16).replace('T', ' ')) : ''}</small></span></span></td><td>${r.how} <small>${escapeHtml(r.from)}</small></td><td>${fmt(r.cost)}</td><td>${fmt(r.bm)}</td><td class="${cls(r.net)}">${r.net >= 0 ? '+' : ''}${fmt(r.net)}</td><td class="${cls(r.margin)}">${r.margin.toFixed(1)}%${r.margin >= 150 ? '<span class="risk-pill" title="Unusually high margin — the order may be stale or very thin.">⚠ Check</span>' : ''}</td></tr>`).join('')}</tbody></table>`;
}
async function scanBM(force) {
  const cat = bmCat;
  const status = document.getElementById('bm-status');
  if (status) status.textContent = 'Loading recipes…';
  try {
    await scanCategoryPrices(bmCatList(), force, (done, total) => { const s = document.getElementById('bm-status'); if (s && bmCat === cat) s.textContent = `Scanning ${done}/${total}…`; });
    bmScanned[`${region}:${cat}`] = true;
    if (bmCat !== cat || activeView !== 'bm') return;
    document.getElementById('bm-status').textContent = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    renderBM();
  } catch (error) {
    const s = document.getElementById('bm-status');
    if (s) s.textContent = `Scan failed: ${error.message}`;
  }
}
function bindBM() {
  document.querySelectorAll('#bm-cats button').forEach((button) => button.onclick = () => {
    bmCat = button.dataset.cat;
    document.querySelectorAll('#bm-cats button').forEach((b) => b.classList.toggle('active', b === button));
    document.getElementById('bm-table').innerHTML = '<div class="calc-empty big">Scanning prices…</div>';
    scanBM(false);
  });
  ['bm-source', 'bm-focus', 'bm-premium', 'bm-losses', 'bm-sort', 'bm-tier', 'bm-ench'].forEach((id) => document.getElementById(id).addEventListener('change', renderBM));
  document.getElementById('bm-scan').onclick = () => scanBM(true);
  document.getElementById('bm-table').addEventListener('click', (event) => {
    const row = event.target.closest('[data-open-item]');
    if (row) showView('history', row.dataset.openItem);
  });
  scanBM(false);
}

// ==== Edge Lab (beta): sell-through, planner, trends, alerts, buy orders, chains, hauling, actual-vs-predicted ====
const LAB_DEFAULTS = { cat: 'food', sub: 'sellable', focusBudget: 30000, silver: 5000000, fce: 0, useFocus: false, premium: true, share: 10, days: 3, mount: 1500, realistic: true, minVol: 20, minConf: 50, showThin: false, alertOn: false, alertMargin: 30, alertProfit: 50000, alertVol: 20, chainItem: '' };
let labCfg = { ...LAB_DEFAULTS, ...readStorage('al_lab', {}) };
const LAB_HIST = new Map(); // id -> { at, cities: { city: { vol, avg7, recent, prior } } }
let labScanned = {};
let labBusy = false;
let labAlertLog = readStorage('al_lab_alerts', []);
const labNotified = new Map();
const LAB_TABS = { flip: '⚡ Flip Sniper', sellable: '📦 Sellable Profit/Day', focus: '🎯 Focus Optimizer', sat: '🧱 Saturation Guard', planner: '🧠 Daily Planner', trends: '📈 Trends & Crowding', chain: '🔗 Best Use of Material', haul: '🐂 Hauling Routes', actual: '🎯 Predicted vs Actual', alerts: '🔔 Alerts' };
function saveLab() { localStorage.setItem('al_lab', JSON.stringify(labCfg)); }
function labOpts() { return { ...DEFAULT_PROFIT_OPTS, bonus: 18 + (labCfg.useFocus ? 59 : 0), sellFee: labCfg.premium ? 4 : 8 }; }
function labFocusPerBatch(recipe) { return Math.round((recipe.focus || 0) * 0.5 ** (Math.max(0, labCfg.fce) / 10000)); }

async function fetchHistoryBatch(ids, onProgress) {
  const now = Date.now();
  const need = [...new Set(ids)].filter((id) => { const h = LAB_HIST.get(`${region}:${id}`); return !h || now - h.at > 30 * 60000; });
  const chunks = [];
  let cur = [], len = 0;
  for (const id of need) { const l = encodeURIComponent(id).length + 1; if (cur.length && (len + l > 2500 || cur.length >= 50)) { chunks.push(cur); cur = []; len = 0; } cur.push(id); len += l; }
  if (cur.length) chunks.push(cur);
  const end = new Date();
  const start = new Date(end.getTime() - 10 * 86400000);
  const day = (d) => d.toISOString().slice(0, 10);
  let done = 0;
  for (const chunk of chunks) {
    const params = new URLSearchParams({ locations: CITIES.filter((c) => c !== 'Black Market').join(','), date: day(start), end_date: day(end), 'time-scale': '24', qualities: '1,2,3,4,5' }); // gear sells across all qualities; quality 1 alone hides most weapon/armor sales
    try {
      const res = await requestMarketApi(`https://${region}.albion-online-data.com/api/v2/stats/history/${chunk.map(encodeURIComponent).join(',')}.json?${params}`);
      const data = res.ok ? await res.json() : [];
      const fresh = new Map(chunk.map((id) => [id, { at: Date.now(), cities: {} }]));
      for (const row of data || []) {
        const entry = fresh.get(row.item_id);
        if (!entry || !Array.isArray(row.data) || !row.data.length) continue;
        const pts = [...row.data].sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
        const cutoff = Date.now() - 7 * 86400000;
        const last7 = pts.filter((p) => Date.parse(`${p.timestamp}Z`) >= cutoff);
        const vol = last7.reduce((s, p) => s + (p.item_count || 0), 0) / 7;
        const avg7 = last7.length ? last7.reduce((s, p) => s + p.avg_price * p.item_count, 0) / Math.max(1, last7.reduce((s, p) => s + p.item_count, 0)) : 0;
        const recentPts = pts.slice(-2), priorPts = pts.slice(-9, -2);
        const mean = (arr) => arr.length ? arr.reduce((s, p) => s + p.avg_price, 0) / arr.length : 0;
        const dayPrices = last7.filter((p) => p.item_count > 0).map((p) => p.avg_price);
        const dpMean = dayPrices.length ? dayPrices.reduce((s, v) => s + v, 0) / dayPrices.length : 0;
        const cv = dayPrices.length >= 2 && dpMean > 0 ? Math.sqrt(dayPrices.reduce((s, v) => s + (v - dpMean) ** 2, 0) / dayPrices.length) / dpMean : null;
        const activeDays = new Set(last7.filter((p) => p.item_count > 0).map((p) => String(p.timestamp).slice(0, 10)));
        const active = activeDays.size;
        entry.days ||= {};
        for (const p of last7) { if (!(p.item_count > 0)) continue; const k = String(p.timestamp).slice(0, 10); const d = entry.days[k] ||= [0, 0]; d[0] += p.avg_price * p.item_count; d[1] += p.item_count; }
        const city = row.location === 'Brecilien' || CITIES.includes(row.location) ? row.location : String(row.location || '').replace(/^\d+$/, '');
        const prev = entry.cities[city];
        if (prev) {
          // same city, another quality or location id: merge volume, volume-weighted prices, union of active days
          const tv = prev.vol + vol;
          const wavg = (a, b) => (a && b && tv > 0 ? (a * prev.vol + b * vol) / tv : a || b);
          prev.avg7 = wavg(prev.avg7, avg7); prev.recent = wavg(prev.recent, mean(recentPts)); prev.prior = wavg(prev.prior, mean(priorPts));
          for (const d of activeDays) prev.days.add(d);
          prev.active = prev.days.size; prev.vol = tv;
          continue;
        }
        entry.cities[city] = { vol, avg7, recent: mean(recentPts), prior: mean(priorPts), cv, active, days: activeDays };
      }
      fresh.forEach((v, id) => {
        if (v.days) { v.spark = Object.keys(v.days).sort().map((k) => v.days[k][0] / v.days[k][1]); delete v.days; }
        Object.values(v.cities).forEach((c) => delete c.days);
        LAB_HIST.set(`${region}:${id}`, v);
      });
    } catch (error) { console.warn('History batch failed', error); }
    onProgress?.(++done, chunks.length);
  }
}
function labHist(id) { return LAB_HIST.get(`${region}:${id}`) || null; }
function labTrend(h, city) { const c = h?.cities?.[city]; return c && c.prior > 0 && c.recent > 0 ? (c.recent / c.prior - 1) * 100 : null; }
// Buy-order sourcing: outbid the highest current buy order (any royal city / Brecilien) by 1 silver
function buyOrderQuote(id) {
  const rows = cacheRows(id).filter((r) => r.city !== 'Black Market');
  const best = rows.filter((r) => r.buy_price_max > 0).reduce((b, r) => !b || r.buy_price_max > b.buy_price_max ? r : b, null);
  return best ? best.buy_price_max + 1 : buyQuote(id).price;
}
// Confidence 0–100: sales volume, days with sales, price stability, and how much of the listed margin survives at real sale prices
function labConfidence(c, realMargin, listedMargin) {
  if (!c || !c.vol) return 0;
  const v = Math.min(1, Math.log10(1 + c.vol) / Math.log10(201));
  const d = (c.active || 0) / 7;
  const s = c.cv == null ? 0.4 : Math.max(0, 1 - c.cv / 0.3);
  const g = listedMargin > 0 ? Math.max(0, Math.min(1, realMargin / listedMargin)) : 0;
  return Math.round(100 * (0.4 * v + 0.2 * d + 0.2 * s + 0.2 * g));
}
function labRows(cats = [labCfg.cat]) {
  const opts = labOpts();
  const share = Math.max(0, labCfg.share) / 100;
  return profitRows(cats, opts).filter((r) => !r.missing).map((r) => {
    const h = labHist(r.id);
    const c = h?.cities?.[r.sell.city] || null;
    const cityVol = c?.vol;
    const totalVol = h ? Object.values(h.cities).reduce((s, x) => s + x.vol, 0) : null;
    // Realistic sell price: never above what it actually sold for on average over 7 days
    const realPrice = c?.avg7 > 0 ? Math.min(r.sell.price, c.avg7) : r.sell.price;
    const real = craftProfit(r.id, r.recipe, opts, { __output: realPrice });
    const conf = labConfidence(c, real.margin, r.margin);
    const useReal = labCfg.realistic;
    const net = useReal ? real.net : r.net;
    const margin = useReal ? real.margin : r.margin;
    const unitNet = net / r.recipe.amount;
    const capture = cityVol != null ? cityVol * share : null;
    // Material liquidity: can the market supply what you'd need per day?
    const batchesPerDay = capture != null ? capture / r.recipe.amount : 0;
    const thinMats = r.recipe.resources.filter((res) => {
      const mh = labHist(res.id);
      if (!mh) return false;
      const mv = Object.values(mh.cities).reduce((s, x) => s + x.vol, 0);
      return mv < res.count * batchesPerDay * 2;
    }).map((res) => res.id);
    const overrides = { __output: useReal ? realPrice : r.sell.price };
    r.recipe.resources.forEach((res) => { overrides[res.id] = buyOrderQuote(res.id); });
    const bo = craftProfit(r.id, r.recipe, { ...opts, buyFee: 2.5 }, overrides);
    // Suggested quick-sell price: undercut the lowest listing by 1 and stay ~2% under the 7-day average, but keep ≥ 10% margin
    const avg7 = c?.avg7 > 0 ? c.avg7 : r.sell.price;
    const fastPrice = Math.max(1, Math.floor(Math.min(r.sell.price - 1, avg7 * 0.98)));
    const breakEven = r.totalCost / (r.recipe.amount * (1 - opts.sellFee / 100));
    const floorPrice = Math.ceil(breakEven * 1.10);
    const sellAt = Math.max(fastPrice, floorPrice);
    const sellAtNet = craftProfit(r.id, r.recipe, opts, { __output: sellAt }).net;
    const sellSpeed = sellAt <= fastPrice ? 'fast' : sellAt <= avg7 ? 'normal' : 'slow';
    const liquid = cityVol != null && cityVol >= labCfg.minVol && (c.active || 0) >= 5 && conf >= labCfg.minConf && !thinMats.length;
    return { ...r, listedNet: r.net, listedMargin: r.margin, net, margin, realPrice, conf, sellAt, sellAtNet, sellSpeed, breakEven, avg7, liquid, thinMats, active: c?.active ?? 0, h, cityVol: cityVol ?? null, totalVol, unitNet, capture, perDay: capture != null ? unitNet * capture : null, trend: labTrend(h, r.sell.city), boNet: bo.net, boMargin: bo.margin, focusCost: labFocusPerBatch(r.recipe) };
  });
}
function confHTML(n) { return `<span class="${n >= 70 ? 'pos' : n >= 50 ? '' : 'neg'}"><b>${n}</b></span>`; }
function itemCell(id, sub = '') {
  return `<span class="profit-item"><img src="${itemIconUrl(id)}" alt="" loading="lazy"><span><b>${escapeHtml(itemLabel(id))}</b>${sub ? `<small>${sub}</small>` : ''}</span></span>`;
}
function trendHTML(t) { return t == null ? '<span class="subtle">—</span>' : `<span class="${t >= 0 ? 'pos' : 'neg'}">${t >= 0 ? '▲' : '▼'} ${Math.abs(t).toFixed(1)}%</span>`; }
function labField(id, label, value, step = 1) { return `<label class="lab-field"><span>${label}</span><input id="${id}" class="calc-input" type="number" min="0" step="${step}" value="${value}"></label>`; }

// Which Test Lab tabs use each shared control (hidden on the others)
const LAB_CTL = {
  cats: 'sellable focus sat planner trends chain',
  focus: 'sellable sat planner trends chain actual',
  premium: 'flip sellable focus sat planner trends chain haul actual alerts',
  budget: 'focus planner',
  market: 'sellable focus sat planner haul',
  real: 'sellable focus sat planner chain',
  liquid: 'sellable focus planner',
  thin: 'sellable',
};
function ctl(key, html) { return `<span class="lab-ctl" data-tabs="${LAB_CTL[key]}">${html}</span>`; }
function syncLabControls() {
  const sub = labCfg.sub;
  document.querySelectorAll('.lab-ctl').forEach((el) => { el.hidden = !el.dataset.tabs.split(' ').includes(sub); });
  const g = document.getElementById('lab-global');
  if (g) g.hidden = ![...g.querySelectorAll('.lab-ctl')].some((el) => !el.hidden);
}
function labHTML() {
  return `<div class="calc-page wide lab-page"><div class="calc-head"><div><div class="eyebrow">EXPERIMENTAL · ${HOSTS[region].toUpperCase()}</div><h1>Test Lab <span class="beta-tag big">BETA</span></h1></div><div class="calc-head-actions"><span class="calc-all-status" id="lab-status"></span><button class="calc-scan" id="lab-scan" type="button">↻ Scan Prices + Sales</button></div></div>
    <section class="calc-card"><div class="calc-seg top-cats lab-ctl" data-tabs="${LAB_CTL.cats}" id="lab-cats">${Object.entries(PROFIT_CATEGORIES).map(([k, v]) => `<button type="button" data-cat="${k}" class="${k === labCfg.cat ? 'active' : ''}">${v}</button>`).join('')}</div>
      <div class="lab-settings" id="lab-global">
        ${ctl('focus', calcToggle('lab-focus', 'Use Focus', '', labCfg.useFocus))}${ctl('premium', calcToggle('lab-premium', 'Premium', '', labCfg.premium))}
        ${ctl('budget', labField('lab-fbudget', 'Focus budget', labCfg.focusBudget, 1000))}${ctl('budget', labField('lab-silver', 'Silver budget', labCfg.silver, 100000))}${ctl('budget', labField('lab-fce', 'Focus efficiency', labCfg.fce, 1000))}
        ${ctl('market', labField('lab-share', 'Your market share %', labCfg.share, 1))}${ctl('market', labField('lab-days', 'Sell window (days)', labCfg.days, 1))}
        ${ctl('real', calcToggle('lab-real', 'Realistic prices', '', labCfg.realistic))}${ctl('liquid', labField('lab-minvol', 'Min sold/day', labCfg.minVol, 5))}${ctl('liquid', labField('lab-minconf', 'Min confidence', labCfg.minConf, 5))}${ctl('thin', calcToggle('lab-thin', 'Show thin markets', '', labCfg.showThin))}
      </div>
      <div class="calc-seg lab-tabs" id="lab-tabs">${Object.entries(LAB_TABS).map(([k, v]) => `<button type="button" data-sub="${k}" class="${k === labCfg.sub ? 'active' : ''}">${v}</button>`).join('')}</div>
      <div id="lab-body" class="table-wrap"><div class="calc-empty big">Loading…</div></div>
    </section></div>`;
}
function bindLab() {
  const byId = (id) => document.getElementById(id);
  byId('lab-cats').querySelectorAll('button').forEach((b) => b.onclick = () => { labCfg.cat = b.dataset.cat; saveLab(); byId('lab-cats').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); scanLab(false); });
  byId('lab-tabs').querySelectorAll('button').forEach((b) => b.onclick = () => { labCfg.sub = b.dataset.sub; saveLab(); byId('lab-tabs').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); renderLab(); });
  const nums = { 'lab-fbudget': 'focusBudget', 'lab-silver': 'silver', 'lab-fce': 'fce', 'lab-share': 'share', 'lab-days': 'days', 'lab-minvol': 'minVol', 'lab-minconf': 'minConf' };
  byId('lab-real').addEventListener('change', () => { labCfg.realistic = byId('lab-real').checked; saveLab(); renderLab(); });
  byId('lab-thin').addEventListener('change', () => { labCfg.showThin = byId('lab-thin').checked; saveLab(); renderLab(); });
  Object.entries(nums).forEach(([id, key]) => byId(id).addEventListener('input', () => { labCfg[key] = Math.max(0, Number(byId(id).value) || 0); saveLab(); renderLab(); }));
  byId('lab-focus').addEventListener('change', () => { labCfg.useFocus = byId('lab-focus').checked; saveLab(); renderLab(); });
  byId('lab-premium').addEventListener('change', () => { labCfg.premium = byId('lab-premium').checked; saveLab(); renderLab(); });
  byId('lab-scan').onclick = () => scanLab(true);
  byId('lab-body').addEventListener('input', (event) => {
    const inp = event.target.closest('[data-plan-id]');
    if (!inp) return;
    const id = inp.dataset.planId;
    const units = Math.max(0, Math.floor(Number(inp.value) || 0));
    labCfg.planUnits = { ...(labCfg.planUnits || {}) };
    if (units) labCfg.planUnits[id] = units; else delete labCfg.planUnits[id];
    saveLab();
    const r = labRows().find((x) => x.id === id);
    const out = byId('lab-body').querySelector(`[data-plan-out="${CSS.escape(id)}"]`);
    if (r && out) out.innerHTML = labPlanHTML(r, units);
  });
  byId('lab-body').addEventListener('click', (event) => {
    if (event.target.closest('.plan-input')) return;
    const pg = event.target.closest('[data-pager]');
    if (pg) { if (!pg.disabled) { profitPages[pg.dataset.pager] = Number(pg.dataset.page); renderLab(); byId('lab-tabs')?.scrollIntoView({ behavior: 'smooth' }); } return; }
    const row = event.target.closest('[data-craft-item]');
    const pick = event.target.closest('[data-sat-pick]');
    if (pick && !row) { if (labCfg.satItem !== pick.dataset.satPick) { labCfg.satItem = pick.dataset.satPick; labCfg.satUnits = 0; saveLab(); renderLab(); byId('lab-tabs')?.scrollIntoView({ behavior: 'smooth' }); } return; }
    if (row) { pendingCalcItem = row.dataset.craftItem; showView(CAT_TO_MODE[row.dataset.craftCat] || 'craft'); return; }
    const open = event.target.closest('[data-open-item]');
    if (open) showView('history', open.dataset.openItem);
  });
  scanLab(false);
}
async function scanLab(force) {
  if (labBusy) return;
  labBusy = true;
  const cat = labCfg.cat;
  const status = (t) => { const s = document.getElementById('lab-status'); if (s) s.textContent = t; };
  try {
    status('Loading recipes…');
    await scanCategoryPrices([cat], force ? true : (labScanned[`${region}:${cat}`] ? false : 'smart'), (d, t) => status(`Prices ${d}/${t}…`));
    if (activeView === 'lab') renderLab();
    // Sales history only for profitable candidates (keeps API load low)
    const cands = profitRows([cat], labOpts()).filter((r) => !r.missing && r.net > 0).sort((a, b) => b.net - a.net).slice(0, 200);
    const mats = new Set();
    cands.forEach((r) => r.recipe.resources.forEach((res) => mats.add(res.id)));
    const ids = [...cands.map((r) => r.id), ...mats];
    await fetchHistoryBatch(ids, (d, t) => status(`Sales history ${d}/${t}…`));
    labScanned[`${region}:${cat}`] = true;
    status(`Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    checkLabAlerts();
  } catch (error) { status(`Scan failed: ${error.message}`); }
  labBusy = false;
  if (activeView === 'lab') renderLab();
}
function renderLab() {
  const box = document.getElementById('lab-body');
  if (!box || !RECIPES) return;
  const fn = { sellable: labSellable, planner: labPlanner, trends: labTrends, chain: labChain, haul: labHaul, actual: labActual, alerts: labAlerts, focus: labFocus, sat: labSat, flip: labFlip }[labCfg.sub] || labSellable;
  syncLabControls();
  box.innerHTML = fn();
  bindLabSub();
}
function bindLabSub() {
  const byId = (id) => document.getElementById(id);
  byId('lab-chain-item')?.addEventListener('change', (e) => { labCfg.chainItem = e.target.value; saveLab(); renderLab(); });
  byId('lab-haul-scan')?.addEventListener('click', () => scanHaulVolumes());
  const satKeys = { 'lab-sat-set': 'satSet', 'lab-sat-sub': 'satSub', 'lab-sat-tier': 'satTier', 'lab-sat-ench': 'satEnch', 'lab-sat-sort': 'satSort' };
  Object.entries(satKeys).forEach(([id, key]) => byId(id)?.addEventListener('change', (e) => { labCfg[key] = e.target.value; if (key === 'satSet') labCfg.satSub = ''; profitPages.sat = 0; saveLab(); renderLab(); }));
  byId('lab-sat-units')?.addEventListener('change', (e) => { labCfg.satUnits = Math.max(1, Number(e.target.value) || 1); saveLab(); renderLab(); });
  byId('lab-f-arm')?.addEventListener('click', () => toggleSnipe(!snipeTimer));
  byId('lab-f-pool')?.addEventListener('click', () => buildSnipePool());
  byId('lab-f-cats')?.querySelectorAll('button').forEach((b) => b.onclick = () => { labCfg.flipCat = b.dataset.fcat; saveLab(); renderLab(); });
  byId('lab-f-sound')?.addEventListener('change', (e) => { labCfg.flipSound = e.target.checked; saveLab(); if (e.target.checked) snipeBeep(); });
  const flipKeys = { 'lab-f-margin': 'flipMargin', 'lab-f-profit': 'flipProfit', 'lab-f-vol': 'flipVol', 'lab-f-int': 'flipInterval', 'lab-f-age': 'flipMaxAge' };
  Object.entries(flipKeys).forEach(([id, key]) => byId(id)?.addEventListener('change', (e) => {
    labCfg[key] = Math.max(0, Number(e.target.value) || 0); saveLab();
    snipeDeals = snipeDeals.length ? findFlips() : [];
    if (key === 'flipInterval' && snipeTimer) { toggleSnipe(true); return; }
    renderLab();
  }));
  byId('lab-focus-all')?.addEventListener('change', (e) => { labCfg.focusAllCats = e.target.checked; saveLab(); renderLab(); });
  byId('lab-mount')?.addEventListener('change', (e) => { labCfg.mount = Math.max(1, Number(e.target.value) || 1); saveLab(); renderLab(); });
  const alertKeys = { 'lab-a-margin': 'alertMargin', 'lab-a-profit': 'alertProfit', 'lab-a-vol': 'alertVol' };
  Object.entries(alertKeys).forEach(([id, key]) => byId(id)?.addEventListener('change', (e) => { labCfg[key] = Math.max(0, Number(e.target.value) || 0); saveLab(); }));
  byId('lab-a-on')?.addEventListener('change', async (e) => {
    labCfg.alertOn = e.target.checked; saveLab();
    if (labCfg.alertOn && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* ignore */ } }
    renderLab();
  });
  byId('lab-a-test')?.addEventListener('click', () => { checkLabAlerts(true); renderLab(); });
  byId('lab-a-clear')?.addEventListener('click', () => { labAlertLog = []; localStorage.setItem('al_lab_alerts', '[]'); renderLab(); });
}
function labNote(text) { return `<div class="data-footnote">${text}</div>`; }

// 1. Sellable profit per day
// Live plan for a chosen unit count: total profit, batches, days to sell, saturation warning
function labPlanHTML(r, units) {
  units = Math.max(0, Math.floor(Number(units) || 0));
  if (!units) return '<small class="subtle">type units</small>';
  const batches = Math.ceil(units / r.recipe.amount);
  const made = batches * r.recipe.amount;
  const safe = r.h || r.cityVol != null ? labSafeUnits(r) : null;
  const days = r.capture ? made / r.capture : null;
  const over = safe != null && made > safe;
  const total = made * r.unitNet;
  return `<b class="${cls(total)}">${total >= 0 ? '+' : ''}${fmt(total)}</b><small>${fmt(batches)} batch${batches === 1 ? '' : 'es'} · ${fmt(made)} units${days != null ? ` · ${days < 1 ? '<1' : days.toFixed(1)}d to sell` : ''}</small>${over ? `<span class="risk-pill" title="Above the ${fmt(safe)} units you can safely sell in ${labCfg.days}d at ${labCfg.share}% share — expect to undercut or split cities">⚠ Over safe ${fmt(safe)}</span>` : safe != null ? '<small class="pos">✅ within safe size</small>' : ''}`;
}
function labSellable() {
  const all = labRows().filter((r) => r.net > 0);
  const rows = all.filter((r) => labCfg.showThin || r.liquid).sort((a, b) => (b.perDay ?? -1) - (a.perDay ?? -1) || b.net - a.net).slice(0, 100);
  const hidden = all.length - all.filter((r) => r.liquid).length;
  if (!rows.length) return `<div class="calc-empty big">${all.length ? `No high-volume crafts pass your filters (${hidden} thin-market items hidden). Lower “Min sold/day” / “Min confidence”, or tick “Show thin markets”.` : 'No profitable crafts yet — scan prices for this category.'}</div>`;
  return `<table class="data-table profit-table"><thead><tr><th>#</th><th>ITEM</th><th>PROFIT / UNIT</th><th>MARGIN</th><th>CONFIDENCE</th><th>💡 LIST AT</th><th>W/ BUY ORDERS</th><th>SOLD / DAY</th><th>TREND (2d vs 7d)</th><th>YOUR SALES / DAY</th><th>SELLABLE PROFIT / DAY</th><th>🧮 YOUR PLAN <small>units → profit</small></th></tr></thead><tbody>${rows.map((r, i) => `<tr class="profit-row" data-craft-item="${escapeHtml(r.id)}" data-craft-cat="${r.cat}"><td>${i + 1}</td><td>${itemCell(r.id, `sell in ${escapeHtml(r.sell.city)} @ ${fmt(labCfg.realistic ? r.realPrice : r.sell.price)}`)}</td><td class="pos">+${fmt(r.unitNet)}${labCfg.realistic && r.listedNet !== r.net ? `<small> listed +${fmt(r.listedNet / r.recipe.amount)}</small>` : ''}</td><td class="${cls(r.margin)}">${r.margin.toFixed(1)}%${r.risky ? '<span class="risk-pill">⚠ Check</span>' : ''}${r.thinMats.length ? '<span class="risk-pill">⚠ Thin mats</span>' : ''}</td><td>${confHTML(r.conf)} <small>${r.active}/7d</small></td><td title="Lowest listing ${fmt(r.sell.price)} · 7-day avg ${fmt(r.avg7)} · break-even ${fmt(r.breakEven)}"><b>${fmt(r.sellAt)}</b> <span class="${r.sellSpeed === 'fast' ? 'pos' : r.sellSpeed === 'slow' ? 'neg' : ''}"><small>${r.sellSpeed === 'fast' ? '⚡ fast' : r.sellSpeed === 'slow' ? '🐢 slow' : '• normal'}</small></span><br><small class="${cls(r.sellAtNet)}">${r.sellAtNet >= 0 ? '+' : ''}${fmt(r.sellAtNet / r.recipe.amount)}/unit</small></td><td class="${cls(r.boMargin)}">${r.boMargin.toFixed(1)}% <small>(${r.boMargin - r.margin >= 0 ? '+' : ''}${(r.boMargin - r.margin).toFixed(1)})</small></td><td>${r.cityVol == null ? '<span class="subtle">no data</span>' : `${fmt(r.cityVol)} <small>${fmt(r.totalVol)} all</small>`}</td><td>${trendHTML(r.trend)}</td><td>${r.capture == null ? '—' : fmt(r.capture)}</td><td class="pos"><b>${r.perDay == null ? '—' : `+${fmt(r.perDay)}`}</b></td><td class="plan-cell"><input type="number" min="0" step="${r.recipe.amount}" class="calc-input plan-input" data-plan-id="${escapeHtml(r.id)}" placeholder="units" value="${labCfg.planUnits?.[r.id] || ''}"><div class="plan-out" data-plan-out="${escapeHtml(r.id)}">${labPlanHTML(r, labCfg.planUnits?.[r.id] || 0)}</div></td></tr>`).join('')}</tbody></table>
  ${labNote(`${labCfg.showThin ? '' : `Showing only liquid markets: ≥ ${labCfg.minVol} sold/day, sales on ≥ 5 of 7 days, confidence ≥ ${labCfg.minConf}, and materials the market can actually supply (${hidden} hidden). `}${labCfg.realistic ? 'Realistic prices: profit uses the lower of the current listing and the 7-day average sale price, so stale or inflated listings don’t inflate results. ' : ''}💡 List at = suggested sell-order price: 1 silver under the lowest listing and about 2% under the 7-day average so it sells quickly, but never below break-even + 10%. ⚡ fast = it undercuts the market; 🐢 slow = undercutting would drop you under the 10% floor, so expect a slower sale (hover for break-even). Confidence blends volume, days with sales, price stability and how much margin survives at real sale prices. Sold/day = average daily sales over the last 7 days in the sell city (from Albion Data Project history). “Your sales/day” assumes you can take ${labCfg.share}% of that market. “W/ buy orders” = margin if you buy materials with buy orders just above the current top order (+2.5% order fee) instead of instant-buying. Click a row to open it in its calculator.`)}`;
}
// 2. Daily planner: greedy knapsack over focus + silver budgets, capped by what the market can absorb
function labPlanner() {
  const useFocus = labCfg.useFocus;
  const cands = labRows().filter((r) => r.net > 0 && !r.risky && r.liquid && r.capture != null && r.capture > 0).map((r) => {
    const maxUnits = r.capture * Math.max(1, labCfg.days);
    return { ...r, maxBatches: Math.floor(maxUnits / r.recipe.amount), focusPer: useFocus ? r.focusCost : 0 };
  }).filter((r) => r.maxBatches > 0);
  cands.sort((a, b) => useFocus && a.focusPer && b.focusPer ? b.net / b.focusPer - a.net / a.focusPer : b.net / b.totalCost - a.net / a.totalCost);
  let silver = labCfg.silver, focus = labCfg.focusBudget;
  const plan = [];
  for (const c of cands) {
    let n = c.maxBatches;
    n = Math.min(n, Math.floor(silver / Math.max(1, c.totalCost)));
    if (useFocus && c.focusPer) n = Math.min(n, Math.floor(focus / c.focusPer));
    if (n <= 0) continue;
    silver -= n * c.totalCost; focus -= n * c.focusPer;
    plan.push({ ...c, n });
    if (silver < 1000 || (useFocus && focus < 10)) break;
  }
  if (!plan.length) return `<div class="calc-empty big">${cands.length ? 'Budget too small for any candidate batch.' : 'No candidates with sales data yet — run “Scan Prices + Sales”.'}</div>`;
  const tot = plan.reduce((s, p) => ({ cost: s.cost + p.n * p.totalCost, net: s.net + p.n * p.net, focus: s.focus + p.n * p.focusPer }), { cost: 0, net: 0, focus: 0 });
  return `<div class="lab-kpis"><div><small>EXPECTED PROFIT</small><b class="pos">+${fmt(tot.net)}</b></div><div><small>SILVER USED</small><b>${fmt(tot.cost)} <em>/ ${fmt(labCfg.silver)}</em></b></div><div><small>FOCUS USED</small><b>${useFocus ? `${fmt(tot.focus)} <em>/ ${fmt(labCfg.focusBudget)}</em>` : 'off'}</b></div><div><small>ROI</small><b class="pos">${tot.cost ? (tot.net / tot.cost * 100).toFixed(1) : 0}%</b></div></div>
  <table class="data-table profit-table"><thead><tr><th>#</th><th>CRAFT</th><th>BATCHES</th><th>UNITS</th><th>COST</th><th>FOCUS</th><th>PROFIT</th><th>${useFocus ? 'SILVER / FOCUS' : 'RETURN'}</th><th>DAYS TO SELL</th></tr></thead><tbody>${plan.map((p, i) => `<tr class="profit-row" data-craft-item="${escapeHtml(p.id)}" data-craft-cat="${p.cat}"><td>${i + 1}</td><td>${itemCell(p.id, `sell in ${escapeHtml(p.sell.city)}`)}</td><td>${fmt(p.n)}</td><td>${fmt(p.n * p.recipe.amount)}</td><td>${fmt(p.n * p.totalCost)}</td><td>${fmt(p.n * p.focusPer)}</td><td class="pos">+${fmt(p.n * p.net)}</td><td>${useFocus && p.focusPer ? fmt(p.net / p.focusPer) : `${(p.net / p.totalCost * 100).toFixed(1)}%`}</td><td>${(p.n * p.recipe.amount / Math.max(0.01, p.capture)).toFixed(1)}</td></tr>`).join('')}</tbody></table>
  ${labNote(`Fills your budget with the best ${useFocus ? 'silver per focus point' : 'return on silver'} first, never planning more than you can sell in ${labCfg.days} day(s) at ${labCfg.share}% market share. Skips items flagged as possible manipulation. Category: ${PROFIT_CATEGORIES[labCfg.cat]} — switch categories to plan others.`)}`;
}
// Categories with scanned data (current category always included)
function labScannedCats() { return [...new Set([labCfg.cat, ...Object.keys(PROFIT_CATEGORIES).filter((c) => labScanned[`${region}:${c}`])])]; }
// Safe units: what you can sell in the sell window at your market share
function labSafeUnits(r) { return r.capture != null ? Math.floor(r.capture * Math.max(1, labCfg.days)) : 0; }

// 2b. Focus optimizer: spend focus where it adds the most silver per point
function labFocus() {
  const cats = labCfg.focusAllCats ? labScannedCats() : [labCfg.cat];
  const base = labOpts();
  const noF = { ...base, bonus: 18 }, withF = { ...base, bonus: 18 + 59 };
  const cands = labRows(cats).filter((r) => !r.risky && r.liquid && r.focusCost > 0).map((r) => {
    const ov = { __output: labCfg.realistic ? r.realPrice : r.sell.price };
    const plain = craftProfit(r.id, r.recipe, noF, ov).net;
    const focused = craftProfit(r.id, r.recipe, withF, ov).net;
    const gain = focused - plain;
    return { ...r, plain, focused, gain, spf: gain / r.focusCost, maxBatches: Math.floor(labSafeUnits(r) / r.recipe.amount) };
  }).filter((r) => r.focused > 0 && r.gain > 0 && r.maxBatches > 0).sort((a, b) => b.spf - a.spf);
  let focus = labCfg.focusBudget, silver = labCfg.silver;
  const plan = [];
  for (const c of cands) {
    const n = Math.min(c.maxBatches, Math.floor(focus / c.focusCost), Math.floor(silver / Math.max(1, c.totalCost)));
    if (n <= 0) continue;
    focus -= n * c.focusCost; silver -= n * c.totalCost;
    plan.push({ ...c, n });
    if (focus < 10) break;
  }
  const toggle = `<div class="lab-settings"><label class="calc-mini-check"><input type="checkbox" id="lab-focus-all" ${labCfg.focusAllCats ? 'checked' : ''}> Use all scanned categories (${labScannedCats().length})</label></div>`;
  if (!plan.length) return `${toggle}<div class="calc-empty big">${cands.length ? 'Focus or silver budget too small for any batch.' : 'No liquid focus crafts yet. Run “Scan Prices + Sales” (scan more categories and tick the box above for a better plan).'}</div>`;
  const tot = plan.reduce((s, p) => ({ focus: s.focus + p.n * p.focusCost, gain: s.gain + p.n * p.gain, net: s.net + p.n * p.focused, cost: s.cost + p.n * p.totalCost }), { focus: 0, gain: 0, net: 0, cost: 0 });
  const naive = [...cands].sort((a, b) => b.focused - a.focused)[0];
  return `${toggle}<div class="lab-kpis"><div><small>FOCUS USED</small><b>${fmt(tot.focus)} <em>/ ${fmt(labCfg.focusBudget)}</em></b></div><div><small>EXTRA SILVER FROM FOCUS</small><b class="pos">+${fmt(tot.gain)}</b></div><div><small>AVG SILVER / FOCUS</small><b class="pos">${tot.focus ? fmt(tot.gain / tot.focus) : 0}</b></div><div><small>TOTAL PROFIT</small><b class="pos">+${fmt(tot.net)}</b> <em>${fmt(tot.cost)} spent</em></div></div>
  <table class="data-table profit-table"><thead><tr><th>#</th><th>CRAFT</th><th>BATCHES</th><th>UNITS</th><th>FOCUS</th><th>PROFIT / BATCH<br><small>no focus → focus</small></th><th>SILVER / FOCUS</th><th>EXTRA FROM FOCUS</th><th>LIMIT</th></tr></thead><tbody>${plan.map((p, i) => `<tr class="profit-row" data-craft-item="${escapeHtml(p.id)}" data-craft-cat="${p.cat}"><td>${i + 1}</td><td>${itemCell(p.id, `${escapeHtml(PROFIT_CATEGORIES[p.cat] || '')} · sell in ${escapeHtml(p.sell.city)}`)}</td><td>${fmt(p.n)}</td><td>${fmt(p.n * p.recipe.amount)}</td><td>${fmt(p.n * p.focusCost)}</td><td><span class="${cls(p.plain)}">${p.plain >= 0 ? '+' : ''}${fmt(p.plain)}</span> → <span class="pos">+${fmt(p.focused)}</span></td><td class="pos"><b>${fmt(p.spf)}</b></td><td class="pos">+${fmt(p.n * p.gain)}</td><td><small>${p.n === p.maxBatches ? '🧱 market cap' : p.n * p.focusCost >= labCfg.focusBudget * 0.999 || focus < p.focusCost ? '🎯 focus' : '💰 silver'}</small></td></tr>`).join('')}</tbody></table>
  ${labNote(`Silver/focus = extra profit focus adds to a batch (the higher return rate from ${18}% to ${18 + 59}%) divided by its focus cost after your Focus efficiency (${fmt(labCfg.fce)}). This is the right way to rank focus: an item with a huge profit can still waste focus if its materials are cheap. ${naive && naive.id !== plan[0].id ? `Example: ${escapeHtml(itemLabel(naive.id))} has the highest profit per batch, but ${escapeHtml(itemLabel(plan[0].id))} earns more per focus point. ` : ''}Batches are capped at what you can sell in ${labCfg.days} day(s) at ${labCfg.share}% market share (🧱 market cap), so you don’t flood your own market. Only liquid, non-flagged items are used. Anything that’s profitable without focus (left number above 0) is still worth crafting unfocused once your focus runs out.`)}`;
}

// 2c. Saturation guard: how much can the market absorb before you crash your own price?
let satLoading = false;
// Load sales history for visible rows that don't have it yet (enchanted variants are often outside the main scan)
async function satLoadHistory(ids) {
  if (satLoading || !ids.length) return;
  satLoading = true;
  const s = document.getElementById('lab-status');
  if (s) s.textContent = `Loading sales for ${ids.length} items…`;
  const mats = new Set();
  ids.forEach((id) => RECIPES.get(id)?.resources.forEach((r) => mats.add(r.id)));
  try { await fetchHistoryBatch([...ids, ...mats]); } catch (e) { console.warn(e); }
  ids.forEach((id) => { if (!labHist(id)) LAB_HIST.set(`${region}:${id}`, { at: Date.now(), cities: {} }); });
  if (s) s.textContent = `Updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  satLoading = false;
  if (activeView === 'lab' && labCfg.sub === 'sat') renderLab();
}
function labSat() {
  let rows = labRows([labCfg.cat]).filter((r) => !r.missing && r.net > 0);
  if (!rows.length) return '<div class="calc-empty big">No profitable crafts yet. Run “Scan Prices + Sales”.</div>';
  const subName = (r) => cleanGeneralItemName(itemInfo(r.id.split('@')[0].replace(/_LEVEL\d+$/, '')).name) || r.id;
  const sets = [...new Set(rows.map((r) => r.set || 'Other'))].sort((a, b) => a.localeCompare(b));
  if (!sets.includes(labCfg.satSet)) labCfg.satSet = '';
  if (labCfg.satSet) rows = rows.filter((r) => (r.set || 'Other') === labCfg.satSet);
  const subs = [...new Set(rows.map(subName))].sort((a, b) => a.localeCompare(b));
  if (!subs.includes(labCfg.satSub)) labCfg.satSub = '';
  if (labCfg.satSub) rows = rows.filter((r) => subName(r) === labCfg.satSub);
  if (labCfg.satTier) rows = rows.filter((r) => tierOf(r.id).split('.')[0] === labCfg.satTier);
  if (labCfg.satEnch !== '' && labCfg.satEnch != null) rows = rows.filter((r) => String(Number(tierOf(r.id).split('.')[1] || 0)) === String(labCfg.satEnch));
  const safeProfit = (r) => Math.floor(labSafeUnits(r) / r.recipe.amount) * r.net;
  const sorters = { safe: (a, b) => safeProfit(b) - safeProfit(a) || b.net - a.net, vol: (a, b) => (b.cityVol ?? -1) - (a.cityVol ?? -1), profit: (a, b) => b.net - a.net, tier: (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }), name: (a, b) => itemLabel(a.id).replace(/^T[\d.]+ /, '').localeCompare(itemLabel(b.id).replace(/^T[\d.]+ /, '')) };
  rows.sort(sorters[labCfg.satSort] || sorters.safe);
  const opt = (v, label, cur) => `<option value="${escapeHtml(v)}" ${String(v) === String(cur ?? '') ? 'selected' : ''}>${escapeHtml(label)}</option>`;
  const filters = `<div class="top-settings lab-sat-filters">
    <select id="lab-sat-set" class="calc-input">${opt('', `All sets (${sets.length})`, labCfg.satSet)}${sets.map((s) => opt(s, s, labCfg.satSet)).join('')}</select>
    <select id="lab-sat-sub" class="calc-input">${opt('', `All ${labCfg.satSet ? labCfg.satSet + ' ' : ''}items (${subs.length})`, labCfg.satSub)}${subs.map((s) => opt(s, s, labCfg.satSub)).join('')}</select>
    <select id="lab-sat-tier" class="calc-input">${opt('', 'All tiers', labCfg.satTier)}${[1, 2, 3, 4, 5, 6, 7, 8].map((t) => opt(`T${t}`, `Tier ${t}`, labCfg.satTier)).join('')}</select>
    <select id="lab-sat-ench" class="calc-input">${opt('', 'All enchants', labCfg.satEnch)}${[0, 1, 2, 3, 4].map((e) => opt(e, `Enchant .${e}`, labCfg.satEnch)).join('')}</select>
    <select id="lab-sat-sort" class="calc-input">${opt('safe', 'Profit at safe size ↓', labCfg.satSort)}${opt('vol', 'Sold / day ↓', labCfg.satSort)}${opt('profit', 'Profit / batch ↓', labCfg.satSort)}${opt('tier', 'Tier', labCfg.satSort)}${opt('name', 'Name', labCfg.satSort)}</select></div>`;
  if (!rows.length) return `${filters}<div class="calc-empty big">No profitable crafts match these filters.</div>`;
  // Pagination like Top Crafts
  const pageSize = 25, pages = Math.ceil(rows.length / pageSize);
  const page = Math.min(Math.max(0, profitPages.sat || 0), pages - 1);
  profitPages.sat = page;
  const pageRows = rows.slice(page * pageSize, page * pageSize + pageSize);
  const needHist = pageRows.filter((r) => !r.h).map((r) => r.id);
  if (needHist.length && !satLoading) setTimeout(() => satLoadHistory(needHist), 0);
  const sel = rows.find((r) => r.id === labCfg.satItem) || pageRows.find((r) => r.cityVol) || pageRows[0];
  const pager = pagerHTML('sat', page, pages, rows.length);
  const table = `${pager}<table class="data-table profit-table"><thead><tr><th>#</th><th>TIER</th><th>ENCH</th><th>ITEM</th><th>SET</th><th>PROFIT / BATCH</th><th>SOLD / DAY</th><th>SAFE UNITS</th><th>SAFE BATCHES</th><th>PROFIT AT SAFE SIZE</th><th>TREND</th><th></th></tr></thead><tbody>${pageRows.map((r, i) => { const su = labSafeUnits(r); const b = Math.floor(su / r.recipe.amount); const loading = !r.h; return `<tr class="profit-row ${r.id === sel.id ? 'sat-selected' : ''}" data-sat-pick="${escapeHtml(r.id)}"><td>${page * pageSize + i + 1}</td><td>${tierPillHTML(r.id)}</td><td>${enchPillHTML(r.id)}</td><td>${itemCell(r.id, `×${r.recipe.amount} per batch · sell in ${escapeHtml(r.sell.city)}`)}</td><td><b>${escapeHtml(r.set || r.group || '')}</b></td><td class="pos">+${fmt(r.net)}</td><td>${loading ? '<span class="subtle">loading…</span>' : r.cityVol ? fmt(r.cityVol) : '<span class="neg">no sales</span>'}</td><td>${loading ? '—' : fmt(su)}</td><td><b>${loading ? '—' : fmt(b)}</b></td><td class="${b ? 'pos' : 'subtle'}">${loading ? '—' : b ? `+${fmt(b * r.net)}` : '0'}</td><td>${trendHTML(r.trend)}</td><td><button type="button" class="button pager-btn" data-craft-item="${escapeHtml(r.id)}" data-craft-cat="${r.cat}" title="Open in calculator">🧮</button></td></tr>`; }).join('')}</tbody></table>${pager}`;
  const head = `${filters}`;
  if (!sel || !sel.cityVol) return `${head}<div class="calc-empty">Click any row with sales data to check a batch size.</div>${table}${satNote()}`;
  const units = Math.max(1, labCfg.satUnits || sel.recipe.amount * 10);
  const share = Math.max(0.01, labCfg.share / 100), days = Math.max(1, labCfg.days);
  const opts = labOpts();
  // Spread across every city with real sales: fill the best profit per unit first, capped by each city's safe absorption
  const cities = Object.entries(sel.h?.cities || {}).filter(([, c]) => c.vol > 0 && c.avg7 > 0 && (c.active || 0) >= 3).map(([city, c]) => {
    const price = Math.min(c.avg7, cacheRows(sel.id).find((x) => x.city === city)?.sell_price_min || c.avg7);
    const unitNet = craftProfit(sel.id, sel.recipe, opts, { __output: price }).net / sel.recipe.amount;
    return { city, vol: c.vol, price, unitNet, safe: Math.floor(c.vol * share * days) };
  }).filter((c) => c.unitNet > 0).sort((a, b) => b.unitNet - a.unitNet);
  let left = units;
  cities.forEach((c) => { c.take = Math.min(left, c.safe); left -= c.take; });
  const safeAll = cities.reduce((s, c) => s + c.safe, 0);
  const sellDays = sel.cityVol ? units / (sel.cityVol * share) : Infinity;
  const pctOfDaily = sel.cityVol ? units / sel.cityVol * 100 : 0;
  const verdict = units <= labSafeUnits(sel) ? ['pos', '✅ Safe: sells within your window in one city'] : units <= safeAll ? ['', '⚠ Too much for one city: split it as shown below'] : ['neg', `⛔ Over-saturated: about ${fmt(left)} units won't sell in ${days} day(s) without cutting the price`];
  const checker = `<div class="sat-checker"><div class="lab-settings"><span class="sat-check-item">${tierPillHTML(sel.id)} ${enchPillHTML(sel.id)} ${itemCell(sel.id, 'Batch checker: click another row below to switch')}</span>${labField('lab-sat-units', 'Planned units', units, sel.recipe.amount)}</div>
  <div class="lab-kpis"><div><small>VERDICT</small><b class="${verdict[0]}">${verdict[1]}</b></div><div><small>SAFE IN ${escapeHtml(sel.sell.city.toUpperCase())}</small><b>${fmt(labSafeUnits(sel))} <em>units</em></b></div><div><small>SAFE ALL CITIES</small><b>${fmt(safeAll)} <em>units</em></b></div><div><small>BATCH vs DAILY SALES</small><b class="${pctOfDaily > 100 ? 'neg' : pctOfDaily > 40 ? '' : 'pos'}">${pctOfDaily.toFixed(0)}%</b> <em>${isFinite(sellDays) ? `${sellDays.toFixed(1)}d to sell in one city` : ''}</em></div></div>
  ${cities.length ? `<table class="data-table profit-table"><thead><tr><th>CITY</th><th>SOLD / DAY</th><th>REAL PRICE</th><th>PROFIT / UNIT</th><th>SAFE UNITS (${days}d)</th><th>SEND HERE</th></tr></thead><tbody>${cities.map((c) => `<tr><td>${escapeHtml(c.city)}</td><td>${fmt(c.vol)}</td><td>${fmt(c.price)}</td><td class="pos">+${fmt(c.unitNet)}</td><td>${fmt(c.safe)}</td><td><b class="${c.take ? 'pos' : 'subtle'}">${fmt(c.take)}</b></td></tr>`).join('')}</tbody></table>` : ''}</div>`;
  return `${head}${checker}<h3 style="margin:18px 0 6px">Safe batch size per craft</h3>${table}${satNote()}`;
}
function satNote() {
  return labNote(`Click a row to load it into the batch checker. Use 🧮 to open it in its calculator. Sales data for enchanted items loads automatically as you page through. Safe units = sold per day × your market share (${labCfg.share}%) × sell window (${labCfg.days} days). Change these at the top. Above that you're competing with your own listings and have to undercut to clear stock, which is where most crafters lose their margin. The split uses each city's real 7-day sale price and only cities with sales on at least 3 days. If the price trend (2d vs 7d) is falling, someone else is already flooding the market, so go smaller. The API doesn't show listed quantities, so check the market depth in-game before a very large batch.`);
}

// 3. Trends & crowding
function labTrends() {
  const rows = labRows().filter((r) => r.trend != null && r.cityVol > 0);
  if (!rows.length) return '<div class="calc-empty big">No sales history loaded yet — run “Scan Prices + Sales”.</div>';
  const crowd = rows.filter((r) => r.trend <= -8 && r.net > 0).sort((a, b) => a.trend - b.trend).slice(0, 25);
  const rising = rows.filter((r) => r.trend >= 8).sort((a, b) => b.trend - a.trend).slice(0, 25);
  const table = (list, empty) => list.length ? `<table class="data-table profit-table"><thead><tr><th>ITEM</th><th>LAST 2 DAYS</th><th>PREV 7 DAYS</th><th>TREND</th><th>SOLD / DAY</th><th>PROFIT / UNIT NOW</th></tr></thead><tbody>${list.map((r) => { const c = r.h.cities[r.sell.city]; return `<tr class="profit-row" data-open-item="${escapeHtml(r.id)}"><td>${itemCell(r.id, escapeHtml(r.sell.city))}</td><td>${fmt(c.recent)}</td><td>${fmt(c.prior)}</td><td>${trendHTML(r.trend)}</td><td>${fmt(r.cityVol)}</td><td class="${cls(r.unitNet)}">${r.unitNet >= 0 ? '+' : ''}${fmt(r.unitNet)}</td></tr>`; }).join('')}</tbody></table>` : `<div class="calc-empty">${empty}</div>`;
  return `<h3 class="lab-h">⚠ Crowding — profitable but price falling (others are piling in)</h3>${table(crowd, 'Nothing crowding right now.')}
    <h3 class="lab-h">🚀 Rising — price climbing vs last week (early opportunity)</h3>${table(rising, 'No strong risers right now.')}
    ${labNote('Compares the average sale price of the last 2 days with the 7 days before, in the city you would sell in. Click a row for the full 28-day chart.')}`;
}
// 4. Best use of a material (chain): sell raw vs every recipe that consumes it
function labChain() {
  const opts = labOpts();
  const mats = new Map();
  profitVariantItems(Object.keys(PROFIT_CATEGORIES)).forEach((it) => RECIPES.get(it.id)?.resources.forEach((r) => { if (PRICE_CACHE.has(r.id)) mats.set(r.id, (mats.get(r.id) || 0) + 1); }));
  const list = [...mats.keys()].sort((a, b) => itemLabel(a).localeCompare(itemLabel(b), undefined, { numeric: true }));
  if (!list.length) return '<div class="calc-empty big">Scan a category first so materials have prices.</div>';
  if (!mats.has(labCfg.chainItem)) labCfg.chainItem = list[0];
  const m = labCfg.chainItem;
  const sellRaw = sellQuoteFor(m, opts).price * (1 - opts.sellFee / 100);
  const uses = profitVariantItems(Object.keys(PROFIT_CATEGORIES)).map((it) => {
    const recipe = RECIPES.get(it.id);
    const line = recipe?.resources.find((r) => r.id === m);
    if (!line || !PRICE_CACHE.has(it.id)) return null;
    const p = craftProfit(it.id, recipe, opts);
    if (p.missing) return null;
    const mLine = p.lines.find((l) => l.id === m);
    const consumed = line.count * (line.returns ? 1 - p.rrr : 1);
    const perUnit = (p.value - (p.totalCost - mLine.cost)) / consumed;
    return { id: it.id, cat: it.cat, perUnit, consumed, net: p.net };
  }).filter(Boolean).sort((a, b) => b.perUnit - a.perUnit).slice(0, 40);
  return `<div class="top-settings"><label class="lab-field wide"><span>Material you have</span><select id="lab-chain-item" class="calc-input">${list.map((id) => `<option value="${escapeHtml(id)}" ${id === m ? 'selected' : ''}>${escapeHtml(itemLabel(id))}</option>`).join('')}</select></label>
    <div class="lab-kpis inline"><div><small>SELL IT RAW (after tax)</small><b>${sellRaw ? fmt(sellRaw) : '—'} <em>/ unit</em></b></div></div></div>
    ${uses.length ? `<table class="data-table profit-table"><thead><tr><th>#</th><th>TURN IT INTO</th><th>VALUE PER UNIT OF MATERIAL</th><th>VS SELLING RAW</th><th>USED / BATCH (after returns)</th></tr></thead><tbody>${uses.map((u, i) => `<tr class="profit-row" data-craft-item="${escapeHtml(u.id)}" data-craft-cat="${u.cat}"><td>${i + 1}</td><td>${itemCell(u.id)}</td><td class="${cls(u.perUnit)}"><b>${fmt(u.perUnit)}</b></td><td class="${cls(u.perUnit - sellRaw)}">${sellRaw ? `${u.perUnit - sellRaw >= 0 ? '+' : ''}${fmt(u.perUnit - sellRaw)} (${((u.perUnit / sellRaw - 1) * 100).toFixed(0)}%)` : '—'}</td><td>${(u.consumed).toFixed(2)}</td></tr>`).join('')}</tbody></table>` : '<div class="calc-empty">No scanned recipe uses this material yet — scan more categories.</div>'}
    ${labNote('Shows what each unit of your material is worth if you craft/refine it (output value minus every other cost, divided by material actually consumed after returns) versus just selling it. Great for gathered materials: it values them at what they could sell for, not zero.')}`;
}
// 5. Hauling routes between cities
const HAUL_FRESH = (d) => d && !d.startsWith('0001') && Date.now() - Date.parse(`${d}Z`) < 12 * 3600000;
// Raw spreads: cheapest fresh listing vs every other city (no volume data needed)
function haulCandidates() {
  const tax = labCfg.premium ? 4 : 8;
  const out = [];
  PRICE_CACHE.forEach((rows, id) => {
    const ok = rows.filter((r) => r.city !== 'Black Market' && r.sell_price_min > 0 && HAUL_FRESH(r.sell_price_min_date));
    if (ok.length < 2) return;
    const lo = ok.reduce((b, r) => r.sell_price_min < b.sell_price_min ? r : b);
    rows.filter((r) => r.city !== 'Black Market' && r.city !== lo.city).forEach((dest) => {
      const sellOrder = HAUL_FRESH(dest.sell_price_min_date) && dest.sell_price_min > 0 && dest.sell_price_min <= lo.sell_price_min * 3 ? dest.sell_price_min : 0;
      const instant = HAUL_FRESH(dest.buy_price_max_date) && dest.buy_price_max > 0 && dest.buy_price_max <= lo.sell_price_min * 3 ? dest.buy_price_max : 0;
      const raw = Math.max(sellOrder * (1 - (tax + 2.5) / 100), instant * (1 - tax / 100)) - lo.sell_price_min;
      if (raw > 0) out.push({ id, lo, dest, sellOrder, instant, raw });
    });
  });
  return out;
}
async function scanHaulVolumes() {
  if (labBusy) return;
  labBusy = true;
  const status = (t) => { const s = document.getElementById('lab-status'); if (s) s.textContent = t; };
  try {
    const byId = new Map();
    haulCandidates().forEach((c) => {
      const w = ITEM_WEIGHTS.get(c.id.split('@')[0]) || 1;
      const score = c.raw * Math.floor(labCfg.mount / w);
      byId.set(c.id, Math.max(byId.get(c.id) || 0, score));
    });
    const ids = [...byId].sort((a, b) => b[1] - a[1]).slice(0, 250).map(([id]) => id);
    await fetchHistoryBatch(ids, (d, t) => status(`Haul volumes ${d}/${t}…`));
    status(`Haul volumes updated ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
  } catch (error) { status(`Scan failed: ${error.message}`); }
  labBusy = false;
  if (activeView === 'lab') renderLab();
}
function labHaul() {
  const tax = labCfg.premium ? 4 : 8;
  const share = Math.max(0, labCfg.share) / 100;
  const days = Math.max(1, labCfg.days);
  const best = new Map(); // best destination per item
  let withData = 0;
  haulCandidates().forEach((c) => {
    const h = labHist(c.id);
    const dv = h?.cities?.[c.dest.city] || null;
    const sv = h?.cities?.[c.lo.city] || null;
    if (h) withData++;
    // Realistic prices: sell order never above the destination's 7-day average; instant sale to the top buy order
    const realSell = c.sellOrder ? (dv?.avg7 > 0 ? Math.min(c.sellOrder, dv.avg7) : c.sellOrder) : 0;
    const soUnit = realSell ? realSell * (1 - (tax + 2.5) / 100) - c.lo.sell_price_min : -Infinity;
    const qsUnit = c.instant ? c.instant * (1 - tax / 100) - c.lo.sell_price_min : -Infinity;
    const quick = qsUnit > 0 && qsUnit >= soUnit * 0.7; // instant sale is worth it if it keeps ≥ 70% of the order profit
    const unit = quick ? qsUnit : soUnit;
    if (!(unit > 0)) return;
    const w = ITEM_WEIGHTS.get(c.id.split('@')[0]) || 0;
    const mountUnits = w ? Math.floor(labCfg.mount / w) : 0;
    const demand = dv ? dv.vol * share * days : null; // what you can realistically sell in the window
    const supply = sv ? sv.vol * days : null; // how much is listed/sold at the source
    let units = mountUnits;
    if (demand != null) units = Math.min(units, Math.floor(demand));
    if (supply != null) units = Math.min(units, Math.floor(supply));
    const conf = labConfidence(dv, unit / c.lo.sell_price_min * 100, c.raw / c.lo.sell_price_min * 100);
    const liquid = dv != null && dv.vol >= labCfg.minVol && (dv.active || 0) >= 5 && (sv?.vol || 0) >= labCfg.minVol / 2 && conf >= labCfg.minConf;
    const row = { ...c, unit, quick, realSell, w, mountUnits, units, trip: units * unit, perKg: w ? unit / w : 0, destVol: dv?.vol ?? null, srcVol: sv?.vol ?? null, conf, liquid, pct: unit / c.lo.sell_price_min * 100, trend: labTrend(h, c.dest.city), hasData: !!h };
    const prev = best.get(c.id);
    if (!prev || row.trip > prev.trip) best.set(c.id, row);
  });
  const all = [...best.values()];
  const shown = all.filter((r) => labCfg.showThin || r.liquid).sort((a, b) => b.trip - a.trip).slice(0, 100);
  const hidden = all.length - all.filter((r) => r.liquid).length;
  const head = `<div class="top-settings"><label class="lab-field"><span>Mount carry capacity (kg)</span><input id="lab-mount" class="calc-input" type="number" min="1" value="${labCfg.mount}"></label><button class="calc-scan" id="lab-haul-scan" type="button">↻ Scan haul volumes</button></div>`;
  if (!withData && !labCfg.showThin) return `${head}<div class="calc-empty big">${all.length ? `Found ${all.length} price gaps — press “Scan haul volumes” to load daily sales and keep only routes that actually move.` : 'No fresh city-to-city spreads in the price cache. Use the global “Refresh prices” (or scan a few categories) first.'}</div>`;
  return `${head}${shown.length ? `<table class="data-table profit-table"><thead><tr><th>#</th><th>ITEM</th><th>BUY IN</th><th>SELL IN</th><th>PROFIT / UNIT</th><th>CONFIDENCE</th><th>SOLD / DAY <small>dest · source</small></th><th>TREND</th><th>PROFIT / KG</th><th>REALISTIC TRIP</th></tr></thead><tbody>${shown.map((r, i) => `<tr class="profit-row" data-open-item="${escapeHtml(r.id)}"><td>${i + 1}</td><td>${itemCell(r.id, r.w ? `${r.w} kg each` : 'weight unknown')}</td><td>${escapeHtml(r.lo.city)} <small>${fmt(r.lo.sell_price_min)}</small></td><td>${escapeHtml(r.dest.city)} <small>${r.quick ? `⚡ instant @ ${fmt(r.instant)}` : `📋 list @ ${fmt(r.realSell)}`}</small></td><td class="pos">+${fmt(r.unit)} <small>${r.pct.toFixed(0)}%</small></td><td>${r.hasData ? `${confHTML(r.conf)}` : '<span class="subtle">no data</span>'}</td><td>${r.destVol == null ? '—' : `${fmt(r.destVol)} <small>· ${r.srcVol == null ? '—' : fmt(r.srcVol)}</small>`}</td><td>${trendHTML(r.trend)}</td><td>${r.w ? fmt(r.perKg) : '—'}</td><td class="pos"><b>${r.units ? `+${fmt(r.trip)}` : '—'}</b> <small>${r.units ? `${fmt(r.units)} units${r.units < r.mountUnits ? ' (market-capped)' : ''}` : ''}</small></td></tr>`).join('')}</tbody></table>` : `<div class="calc-empty big">No routes pass your volume filters (${hidden} thin routes hidden). Lower “Min sold/day” / “Min confidence”, or tick “Show thin markets”.</div>`}
  ${labNote(`${labCfg.showThin ? '' : `Showing only routes where the destination sells ≥ ${labCfg.minVol}/day on ≥ 5 of 7 days, the source trades ≥ ${Math.round(labCfg.minVol / 2)}/day, and confidence ≥ ${labCfg.minConf} (${hidden} hidden). `}Buys at the cheapest fresh listing (< 12 h old). ⚡ instant = sell straight into the destination's top buy order (${tax}% tax, sells immediately) — chosen when it keeps ≥ 70% of the sell-order profit. 📋 list = sell order capped at the destination's 7-day average price (${tax}% tax + 2.5% setup fee). Realistic trip = units capped by mount weight, by what the destination absorbs in ${days} day(s) at ${labCfg.share}% market share, and by source volume. Check route danger (Caerleon / red zones) before hauling.`)}`;
}
// 6. Predicted vs actual (from your ledger)
function labActual() {
  if (!ledger.length) return '<div class="calc-empty big">No trades in your Profit Ledger yet. Log trades there and this tab compares what you actually made against what the app predicts.</div>';
  const opts = labOpts();
  const by = new Map();
  ledger.forEach((t) => { const g = by.get(t.item) || { qty: 0, cost: 0, rev: 0, n: 0 }; g.qty += t.qty; g.cost += t.buy * t.qty; g.rev += t.sell * t.qty * (1 - t.tax / 100); g.n++; by.set(t.item, g); });
  const rows = [...by].map(([id, g]) => {
    const actual = g.cost ? (g.rev - g.cost) / g.cost * 100 : 0;
    let predicted = null, how = '';
    const recipe = RECIPES.get(id);
    if (recipe && PRICE_CACHE.has(id)) { const p = craftProfit(id, recipe, opts); if (!p.missing) { predicted = p.margin; how = 'craft'; } }
    if (predicted == null && PRICE_CACHE.has(id)) { const b = buyQuote(id).price, s = sellQuoteFor(id, opts).price; if (b && s) { predicted = (s * (1 - opts.sellFee / 100) - b) / b * 100; how = 'flip'; } }
    return { id, ...g, actual, predicted, how, profit: g.rev - g.cost };
  }).sort((a, b) => b.profit - a.profit);
  const sum = rows.reduce((s, r) => s + r.profit, 0);
  return `<div class="lab-kpis"><div><small>ITEMS TRADED</small><b>${rows.length}</b></div><div><small>REALISED PROFIT</small><b class="${cls(sum)}">${sum >= 0 ? '+' : ''}${fmt(sum)}</b></div><div><small>BEATING PREDICTION</small><b>${rows.filter((r) => r.predicted != null && r.actual >= r.predicted).length} / ${rows.filter((r) => r.predicted != null).length}</b></div></div>
  <table class="data-table profit-table"><thead><tr><th>ITEM</th><th>TRADES</th><th>UNITS</th><th>YOUR PROFIT</th><th>YOUR MARGIN</th><th>APP PREDICTS NOW</th><th>DIFFERENCE</th><th>VERDICT</th></tr></thead><tbody>${rows.map((r) => { const d = r.predicted == null ? null : r.actual - r.predicted; return `<tr class="profit-row" data-open-item="${escapeHtml(r.id)}"><td>${itemCell(r.id)}</td><td>${r.n}</td><td>${fmt(r.qty)}</td><td class="${cls(r.profit)}">${r.profit >= 0 ? '+' : ''}${fmt(r.profit)}</td><td class="${cls(r.actual)}">${r.actual.toFixed(1)}%</td><td>${r.predicted == null ? '<span class="subtle">not scanned</span>' : `${r.predicted.toFixed(1)}% <small>${r.how}</small>`}</td><td class="${d == null ? '' : cls(d)}">${d == null ? '—' : `${d >= 0 ? '+' : ''}${d.toFixed(1)} pts`}</td><td>${d == null ? '—' : d >= 5 ? '✅ You beat the market — keep doing it' : d <= -5 ? '⚠ Worse than expected — check fees/haul/sell speed' : '≈ On target'}</td></tr>`; }).join('')}</tbody></table>
  ${labNote('“Your margin” comes from your logged buy/sell prices and fees. “App predicts now” uses current prices with the settings above. Consistently worse results on an item usually mean slow selling, undercutting, or costs the app can’t see (hauling, losses).')}`;
}
// 8. Flip Sniper: poll a pool of liquid items and alert on underpriced listings (alerts go to the Alerts tab)
let snipeTimer = null, snipeBusy = false, snipeLast = 0, snipeDeals = [];
const snipeSeen = new Map();
const FLIP_DEFAULTS = { flipMargin: 25, flipProfit: 5000, flipVol: 10, flipInterval: 30, flipSound: true, flipPool: [], flipMaxAge: 3 };
Object.entries(FLIP_DEFAULTS).forEach(([k, v]) => { if (labCfg[k] == null) labCfg[k] = v; });
function snipeBeep() {
  if (!labCfg.flipSound) return;
  try {
    const ctx = snipeBeep.ctx || (snipeBeep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    [0, 0.16].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = i ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.14);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15);
    });
  } catch { /* audio unavailable */ }
}
let FLIP_CAT_MAP = null;
function flipCatMap() {
  if (!FLIP_CAT_MAP && RECIPES) { FLIP_CAT_MAP = new Map(); profitVariantItems(Object.keys(PROFIT_CATEGORIES)).forEach((it) => FLIP_CAT_MAP.set(it.id, it.cat)); }
  return FLIP_CAT_MAP || new Map();
}
function snipePool() { return [...new Set([...(labCfg.flipPool || []), ...watchlist])]; }
async function buildSnipePool() {
  if (labBusy) return;
  labBusy = true;
  const status = (t) => { const s = document.getElementById('lab-status'); if (s) s.textContent = t; };
  try {
    status('Loading recipes…');
    await scanCategoryPrices(Object.keys(PROFIT_CATEGORIES), 'smart', (d, t) => status(`Prices (all categories) ${d}/${t}…`));
    const scored = [];
    PRICE_CACHE.forEach((rows, id) => {
      const ok = rows.filter((r) => r.city !== 'Black Market');
      const lo = Math.min(...ok.filter((r) => r.sell_price_min > 0).map((r) => r.sell_price_min));
      const hi = Math.max(0, ...ok.map((r) => Math.max(r.buy_price_max || 0, r.sell_price_min || 0)));
      if (isFinite(lo) && hi > lo) scored.push([id, (hi - lo) / lo]);
    });
    const catOf = flipCatMap();
    const perCat = new Map();
    scored.sort((a, b) => b[1] - a[1]).forEach(([id]) => { const c = catOf.get(id) || 'other'; const l = perCat.get(c) || []; if (l.length < 120) { l.push(id); perCat.set(c, l); } });
    const ids = [...perCat.values()].flat();
    await fetchHistoryBatch(ids, (d, t) => status(`Sales history ${d}/${t}…`));
    labCfg.flipPool = ids.filter((id) => Object.values(labHist(id)?.cities || {}).some((c) => c.vol >= labCfg.flipVol)).slice(0, 900);
    saveLab();
    status(`Pool ready: ${labCfg.flipPool.length} liquid items`);
  } catch (error) { status(`Pool failed: ${error.message}`); }
  labBusy = false;
  if (activeView === 'lab') renderLab();
}
function findFlips() {
  const tax = labCfg.premium ? 4 : 8;
  const fresh = (d, mins) => d && !d.startsWith('0001') && Date.now() - Date.parse(`${d}Z`) < mins * 60000;
  const deals = [];
  snipePool().forEach((id) => {
    const rows = cacheRows(id).filter((r) => r.city !== 'Black Market');
    const h = labHist(id);
    rows.forEach((src) => {
      const price = src.sell_price_min;
      if (!(price > 0) || !fresh(src.sell_price_min_date, Math.max(0.5, labCfg.flipMaxAge))) return;
      const options = [];
      rows.forEach((dst) => {
        const bo = dst.buy_price_max;
        if (!(bo > price) || bo > price * 3 || !fresh(dst.buy_price_max_date, Math.max(15, labCfg.flipMaxAge * 3))) return;
        options.push({ kind: dst.city === src.city ? 'instant-same' : 'instant', city: dst.city, resale: bo, unit: bo * (1 - tax / 100) - price, vol: h?.cities?.[dst.city]?.vol ?? null });
      });
      Object.entries(h?.cities || {}).forEach(([city, c]) => {
        if (!(c.avg7 > price) || (c.active || 0) < 4) return;
        options.push({ kind: city === src.city ? 'relist' : 'haul', city, resale: c.avg7, unit: c.avg7 * (1 - (tax + 2.5) / 100) - price, vol: c.vol });
      });
      options.forEach((o) => {
        o.margin = o.unit / price * 100;
        if (o.unit < labCfg.flipProfit || o.margin < labCfg.flipMargin) return;
        if (o.vol != null && o.vol < labCfg.flipVol) return;
        if (o.vol == null && !o.kind.startsWith('instant')) return;
        deals.push({ id, src, price, ...o, key: `${id}|${src.city}|${price}|${o.city}`, at: src.sell_price_min_date });
      });
    });
  });
  const best = new Map();
  deals.forEach((d) => { const k = `${d.id}|${d.src.city}|${d.price}`; const p = best.get(k); const score = d.unit * (d.kind.startsWith('instant') ? 1.5 : 1); if (!p || score > p.score) best.set(k, { ...d, score }); });
  return [...best.values()].sort((a, b) => b.score - a.score);
}
async function runSnipe() {
  if (snipeBusy) return;
  const pool = snipePool();
  if (!pool.length) return;
  snipeBusy = true;
  try {
    await fetchPricesCached(pool, true);
    snipeLast = Date.now();
    snipeDeals = findFlips();
    const fresh = snipeDeals.filter((d) => !snipeSeen.has(d.key));
    fresh.forEach((d) => snipeSeen.set(d.key, Date.now()));
    if (fresh.length) {
      snipeBeep();
      fresh.slice(0, 3).forEach((d) => {
        const msg = `${itemLabel(d.id)} listed ${fmt(d.price)} in ${d.src.city} → ${d.kind.startsWith('instant') ? 'instant sell' : 'resell'} ${fmt(d.resale)} in ${d.city}: +${fmt(d.unit)}/unit (${d.margin.toFixed(0)}%)`;
        labAlertLog.unshift({ at: new Date().toLocaleString(), id: d.id, msg: `⚡ FLIP: ${msg}` });
        if ('Notification' in window && Notification.permission === 'granted') { try { new Notification('⚡ Flip found!', { body: msg, icon: itemIconUrl(d.id), requireInteraction: true }); } catch { /* ignore */ } }
      });
      labAlertLog = labAlertLog.slice(0, 50);
      localStorage.setItem('al_lab_alerts', JSON.stringify(labAlertLog));
    }
  } catch (error) { console.warn('Snipe failed', error); }
  snipeBusy = false;
  if (activeView === 'lab' && (labCfg.sub === 'flip' || labCfg.sub === 'alerts')) renderLab();
}
function toggleSnipe(on) {
  clearInterval(snipeTimer); snipeTimer = null;
  if (on) {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
    snipeBeep.ctx?.resume?.();
    snipeTimer = setInterval(runSnipe, Math.max(20, labCfg.flipInterval) * 1000);
    runSnipe();
  }
  renderLab();
}
function labFlip() {
  const pool = snipePool();
  const armed = !!snipeTimer;
  const kindLabel = { 'instant-same': '⚡ Instant · same city', instant: '⚡ Instant · haul', relist: '📋 Relist · same city', haul: '🐂 Haul & list' };
  const age = (d) => { const s = Math.max(0, Math.round((Date.now() - Date.parse(`${d}Z`)) / 1000)); const txt = s < 60 ? `${s}s ago` : `${Math.floor(s / 60)}m ${s % 60}s ago`; return `<span class="${s <= 90 ? 'pos' : s <= labCfg.flipMaxAge * 60 * 0.75 ? '' : 'neg'}"><b>${txt}</b></span>`; };
  const catOf = flipCatMap();
  const allDeals = pool.length ? findFlips() : [];
  const counts = {};
  allDeals.forEach((d) => { const c = catOf.get(d.id) || 'other'; counts[c] = (counts[c] || 0) + 1; });
  const deals = labCfg.flipCat ? allDeals.filter((d) => (catOf.get(d.id) || 'other') === labCfg.flipCat) : allDeals;
  const flipAlerts = labAlertLog.filter((a) => String(a.msg).startsWith('⚡ FLIP')).length;
  const catBar = `<div class="calc-seg top-cats" id="lab-f-cats"><button type="button" data-fcat="" class="${!labCfg.flipCat ? 'active' : ''}">All (${allDeals.length})</button>${[...Object.entries(PROFIT_CATEGORIES), ['other', 'Watchlist / other']].map(([k, v]) => `<button type="button" data-fcat="${k}" class="${labCfg.flipCat === k ? 'active' : ''}">${v} (${counts[k] || 0})</button>`).join('')}</div>`;
  return `<div class="lab-settings">
      <button class="calc-scan" id="lab-f-arm" type="button" style="${armed ? 'background:var(--red);color:#fff' : ''}">${armed ? '■ Stop sniper' : '▶ Start sniper'}</button>
      <button class="button" id="lab-f-pool" type="button">↻ Build pool</button>
      ${labField('lab-f-margin', 'Min margin %', labCfg.flipMargin, 5)}${labField('lab-f-profit', 'Min profit / unit', labCfg.flipProfit, 1000)}${labField('lab-f-vol', 'Min sold / day', labCfg.flipVol, 5)}${labField('lab-f-int', 'Check every (sec)', labCfg.flipInterval, 15)}${labField('lab-f-age', 'Max offer age (min)', labCfg.flipMaxAge, 1)}
      <label class="calc-mini-check"><input type="checkbox" id="lab-f-sound" ${labCfg.flipSound ? 'checked' : ''}> Sound</label>
    </div>
    <div class="lab-kpis"><div><small>STATUS</small><b class="${armed ? 'pos' : ''}">${armed ? (snipeBusy ? 'Scanning…' : '● Armed') : 'Off'}</b></div><div><small>WATCHING</small><b>${fmt(pool.length)} <em>items</em></b></div><div><small>LAST CHECK</small><b>${snipeLast ? new Date(snipeLast).toLocaleTimeString() : '—'}</b></div><div><small>LIVE DEALS</small><b class="pos">${allDeals.length}</b></div><div><small>IN ALERTS LOG</small><b>${flipAlerts}</b> <em>see 🔔 Alerts</em></div></div>
    ${pool.length ? catBar : ''}
    ${!pool.length ? '<div class="calc-empty big">Press “Build pool” first. It scans prices in every category, then keeps the most liquid items with the biggest price gaps from each category (up to 900 items). The first build takes a minute or two. Your watchlist is always included.</div>'
      : deals.length ? `<table class="data-table profit-table"><thead><tr><th>#</th><th>ITEM</th><th>BUY IN</th><th>LISTED</th><th>TYPE</th><th>SELL TO</th><th>PROFIT / UNIT</th><th>MARGIN</th><th>SOLD / DAY</th></tr></thead><tbody>${deals.slice(0, 60).map((d, i) => `<tr class="profit-row" data-open-item="${escapeHtml(d.id)}"><td>${i + 1}</td><td>${itemCell(d.id, escapeHtml(PROFIT_CATEGORIES[catOf.get(d.id)] || 'Watchlist / other'))}</td><td>${escapeHtml(d.src.city)} <small>@ <b>${fmt(d.price)}</b></small></td><td><small>${age(d.at)}</small></td><td>${kindLabel[d.kind]}</td><td>${escapeHtml(d.city)} <small>@ ${fmt(d.resale)}${d.kind.startsWith('instant') ? ' buy order' : ' (7d avg)'}</small></td><td class="pos"><b>+${fmt(d.unit)}</b></td><td class="pos">${d.margin.toFixed(0)}%</td><td>${d.vol == null ? '—' : fmt(d.vol)}</td></tr>`).join('')}</tbody></table>`
      : `<div class="calc-empty big">No deals above your thresholds right now.${armed ? ' The sniper keeps checking and will beep, notify and log to 🔔 Alerts the moment one appears.' : ' Press “Start sniper”.'}</div>`}
    ${labNote(`⚡ Instant = buy the cheap listing and sell straight into an existing buy order (${labCfg.premium ? 4 : 8}% tax). 📋/🐂 = resell as a sell order at the item's real 7-day average sale price (+2.5% setup fee), so fake inflated listings can't trigger alerts. Only offers seen in the last ${labCfg.flipMaxAge} min are shown; buy orders must be under ${Math.max(15, labCfg.flipMaxAge * 3)} min old. Every new deal is logged to the 🔔 Alerts tab and sends a desktop notification. The sniper keeps running while you use other tabs. Data comes from Albion Data Project uploads and doesn't show listed quantities, so check the amount in-game.`)}`;
}
setInterval(() => { if (activeView === 'lab' && labCfg.sub === 'flip' && !document.activeElement?.closest?.('.lab-settings')) renderLab(); }, 5000);
// 7. Alerts
function checkLabAlerts(manual = false) {
  if ((!labCfg.alertOn && !manual) || !RECIPES) return;
  const hits = [];
  Object.keys(PROFIT_CATEGORIES).forEach((cat) => {
    labRows([cat]).forEach((r) => {
      if (r.risky || r.net < labCfg.alertProfit || r.margin < labCfg.alertMargin) return;
      if (labCfg.alertVol > 0 && (r.cityVol == null || r.cityVol < labCfg.alertVol)) return;
      hits.push(r);
    });
  });
  hits.sort((a, b) => b.net - a.net);
  const now = Date.now();
  const fresh = hits.filter((r) => manual || now - (labNotified.get(r.id) || 0) > 6 * 3600000).slice(0, 5);
  fresh.forEach((r) => {
    labNotified.set(r.id, now);
    const msg = `${itemLabel(r.id)}: +${fmt(r.net)}/batch, ${r.margin.toFixed(0)}% margin${r.cityVol != null ? `, ${fmt(r.cityVol)}/day` : ''} (${r.sell.city})`;
    labAlertLog.unshift({ at: new Date().toLocaleString(), id: r.id, msg });
    if ('Notification' in window && Notification.permission === 'granted') { try { new Notification('Albion Ledger: craft alert', { body: msg, icon: itemIconUrl(r.id) }); } catch { /* ignore */ } }
  });
  labAlertLog = labAlertLog.slice(0, 50);
  localStorage.setItem('al_lab_alerts', JSON.stringify(labAlertLog));
}
function labAlerts() {
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  return `<div class="lab-settings">
      <label class="calc-mini-check"><input type="checkbox" id="lab-a-on" ${labCfg.alertOn ? 'checked' : ''}> Enable desktop alerts</label>
      <label class="lab-field"><span>Min margin %</span><input id="lab-a-margin" class="calc-input" type="number" min="0" value="${labCfg.alertMargin}"></label>
      <label class="lab-field"><span>Min profit / batch</span><input id="lab-a-profit" class="calc-input" type="number" min="0" step="1000" value="${labCfg.alertProfit}"></label>
      <label class="lab-field"><span>Min sold / day</span><input id="lab-a-vol" class="calc-input" type="number" min="0" value="${labCfg.alertVol}"></label>
      <button class="button" id="lab-a-test" type="button">Check now</button><button class="button" id="lab-a-clear" type="button">Clear log</button>
    </div>
    <div class="subtle" style="margin:8px 0 12px">Notification permission: <b>${perm}</b>. Alerts are checked after every price refresh (auto every 5 minutes) across all categories; each item alerts at most once every 6 hours. Items flagged as possible manipulation never alert. “Min sold/day” only works for items whose sales history has been scanned here.</div>
    ${labAlertLog.length ? `<table class="data-table profit-table"><thead><tr><th>TIME</th><th>ALERT</th></tr></thead><tbody>${labAlertLog.map((a) => `<tr class="profit-row" data-open-item="${escapeHtml(a.id)}"><td>${escapeHtml(a.at)}</td><td>${itemCell(a.id, escapeHtml(a.msg))}</td></tr>`).join('')}</tbody></table>` : '<div class="calc-empty">No alerts yet.</div>'}`;
}

shell();
showView('home');
// Gold ticker every minute (only while Overview is open); full price refresh every 5 minutes
setInterval(() => { if (document.getElementById('gold-ticker')) loadGoldTicker(true); }, 60 * 1000);
setInterval(() => refreshCurrentPrices(true), 5 * 60 * 1000);
loadItemDatabase().then(() => {
  const active = document.activeElement;
  if (CALCULATORS[activeView] && calcState && RECIPES) {
    populateCalculatorItems(activeView);
    if (calcState.recipe) { renderCalculatorPriceList(); renderCalculatorResults(); }
  }
  if (activeView === 'top') renderTopCrafts();
  if (active?.classList?.contains('search-input')) active.dispatchEvent(new Event('input'));
});