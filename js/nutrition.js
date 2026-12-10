// nutrition.js — calorieën en eiwitten per dag, met dagdoel en grafieken.
import { getState, update, uid, today, toISODate, formatDate } from './storage.js';
import { esc, $, toast, cssVar, tooltipStyle, longToday } from './util.js';

const charts = {};
let selectedDate = today();
let range = 14; // dagen in de grafieken

export function renderNutrition() {
  const { goals } = getState();
  $('#view-food').innerHTML = `
    <p class="eyebrow">${longToday()}</p>
    <h1>Voeding</h1>
    <div id="food-progress" class="tiles two"></div>
    <label>Datum <input type="date" id="food-date" value="${selectedDate}" max="${today()}"></label>

    <form id="food-form" class="card">
      <label>Wat heb je gegeten? <input id="food-name" required maxlength="60" placeholder="bv. Kwark met banaan" autocomplete="off"></label>
      <div class="row">
        <label>Calorieën (kcal) <input type="number" id="food-kcal" inputmode="numeric" min="0" step="1" required></label>
        <label>Eiwit (g) <input type="number" id="food-protein" inputmode="decimal" min="0" step="0.1" required></label>
      </div>
      <button type="submit" class="primary">+ Toevoegen</button>
      <div id="quick" class="chips"></div>
    </form>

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
      <summary>Dagdoelen aanpassen</summary>
      <form id="goal-form">
        <div class="row">
          <label>Calorieën (kcal) <input type="number" id="goal-kcal" inputmode="numeric" min="500" max="10000" value="${goals.kcal}"></label>
          <label>Eiwit (g) <input type="number" id="goal-protein" inputmode="numeric" min="10" max="500" value="${goals.protein}"></label>
        </div>
        <p class="hint">Vuistregel eiwit voor krachttraining: 1,6–2,2 g per kg lichaamsgewicht
          (voor jou ${Math.round(getState().settings.bodyweight * 1.6)}–${Math.round(getState().settings.bodyweight * 2.2)} g).</p>
        <button type="submit">Doelen opslaan</button>
      </form>
    </details>`;

  $('#food-date').addEventListener('change', (e) => { selectedDate = e.target.value || today(); renderDay(); });
  $('#food-form').addEventListener('submit', addFood);
  $('#goal-form').addEventListener('submit', saveGoals);
  document.querySelectorAll('[data-range]').forEach((b) =>
    b.addEventListener('click', () => { range = Number(b.dataset.range); renderCharts(); }));

  renderQuick();
  renderDay();
  renderCharts();
}

function dayTotals(date) {
  const items = getState().food.filter((f) => f.date === date);
  return {
    items,
    kcal: items.reduce((s, f) => s + f.kcal, 0),
    protein: Math.round(items.reduce((s, f) => s + f.protein, 0) * 10) / 10,
  };
}

function renderDay() {
  const { goals } = getState();
  const t = dayTotals(selectedDate);
  const tile = (label, val, goal, unit) => {
    const pct = Math.min(100, (val / goal) * 100);
    const left = goal - val;
    return `<div class="tile${left <= 0 ? ' hero' : ''}">
      <span class="tile-label">${label}</span>
      <span class="tile-value">${val}<small> / ${goal} ${unit}</small></span>
      <div class="bar" role="progressbar" aria-valuenow="${val}" aria-valuemax="${goal}"><div style="--w:${pct}%"></div></div>
      <span class="tile-label">${left > 0 ? `nog ${Math.round(left * 10) / 10} ${unit}` : `doel gehaald ✓${left < 0 ? ` (+${Math.round(-left * 10) / 10})` : ''}`}</span>
    </div>`;
  };
  $('#food-progress').innerHTML = tile('Calorieën', t.kcal, goals.kcal, 'kcal') + tile('Eiwit', t.protein, goals.protein, 'g');

  $('#food-list').innerHTML = t.items.length
    ? `<div class="card"><h3>${formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
        <table><thead><tr><th>Item</th><th class="num">kcal</th><th class="num">eiwit</th><th></th></tr></thead><tbody>
        ${t.items.map((f) => `<tr><td>${esc(f.name)}</td><td class="num">${f.kcal}</td><td class="num">${f.protein} g</td>
          <td><button class="icon" data-del="${f.id}" aria-label="Verwijderen"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></td></tr>`).join('')}
        </tbody></table></div>`
    : `<p class="empty">Nog niets gelogd op ${formatDate(selectedDate)}.</p>`;

  document.querySelectorAll('#food-list [data-del]').forEach((b) =>
    b.addEventListener('click', () => {
      update((s) => { s.food = s.food.filter((f) => f.id !== b.dataset.del); });
      renderDay();
      renderCharts();
    }));
}

// Snelknoppen: je laatst gegeten items, met één tik opnieuw toevoegen
function renderQuick() {
  const seen = new Map();
  for (const f of [...getState().food].reverse()) {
    const key = f.name.toLowerCase();
    if (!seen.has(key)) seen.set(key, f);
    if (seen.size >= 8) break;
  }
  const items = [...seen.values()];
  $('#quick').innerHTML = items.length
    ? `<p class="hint">Snel opnieuw toevoegen:</p>` + items.map((f, i) => `<button type="button" class="chip" data-i="${i}">${esc(f.name)} <small>${f.kcal}</small></button>`).join('')
    : '';
  $('#quick').querySelectorAll('[data-i]').forEach((b) =>
    b.addEventListener('click', () => {
      const f = items[b.dataset.i];
      update((s) => s.food.push({ id: uid(), date: selectedDate, name: f.name, kcal: f.kcal, protein: f.protein }));
      toast(`${f.name} toegevoegd`);
      renderDay();
      renderCharts();
    }));

  // Typ je een bekende naam? Vul kcal en eiwit automatisch in.
  $('#food-name').addEventListener('change', (e) => {
    const match = getState().food.findLast?.((f) => f.name.toLowerCase() === e.target.value.trim().toLowerCase());
    if (match) {
      if (!$('#food-kcal').value) $('#food-kcal').value = match.kcal;
      if (!$('#food-protein').value) $('#food-protein').value = match.protein;
    }
  });
}

function addFood(e) {
  e.preventDefault();
  const name = $('#food-name').value.trim();
  const kcal = parseInt($('#food-kcal').value, 10);
  const protein = parseFloat(String($('#food-protein').value).replace(',', '.'));
  if (!name || isNaN(kcal) || isNaN(protein)) return;
  update((s) => s.food.push({ id: uid(), date: selectedDate, name, kcal, protein }));
  e.target.reset();
  toast('Toegevoegd');
  renderQuick();
  renderDay();
  renderCharts();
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
  charts[name] = new Chart($(`#${name}-chart`), {
    data: {
      labels,
      datasets: [
        {
          type: 'bar',
          label: name === 'kcal' ? 'Calorieën' : 'Eiwit',
          data: values,
          backgroundColor: color,
          borderRadius: { topLeft: 6, topRight: 6 },
          borderSkipped: 'start',
          pointStyle: 'rect',
          maxBarThickness: 22,
          hoverBackgroundColor: '#d4fb52',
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
