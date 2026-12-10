// food-search.js — van "200 gram kipfilet" naar calorieën en macro's.
//
// Zo werkt het:
//  1. parseInput() haalt hoeveelheid, eenheid en productnaam uit je zin.
//  2. We zoeken eerst in JOUW producten en in de ingebouwde basislijst (direct, ook offline).
//  3. Daarna (als je online bent) in Open Food Facts: een gratis, open database met
//     miljoenen (merk)producten uit supermarkten, gevuld door vrijwilligers.
//  4. Barcodes worden rechtstreeks bij Open Food Facts opgezocht.

import { BASE_FOODS } from './foods-db.js';
import { getState } from './storage.js';

/* ---------- 1. Je zin ontleden ---------- */

const NUMBER_WORDS = {
  een: 1, 'één': 1, twee: 2, drie: 3, vier: 4, vijf: 5, zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10,
  half: 0.5, halve: 0.5, anderhalf: 1.5, anderhalve: 1.5,
};

// eenheid → aantal gram (ml rekenen we als gram) of 'piece' voor stuks
const UNITS = {
  g: 1, gr: 1, gram: 1, grams: 1, grammen: 1,
  kg: 1000, kilo: 1000,
  ml: 1, cl: 10, dl: 100, l: 1000, liter: 1000,
  el: 15, eetlepel: 15, eetlepels: 15,
  tl: 5, theelepel: 5, theelepels: 5,
  glas: 250, glazen: 250, glaasje: 200,
  kop: 200, kopje: 150, kopjes: 150, beker: 250, mok: 250,
  handje: 25, handjes: 25,
  stuk: 'piece', stuks: 'piece', st: 'piece',
  plak: 'piece', plakken: 'piece', plakje: 'piece', plakjes: 'piece',
  snee: 'piece', sneetje: 'piece', sneetjes: 'piece', sneden: 'piece',
  schep: 'piece', scheppen: 'piece', scoop: 'piece', scoops: 'piece',
  portie: 'piece', porties: 'piece', reep: 'piece', repen: 'piece',
};

const unitPattern = Object.keys(UNITS).sort((a, b) => b.length - a.length).join('|');
const numPattern = `(\\d+(?:\\.\\d+)?|${Object.keys(NUMBER_WORDS).join('|')})`;
// "200 g kipfilet", "200g kipfilet", "2 eieren", "1 el pindakaas", "een banaan"
const FRONT = new RegExp(`^${numPattern}\\s*(?:(${unitPattern})\\.?\\s+)?(?:(?:van|aan)\\s+)?(.+)$`);
// "kipfilet 200g", "eieren 2"
const BACK = new RegExp(`^(.+?)\\s+${numPattern}\\s*(${unitPattern})?$`);

/**
 * parseInput('200 gram kipfilet') → { qty: 200, unit: 'g', name: 'kipfilet' }
 * parseInput('2 eieren')         → { qty: 2, unit: null, name: 'eieren' }
 * parseInput('1 el pindakaas')   → { qty: 15, unit: 'g', name: 'pindakaas' }
 */
export function parseInput(text) {
  const t = text.toLowerCase().trim().replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ');
  let m = t.match(FRONT);
  let qtyRaw, unitRaw, name;
  if (m) [, qtyRaw, unitRaw, name] = m;
  else if ((m = t.match(BACK))) [, name, qtyRaw, unitRaw] = m;
  else return { qty: null, unit: null, name: t };

  let qty = NUMBER_WORDS[qtyRaw] ?? parseFloat(qtyRaw);
  let unit = null;
  if (unitRaw) {
    const u = UNITS[unitRaw];
    if (u === 'piece') unit = 'piece';
    else { qty *= u; unit = 'g'; }
  }
  return { qty, unit, name: name.trim() };
}

/* ---------- 2. Zoeken in eigen producten en de basislijst ---------- */

export function normalize(s) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9+% ]/g, ' ').replace(/\s+/g, ' ').trim();
}

function score(query, candidates) {
  let best = 0;
  const words = query.split(' ');
  for (const c of candidates) {
    const a = normalize(c);
    if (a === query) return 100;
    if (a.startsWith(query)) best = Math.max(best, 80);
    else if (query.startsWith(a + ' ') || query.endsWith(' ' + a)) best = Math.max(best, 70);
    else if (a.includes(query)) best = Math.max(best, 60);
    else if (words.every((w) => a.includes(w))) best = Math.max(best, 50);
  }
  return best;
}

export function myFoods() {
  return Object.values(getState().myFoods || {});
}

export function searchLocal(name, limit = 6) {
  const q = normalize(name);
  if (!q) return { mine: [], base: [] };
  const mine = myFoods()
    .map((f) => ({ f, s: score(q, [f.name, f.brand || '']) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.f.count - a.f.count)
    .slice(0, 4)
    .map((x) => x.f);
  const mineKeys = new Set(mine.map((f) => f.key));
  const base = BASE_FOODS
    .filter((f) => !mineKeys.has(f.key))
    .map((f) => ({ f, s: score(q, f.aliases) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.f);
  return { mine, base };
}

/* ---------- 3. Open Food Facts ---------- */

const OFF_FIELDS = 'code,product_name,product_name_nl,brands,nutriments,serving_quantity,quantity';
const searchCache = new Map();

// Zet een Open Food Facts-product om naar ons eigen formaat
function fromOFF(p) {
  const n = p.nutriments || {};
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n.energy_100g != null) kcal = n.energy_100g / 4.184; // kJ → kcal
  if (kcal == null) return null; // zonder voedingswaarden hebben we er niets aan
  const brandRaw = Array.isArray(p.brands) ? p.brands[0] : (p.brands || '').split(',')[0];
  // "xx:albert-heijn" → "Albert Heijn"
  let brand = (brandRaw || '').replace(/^[a-z]{2}:/, '').trim();
  if (brand && brand === brand.toLowerCase()) brand = brand.replace(/-/g, ' ').replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  const name = (p.product_name_nl || p.product_name || '').trim() || 'Onbekend product';
  const serving = parseFloat(p.serving_quantity);
  return {
    key: 'off:' + p.code,
    source: 'off',
    code: p.code,
    name,
    brand,
    per100: {
      kcal: Math.round(kcal),
      protein: round1(n.proteins_100g ?? 0),
      carbs: round1(n.carbohydrates_100g ?? 0),
      fat: round1(n.fat_100g ?? 0),
    },
    piece: serving > 0 ? { g: serving, label: 'portie' } : null,
  };
}

/** Zoek op naam via search.openfoodfacts.org (de publieke zoekdienst van Open Food Facts). */
export async function searchOFF(name, signal) {
  const q = normalize(name);
  if (searchCache.has(q)) return searchCache.get(q);
  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', q);
  url.searchParams.set('langs', 'nl');
  url.searchParams.set('page_size', '10');
  url.searchParams.set('fields', OFF_FIELDS);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Open Food Facts antwoordt niet (' + res.status + ')');
  const data = await res.json();
  const items = (data.hits || []).map(fromOFF).filter(Boolean).slice(0, 6);
  searchCache.set(q, items);
  return items;
}

/** Zoek één product op barcode via world.openfoodfacts.org. Geeft null als het niet bestaat. */
export async function lookupBarcode(code) {
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Open Food Facts antwoordt niet (' + res.status + ')');
  const data = await res.json();
  if (data.status !== 1 || !data.product) return null;
  return fromOFF({ ...data.product, code: data.product.code || code });
}

/* ---------- 4. Rekenen ---------- */

export function round1(n) {
  return Math.round(n * 10) / 10;
}

// Hoeveel gram is "qty unit" van dit product?
export function toGrams(food, qty, unit) {
  return unit === 'piece' && food.piece ? qty * food.piece.g : qty;
}

export function macrosFor(food, grams) {
  const f = grams / 100;
  return {
    kcal: Math.round(food.per100.kcal * f),
    protein: round1(food.per100.protein * f),
    carbs: round1(food.per100.carbs * f),
    fat: round1(food.per100.fat * f),
  };
}

// Kies een logische startwaarde voor de hoeveelheid, op basis van wat je typte
export function defaultAmount(food, parsed) {
  if (parsed?.qty != null) {
    if (parsed.unit === 'g') return { qty: parsed.qty, unit: 'g' };
    if (food.piece) return { qty: parsed.qty, unit: 'piece' };
    // "2 havermout" zonder eenheid: kleine getallen zijn porties van 100 g, grote getallen grammen
    return { qty: parsed.qty >= 10 ? parsed.qty : parsed.qty * 100, unit: 'g' };
  }
  if (food.lastAmount) return food.lastAmount;
  return food.piece ? { qty: 1, unit: 'piece' } : { qty: 100, unit: 'g' };
}

const PLURAL = {
  stuk: 'stuks', ei: 'eieren', plak: 'plakken', plakje: 'plakjes', snee: 'sneden', filet: 'filets', bol: 'bollen',
  banaan: 'bananen', appel: 'appels', peer: 'peren', kiwi: "kiwi's", aardbei: 'aardbeien', tomaat: 'tomaten',
  komkommer: 'komkommers', paprika: "paprika's", wortel: 'wortels', ui: 'uien', champignon: 'champignons',
  courgette: 'courgettes', avocado: "avocado's", dadel: 'dadels', aardappel: 'aardappels', kop: 'koppen',
  flesje: 'flesjes', reep: 'repen', schep: 'scheppen', portie: 'porties',
};

export function amountLabel(food, qty, unit) {
  if (unit === 'piece' && food.piece) {
    const n = round1(qty);
    const label = n > 1 ? PLURAL[food.piece.label] || food.piece.label : food.piece.label;
    return `${String(n).replace('.', ',')} ${label}`;
  }
  return `${Math.round(qty)} g`;
}
