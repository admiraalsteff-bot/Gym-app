// nutrition.js — voeding: typ wat je at, de app zoekt de voedingswaarden op.
import { getState, update, uid, today, toISODate, formatDate } from './storage.js';
import { esc, $, toast, cssVar, tooltipStyle, longToday } from './util.js';
import {
  parseInput, searchLocal, searchOFF, lookupBarcode, myFoods, normalize,
  toGrams, macrosFor, defaultAmount, amountLabel, round1,
} from './food-search.js';
import { scanBarcode } from './scanner.js';

const charts = {};
let selectedDate = today();
let range = 14;          // dagen in de grafieken
let shown = new Map();   // key → product, voor de suggesties die nu in beeld zijn
let picked = null;       // { food, qty, unit } — het product waarvan je de hoeveelheid kiest
let offTimer = null;
let offAbort = null;

const ICON_X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SOURCE = { local: 'Basislijst', off: 'Open Food Facts', manual: 'Eigen invoer' };

export function renderNutrition() {
  const { goals, settings } = getState();
  $('#view-food').innerHTML = `
    <p class="eyebrow">${longToday()}</p>
    <h1>Voeding</h1>
    <div id="food-progress" class="tiles two"></div>
    <div id="macro-strip" class="macro-strip"></div>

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

    <label>Datum <input type="date" id="food-date" value="${selectedDate}" max="${today()}"></label>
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
  $('#food-date').addEventListener('change', (e) => { selectedDate = e.target.value || today(); renderDay(); });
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
  picked = { food: f, ...defaultAmount(f, parsed) };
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
    <button type="button" id="pick-add" class="primary">Toevoegen</button>
    ${isMine ? '<button type="button" id="pick-forget" class="text-btn">Verwijder uit mijn producten</button>' : ''}`;

  const qtyInput = $('#pick-qty');
  qtyInput.addEventListener('input', () => { picked.qty = parseFloat(qtyInput.value.replace(',', '.')) || 0; renderPickMacros(); });
  el.querySelectorAll('[data-unit]').forEach((b) => b.addEventListener('click', () => switchUnit(b.dataset.unit)));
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
    <div class="macro hero"><b>${m.kcal}</b><span>kcal</span></div>
    <div class="macro"><b>${m.protein}</b><span>eiwit g</span></div>
    <div class="macro"><b>${m.carbs}</b><span>koolh. g</span></div>
    <div class="macro"><b>${m.fat}</b><span>vet g</span></div>`;
}

function addPicked() {
  const { food, qty, unit } = picked;
  if (!(qty > 0)) { toast('Vul een hoeveelheid in'); return; }
  addEntry(food, qty, unit);
  $('#food-q').value = '';
  closePicker();
  renderFavs();
  $('#favs').hidden = false;
}

// Voeg toe aan de dag én onthoud het product bij "mijn producten"
function addEntry(food, qty, unit) {
  const grams = toGrams(food, qty, unit);
  const m = macrosFor(food, grams);
  const label = amountLabel(food, qty, unit);
  update((s) => {
    s.food.push({
      id: uid(), date: selectedDate, name: food.brand ? `${food.name} (${food.brand})` : food.name,
      amount: label, grams: Math.round(grams), ...m, foodKey: food.key,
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
  update((s) => { if (kcal > 0) s.goals.kcal = kcal; if (protein > 0) s.goals.protein = protein; });
  toast('Doelen opgeslagen');
  renderDay();
  renderCharts();
}

/* ---------- Dagoverzicht ---------- */

function dayTotals(date) {
  const items = getState().food.filter((f) => f.date === date);
  const sum = (k) => round1(items.reduce((s, f) => s + (f[k] || 0), 0));
  return { items, kcal: Math.round(sum('kcal')), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') };
}

function renderDay() {
  const { goals } = getState();
  const t = dayTotals(selectedDate);
  const tile = (label, val, goal, unit) => {
    const pct = Math.min(100, (val / goal) * 100);
    const left = round1(goal - val);
    return `<div class="tile${left <= 0 ? ' hero' : ''}">
      <span class="tile-label">${label}</span>
      <span class="tile-value">${val}<small> / ${goal} ${unit}</small></span>
      <div class="bar" role="progressbar" aria-valuenow="${val}" aria-valuemax="${goal}"><div style="--w:${pct}%"></div></div>
      <span class="tile-label">${left > 0 ? `nog ${left} ${unit}` : `doel gehaald ✓${left < 0 ? ` (+${-left})` : ''}`}</span>
    </div>`;
  };
  $('#food-progress').innerHTML = tile('Calorieën', t.kcal, goals.kcal, 'kcal') + tile('Eiwit', t.protein, goals.protein, 'g');

  // Verdeling van je calorieën over de macro's (eiwit en koolhydraten 4 kcal/g, vet 9 kcal/g)
  const kc = { p: t.protein * 4, c: t.carbs * 4, f: t.fat * 9 };
  const total = kc.p + kc.c + kc.f || 1;
  $('#macro-strip').innerHTML = `
    <div><b>${t.carbs}<small> g</small></b><span>koolhydraten</span></div>
    <div><b>${t.fat}<small> g</small></b><span>vet</span></div>
    <div class="macro-split" aria-label="Verdeling calorieën: eiwit ${Math.round(kc.p / total * 100)}%, koolhydraten ${Math.round(kc.c / total * 100)}%, vet ${Math.round(kc.f / total * 100)}%">
      <div class="split-bar"><i style="--w:${kc.p / total * 100}%" class="sp"></i><i style="--w:${kc.c / total * 100}%" class="sc"></i><i style="--w:${kc.f / total * 100}%" class="sf"></i></div>
      <span>E ${Math.round(kc.p / total * 100)}% · K ${Math.round(kc.c / total * 100)}% · V ${Math.round(kc.f / total * 100)}%</span>
    </div>`;

  $('#food-list').innerHTML = t.items.length
    ? `<div class="card"><h3>${formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        <ul class="food-rows">${t.items.map((f) => `
          <li>
            <div class="fr-main"><span class="fr-name">${esc(f.name)}</span>
              <span class="fr-sub">${f.amount ? esc(f.amount) + ' · ' : ''}E ${f.protein ?? 0} · K ${f.carbs ?? '–'} · V ${f.fat ?? '–'}</span></div>
            <span class="fr-kcal">${f.kcal}<small> kcal</small></span>
            <button class="icon" data-del="${f.id}" aria-label="Verwijderen">${ICON_X}</button>
          </li>`).join('')}
        </ul></div>`
    : `<p class="empty">Nog niets gelogd op ${formatDate(selectedDate)}.</p>`;

  document.querySelectorAll('#food-list [data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      update((s) => { s.food = s.food.filter((f) => f.id !== b.dataset.del); });
      renderDay();
      renderCharts();
    }));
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
