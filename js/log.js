// log.js — trainingen loggen: oefening, gewicht, herhalingen per set.
import { getState, update, uid, today, formatDate } from './storage.js';
import { MUSCLES, getExercises, findExercise, e1rm } from './exercises.js';
import { esc, $, toast, longToday } from './util.js';
import { nf, parseNum, haptic, weekStrip, enableSwipe, swipeRow, openSheet } from './ui.js';

const view = () => $('#view-log');
let selectedDate = today();
let exerciseId = null;
const WEIGHT_STEP = 2.5;

const ICON_COPY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
const ICON_CHEVRON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

// Laatst gebruikte oefeningen, meest recent eerst
function recentExercises(limit = 6) {
  const seen = [];
  for (const s of [...getState().sets].reverse()) {
    if (!seen.includes(s.exerciseId)) seen.push(s.exerciseId);
    if (seen.length >= limit) break;
  }
  return seen.map(findExercise);
}

export function renderLog() {
  if (!exerciseId) exerciseId = recentExercises(1)[0]?.id || 'bench';

  view().innerHTML = `
    <p class="eyebrow">${longToday()}</p>
    <h1>Training</h1>
    <div id="log-week" class="week-strip"></div>
    <div id="day-stats"></div>

    <form id="set-form" class="card" autocomplete="off">
      <button type="button" id="ex-pick" class="ex-pick" aria-haspopup="dialog"></button>
      <p id="last-time" class="hint"></p>
      <div class="steppers">
        <div class="stepper">
          <span class="stepper-label">Gewicht (kg)</span>
          <div class="stepper-row">
            <button type="button" class="step" data-field="weight" data-step="-${WEIGHT_STEP}" aria-label="${WEIGHT_STEP} kg minder">−</button>
            <input id="log-weight" inputmode="decimal" aria-label="Gewicht in kilo" required>
            <button type="button" class="step" data-field="weight" data-step="${WEIGHT_STEP}" aria-label="${WEIGHT_STEP} kg meer">+</button>
          </div>
        </div>
        <div class="stepper">
          <span class="stepper-label">Herhalingen</span>
          <div class="stepper-row">
            <button type="button" class="step" data-field="reps" data-step="-1" aria-label="Eén herhaling minder">−</button>
            <input id="log-reps" inputmode="numeric" aria-label="Aantal herhalingen" required>
            <button type="button" class="step" data-field="reps" data-step="1" aria-label="Eén herhaling meer">+</button>
          </div>
        </div>
      </div>
      <p id="bw-hint" class="hint"></p>
      <button type="submit" class="primary">Set toevoegen</button>
    </form>
    <div id="day-sets"></div>`;

  weekStrip($('#log-week'), {
    selected: selectedDate,
    hasData: (iso) => getState().sets.some((s) => s.date === iso),
    onChange: (iso) => { selectedDate = iso; renderDaySets(); showExercise(true); },
  });

  $('#ex-pick').addEventListener('click', openExercisePicker);
  $('#set-form').addEventListener('submit', addSet);
  view().querySelectorAll('.step').forEach((b) => b.addEventListener('click', () => stepField(b.dataset.field, Number(b.dataset.step))));

  showExercise(true);
  renderDaySets();
}

function stepField(field, step) {
  haptic();
  const input = $(field === 'weight' ? '#log-weight' : '#log-reps');
  const cur = parseNum(input.value) || 0;
  const next = Math.max(field === 'weight' ? 0 : 1, Math.round((cur + step) * 100) / 100);
  input.value = field === 'weight' ? nf(next, 2) : String(next);
  input.classList.remove('bump');
  void input.offsetWidth; // animatie opnieuw starten
  input.classList.add('bump');
}

// Toon de gekozen oefening + "vorige keer", en vul gewicht/herhalingen voor
function showExercise(prefill) {
  const ex = findExercise(exerciseId);
  $('#ex-pick').innerHTML = `<span><small>${esc(ex.muscle)}</small><b>${esc(ex.name)}</b></span>${ICON_CHEVRON}`;
  $('#bw-hint').textContent = ex.bw ? 'Lichaamsgewicht-oefening: vul alleen extra gewicht in (meestal 0).' : '';

  const earlier = getState().sets.filter((s) => s.exerciseId === exerciseId && s.date < selectedDate);
  const today = getState().sets.filter((s) => s.exerciseId === exerciseId && s.date === selectedDate);
  const el = $('#last-time');
  let last = today.at(-1);
  if (earlier.length) {
    const lastDate = earlier.reduce((a, s) => (s.date > a ? s.date : a), '');
    const sets = earlier.filter((s) => s.date === lastDate);
    el.innerHTML = `<span class="lt-label">Vorige keer · ${formatDate(lastDate)}</span>` +
      sets.map((s) => `<span class="lt-set">${nf(s.weight, 2)} × ${s.reps}</span>`).join('');
    last ??= sets.at(-1);
  } else {
    el.textContent = 'Nog niet eerder gedaan. Begin licht en focus op techniek.';
  }
  if (prefill) {
    $('#log-weight').value = last ? nf(last.weight, 2) : (ex.bw ? '0' : '');
    $('#log-reps').value = last ? last.reps : '8';
  }
}

function saveSet(weight, reps, exId = exerciseId) {
  const newSet = { id: uid(), date: selectedDate, exerciseId: exId, weight, reps };
  // Nieuw persoonlijk record? (beter geschat 1RM dan ooit voor deze oefening)
  const previous = getState().sets.filter((s) => s.exerciseId === exId);
  const isPR = previous.length > 0 && e1rm(newSet) > Math.max(...previous.map(e1rm));
  update((s) => s.sets.push(newSet));
  haptic(isPR ? [20, 40, 20] : 12);
  toast(isPR ? 'Nieuw persoonlijk record!' : 'Set opgeslagen');
  renderDaySets(newSet.id);
}

function addSet(e) {
  e.preventDefault();
  const weight = parseNum($('#log-weight').value);
  const reps = parseInt($('#log-reps').value, 10);
  if (isNaN(weight) || weight < 0 || isNaN(reps) || reps < 1) { toast('Vul gewicht en herhalingen in'); return; }
  saveSet(weight, reps);
}

/* ---------- Oefeningkiezer (schuifpaneel) ---------- */
function openExercisePicker() {
  haptic();
  let filter = 'Alle';
  const sheet = openSheet(`
    <h2 class="sheet-title">Kies een oefening</h2>
    <div class="search-box">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input type="search" id="ex-search" placeholder="Zoek oefening" autocomplete="off" enterkeyhint="search">
    </div>
    <div class="chip-scroll" id="ex-filters">${['Alle', ...MUSCLES].map((m) => `<button type="button" class="chip" data-m="${m}" aria-pressed="${m === 'Alle'}">${m}</button>`).join('')}</div>
    <div class="sheet-body" id="ex-list"></div>
    <details class="sheet-new">
      <summary>Eigen oefening toevoegen</summary>
      <form id="ex-form">
        <input id="ex-name" required maxlength="50" placeholder="Naam van de oefening">
        <div class="chip-scroll" id="ex-muscle">${MUSCLES.map((m, i) => `<button type="button" class="chip" data-m="${m}" aria-pressed="${i === 0}">${m}</button>`).join('')}</div>
        <button type="submit" class="primary">Opslaan en kiezen</button>
      </form>
    </details>`, 'ex-sheet');
  const root = sheet.el;

  const row = (ex) => `<button type="button" class="ex-row${ex.id === exerciseId ? ' sel' : ''}" data-id="${esc(ex.id)}">
      <span>${esc(ex.name)}</span><small>${esc(ex.muscle)}</small></button>`;

  function draw() {
    const q = root.querySelector('#ex-search').value.trim().toLowerCase();
    const all = getExercises().filter((e) => (filter === 'Alle' || e.muscle === filter) && (!q || e.name.toLowerCase().includes(q)));
    let html = '';
    const recent = recentExercises().filter((e) => all.some((a) => a.id === e.id));
    if (!q && recent.length) html += `<p class="sugg-head">Recent</p>` + recent.map(row).join('');
    for (const m of MUSCLES) {
      const list = all.filter((e) => e.muscle === m);
      if (list.length) html += `<p class="sugg-head">${m}</p>` + list.map(row).join('');
    }
    root.querySelector('#ex-list').innerHTML = html || '<p class="sugg-status">Geen oefening gevonden. Voeg hem hieronder toe.</p>';
    root.querySelectorAll('.ex-row').forEach((b) => b.addEventListener('click', () => choose(b.dataset.id)));
  }

  function choose(id) {
    haptic();
    exerciseId = id;
    sheet.close();
    showExercise(true);
  }

  root.querySelector('#ex-search').addEventListener('input', draw);
  root.querySelectorAll('#ex-filters .chip').forEach((c) => c.addEventListener('click', () => {
    filter = c.dataset.m;
    root.querySelectorAll('#ex-filters .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
    draw();
  }));
  root.querySelectorAll('#ex-muscle .chip').forEach((c) => c.addEventListener('click', () =>
    root.querySelectorAll('#ex-muscle .chip').forEach((x) => x.setAttribute('aria-pressed', String(x === c)))));
  root.querySelector('#ex-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = root.querySelector('#ex-name').value.trim();
    if (!name) return;
    const muscle = root.querySelector('#ex-muscle .chip[aria-pressed="true"]').dataset.m;
    const id = 'c-' + uid();
    // std 0.75 = neutrale referentie voor eigen oefeningen in de radar chart
    update((s) => s.customExercises.push({ id, name, muscle, std: 0.75 }));
    toast('Oefening toegevoegd');
    choose(id);
  });
  draw();
}

/* ---------- Sets van de gekozen dag ---------- */
function renderDaySets(highlightId) {
  const sets = getState().sets.filter((s) => s.date === selectedDate);
  const el = $('#day-sets');
  const volume = sets.reduce((sum, s) => sum + s.weight * s.reps, 0);
  const isToday = selectedDate === today();

  $('#day-stats').innerHTML = sets.length
    ? `<div class="tiles">
        <div class="tile hero"><span class="tile-value">${sets.length}</span><span class="tile-label">sets ${isToday ? 'vandaag' : 'deze dag'}</span></div>
        <div class="tile"><span class="tile-value">${new Set(sets.map((s) => s.exerciseId)).size}</span><span class="tile-label">oefeningen</span></div>
        <div class="tile"><span class="tile-value">${volume >= 1000 ? nf(volume / 1000) + '<small>t</small>' : nf(volume, 0) + '<small>kg</small>'}</span><span class="tile-label">volume</span></div>
      </div>`
    : `<div class="empty-card">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>
        <div><b>${isToday ? 'Nog geen sets vandaag' : 'Geen training op deze dag'}</b>
        <span>${isToday ? 'Kies een oefening hieronder om te starten.' : 'Kies hieronder een oefening om sets toe te voegen.'}</span></div>
      </div>`;

  if (!sets.length) { el.innerHTML = ''; return; }

  // Groepeer per oefening, in de volgorde waarin je ze deed
  const groups = new Map();
  for (const s of sets) {
    if (!groups.has(s.exerciseId)) groups.set(s.exerciseId, []);
    groups.get(s.exerciseId).push(s);
  }
  el.innerHTML = [...groups].map(([exId, list]) => `
    <div class="card set-card">
      <button type="button" class="set-card-head" data-ex="${esc(exId)}">
        <h3>${esc(findExercise(exId).name)}</h3><span>${list.length} ${list.length === 1 ? 'set' : 'sets'}</span>
      </button>
      <ul class="swipe-list">${list.map((s, i) => swipeRow(s.id, `
        <span class="set-no">${i + 1}</span>
        <span class="set-main"><b>${nf(s.weight, 2)} kg</b> × ${s.reps}</span>
        <span class="set-1rm">1RM ${nf(e1rm(s), 0)}</span>
        <button type="button" class="icon copy" data-copy="${s.id}" aria-label="Set kopiëren">${ICON_COPY}</button>`,
        s.id === highlightId ? 'new' : '')).join('')}
      </ul>
    </div>`).join('') + '<p class="hint center">Veeg een set naar links om te verwijderen.</p>';

  // Kopieer een set met één tik
  el.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const s = getState().sets.find((x) => x.id === b.dataset.copy);
    if (s) saveSet(s.weight, s.reps, s.exerciseId);
  }));
  // Tik op een oefeningkop = die oefening kiezen in het formulier
  el.querySelectorAll('[data-ex]').forEach((b) => b.addEventListener('click', () => {
    exerciseId = b.dataset.ex;
    showExercise(true);
    $('#set-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
  enableSwipe(el, (id) => {
    const idx = getState().sets.findIndex((x) => x.id === id);
    if (idx < 0) return;
    const removed = getState().sets[idx];
    update((s) => { s.sets.splice(idx, 1); });
    renderDaySets();
    showExercise(false);
    toast('Set verwijderd', {
      action: 'Ongedaan maken',
      onAction: () => { update((s) => s.sets.splice(idx, 0, removed)); renderDaySets(id); },
    });
  });
}
