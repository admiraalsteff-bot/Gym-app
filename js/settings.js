// settings.js — lichaamsgewicht, back-up maken/terugzetten, alles wissen.
import { getState, update, replaceAll, resetAll, today, logWeight, formatDate, toISODate } from './storage.js';
import { $, toast, ask, cssVar, tooltipStyle, esc } from './util.js';
import { nf, parseNum, haptic, openSheet } from './ui.js';
import { listPhotos, addPhoto, deletePhoto, clearPhotos } from './photos.js';

let weightChart = null;

// Verandering t.o.v. de meting van ~30 dagen geleden (of de oudste als er nog geen 30 dagen zijn)
function weightTrend(weights) {
  if (weights.length < 2) return null;
  const last = weights.at(-1);
  const cut = new Date(); cut.setDate(cut.getDate() - 30);
  const iso = toISODate(cut);
  const base = [...weights].reverse().find((w) => w.date <= iso) || weights[0];
  if (base === last) return null;
  return { diff: last.kg - base.kg, since: base.date };
}

function drawWeightChart(weights) {
  weightChart?.destroy();
  weightChart = null;
  const canvas = $('#bw-chart');
  if (!canvas || !window.Chart || weights.length < 2) return;
  const t = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const fmt = (v) => new Date(v).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
  const accent = cssVar('--series-1');
  weightChart = new Chart(canvas, {
    type: 'line',
    data: { datasets: [{
      label: 'Gewicht', data: weights.map((w) => ({ x: t(w.date), y: w.kg })),
      borderColor: accent, backgroundColor: accent, borderWidth: 2, tension: 0.35,
      pointRadius: weights.length > 20 ? 0 : 3, pointHoverRadius: 5, pointHitRadius: 16,
      pointBorderColor: cssVar('--surface'), pointBorderWidth: 2,
      fill: { target: 'start', above: 'rgba(198, 244, 50, 0.05)' },
    }] },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { type: 'linear', min: t(weights[0].date), max: t(weights.at(-1).date), grid: { display: false }, border: { display: false }, ticks: { callback: fmt, maxTicksLimit: 4, maxRotation: 0 } },
        y: { grace: '15%', border: { display: false }, ticks: { maxTicksLimit: 4, callback: (v) => `${nf(v)} kg` } },
      },
      plugins: { legend: { display: false }, tooltip: { ...tooltipStyle(), callbacks: { title: (i) => fmt(i[0].parsed.x), label: (c) => ` ${nf(c.parsed.y)} kg` } } },
    },
  });
}
import { fullGoals } from './nutrition.js';
import { openOnboarding } from './onboarding.js';

export function renderSettings() {
  const st = getState();
  const weights = st.weights ?? [];
  const trend = weightTrend(weights);
  $('#view-settings').innerHTML = `
    <p class="eyebrow">Jij en je data</p>
    <h1>Profiel</h1>
    <div class="tiles">
      <div class="tile hero"><span class="tile-value">${nf(st.settings.bodyweight)}<small>kg</small></span><span class="tile-label">lichaamsgewicht</span></div>
      <div class="tile"><span class="tile-value">${st.workouts.length + new Set(st.sets.filter((s) => !s.workoutId).map((s) => s.date)).size}</span><span class="tile-label">workouts</span></div>
      <div class="tile"><span class="tile-value">${st.food.length}</span><span class="tile-label">maaltijden</span></div>
    </div>
    <div class="card goals-card">
      <h3>Dagdoelen</h3>
      <div class="goal-grid">
        <div><b>${nf(fullGoals().kcal, 0)}</b><span>kcal</span></div>
        <div><b>${fullGoals().protein}</b><span>eiwit g</span></div>
        <div><b>${fullGoals().carbs}</b><span>koolh. g</span></div>
        <div><b>${fullGoals().fat}</b><span>vet g</span></div>
      </div>
      <button type="button" id="calc-goals" class="primary">Doelen berekenen</button>
    </div>
    <div class="card bw-card">
      <div class="bw-head">
        <div>
          <h3>Lichaamsgewicht</h3>
          <div class="bw-now">${nf(st.settings.bodyweight)}<small>kg</small></div>
          ${trend ? `<span class="bw-trend ${trend.diff > 0 ? 'up' : trend.diff < 0 ? 'down' : ''}">${trend.diff > 0 ? '+' : ''}${nf(trend.diff).replace('-', '−')} kg sinds ${formatDate(trend.since, { day: 'numeric', month: 'short' })}</span>` : `<span class="bw-trend">Weeg jezelf af en toe voor een grafiek</span>`}
        </div>
      </div>
      ${weights.length >= 2 ? '<div class="chart-box bw-chart"><canvas id="bw-chart" aria-label="Lichaamsgewicht over tijd"></canvas></div>' : ''}
      <form id="bw-form" class="bw-form">
        <input id="bw" inputmode="decimal" aria-label="Gewicht vandaag in kg" placeholder="kg vandaag">
        <button type="submit" class="primary">Opslaan</button>
      </form>
      <p class="hint">Gebruikt voor de krachtscore in de radar chart en voor oefeningen met je eigen lichaamsgewicht. Eén meting per dag; opnieuw opslaan overschrijft die van vandaag.</p>
    </div>
    <div class="card goal-week">
      <div>
        <h3>Weekdoel</h3>
        <p class="hint">Hoe vaak per week wil je trainen?</p>
      </div>
      <div class="wg-stepper" role="group" aria-label="Trainingen per week">
        <button type="button" data-wg="-1" aria-label="Minder">−</button>
        <output id="wg">${st.settings.weekGoal ?? 3}×</output>
        <button type="button" data-wg="1" aria-label="Meer">+</button>
      </div>
    </div>
    <div class="card photos-card">
      <div class="photos-head">
        <h3>Voortgangsfoto's</h3>
        <label class="photo-add">+ Foto<input type="file" id="photo-input" accept="image/*" hidden></label>
      </div>
      <div id="photo-grid" class="photo-grid"></div>
      <p class="hint">Alleen op deze telefoon bewaard, en niet in de back-up. Tip: maak ze steeds op dezelfde plek, met hetzelfde licht en dezelfde houding.</p>
    </div>
    <div class="card">
      <h3>Back-up</h3>
      <p class="hint">Je data staat alleen op dit toestel. Maak af en toe een back-up, bijvoorbeeld naar je cloudopslag.</p>
      <div class="btn-row">
        <button id="export">Exporteer back-up</button>
        <label class="file-btn">Importeer back-up<input type="file" id="import" accept="application/json,.json" hidden></label>
      </div>
    </div>
    <div class="card">
      <h3>Gevarenzone</h3>
      <button id="wipe" class="danger">Alle data wissen</button>
    </div>
    <p class="hint center">${st.sets.length} sets en ${st.food.length} voedingsitems opgeslagen op dit toestel</p>`;

  $('#bw-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = parseNum($('#bw').value);
    if (!(v >= 30 && v <= 250)) { toast('Vul een gewicht tussen 30 en 250 kg in'); return; }
    logWeight(v);
    haptic(15);
    toast('Gewicht opgeslagen');
    renderSettings();
  });

  drawWeightChart(weights);
  renderPhotos();
  $('#photo-input').addEventListener('change', onPhotoFile);

  document.querySelectorAll('[data-wg]').forEach((b) => b.addEventListener('click', () => {
    let g = (getState().settings.weekGoal ?? 3) + Number(b.dataset.wg);
    g = Math.min(7, Math.max(1, g));
    update((s) => { s.settings.weekGoal = g; });
    haptic(8);
    $('#wg').textContent = `${g}×`;
  }));

  $('#calc-goals').addEventListener('click', () => openOnboarding({ onDone: renderSettings }));

  $('#export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `gym-backup-${today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('#import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.sets)) throw new Error('geen geldige back-up');
      if (!(await ask('Dit vervangt al je huidige data. Doorgaan?'))) return;
      replaceAll(data);
      toast('Back-up teruggezet');
      renderSettings();
    } catch (err) {
      toast('Importeren mislukt: ' + err.message);
    }
  });

  $('#wipe').addEventListener('click', async () => {
    if (!(await ask('Weet je het zeker? Alle trainingen en voeding worden gewist.', 'Alles wissen'))) return;
    resetAll();
    await clearPhotos();
    toast('Alles gewist');
    renderSettings();
  });
}

/* ---------- Voortgangsfoto's ---------- */

let photoUrls = [];

async function onPhotoFile(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    await addPhoto(file);
    haptic(15);
    toast('Foto bewaard');
    renderPhotos();
  } catch (err) {
    toast('Foto opslaan mislukt: ' + err.message);
  }
}
const longDate = (iso) => formatDate(iso, { day: 'numeric', month: 'long', year: 'numeric' });

async function renderPhotos() {
  const grid = $('#photo-grid');
  if (!grid) return;
  let photos;
  try {
    photos = await listPhotos();
  } catch {
    grid.innerHTML = '<p class="hint">Foto\'s opslaan werkt niet in deze browser.</p>';
    return;
  }
  photoUrls.forEach(URL.revokeObjectURL);
  photoUrls = photos.map((ph) => URL.createObjectURL(ph.blob));
  if (!photos.length) {
    grid.innerHTML = `<label class="photo-empty">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>
      <span>Maak je eerste foto</span><small>Over een paar maanden zie je het verschil</small>
      <input type="file" accept="image/*" hidden></label>`;
    grid.querySelector('input').addEventListener('change', onPhotoFile);
    return;
  }
  grid.innerHTML = [...photos].reverse().map((ph) => {
    const i = photos.indexOf(ph);
    return `<button type="button" class="photo-thumb" data-i="${i}"><img src="${photoUrls[i]}" alt="Foto van ${esc(longDate(ph.date))}" loading="lazy"><span>${esc(formatDate(ph.date, { day: 'numeric', month: 'short' }))}</span></button>`;
  }).join('');
  grid.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => openPhoto(photos, Number(b.dataset.i))));
}

function openPhoto(photos, index) {
  let other = index > 0 ? 0 : photos.length - 1; // standaard vergelijken met de eerste (of nieuwste)
  let compare = false;
  const sheet = openSheet('<div class="photo-view"></div>', 'photo-sheet');
  const root = sheet.el.querySelector('.photo-view');
  const url = (i) => photoUrls[i];

  function draw() {
    const ph = photos[index];
    const [a, b] = [Math.min(index, other), Math.max(index, other)];
    root.innerHTML = `
      <p class="eyebrow">${index + 1} van ${photos.length}</p>
      <h2 class="sheet-title">${esc(longDate(ph.date))}</h2>
      ${photos.length > 1 ? `<div class="seg" role="group"><button type="button" data-mode="one" aria-pressed="${!compare}">Foto</button><button type="button" data-mode="cmp" aria-pressed="${compare}">Voor &amp; na</button></div>` : ''}
      ${compare ? `
        <div class="photo-compare">
          <figure><img src="${url(a)}" alt=""><figcaption>Voor · ${esc(formatDate(photos[a].date, { day: 'numeric', month: 'short', year: '2-digit' }))}</figcaption></figure>
          <figure><img src="${url(b)}" alt=""><figcaption>Na · ${esc(formatDate(photos[b].date, { day: 'numeric', month: 'short', year: '2-digit' }))}</figcaption></figure>
        </div>
        <p class="hint">Vergelijk met:</p>
        <div class="photo-strip">${photos.map((p, i) => i === index ? '' : `<button type="button" class="photo-mini" data-o="${i}" aria-pressed="${i === other}"><img src="${url(i)}" alt=""><span>${esc(formatDate(p.date, { day: 'numeric', month: 'short' }))}</span></button>`).join('')}</div>`
      : `<img class="photo-big" src="${url(index)}" alt="Voortgangsfoto">`}
      <button type="button" class="danger" id="photo-del">Foto verwijderen</button>`;
    root.querySelectorAll('[data-mode]').forEach((btn) => btn.addEventListener('click', () => { haptic(); compare = btn.dataset.mode === 'cmp'; draw(); }));
    root.querySelectorAll('[data-o]').forEach((btn) => btn.addEventListener('click', () => { haptic(); other = Number(btn.dataset.o); draw(); }));
    root.querySelector('#photo-del').addEventListener('click', async () => {
      if (!(await ask('Deze foto verwijderen?', 'Verwijderen'))) return;
      await deletePhoto(ph.id);
      sheet.close();
      toast('Foto verwijderd');
      renderPhotos();
    });
  }
  draw();
}
