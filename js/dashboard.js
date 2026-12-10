// dashboard.js — radar chart, lijngrafiek per oefening, tabellen en kalender-heatmap.
import { getState, today, toISODate, formatDate } from './storage.js';
import { MUSCLES, findExercise, e1rm, round1 } from './exercises.js';
import { esc, $, cssVar, tooltipStyle } from './util.js';
import { muscleMap } from './musclemap.js';
import { nf, haptic } from './ui.js';

const charts = {}; // bewaar Chart.js-instanties zodat we ze kunnen opruimen bij opnieuw tekenen
let selectedExercise = null;
let tab = 'overzicht';

function destroy(name) {
  charts[name]?.destroy();
  delete charts[name];
}

function chartTheme() {
  return { s1: cssVar('--series-1'), s2: cssVar('--series-2'), text: cssVar('--text'), text2: cssVar('--text-2'), surface: cssVar('--surface'), grid: cssVar('--grid') };
}

// Aantal weken op rij (t/m deze week) met minstens één training
function weekStreak(days) {
  const weekKey = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7)); // maandag
    return toISODate(date);
  };
  const weeks = new Set([...days].map(weekKey));
  const cur = new Date();
  cur.setDate(cur.getDate() - ((cur.getDay() + 6) % 7));
  if (!weeks.has(toISODate(cur))) cur.setDate(cur.getDate() - 7); // deze week nog niet getraind telt niet als breuk
  let n = 0;
  while (weeks.has(toISODate(cur))) { n++; cur.setDate(cur.getDate() - 7); }
  return n;
}

const TABS = [['overzicht', 'Overzicht'], ['oefeningen', 'Oefeningen'], ['records', 'Records']];

export function renderDashboard() {
  const { sets } = getState();
  const v = $('#view-dashboard');

  if (!sets.length) {
    v.innerHTML = `<p class="eyebrow">Jouw progressie</p><h1>Voortgang</h1>
      <div class="empty-card"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/></svg>
      <div><b>Nog geen trainingen</b><span>Log je eerste set bij <a href="#training">Training</a>, dan verschijnt hier je progressie.</span></div></div>`;
    return;
  }

  v.innerHTML = `
    <p class="eyebrow">Jouw progressie</p>
    <h1>Voortgang</h1>
    <div class="seg tabs" role="tablist">${TABS.map(([id, label]) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${tab === id}" aria-pressed="${tab === id}">${label}</button>`).join('')}</div>
    <div id="dash-panel" role="tabpanel"></div>`;

  v.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
    if (tab === b.dataset.tab) return;
    haptic();
    tab = b.dataset.tab;
    v.querySelectorAll('[data-tab]').forEach((x) => { x.setAttribute('aria-selected', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); });
    renderPanel();
  }));
  renderPanel();
}

// Aantal sets per spiergroep vanaf maandag van deze week
function weekMuscleSets(sets) {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const monday = toISODate(d);
  const counts = {};
  for (const s of sets) {
    if (s.date < monday) continue;
    const m = findExercise(s.exerciseId).muscle;
    counts[m] = (counts[m] || 0) + 1;
  }
  return counts;
}

function renderPanel() {
  Object.keys(charts).forEach(destroy);
  const { sets } = getState();
  const panel = $('#dash-panel');
  // Oefeningen die je ooit gedaan hebt, meest recente eerst
  const done = [...new Set([...sets].sort((a, b) => b.date.localeCompare(a.date)).map((s) => s.exerciseId))];
  if (!done.includes(selectedExercise)) selectedExercise = done[0];

  if (tab === 'overzicht') {
    const days = new Set(sets.map((s) => s.date));
    const month = today().slice(0, 7);
    const { workouts } = getState();
    // workouts + losse trainingsdagen van vóór de workout-functie
    const looseDays = new Set(sets.filter((s) => !s.workoutId).map((s) => s.date));
    const monthCount = workouts.filter((w) => w.date.startsWith(month)).length + [...looseDays].filter((d) => d.startsWith(month)).length;
    const totalCount = workouts.length + looseDays.size;
    const timed = workouts.filter((w) => w.duration);
    const avgMin = timed.length ? Math.round(timed.reduce((t, w) => t + w.duration, 0) / timed.length / 60) : null;
    const streak = weekStreak(days);
    panel.innerHTML = `
      <div class="streak card">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c4 0 7-2.7 7-7 0-3-1.6-5.2-3.2-7-.4 1.6-1.3 2.8-2.6 3.3C13.6 7.6 12 4.6 9 2c.3 3-1.6 5-3 7-1.2 1.7-2 3.6-2 6 0 4.3 3.6 7 8 7z"/></svg>
        <div><b>${streak} ${streak === 1 ? 'week' : 'weken'} op rij</b>
        <span>${streak ? 'Je hebt elke week getraind. Hou vol!' : 'Train deze week om een nieuwe reeks te starten.'}</span></div>
      </div>
      <div class="card">
        <h3>Deze week getraind</h3>
        ${muscleMap(weekMuscleSets(sets))}
      </div>
      <div class="tiles">
        <div class="tile hero"><span class="tile-value">${monthCount}</span><span class="tile-label">workouts deze maand</span></div>
        <div class="tile"><span class="tile-value">${totalCount}</span><span class="tile-label">workouts totaal</span></div>
        <div class="tile"><span class="tile-value">${avgMin != null ? avgMin + '<small>min</small>' : nf(sets.length, 0)}</span><span class="tile-label">${avgMin != null ? 'gem. duur' : 'sets totaal'}</span></div>
      </div>
      <div class="card">
        <h3>Trainingsdagen, afgelopen 26 weken</h3>
        <div id="heatmap"></div>
        <p id="heat-info" class="hint">Tik op een dag voor details.</p>
      </div>
      <div class="card">
        <h3>Krachtscore per spiergroep</h3>
        <p class="hint">Laatste 90 dagen. 100 = gemiddeld getraind niveau voor ${nf(getState().settings.bodyweight)} kg lichaamsgewicht; beginners zitten vaak rond 40–70.</p>
        <div class="chart-box square"><canvas id="radar" role="img" aria-label="Radar chart van krachtscore per spiergroep"></canvas></div>
        <details class="inline-details"><summary>Toon als tabel</summary><table id="radar-table"></table></details>
      </div>`;
    renderHeatmap();
    renderRadar();
  } else if (tab === 'oefeningen') {
    panel.innerHTML = `
      <div class="chip-scroll ex-chips">${done.map((id) => `<button type="button" class="chip" data-ex="${esc(id)}" aria-pressed="${id === selectedExercise}">${esc(findExercise(id).name)}</button>`).join('')}</div>
      <div class="card">
        <div id="ex-summary" class="ex-summary"></div>
        <div class="chart-box"><canvas id="line" role="img" aria-label="Lijngrafiek van gewicht per trainingsdag"></canvas></div>
        <p class="hint">Geschat 1RM = wat je naar schatting één keer zou kunnen tillen (gewicht × (1 + herhalingen/30)).</p>
      </div>
      <div class="card">
        <h3>Laatste trainingen</h3>
        <div class="table-scroll"><table id="history-table"></table></div>
      </div>`;
    panel.querySelectorAll('[data-ex]').forEach((c) => c.addEventListener('click', () => {
      haptic();
      selectedExercise = c.dataset.ex;
      panel.querySelectorAll('[data-ex]').forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
      renderExercise();
    }));
    panel.querySelector('.chip[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    renderExercise();
  } else {
    panel.innerHTML = `<div id="pr-cards"></div>
      <div class="card"><h3>Alle records</h3><div class="table-scroll"><table id="pr-table"></table></div></div>`;
    renderPRs(done);
  }
}

/* ---------- Radar chart: kracht per spiergroep ---------- */
function muscleScores() {
  const { sets, settings } = getState();
  const bw = settings.bodyweight || 75;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 90);
  const from = toISODate(cutoff);

  const best = Object.fromEntries(MUSCLES.map((m) => [m, { score: 0, ex: null }]));
  for (const s of sets) {
    if (s.date < from) continue;
    const ex = findExercise(s.exerciseId);
    const score = Math.min(150, (e1rm(s) / (bw * (ex.std || 0.75))) * 100);
    if (score > best[ex.muscle].score) best[ex.muscle] = { score, ex: ex.name };
  }
  return best;
}

function renderRadar() {
  const t = chartTheme();
  const scores = muscleScores();
  destroy('radar');
  charts.radar = new Chart($('#radar'), {
    type: 'radar',
    data: {
      labels: MUSCLES,
      datasets: [{
        label: 'Krachtscore',
        data: MUSCLES.map((m) => Math.round(scores[m].score)),
        borderColor: t.s1,
        backgroundColor: t.s1 + '26',
        borderWidth: 1.5,
        pointBackgroundColor: t.s1,
        pointBorderColor: t.surface,
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        pointHitRadius: 18,
      }],
    },
    options: {
      maintainAspectRatio: false,
      scales: {
        r: {
          min: 0,
          max: 150,
          ticks: { stepSize: 50, backdropColor: 'transparent', font: { size: 9 }, color: cssVar('--text-3') },
          pointLabels: { color: t.text2, font: { size: 12, weight: '600' } },
          grid: { color: t.grid },
          angleLines: { color: t.grid },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltipStyle(),
          displayColors: false,
          callbacks: {
            label: (ctx) => {
              const s = scores[MUSCLES[ctx.dataIndex]];
              return s.ex ? [`Score ${ctx.raw}`, `Beste: ${s.ex}`] : 'Nog niet getraind';
            },
          },
        },
      },
    },
  });

  // Tabelweergave van dezelfde data (handig en toegankelijk)
  $('#radar-table').innerHTML = `<thead><tr><th>Spiergroep</th><th>Beste oefening</th><th class="num">Score</th></tr></thead><tbody>` +
    MUSCLES.map((m) => `<tr><td>${m}</td><td>${scores[m].ex ? esc(scores[m].ex) : '—'}</td><td class="num">${Math.round(scores[m].score)}</td></tr>`).join('') +
    '</tbody>';
}

/* ---------- Lijngrafiek + geschiedenis per oefening ---------- */
function sessionsFor(exId) {
  const byDate = new Map();
  for (const s of getState().sets) {
    if (s.exerciseId !== exId) continue;
    if (!byDate.has(s.date)) byDate.set(s.date, []);
    byDate.get(s.date).push(s);
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, list]) => ({
    date,
    sets: list,
    top: Math.max(...list.map((s) => s.weight)),
    best1rm: round1(Math.max(...list.map(e1rm))),
    volume: list.reduce((sum, s) => sum + s.weight * s.reps, 0),
  }));
}

function dateToTime(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

function renderExercise() {
  const t = chartTheme();
  const sessions = sessionsFor(selectedExercise);
  const fmt = (ms) => new Date(ms).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  const point = { pointRadius: 3, pointHoverRadius: 6, pointHitRadius: 16, pointBorderColor: t.surface, pointBorderWidth: 2, borderWidth: 2, tension: 0.35 };

  destroy('line');
  charts.line = new Chart($('#line'), {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Geschat 1RM', data: sessions.map((s) => ({ x: dateToTime(s.date), y: s.best1rm })),
          borderColor: t.s1, backgroundColor: t.s1, ...point,
          // zachte gloed onder de accentlijn
          fill: { target: 'start', above: 'rgba(198, 244, 50, 0.05)' },
        },
        { label: 'Zwaarste set', data: sessions.map((s) => ({ x: dateToTime(s.date), y: s.top })), borderColor: t.s2, backgroundColor: t.s2, ...point },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          type: 'linear',
          ticks: { callback: fmt, maxTicksLimit: 5, maxRotation: 0 },
          grid: { display: false },
          border: { display: false },
          // één punt? Geef de as wat ruimte
          // as precies van eerste tot laatste training (bij één training: een paar dagen ruimte)
          min: dateToTime(sessions[0].date) - (sessions.length === 1 ? 864e5 * 3 : 0),
          max: dateToTime(sessions.at(-1).date) + (sessions.length === 1 ? 864e5 * 3 : 0),
        },
        y: { beginAtZero: false, grace: '10%', border: { display: false }, ticks: { maxTicksLimit: 5, callback: (v) => `${v} kg` } },
      },
      plugins: {
        legend: { position: 'top', align: 'start', labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 7, boxHeight: 7, padding: 16, color: t.text2, font: { size: 12, weight: '500' } } },
        tooltip: { ...tooltipStyle(), callbacks: { title: (items) => fmt(items[0].parsed.x), label: (c) => ` ${c.dataset.label}: ${nf(c.parsed.y)} kg` } },
      },
    },
  });

  const first = sessions[0], last = sessions.at(-1);
  const gain = last.best1rm - first.best1rm;
  $('#ex-summary').innerHTML = `
    <div><b>${nf(last.best1rm)}<small> kg</small></b><span>geschat 1RM</span></div>
    <div><b class="${gain > 0 ? 'up' : ''}">${gain > 0 ? '+' : ''}${nf(gain)}<small> kg</small></b><span>sinds ${formatDate(first.date, { day: 'numeric', month: 'short' })}</span></div>
    <div><b>${sessions.length}</b><span>trainingen</span></div>`;

  const recent = sessions.slice(-10).reverse();
  $('#history-table').innerHTML = `<thead><tr><th>Datum</th><th>Sets (kg × herh.)</th><th class="num">1RM</th></tr></thead><tbody>` +
    recent.map((s) => `<tr><td class="nowrap">${formatDate(s.date, { day: 'numeric', month: 'short' })}</td>
      <td>${s.sets.map((x) => `${nf(x.weight, 2)}×${x.reps}`).join(', ')}</td><td class="num">${nf(s.best1rm)}</td></tr>`).join('') +
    '</tbody>';
}

/* ---------- Persoonlijke records ---------- */
function renderPRs(exerciseIds) {
  const { sets } = getState();
  const rows = exerciseIds.map((id) => {
    const list = sets.filter((s) => s.exerciseId === id);
    const heaviest = list.reduce((a, s) => (s.weight > a.weight || (s.weight === a.weight && s.reps > a.reps) ? s : a));
    const best = list.reduce((a, s) => (e1rm(s) > e1rm(a) ? s : a));
    return { name: findExercise(id).name, heaviest, best };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // Records van de afgelopen 30 dagen als opvallende kaartjes
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 30);
  const from = toISODate(cutoff);
  const fresh = exerciseIds.map((id) => {
    const list = sets.filter((s) => s.exerciseId === id);
    const best = list.reduce((a, s) => (e1rm(s) > e1rm(a) ? s : a));
    const before = list.filter((s) => s.date < best.date);
    return { id, best, prev: before.length ? Math.max(...before.map(e1rm)) : null };
  }).filter((r) => r.best.date >= from && r.prev != null)
    .sort((a, b) => b.best.date.localeCompare(a.best.date))
    .slice(0, 6);

  $('#pr-cards').innerHTML = fresh.length
    ? `<p class="section-label">Nieuwe records · laatste 30 dagen</p><div class="pr-grid">${fresh.map((r) => `
        <div class="pr-card">
          <span class="pr-badge">Nieuw record</span>
          <p class="pr-name">${esc(findExercise(r.id).name)}</p>
          <b>${nf(e1rm(r.best))}<small> kg</small></b>
          <span class="pr-sub">+${nf(e1rm(r.best) - r.prev)} kg · ${nf(r.best.weight, 2)} × ${r.best.reps}</span>
          <span class="pr-date">${formatDate(r.best.date, { day: 'numeric', month: 'short' })}</span>
        </div>`).join('')}</div>`
    : `<div class="empty-card"><div><b>Geen nieuwe records in de afgelopen 30 dagen</b><span>Probeer elke week iets meer gewicht of een herhaling extra.</span></div></div>`;

  $('#pr-table').innerHTML = `<thead><tr><th>Oefening</th><th class="num">Zwaarst</th><th class="num">Best 1RM</th><th class="num">Datum</th></tr></thead><tbody>` +
    rows.map((r) => `<tr><td>${esc(r.name)}</td>
      <td class="num nowrap">${nf(r.heaviest.weight, 2)} kg × ${r.heaviest.reps}</td>
      <td class="num">${nf(e1rm(r.best))}</td>
      <td class="num nowrap">${formatDate(r.best.date, { day: 'numeric', month: 'short' })}</td></tr>`).join('') +
    '</tbody>';
}

/* ---------- Kalender-heatmap (gewoon HTML/CSS, geen library nodig) ---------- */
function renderHeatmap() {
  const counts = {};
  for (const s of getState().sets) counts[s.date] = (counts[s.date] || 0) + 1;

  const WEEKS = 26;
  const end = new Date();
  const start = new Date(end);
  const dow = (end.getDay() + 6) % 7; // maandag = 0
  start.setDate(end.getDate() - dow - (WEEKS - 1) * 7);

  const level = (n) => (n === 0 ? 0 : n <= 5 ? 1 : n <= 10 ? 2 : n <= 15 ? 3 : 4);
  const todayIso = today();
  let cells = '';
  let months = '';
  let lastMonth = -1;

  for (let w = 0; w < WEEKS; w++) {
    const weekStart = new Date(start);
    weekStart.setDate(start.getDate() + w * 7);
    if (weekStart.getMonth() !== lastMonth) {
      lastMonth = weekStart.getMonth();
      months += `<span class="heat-month" style="grid-column:${w + 2}">${weekStart.toLocaleDateString('nl-NL', { month: 'short' })}</span>`;
    }
    for (let d = 0; d < 7; d++) {
      const day = new Date(start);
      day.setDate(start.getDate() + w * 7 + d);
      const iso = toISODate(day);
      if (iso > todayIso) { continue; }
      const n = counts[iso] || 0;
      const label = `${formatDate(iso)}: ${n ? n + ' sets' : 'rustdag'}`;
      cells += `<button class="cell l${level(n)}" style="grid-column:${w + 2};grid-row:${d + 2}" data-label="${label}" title="${label}" aria-label="${label}"></button>`;
    }
  }

  const dayLabels = ['ma', '', 'wo', '', 'vr', '', 'zo']
    .map((d, i) => `<span class="heat-day" style="grid-row:${i + 2}">${d}</span>`).join('');
  $('#heatmap').innerHTML = `
    <div class="heat-grid" style="grid-template-columns:1.8em repeat(${WEEKS},minmax(0,1fr))">${dayLabels}${months}${cells}</div>
    <div class="heat-legend">Minder <span class="cell l0"></span><span class="cell l1"></span><span class="cell l2"></span><span class="cell l3"></span><span class="cell l4"></span> Meer</div>`;

  $('#heatmap').querySelectorAll('button.cell').forEach((c) =>
    c.addEventListener('click', () => { $('#heat-info').textContent = c.dataset.label; }));
}
