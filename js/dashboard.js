// dashboard.js — radar chart, lijngrafiek per oefening, tabellen en kalender-heatmap.
import { getState, today, toISODate, formatDate } from './storage.js';
import { MUSCLES, findExercise, e1rm, round1 } from './exercises.js';
import { esc, $, cssVar, tooltipStyle } from './util.js';

const charts = {}; // bewaar Chart.js-instanties zodat we ze kunnen opruimen bij opnieuw tekenen
let selectedExercise = null;

function destroy(name) {
  charts[name]?.destroy();
  delete charts[name];
}

function chartTheme() {
  return { s1: cssVar('--series-1'), s2: cssVar('--series-2'), text: cssVar('--text'), text2: cssVar('--text-2'), surface: cssVar('--surface'), grid: cssVar('--grid') };
}

export function renderDashboard() {
  const { sets } = getState();
  const v = $('#view-dashboard');

  if (!sets.length) {
    v.innerHTML = `<p class="eyebrow">Jouw progressie</p><h1>Voortgang</h1><p class="empty">Nog geen trainingen gelogd.<br>Log je eerste set bij <a href="#training">Training</a>.</p>`;
    return;
  }

  // Oefeningen die je ooit gedaan hebt, meest recente eerst
  const done = [...new Set([...sets].sort((a, b) => b.date.localeCompare(a.date)).map((s) => s.exerciseId))];
  if (!done.includes(selectedExercise)) selectedExercise = done[0];

  const days = new Set(sets.map((s) => s.date));
  const monthPrefix = today().slice(0, 7);
  const monthDays = [...days].filter((d) => d.startsWith(monthPrefix)).length;

  v.innerHTML = `
    <p class="eyebrow">Jouw progressie</p>
    <h1>Voortgang</h1>
    <div class="tiles">
      <div class="tile hero"><span class="tile-value">${monthDays}</span><span class="tile-label">trainingen deze maand</span></div>
      <div class="tile"><span class="tile-value">${days.size}</span><span class="tile-label">trainingen totaal</span></div>
      <div class="tile"><span class="tile-value">${sets.length}</span><span class="tile-label">sets totaal</span></div>
    </div>

    <div class="card">
      <h3>Trainingsdagen, afgelopen 26 weken</h3>
      <div id="heatmap"></div>
      <p id="heat-info" class="hint">Tik op een dag voor details.</p>
    </div>

    <div class="card">
      <h3>Krachtscore per spiergroep (laatste 90 dagen)</h3>
      <div class="chart-box square"><canvas id="radar" role="img" aria-label="Radar chart van krachtscore per spiergroep"></canvas></div>
      <p class="hint">100 = gemiddeld getraind niveau voor jouw lichaamsgewicht (${getState().settings.bodyweight} kg),
        op basis van je beste geschatte 1RM per spiergroep. Beginners zitten vaak rond 40–70.</p>
      <table id="radar-table"></table>
    </div>

    <div class="card">
      <h3>Progressie per oefening</h3>
      <label>Oefening
        <select id="dash-exercise">${done.map((id) => `<option value="${id}">${esc(findExercise(id).name)}</option>`).join('')}</select>
      </label>
      <div class="chart-box"><canvas id="line" role="img" aria-label="Lijngrafiek van gewicht per trainingsdag"></canvas></div>
      <p class="hint">Geschat 1RM = wat je naar schatting één keer zou kunnen tillen (gewicht × (1 + herhalingen/30)).</p>
      <h3 class="mt">Laatste trainingen</h3>
      <div class="table-scroll"><table id="history-table"></table></div>
    </div>

    <div class="card">
      <h3>Persoonlijke records</h3>
      <div class="table-scroll"><table id="pr-table"></table></div>
    </div>`;

  $('#dash-exercise').value = selectedExercise;
  $('#dash-exercise').addEventListener('change', (e) => { selectedExercise = e.target.value; renderExercise(); });

  renderHeatmap();
  renderRadar();
  renderExercise();
  renderPRs(done);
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
        tooltip: { ...tooltipStyle(), callbacks: { title: (items) => fmt(items[0].parsed.x), label: (c) => ` ${c.dataset.label}: ${c.parsed.y} kg` } },
      },
    },
  });

  const recent = sessions.slice(-10).reverse();
  $('#history-table').innerHTML = `<thead><tr><th>Datum</th><th>Sets (kg × herh.)</th><th class="num">1RM</th></tr></thead><tbody>` +
    recent.map((s) => `<tr><td class="nowrap">${formatDate(s.date, { day: 'numeric', month: 'short' })}</td>
      <td>${s.sets.map((x) => `${x.weight}×${x.reps}`).join(', ')}</td><td class="num">${s.best1rm}</td></tr>`).join('') +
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

  $('#pr-table').innerHTML = `<thead><tr><th>Oefening</th><th class="num">Zwaarst</th><th class="num">Best 1RM</th><th class="num">Datum</th></tr></thead><tbody>` +
    rows.map((r) => `<tr><td>${esc(r.name)}</td>
      <td class="num nowrap">${r.heaviest.weight} kg × ${r.heaviest.reps}</td>
      <td class="num">${round1(e1rm(r.best))}</td>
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
