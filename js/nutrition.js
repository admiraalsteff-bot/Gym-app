// nutrition.js — voeding: typ wat je at, de app zoekt de voedingswaarden op.
import { getState, update, uid, today, toISODate, formatDate } from './storage.js';
import { esc, $, toast, cssVar, tooltipStyle, longToday } from './util.js';
import {
  parseInput, searchLocal, searchOFF, lookupBarcode, myFoods, normalize,
  toGrams, macrosFor, defaultAmount, amountLabel, round1,
} from './food-search.js';
import { scanBarcode } from './scanner.js';
import { nf, haptic, weekStrip, enableSwipe, swipeRow, ring, animateRings } from './ui.js';

export const MEALS = [
  { id: 'ontbijt', label: 'Ontbijt' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'diner', label: 'Diner' },
  { id: 'snack', label: 'Snacks' },
];

// Kies de maaltijd op basis van de tijd (alleen voor vandaag)
function mealForNow() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  if (h >= 4 && h < 10.5) return 'ontbijt';
  if (h >= 10.5 && h < 14.5) return 'lunch';
  if (h >= 17 && h < 21) return 'diner';
  return 'snack';
}

// Doelen voor koolhydraten en vet: opgeslagen, of afgeleid (25% van je calorieën uit vet, de rest koolhydraten)
export function fullGoals() {
  const g = getState().goals;
  const fat = g.fat ?? Math.round((g.kcal * 0.25) / 9);
  const carbs = g.carbs ?? Math.max(0, Math.round((g.kcal - g.protein * 4 - fat * 9) / 4));
  return { ...g, fat, carbs };
}

const charts = {};
let selectedDate = today();
let range = 14;          // dagen in de grafieken
let shown = new Map();   // key → product, voor de suggesties die nu in beeld zijn
let picked = null;       // { food, qty, unit } — het product waarvan je de hoeveelheid kiest
let offTimer = null;
let offAbort = null;
let preferredMeal = null; // gekozen via "+ toevoegen" bij een maaltijd

const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SOURCE = { local: 'Basislijst', off: 'Open Food Facts', manual: 'Eigen invoer' };

export function renderNutrition() {
  const { goals, settings } = getState();
  $('#view-food').innerHTML = `
    <p class="eyebrow">${longToday()}</p>
    <h1>Voeding</h1>
    <div id="food-week" class="week-strip"></div>
    <div id="food-ring" class="card ring-card"></div>
    <div id="water-card" class="card water-card"></div>

    <div class="card">
      <label for="food-q">Wat heb je gegeten?</label>
      <div class="search-row">
        <div class="search-box">
          <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input id="food-q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"
            placeholder="bv. 200 g kipfilet">
        </div>
        <button type="button" id="scan-btn" class="scan-btn" aria-label="Barcode scannen">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M16.5 8v8"/></svg>
        </button>
      </div>
      <div id="suggest" class="suggest" role="listbox" aria-label="Suggesties"></div>
      <div id="picker" class="picker" hidden></div>
      <div id="favs" class="chips"></div>
    </div>

    <div id="food-list"></div>

    <div class="card">
      <div class="seg" role="group" aria-label="Periode">
        <button data-range="7">7 dagen</button><button data-range="14">14 dagen</button><button data-range="30">30 dagen</button>
      </div>
      <h3>Calorieën per dag</h3>
      <div class="chart-box"><canvas id="kcal-chart" role="img" aria-label="Staafdiagram calorieën per dag met dagdoel"></canvas></div>
      <h3 class="mt">Eiwit per dag</h3>
      <div class="chart-box"><canvas id="protein-chart" role="img" aria-label="Staafdiagram eiwit per dag met dagdoel"></canvas></div>
      <table id="food-summary"></table>
    </div>

    <details class="card">
      <summary>Handmatig invoeren</summary>
      <form id="manual-form">
        <label>Naam <input id="m-name" required maxlength="60" placeholder="bv. Lasagne van oma"></label>
        <div class="row">
          <label>Calorieën <input type="number" id="m-kcal" inputmode="numeric" min="0" required></label>
          <label>Eiwit (g) <input type="number" id="m-protein" inputmode="decimal" min="0" step="0.1" value="0"></label>
        </div>
        <div class="row">
          <label>Koolhydraten (g) <input type="number" id="m-carbs" inputmode="decimal" min="0" step="0.1" value="0"></label>
          <label>Vet (g) <input type="number" id="m-fat" inputmode="decimal" min="0" step="0.1" value="0"></label>
        </div>
        <p class="hint">Waarden voor één portie. Het product wordt bewaard bij je eigen producten.</p>
        <button type="submit" class="primary">Toevoegen</button>
      </form>
    </details>

    <details class="card">
      <summary>Dagdoelen aanpassen</summary>
      <form id="goal-form">
        <div class="row">
          <label>Calorieën (kcal) <input type="number" id="goal-kcal" inputmode="numeric" min="500" max="10000" value="${goals.kcal}"></label>
          <label>Eiwit (g) <input type="number" id="goal-protein" inputmode="numeric" min="10" max="500" value="${goals.protein}"></label>
        </div>
        <label>Water (glazen van 250 ml) <input type="number" id="goal-water" inputmode="numeric" min="1" max="20" value="${settings.waterGoal ?? 8}"></label>
        <p class="hint">Koolhydraten en vet worden hieruit berekend (25% van je calorieën uit vet). Of laat ze uitrekenen bij Profiel → Doelen berekenen.</p>
        <p class="hint">Vuistregel eiwit voor krachttraining: 1,6–2,2 g per kg lichaamsgewicht
          (voor jou ${Math.round(settings.bodyweight * 1.6)}–${Math.round(settings.bodyweight * 2.2)} g).</p>
        <button type="submit" class="primary">Doelen opslaan</button>
      </form>
    </details>

    <p class="hint center source-note">Voedingswaarden: ingebouwde basislijst (gemiddelden) en
      <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (open data, ODbL).</p>`;

  const q = $('#food-q');
  q.addEventListener('input', onSearchInput);
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const first = $('#suggest [data-key]');
      if (first) first.click();
    }
  });
  $('#scan-btn').addEventListener('click', onScan);
  weekStrip($('#food-week'), {
    selected: selectedDate,
    hasData: (iso) => getState().food.some((f) => f.date === iso),
    onChange: (iso) => { selectedDate = iso; renderDay(); },
  });
  $('#manual-form').addEventListener('submit', addManual);
  $('#goal-form').addEventListener('submit', saveGoals);
  document.querySelectorAll('[data-range]').forEach((b) =>
    b.addEventListener('click', () => { range = Number(b.dataset.range); renderCharts(); }));

  picked = null;
  renderFavs();
  renderDay();
  renderCharts();
}

/* ---------- Zoeken met suggesties ---------- */

function onSearchInput() {
  const text = $('#food-q').value;
  const parsed = parseInput(text);
  closePicker();
  clearTimeout(offTimer);
  offAbort?.abort();

  if (!parsed.name || parsed.name.length < 2) {
    $('#suggest').innerHTML = '';
    $('#favs').hidden = false;
    return;
  }
  $('#favs').hidden = true;

  // Direct: eigen producten + basislijst
  const { mine, base } = searchLocal(parsed.name);
  renderSuggestions(parsed, mine, base, { loading: navigator.onLine && parsed.name.length >= 3 });

  // Na een korte pauze in het typen: Open Food Facts
  if (parsed.name.length < 3) return;
  if (!navigator.onLine) {
    renderSuggestions(parsed, mine, base, { offline: true });
    return;
  }
  offTimer = setTimeout(async () => {
    offAbort = new AbortController();
    try {
      const off = await searchOFF(parsed.name, offAbort.signal);
      if ($('#food-q')?.value !== text || picked) return; // je typt alweer iets anders, of koos al
      const known = new Set([...mine, ...base].map((f) => f.key));
      renderSuggestions(parsed, mine, base, { off: off.filter((f) => !known.has(f.key)) });
    } catch (err) {
      if (err.name === 'AbortError') return;
      renderSuggestions(parsed, mine, base, { error: true });
    }
  }, 450);
}

function suggestionRow(food, parsed) {
  shown.set(food.key, food);
  const amt = defaultAmount(food, parsed);
  const m = macrosFor(food, toGrams(food, amt.qty, amt.unit));
  const sub = [food.brand, `${food.per100.kcal} kcal per 100 g`].filter(Boolean).map(esc).join(' · ');
  return `<button type="button" class="sugg" role="option" data-key="${esc(food.key)}">
      <span class="sugg-main"><span class="sugg-name">${esc(food.name)}</span><span class="sugg-sub">${sub}</span></span>
      <span class="sugg-kcal"><b>${m.kcal}</b> kcal<small>${esc(amountLabel(food, amt.qty, amt.unit))}</small></span>
    </button>`;
}

function renderSuggestions(parsed, mine, base, state = {}) {
  shown = new Map();
  const sections = [];
  if (mine.length) sections.push(`<p class="sugg-head">Mijn producten</p>` + mine.map((f) => suggestionRow(f, parsed)).join(''));
  if (base.length) sections.push(`<p class="sugg-head">Basisproducten</p>` + base.map((f) => suggestionRow(f, parsed)).join(''));

  let offHtml = '';
  if (state.loading) offHtml = `<p class="sugg-head">Open Food Facts</p><p class="sugg-status"><span class="spinner"></span>Zoeken…</p>`;
  else if (state.offline) offHtml = `<p class="sugg-status">Offline: alleen je eigen producten en de basislijst.</p>`;
  else if (state.error) offHtml = `<p class="sugg-status">Open Food Facts is nu niet bereikbaar. Probeer het later opnieuw.</p>`;
  else if (state.off?.length) offHtml = `<p class="sugg-head">Open Food Facts</p>` + state.off.map((f) => suggestionRow(f, parsed)).join('');
  else if (state.off) offHtml = `<p class="sugg-status">Geen merkproducten gevonden in Open Food Facts.</p>`;
  if (offHtml) sections.push(offHtml);

  if (!sections.length) sections.push('<p class="sugg-status">Niets gevonden.</p>');
  $('#suggest').innerHTML = sections.join('');
  $('#suggest').querySelectorAll('[data-key]').forEach((b) =>
    b.addEventListener('click', () => openPicker(shown.get(b.dataset.key), parsed)));
}

/* ---------- Hoeveelheid kiezen ---------- */

function openPicker(food, parsed) {
  const saved = getState().myFoods?.[food.key];
  const f = saved ? { ...food, ...saved } : food;
  picked = { food: f, ...defaultAmount(f, parsed), meal: preferredMeal || (selectedDate === today() ? mealForNow() : 'snack') };
  clearTimeout(offTimer); // late zoekresultaten niet meer tonen
  offAbort?.abort();
  $('#suggest').innerHTML = '';
  $('#favs').hidden = true;
  renderPicker();
  $('#picker').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closePicker() {
  picked = null;
  const p = $('#picker');
  if (p) { p.hidden = true; p.innerHTML = ''; }
}

function renderPicker() {
  const { food, qty, unit } = picked;
  const isMine = !!getState().myFoods?.[food.key];
  const el = $('#picker');
  el.hidden = false;
  el.innerHTML = `
    <div class="picker-head">
      <div>
        <p class="picker-name">${esc(food.name)}</p>
        <p class="sugg-sub">${[food.brand, SOURCE[food.source]].filter(Boolean).map(esc).join(' · ')}</p>
      </div>
      <button type="button" class="icon" id="pick-close" aria-label="Annuleren">${ICON_X}</button>
    </div>
    <div class="amount-row">
      <input id="pick-qty" type="number" inputmode="decimal" min="0" step="${unit === 'piece' ? 0.5 : 5}" value="${round1(qty)}" aria-label="Hoeveelheid">
      <div class="seg unit-seg" role="group" aria-label="Eenheid">
        <button type="button" data-unit="g" aria-pressed="${unit === 'g'}">gram</button>
        ${food.piece ? `<button type="button" data-unit="piece" aria-pressed="${unit === 'piece'}">${esc(food.piece.label)} <small>${round1(food.piece.g)} g</small></button>` : ''}
      </div>
    </div>
    <div id="pick-macros" class="macro-grid"></div>
    <div class="seg meal-seg" role="group" aria-label="Maaltijd">
      ${MEALS.map((m) => `<button type="button" data-meal="${m.id}" aria-pressed="${picked.meal === m.id}">${m.label}</button>`).join('')}
    </div>
    <button type="button" id="pick-add" class="primary">Toevoegen</button>
    ${isMine ? '<button type="button" id="pick-forget" class="text-btn">Verwijder uit mijn producten</button>' : ''}`;

  const qtyInput = $('#pick-qty');
  qtyInput.addEventListener('input', () => { picked.qty = parseFloat(qtyInput.value.replace(',', '.')) || 0; renderPickMacros(); });
  el.querySelectorAll('[data-unit]').forEach((b) => b.addEventListener('click', () => switchUnit(b.dataset.unit)));
  el.querySelectorAll('[data-meal]').forEach((b) => b.addEventListener('click', () => {
    haptic();
    picked.meal = b.dataset.meal;
    el.querySelectorAll('[data-meal]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  $('#pick-close').addEventListener('click', () => { closePicker(); $('#favs').hidden = false; });
  $('#pick-add').addEventListener('click', addPicked);
  $('#pick-forget')?.addEventListener('click', () => {
    update((s) => { delete s.myFoods[food.key]; });
    toast('Verwijderd uit mijn producten');
    closePicker();
    renderFavs();
    $('#favs').hidden = false;
  });
  renderPickMacros();
}

function switchUnit(unit) {
  const { food, qty } = picked;
  if (unit === picked.unit) return;
  const grams = toGrams(food, qty, picked.unit);
  picked.unit = unit;
  picked.qty = unit === 'piece' ? Math.max(0.5, Math.round((grams / food.piece.g) * 2) / 2) : Math.round(grams);
  renderPicker();
}

function renderPickMacros() {
  const { food, qty, unit } = picked;
  const m = macrosFor(food, toGrams(food, qty, unit));
  $('#pick-macros').innerHTML = `
    <div class="macro hero"><b>${nf(m.kcal, 0)}</b><span>kcal</span></div>
    <div class="macro"><b>${nf(m.protein)}</b><span>eiwit g</span></div>
    <div class="macro"><b>${nf(m.carbs)}</b><span>koolh. g</span></div>
    <div class="macro"><b>${nf(m.fat)}</b><span>vet g</span></div>`;
}

function addPicked() {
  const { food, qty, unit, meal } = picked;
  if (!(qty > 0)) { toast('Vul een hoeveelheid in'); return; }
  haptic(12);
  addEntry(food, qty, unit, meal);
  preferredMeal = null;
  $('#food-q').value = '';
  closePicker();
  renderFavs();
  $('#favs').hidden = false;
}

// Voeg toe aan de dag én onthoud het product bij "mijn producten"
function addEntry(food, qty, unit, meal = selectedDate === today() ? mealForNow() : 'snack') {
  const grams = toGrams(food, qty, unit);
  const m = macrosFor(food, grams);
  const label = amountLabel(food, qty, unit);
  update((s) => {
    s.food.push({
      id: uid(), date: selectedDate, name: food.brand ? `${food.name} (${food.brand})` : food.name,
      amount: label, grams: Math.round(grams), ...m, foodKey: food.key, meal,
    });
    s.myFoods ??= {};
    const prev = s.myFoods[food.key];
    s.myFoods[food.key] = {
      key: food.key, source: food.source, code: food.code, name: food.name, brand: food.brand || '',
      per100: food.per100, piece: food.piece,
      count: (prev?.count || 0) + 1, lastUsed: Date.now(), lastAmount: { qty, unit },
    };
  });
  toast(`${food.name} toegevoegd`);
  renderDay();
  renderCharts();
}

/* ---------- Vaak gegeten ---------- */

function renderFavs() {
  const favs = myFoods().sort((a, b) => b.count - a.count || b.lastUsed - a.lastUsed).slice(0, 8);
  const el = $('#favs');
  el.innerHTML = favs.length
    ? `<p class="hint">Vaak gegeten</p>` + favs.map((f) => {
        const a = f.lastAmount || defaultAmount(f, null);
        return `<button type="button" class="chip" data-fav="${esc(f.key)}">${esc(f.name)} <small>${esc(amountLabel(f, a.qty, a.unit))}</small></button>`;
      }).join('')
    : '<p class="hint">Tip: typ bijvoorbeeld "250 g magere kwark" of scan een barcode. Wat je vaak eet verschijnt hier.</p>';
  el.querySelectorAll('[data-fav]').forEach((b) =>
    b.addEventListener('click', () => openPicker(getState().myFoods[b.dataset.fav], null)));
}

/* ---------- Barcode ---------- */

async function onScan() {
  const code = await scanBarcode();
  if (!code) return;
  const known = myFoods().find((f) => f.code === code);
  if (known) { openPicker(known, null); return; }
  toast('Product opzoeken…');
  try {
    const food = await lookupBarcode(code);
    if (food) {
      openPicker(food, null);
    } else {
      toast('Barcode niet gevonden in Open Food Facts');
      const d = $('#manual-form').closest('details');
      d.open = true;
      $('#m-name').focus();
    }
  } catch {
    toast(navigator.onLine ? 'Open Food Facts is niet bereikbaar' : 'Geen internet: barcode opzoeken lukt nu niet');
  }
}

/* ---------- Handmatig ---------- */

function addManual(e) {
  e.preventDefault();
  const num = (id) => parseFloat(String($(id).value).replace(',', '.')) || 0;
  const name = $('#m-name').value.trim();
  if (!name) return;
  // Eén portie = de ingevulde waarden. Intern rekenen we met "100 g = 1 portie".
  const food = {
    key: 'm:' + normalize(name), source: 'manual', name,
    per100: { kcal: Math.round(num('#m-kcal')), protein: num('#m-protein'), carbs: num('#m-carbs'), fat: num('#m-fat') },
    piece: { g: 100, label: 'portie' },
  };
  addEntry(food, 1, 'piece');
  e.target.reset();
  e.target.closest('details').open = false;
  renderFavs();
}

function saveGoals(e) {
  e.preventDefault();
  const kcal = parseInt($('#goal-kcal').value, 10);
  const protein = parseInt($('#goal-protein').value, 10);
  const water = parseInt($('#goal-water').value, 10);
  update((s) => {
    if (water >= 1 && water <= 20) s.settings.waterGoal = water;
    if (kcal > 0) s.goals.kcal = kcal;
    if (protein > 0) s.goals.protein = protein;
    delete s.goals.carbs; // koolhydraten en vet opnieuw afleiden van de nieuwe doelen
    delete s.goals.fat;
  });
  toast('Doelen opgeslagen');
  renderDay();
  renderCharts();
}

/* ---------- Water ---------- */

const GLASS = '<svg viewBox="0 0 24 30" aria-hidden="true"><path class="glass-water" d="M5.2 12h13.6l-1.3 14.2a2 2 0 0 1-2 1.8H8.5a2 2 0 0 1-2-1.8z"/><path class="glass-line" d="M3.5 3h17l-2.2 23.2a2 2 0 0 1-2 1.8H7.7a2 2 0 0 1-2-1.8z"/></svg>';

function setWater(n) {
  update((s) => {
    s.water ??= {};
    if (n > 0) s.water[selectedDate] = n;
    else delete s.water[selectedDate];
  });
  renderWater(true);
}

function renderWater(changed = false) {
  const { water = {}, settings } = getState();
  const goal = settings.waterGoal ?? 8;
  const n = water[selectedDate] || 0;
  const slots = Math.max(goal, n);
  const el = $('#water-card');
  el.innerHTML = `
    <div class="water-head">
      <div><h3>Water</h3><span class="water-amount${n >= goal ? ' done' : ''}">${nf(n * 0.25, 2)} <small>/ ${nf(goal * 0.25, 2)} L</small></span></div>
      <div class="water-btns">
        <button type="button" class="water-step" data-w="-1" aria-label="Glas eraf" ${n ? '' : 'disabled'}>−</button>
        <button type="button" class="water-step plus" data-w="1" aria-label="Glas water erbij">+</button>
      </div>
    </div>
    <div class="glasses" role="group" aria-label="${n} van ${goal} glazen">
      ${Array.from({ length: slots }, (_, i) => `<button type="button" class="glass${i < n ? ' full' : ''}${changed && i === n - 1 ? ' pop' : ''}" data-g="${i + 1}" aria-label="${i + 1} ${i ? 'glazen' : 'glas'}">${GLASS}</button>`).join('')}
    </div>
    <p class="hint">${n >= goal ? 'Doel gehaald, goed gedronken!' : `Nog ${goal - n} ${goal - n === 1 ? 'glas' : 'glazen'} (250 ml) te gaan. Tik op een glas of op +.`}</p>`;
  el.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => { haptic(); setWater(Math.max(0, n + Number(b.dataset.w))); }));
  // tik op een glas: tot en met dat glas gedronken (nog eens tikken op het laatste = eentje minder)
  el.querySelectorAll('[data-g]').forEach((b) => b.addEventListener('click', () => {
    haptic();
    const g = Number(b.dataset.g);
    setWater(g === n ? g - 1 : g);
  }));
}

/* ---------- Dagoverzicht ---------- */

function dayTotals(date) {
  const items = getState().food.filter((f) => f.date === date);
  const sum = (k) => round1(items.reduce((s, f) => s + (f[k] || 0), 0));
  return { items, kcal: Math.round(sum('kcal')), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') };
}

function renderDay() {
  const g = fullGoals();
  const t = dayTotals(selectedDate);
  const left = g.kcal - t.kcal;

  const macro = (label, val, goal) => `
    <div class="mini-ring">
      <div class="mini-ring-svg">${ring(val / goal, 58, 6)}<span>${Math.round((val / goal) * 100)}%</span></div>
      <div><b>${nf(val, 0)}<small> / ${nf(goal, 0)} g</small></b><span>${label}</span></div>
    </div>`;

  $('#food-ring').innerHTML = `
    <div class="big-ring">
      ${ring(t.kcal / g.kcal, 168, 14, left < 0 ? 'over' : '')}
      <div class="big-ring-label">
        <b>${nf(Math.abs(left), 0)}</b>
        <span>${left >= 0 ? 'kcal over' : 'kcal boven doel'}</span>
        <small>${nf(t.kcal, 0)} / ${nf(g.kcal, 0)}</small>
      </div>
    </div>
    <div class="mini-rings">
      ${macro('eiwit', t.protein, g.protein)}
      ${macro('koolhydraten', t.carbs, g.carbs)}
      ${macro('vet', t.fat, g.fat)}
    </div>`;
  // ringen vloeiend laten vollopen
  animateRings($('#food-ring'));
  renderWater();

  // Per maaltijd
  const byMeal = Object.fromEntries(MEALS.map((m) => [m.id, []]));
  for (const f of t.items) (byMeal[f.meal] || byMeal.snack).push(f);

  $('#food-list').innerHTML = `<div class="card meals">` + MEALS.map((m) => {
    const items = byMeal[m.id];
    const kcal = items.reduce((sum, f) => sum + f.kcal, 0);
    return `<section class="meal">
      <div class="meal-head">
        <h3>${m.label}</h3>
        <span class="meal-kcal">${items.length ? nf(kcal, 0) + ' kcal' : ''}</span>
        <button type="button" class="meal-add" data-add-meal="${m.id}" aria-label="Toevoegen aan ${m.label.toLowerCase()}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        </button>
      </div>
      ${items.length ? `<ul class="swipe-list">${items.map((f) => swipeRow(f.id, `
        <div class="fr-main"><span class="fr-name">${esc(f.name)}</span>
          <span class="fr-sub">${f.amount ? esc(f.amount) + ' · ' : ''}E ${nf(f.protein ?? 0)} · K ${nf(f.carbs)} · V ${nf(f.fat)}</span></div>
        <span class="fr-kcal">${nf(f.kcal, 0)}<small> kcal</small></span>`)).join('')}</ul>` : ''}
    </section>`;
  }).join('') + `</div>${t.items.length ? '<p class="hint center">Veeg naar links om te verwijderen.</p>' : ''}`;

  document.querySelectorAll('[data-add-meal]').forEach((b) => b.addEventListener('click', () => {
    haptic();
    preferredMeal = b.dataset.addMeal;
    if (picked) { picked.meal = preferredMeal; renderPicker(); }
    const q = $('#food-q');
    q.scrollIntoView({ behavior: 'smooth', block: 'center' });
    q.focus({ preventScroll: true });
    toast(`Toevoegen aan ${MEALS.find((m) => m.id === preferredMeal).label.toLowerCase()}`);
  }));

  enableSwipe($('#food-list'), (id) => {
    const idx = getState().food.findIndex((f) => f.id === id);
    if (idx < 0) return;
    const removed = getState().food[idx];
    update((s) => { s.food.splice(idx, 1); });
    renderDay();
    renderCharts();
    toast(`${removed.name} verwijderd`, {
      action: 'Ongedaan maken',
      onAction: () => { update((s) => s.food.splice(idx, 0, removed)); renderDay(); renderCharts(); },
    });
  });
}

/* ---------- Grafieken: twee aparte grafieken (kcal en gram hebben elk hun eigen as) ---------- */
function renderCharts() {
  document.querySelectorAll('[data-range]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.range) === range)));
  const { goals } = getState();
  const days = [];
  for (let i = range - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(toISODate(d));
  }
  const totals = days.map(dayTotals);
  const labels = days.map((d) => formatDate(d, { day: 'numeric', month: 'short' }));

  drawBar('kcal', labels, totals.map((t) => t.kcal), goals.kcal, 'kcal', cssVar('--series-1'));
  drawBar('protein', labels, totals.map((t) => t.protein), goals.protein, 'g', cssVar('--series-1'));

  // Samenvatting (alleen dagen waarop je iets hebt gelogd)
  const logged = totals.filter((t) => t.items.length);
  const avg = (k) => (logged.length ? Math.round(logged.reduce((s, t) => s + t[k], 0) / logged.length) : 0);
  const hit = (k) => logged.filter((t) => t[k] >= goals[k]).length;
  $('#food-summary').innerHTML = `
    <thead><tr><th>Laatste ${range} dagen</th><th class="num">Calorieën</th><th class="num">Eiwit</th></tr></thead>
    <tbody>
      <tr><td>Gemiddeld per gelogde dag</td><td class="num">${avg('kcal')} kcal</td><td class="num">${avg('protein')} g</td></tr>
      <tr><td>Doel gehaald</td><td class="num">${hit('kcal')} / ${logged.length}</td><td class="num">${hit('protein')} / ${logged.length}</td></tr>
    </tbody>`;
}

function drawBar(name, labels, values, goal, unit, color) {
  charts[name]?.destroy();
  if (!window.Chart) return;
  charts[name] = new Chart($(`#${name}-chart`), {
    data: {
      labels,
      datasets: [
        {
          type: 'bar',
          label: name === 'kcal' ? 'Calorieën' : 'Eiwit',
          data: values,
          backgroundColor: color,
          hoverBackgroundColor: '#d4fb52',
          borderRadius: { topLeft: 6, topRight: 6 },
          borderSkipped: 'start',
          pointStyle: 'rect',
          maxBarThickness: 22,
          categoryPercentage: 0.85,
          barPercentage: 0.9,
          order: 2,
        },
        {
          type: 'line',
          label: `Doel (${goal} ${unit})`,
          data: labels.map(() => goal),
          borderColor: cssVar('--text-2'),
          borderDash: [4, 4],
          borderWidth: 1,
          pointStyle: 'line',
          pointRadius: 0,
          pointHitRadius: 0,
          order: 1,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 7 } },
        y: { beginAtZero: true, suggestedMax: goal * 1.15, border: { display: false }, ticks: { maxTicksLimit: 5, callback: (v) => `${v.toLocaleString('nl-NL')} ${unit}` } },
      },
      plugins: {
        legend: { position: 'top', align: 'start', labels: { usePointStyle: true, boxWidth: 14, boxHeight: 7, padding: 16, color: cssVar('--text-2'), font: { size: 12, weight: '500' }, sort: (a, b) => a.datasetIndex - b.datasetIndex } },
        tooltip: {
          ...tooltipStyle(),
          filter: (item) => item.datasetIndex === 0,
          callbacks: { label: (c) => ` ${c.parsed.y} ${unit} (doel ${goal})` },
        },
      },
    },
  });
}
