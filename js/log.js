// log.js — Training: workouts starten, oefeningen + sets loggen met timer, opslaan.
//
// Hoe het werkt:
//  - "Start workout" maakt een actieve workout (state.activeWorkout). Die wordt na elke
//    wijziging opgeslagen, dus als je de app sluit loopt hij gewoon door.
//  - De timer rekent steeds "nu − starttijd", dus hij klopt ook na het heropenen.
//  - Bij "Afronden" gaan alle afgevinkte sets naar state.sets (met workoutId) en komt er
//    een workout bij in state.workouts. Grafieken en records gebruiken state.sets.
import { getState, update, uid, toISODate, formatDate } from './storage.js';
import { MUSCLES, getExercises, findExercise, e1rm } from './exercises.js';
import { esc, $, toast, ask, longToday } from './util.js';
import { nf, parseNum, haptic, enableSwipe, swipeRow, openSheet, ring, animateRings, confetti } from './ui.js';
import { TIPS, GENERAL_TIP } from './exercise-tips.js';

const view = () => $('#view-log');
let ticker = null;

const ICON = {
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  dots: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  play: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>',
  clock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/></svg>',
  up: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  dumbbell: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
};

// Voorbeeldroutines voor beginners: 2× per week afwisselen (A, B, A, …)
const STARTER_ROUTINES = [
  { id: 'starter-a', name: 'Full body A', starter: true, items: [
    { exerciseId: 'squat', sets: 3 }, { exerciseId: 'bench', sets: 3 }, { exerciseId: 'row', sets: 3 },
    { exerciseId: 'db-ohp', sets: 3 }, { exerciseId: 'db-curl', sets: 2 },
  ] },
  { id: 'starter-b', name: 'Full body B', starter: true, items: [
    { exerciseId: 'rdl', sets: 3 }, { exerciseId: 'lat', sets: 3 }, { exerciseId: 'legpress', sets: 3 },
    { exerciseId: 'chest-press', sets: 3 }, { exerciseId: 'pushdown', sets: 2 },
  ] },
];

/* ---------- Hulpfuncties ---------- */

export function formatDuration(sec, withSeconds = true) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (!withSeconds) return h ? `${h} u ${m} min` : `${m} min`;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(s).padStart(2, '0')}`;
}

function elapsed() {
  const w = getState().activeWorkout;
  return w ? (Date.now() - w.startedAt) / 1000 : 0;
}

function defaultName() {
  const h = new Date().getHours();
  return h < 12 ? 'Ochtendtraining' : h < 18 ? 'Middagtraining' : 'Avondtraining';
}

// De sets van de laatste keer dat je deze oefening deed (vóór de huidige workout)
function previousSets(exerciseId) {
  const all = getState().sets.filter((s) => s.exerciseId === exerciseId);
  if (!all.length) return [];
  const last = all.at(-1);
  const key = last.workoutId || last.date;
  return all.filter((s) => (s.workoutId || s.date) === key);
}

// Stapgrootte voor "zwaarder": dumbbells per stuk 2 kg, lateral raise 1 kg, leg press 5 kg, rest 2,5 kg
function increment(ex) {
  if (ex.inc) return ex.inc;
  if (ex.id === 'lateral') return 1;
  if (/per (stuk|dumbbell)/.test(ex.name)) return 2;
  if (ex.id === 'legpress') return 5;
  return 2.5;
}

// Wat moet je vandaag proberen? "Dubbele progressie":
//  - haalde je bij je zwaarste sets 12 herhalingen → gewicht omhoog, terug naar 8 herhalingen
//  - anders: zelfde gewicht, 1 herhaling meer dan vorige keer (tot 12)
export function suggestion(exerciseId) {
  const ex = findExercise(exerciseId);
  const prev = previousSets(exerciseId);
  if (!prev.length) return null;
  const top = Math.max(...prev.map((s) => s.weight));
  const topSets = prev.filter((s) => s.weight === top);
  if (!ex.bw && topSets.every((s) => s.reps >= 12)) {
    const inc = increment(ex);
    return {
      kind: 'up',
      text: `+${nf(inc, 1)} kg: je haalde vorige keer 12 herhalingen. Probeer ${nf(top + inc, 2)} kg × 8.`,
      sets: prev.map((s) => (s.weight === top ? { weight: top + inc, reps: 8 } : { weight: s.weight, reps: Math.min(12, s.reps + 1) })),
    };
  }
  const max = ex.bw ? 30 : 12;
  const sets = prev.map((s) => ({ weight: s.weight, reps: Math.min(max, s.reps + 1) }));
  const kg = ex.bw && top === 0 ? '' : `${nf(top, 2)} kg × `;
  return {
    kind: 'reps',
    text: `Doel: ${kg}${sets.filter((x) => x.weight === top).map((x) => x.reps).join(' / ')}. Eén herhaling meer per set dan vorige keer.`,
    sets,
  };
}

function newSetRows(exerciseId, count) {
  const prev = previousSets(exerciseId);
  const n = count ?? Math.max(prev.length, 3);
  return Array.from({ length: n }, () => ({ uid: uid(), weight: '', reps: '', done: false }));
}

function routines() {
  return [...getState().routines, ...STARTER_ROUTINES];
}

// Alle afgeronde workouts, plus losse sets van vóór deze versie (gegroepeerd per dag)
function history() {
  const st = getState();
  const list = st.workouts.map((w) => ({ ...w, sets: st.sets.filter((s) => s.workoutId === w.id) }));
  const loose = new Map();
  for (const s of st.sets) {
    if (s.workoutId) continue;
    if (!loose.has(s.date)) loose.set(s.date, []);
    loose.get(s.date).push(s);
  }
  for (const [date, sets] of loose) list.push({ id: 'day:' + date, name: 'Training', date, duration: null, sets, legacy: true });
  return list.sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0) || b.date.localeCompare(a.date));
}

function stats(sets) {
  return {
    volume: sets.reduce((s, x) => s + x.weight * x.reps, 0),
    exercises: [...new Set(sets.map((s) => s.exerciseId))],
  };
}

/* ---------- Scherm kiezen ---------- */

export function renderLog() {
  stopTicker();
  if (getState().activeWorkout) renderActive();
  else renderHome();
}

/* ---------- Startscherm: start, routines, geschiedenis ---------- */

function renderHome() {
  const hist = history();
  // deze week (maandag t/m zondag)
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return toISODate(d); });
  const week = hist.filter((w) => w.date >= weekDays[0]);
  const trainedDays = new Set(week.map((w) => w.date));
  const goal = getState().settings.weekGoal || 3;
  const todayIso = toISODate(new Date());
  const weekTime = week.reduce((s, w) => s + (w.duration || 0), 0);
  const weekVolume = week.reduce((s, w) => s + stats(w.sets).volume, 0);

  view().innerHTML = `
    <p class="eyebrow">${longToday()}</p>
    <h1>Training</h1>

    <button type="button" class="start-card" id="start-empty">
      <span class="start-icon">${ICON.play}</span>
      <span><b>Start lege workout</b><small>Voeg zelf oefeningen toe tijdens het trainen</small></span>
    </button>

    <div class="card week-card">
      <div class="wk-ring">${ring(week.length / goal, 96, 9, week.length >= goal ? 'full' : '')}<span><b>${week.length}</b>/${goal}</span></div>
      <div class="wk-main">
        <b>${week.length >= goal ? 'Weekdoel gehaald!' : 'Weekdoel'}</b>
        <span>${week.length >= goal ? 'Sterk bezig. Extra trainen mag, rust is ook goed.' : `Nog ${goal - week.length} ${goal - week.length === 1 ? 'workout' : 'workouts'} deze week`}</span>
        <div class="wk-days">${weekDays.map((iso) => {
          const d = new Date(iso + 'T12:00');
          return `<i class="${trainedDays.has(iso) ? 'on' : ''}${iso === todayIso ? ' now' : ''}" title="${formatDate(iso)}">${d.toLocaleDateString('nl-NL', { weekday: 'narrow' })}</i>`;
        }).join('')}</div>
      </div>
    </div>

    <div class="tiles two">
      <div class="tile"><span class="tile-value">${weekTime ? formatDuration(weekTime, false).replace(' min', '<small>min</small>').replace(' u ', '<small>u</small> ') : '0<small>min</small>'}</span><span class="tile-label">trainingstijd deze week</span></div>
      <div class="tile"><span class="tile-value">${weekVolume >= 1000 ? nf(weekVolume / 1000) + '<small>t</small>' : nf(weekVolume, 0) + '<small>kg</small>'}</span><span class="tile-label">volume deze week</span></div>
    </div>

    <div class="section-row"><h2>Routines</h2><button type="button" class="text-link" id="new-routine">+ Nieuwe routine</button></div>
    <div class="routine-scroll">${routines().map((r) => `
      <div class="routine-card">
        <div class="routine-top">
          <b>${esc(r.name)}</b>
          ${r.starter ? '<span class="tag">voorbeeld</span>' : `<button type="button" class="icon" data-routine-menu="${esc(r.id)}" aria-label="Opties voor ${esc(r.name)}">${ICON.dots}</button>`}
        </div>
        <p>${r.items.map((i) => esc(findExercise(i.exerciseId).name.replace(/ \(.*\)/, ''))).join(', ')}</p>
        <button type="button" class="routine-start" data-routine="${esc(r.id)}">${ICON.play} Start</button>
      </div>`).join('')}
    </div>

    <h2>Geschiedenis</h2>
    <div id="history">${hist.length ? hist.slice(0, 30).map(historyCard).join('') : `
      <div class="empty-card">${ICON.dumbbell}<div><b>Nog geen workouts</b><span>Start een lege workout of kies een routine hierboven.</span></div></div>`}
    </div>`;

  animateRings(view());
  $('#start-empty').addEventListener('click', () => startWorkout());
  $('#new-routine').addEventListener('click', () => editRoutine());
  view().querySelectorAll('[data-routine]').forEach((b) => b.addEventListener('click', () => {
    const r = routines().find((x) => x.id === b.dataset.routine);
    startWorkout(r);
  }));
  view().querySelectorAll('[data-routine-menu]').forEach((b) => b.addEventListener('click', () => routineMenu(b.dataset.routineMenu)));
  view().querySelectorAll('[data-workout]').forEach((b) => b.addEventListener('click', () => openWorkoutDetail(b.dataset.workout)));
}

function historyCard(w) {
  const st = stats(w.sets);
  const names = st.exercises.map((id) => findExercise(id).name.replace(/ \(.*\)/, ''));
  return `<button type="button" class="history-card" data-workout="${esc(w.id)}">
    <div class="hc-top">
      <b>${esc(w.name)}</b>
      <span>${formatDate(w.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
    </div>
    <div class="hc-stats">
      ${w.duration ? `<span>${ICON.clock} ${formatDuration(w.duration, false)}</span>` : ''}
      <span>${w.sets.length} sets</span>
      <span>${nf(st.volume, 0)} kg</span>
    </div>
    <p>${esc(names.slice(0, 4).join(' · '))}${names.length > 4 ? ` · +${names.length - 4}` : ''}</p>
  </button>`;
}

/* ---------- Workout starten ---------- */

function startWorkout(routine) {
  if (getState().activeWorkout) { renderLog(); return; }
  haptic(15);
  const w = {
    id: uid(),
    name: routine ? routine.name : defaultName(),
    startedAt: Date.now(),
    exercises: (routine?.items || []).map((i) => ({ uid: uid(), exerciseId: i.exerciseId, sets: newSetRows(i.exerciseId, i.sets) })),
  };
  update((s) => { s.activeWorkout = w; });
  updateActiveBar();
  renderLog();
  if (!routine) setTimeout(() => openExercisePicker(), 250);
}

/* ---------- Actieve workout ---------- */

function renderActive() {
  const w = getState().activeWorkout;
  view().innerHTML = `
    <div class="wo-head">
      <div class="wo-head-main">
        <input id="wo-name" class="wo-name" value="${esc(w.name)}" maxlength="40" aria-label="Naam van de workout">
        <span class="wo-timer" id="wo-timer" aria-live="off">${formatDuration(elapsed())}</span>
      </div>
      <button type="button" class="wo-finish" id="wo-finish">Afronden</button>
    </div>
    <div id="wo-summary" class="wo-summary"></div>
    <div id="wo-exercises"></div>
    <button type="button" class="add-ex" id="add-ex">${ICON.plus} Oefening toevoegen</button>
    <button type="button" class="text-btn danger-text" id="wo-cancel">Workout annuleren</button>`;

  $('#wo-name').addEventListener('change', (e) => update((s) => { s.activeWorkout.name = e.target.value.trim() || defaultName(); }));
  $('#wo-finish').addEventListener('click', finishWorkout);
  $('#add-ex').addEventListener('click', () => openExercisePicker());
  $('#wo-cancel').addEventListener('click', async () => {
    if (!(await ask('Workout annuleren? Alles wat je in deze workout hebt ingevuld gaat verloren.', 'Annuleren'))) return;
    update((s) => { s.activeWorkout = null; });
    updateActiveBar();
    toast('Workout geannuleerd');
    renderLog();
  });

  renderExercises();
  startTicker();
}

function renderSummary() {
  const w = getState().activeWorkout;
  const all = w.exercises.flatMap((e) => e.sets);
  const done = all.filter((s) => s.done);
  const volume = done.reduce((t, s) => t + (parseNum(s.weight) || 0) * (parseInt(s.reps, 10) || 0), 0);
  $('#wo-summary').innerHTML = `
    <div><b>${done.length}<small>/${all.length}</small></b><span>sets klaar</span></div>
    <div><b>${nf(volume, 0)}<small> kg</small></b><span>volume</span></div>
    <div><b>${w.exercises.length}</b><span>oefeningen</span></div>`;
}

function renderExercises() {
  const w = getState().activeWorkout;
  const el = $('#wo-exercises');
  renderSummary();
  if (!w.exercises.length) {
    el.innerHTML = `<div class="empty-card">${ICON.dumbbell}<div><b>Nog geen oefeningen</b><span>Tik op "Oefening toevoegen" om te beginnen.</span></div></div>`;
    return;
  }
  el.innerHTML = w.exercises.map((ex, ei) => {
    const info = findExercise(ex.exerciseId);
    const prev = previousSets(ex.exerciseId);
    const sug = suggestion(ex.exerciseId);
    return `<div class="card wo-ex" data-ei="${ei}">
      <div class="wo-ex-head">
        <div><small>${esc(info.muscle)}</small><h3>${esc(info.name)}</h3></div>
        <div class="wo-ex-actions">
          ${TIPS[ex.exerciseId] ? `<button type="button" class="icon" data-tips="${esc(ex.exerciseId)}" aria-label="Uitleg ${esc(info.name)}">${ICON.info}</button>` : ''}
          <button type="button" class="icon" data-ex-menu="${ei}" aria-label="Opties voor ${esc(info.name)}">${ICON.dots}</button>
        </div>
      </div>
      ${sug ? `<p class="suggest-line ${sug.kind}">${ICON.up}<span>${esc(sug.text)}</span></p>` : `<p class="suggest-line first"><span>Eerste keer: ${esc(GENERAL_TIP.charAt(0).toLowerCase() + GENERAL_TIP.slice(1))}</span></p>`}
      ${info.bw ? '<p class="hint">Lichaamsgewicht-oefening: vul alleen extra gewicht in (meestal 0).</p>' : ''}
      <div class="set-grid set-grid-head"><span>Set</span><span>Vorige</span><span>kg</span><span>Herh.</span><span></span></div>
      <ul class="swipe-list">${ex.sets.map((s, si) => {
        // grijze voorinvulling = de suggestie voor vandaag
        const p = sug ? (sug.sets[si] || sug.sets.at(-1)) : null;
        return swipeRow(`${ei}:${s.uid}`, `
          <div class="set-grid${s.done ? ' done' : ''}">
            <span class="set-no">${si + 1}</span>
            <span class="set-prev">${prev[si] ? `${nf(prev[si].weight, 2)} × ${prev[si].reps}` : '–'}</span>
            <input data-f="weight" data-ei="${ei}" data-si="${si}" inputmode="decimal" value="${esc(s.weight)}" placeholder="${p ? nf(p.weight, 2) : ''}" aria-label="Gewicht set ${si + 1}">
            <input data-f="reps" data-ei="${ei}" data-si="${si}" inputmode="numeric" value="${esc(s.reps)}" placeholder="${p ? p.reps : ''}" aria-label="Herhalingen set ${si + 1}">
            <button type="button" class="check" data-check="${ei}:${si}" aria-pressed="${s.done}" aria-label="Set ${si + 1} klaar">${ICON.check}</button>
          </div>`);
      }).join('')}</ul>
      <button type="button" class="add-set" data-add-set="${ei}">${ICON.plus} Set</button>
    </div>`;
  }).join('') + '<p class="hint center">Veeg een set naar links om te verwijderen.</p>';

  // Invoer opslaan zonder alles opnieuw te tekenen (dan blijft het toetsenbord open)
  el.querySelectorAll('input[data-f]').forEach((inp) => {
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('input', () => {
      update((st) => { st.activeWorkout.exercises[inp.dataset.ei].sets[inp.dataset.si][inp.dataset.f] = inp.value; });
      renderSummary();
    });
  });
  el.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', () => toggleDone(b)));
  el.querySelectorAll('[data-add-set]').forEach((b) => b.addEventListener('click', () => addSetRow(Number(b.dataset.addSet))));
  el.querySelectorAll('[data-ex-menu]').forEach((b) => b.addEventListener('click', () => exerciseMenu(Number(b.dataset.exMenu))));
  el.querySelectorAll('[data-tips]').forEach((b) => b.addEventListener('click', () => showTips(b.dataset.tips)));
  enableSwipe(el, (id) => {
    const [ei, setUid] = id.split(':');
    update((st) => {
      const sets = st.activeWorkout.exercises[ei].sets;
      sets.splice(sets.findIndex((x) => x.uid === setUid), 1);
    });
    renderExercises();
  });
}

function toggleDone(btn) {
  const [ei, si] = btn.dataset.check.split(':').map(Number);
  const row = btn.closest('.set-grid');
  const wInp = row.querySelector('[data-f="weight"]'), rInp = row.querySelector('[data-f="reps"]');
  const set = getState().activeWorkout.exercises[ei].sets[si];
  if (!set.done) {
    // Leeg veld? Neem de grijze waarde van vorige keer over
    if (wInp.value === '' && wInp.placeholder) wInp.value = wInp.placeholder;
    if (rInp.value === '' && rInp.placeholder) rInp.value = rInp.placeholder;
    const weight = parseNum(wInp.value), reps = parseInt(rInp.value, 10);
    if (isNaN(weight) || weight < 0 || isNaN(reps) || reps < 1) { toast('Vul gewicht en herhalingen in'); (isNaN(weight) ? wInp : rInp).focus(); return; }
  }
  haptic(set.done ? 8 : 20);
  update((st) => {
    const s = st.activeWorkout.exercises[ei].sets[si];
    s.weight = wInp.value; s.reps = rInp.value; s.done = !s.done;
  });
  const nowDone = !set.done;
  row.classList.toggle('done', nowDone);
  btn.setAttribute('aria-pressed', String(nowDone));
  if (nowDone) { row.classList.remove('pop'); void row.offsetWidth; row.classList.add('pop'); }
  renderSummary();
}

function addSetRow(ei) {
  haptic();
  update((st) => {
    const sets = st.activeWorkout.exercises[ei].sets;
    const last = sets.at(-1);
    sets.push({ uid: uid(), weight: last?.weight || '', reps: last?.reps || '', done: false });
  });
  renderExercises();
  const inputs = view().querySelectorAll(`.wo-ex[data-ei="${ei}"] input[data-f="weight"]`);
  inputs[inputs.length - 1]?.closest('.swipe').classList.add('new');
}

function showTips(exerciseId) {
  haptic();
  const info = findExercise(exerciseId);
  const t = TIPS[exerciseId];
  openSheet(`
    <p class="eyebrow">${esc(info.muscle)}</p>
    <h2 class="sheet-title">${esc(info.name)}</h2>
    <p class="tips-muscles"><b>Traint vooral:</b> ${esc(t.muscles)}</p>
    <ol class="tips-list">${t.how.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>
    <p class="tips-general">${esc(GENERAL_TIP)}</p>`);
}

function exerciseMenu(ei) {
  const w = getState().activeWorkout;
  const info = findExercise(w.exercises[ei].exerciseId);
  const sheet = openSheet(`
    <h2 class="sheet-title">${esc(info.name)}</h2>
    <div class="menu-list">
      ${ei > 0 ? '<button type="button" data-act="up">Omhoog verplaatsen</button>' : ''}
      ${ei < w.exercises.length - 1 ? '<button type="button" data-act="down">Omlaag verplaatsen</button>' : ''}
      <button type="button" data-act="swap">Andere oefening kiezen</button>
      <button type="button" data-act="remove" class="danger">Oefening verwijderen</button>
    </div>`);
  sheet.el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
    sheet.close();
    const act = b.dataset.act;
    if (act === 'swap') { openExercisePicker({ replaceIndex: ei }); return; }
    update((st) => {
      const list = st.activeWorkout.exercises;
      if (act === 'remove') list.splice(ei, 1);
      if (act === 'up') [list[ei - 1], list[ei]] = [list[ei], list[ei - 1]];
      if (act === 'down') [list[ei + 1], list[ei]] = [list[ei], list[ei + 1]];
    });
    renderExercises();
  }));
}

/* ---------- Timer + balkje "Workout bezig" ---------- */

function startTicker() {
  stopTicker();
  ticker = setInterval(() => {
    const t = $('#wo-timer');
    if (t) t.textContent = formatDuration(elapsed());
    else stopTicker();
  }, 1000);
}

function stopTicker() {
  clearInterval(ticker);
  ticker = null;
}

let barTicker = null;
export function updateActiveBar() {
  const bar = $('#active-bar');
  const w = getState().activeWorkout;
  const onTraining = !$('#view-log').hidden;
  clearInterval(barTicker);
  if (!w || onTraining) { bar.hidden = true; document.body.classList.remove('has-bar'); return; }
  bar.hidden = false;
  document.body.classList.add('has-bar');
  const draw = () => {
    bar.innerHTML = `<span class="pulse" aria-hidden="true"></span><b>${esc(w.name)}</b><span class="bar-time">${formatDuration(elapsed())}</span><span class="bar-go">Ga verder</span>`;
  };
  draw();
  barTicker = setInterval(draw, 1000);
}

/* ---------- Afronden en opslaan ---------- */

async function finishWorkout() {
  const w = getState().activeWorkout;
  const valid = (s) => !isNaN(parseNum(s.weight)) && parseInt(s.reps, 10) >= 1;
  let chosen = w.exercises.flatMap((e) => e.sets.filter((s) => s.done && valid(s)).map((s) => ({ ...s, exerciseId: e.exerciseId })));

  if (!chosen.length) {
    const filled = w.exercises.flatMap((e) => e.sets.filter(valid).map((s) => ({ ...s, exerciseId: e.exerciseId })));
    if (!filled.length) { toast('Vink eerst minstens één set af'); return; }
    if (!(await ask(`Je hebt nog geen sets afgevinkt. De ${filled.length} ingevulde sets opslaan?`, 'Opslaan'))) return;
    chosen = filled;
  } else {
    const open = w.exercises.flatMap((e) => e.sets).filter((s) => !s.done).length;
    if (open && !(await ask(`${open} ${open === 1 ? 'set is' : 'sets zijn'} niet afgevinkt en ${open === 1 ? 'wordt' : 'worden'} niet opgeslagen. Workout afronden?`, 'Afronden'))) return;
  }

  const endedAt = Date.now();
  const date = toISODate(new Date(w.startedAt));
  const before = getState().sets;
  const best = {};
  for (const s of before) best[s.exerciseId] = Math.max(best[s.exerciseId] || 0, e1rm(s));

  const newSets = chosen.map((s) => ({ id: uid(), date, exerciseId: s.exerciseId, weight: parseNum(s.weight), reps: parseInt(s.reps, 10), workoutId: w.id }));
  const prs = [];
  for (const s of newSets) {
    if (best[s.exerciseId] && e1rm(s) > best[s.exerciseId] && !prs.includes(s.exerciseId)) prs.push(s.exerciseId);
  }
  const workout = {
    id: w.id, name: w.name, date, startedAt: w.startedAt, endedAt,
    duration: Math.round((endedAt - w.startedAt) / 1000),
    exerciseIds: w.exercises.map((e) => e.exerciseId),
  };
  update((s) => {
    s.sets.push(...newSets);
    s.workouts.push(workout);
    s.activeWorkout = null;
  });
  haptic([30, 50, 30]);
  stopTicker();
  updateActiveBar();
  renderLog();
  showFinished(workout, newSets, prs, w);
  setTimeout(confetti, 150);
}

function showFinished(workout, sets, prs, active) {
  const st = stats(sets);
  const sheet = openSheet(`
    <div class="done-hero">
      <div class="done-badge">${ICON.check}</div>
      <h2 class="sheet-title">Goed gedaan!</h2>
      <p class="hint">${esc(workout.name)} is opgeslagen en staat nu in je grafieken.</p>
    </div>
    <div class="done-grid">
      <div><b>${formatDuration(workout.duration, false)}</b><span>duur</span></div>
      <div><b>${sets.length}</b><span>sets</span></div>
      <div><b>${nf(st.volume, 0)}<small> kg</small></b><span>volume</span></div>
      <div class="${prs.length ? 'hl' : ''}"><b>${prs.length}</b><span>${prs.length === 1 ? 'record' : 'records'}</span></div>
    </div>
    ${prs.length ? `<p class="done-prs">Nieuw record: ${prs.map((id) => esc(findExercise(id).name)).join(', ')}</p>` : ''}
    <button type="button" class="primary" id="done-ok">Klaar</button>
    <button type="button" class="text-btn" id="done-routine">Bewaar als routine</button>`, 'done-sheet');
  sheet.el.querySelector('#done-ok').addEventListener('click', sheet.close);
  sheet.el.querySelector('#done-routine').addEventListener('click', () => {
    const items = active.exercises.map((e) => ({ exerciseId: e.exerciseId, sets: Math.max(1, e.sets.length) }));
    update((s) => s.routines.unshift({ id: 'r-' + uid(), name: workout.name, items }));
    toast('Routine bewaard');
    sheet.close();
    renderLog();
  });
}

/* ---------- Workout bekijken (geschiedenis) ---------- */

function openWorkoutDetail(id) {
  const w = history().find((x) => x.id === id);
  if (!w) return;
  const groups = new Map();
  for (const s of w.sets) {
    if (!groups.has(s.exerciseId)) groups.set(s.exerciseId, []);
    groups.get(s.exerciseId).push(s);
  }
  const st = stats(w.sets);
  const time = w.startedAt ? new Date(w.startedAt).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '';
  const sheet = openSheet(`
    <h2 class="sheet-title">${esc(w.name)}</h2>
    <p class="hint">${formatDate(w.date, { weekday: 'long', day: 'numeric', month: 'long' })}${time ? ' · ' + time : ''}</p>
    <div class="done-grid">
      <div><b>${w.duration ? formatDuration(w.duration, false) : '–'}</b><span>duur</span></div>
      <div><b>${w.sets.length}</b><span>sets</span></div>
      <div><b>${nf(st.volume, 0)}<small> kg</small></b><span>volume</span></div>
      <div><b>${st.exercises.length}</b><span>oefeningen</span></div>
    </div>
    ${[...groups].map(([exId, list]) => `
      <div class="detail-ex">
        <h3>${esc(findExercise(exId).name)}</h3>
        ${list.map((s, i) => `<div class="detail-set"><span class="set-no">${i + 1}</span><span><b>${nf(s.weight, 2)} kg</b> × ${s.reps}</span><span class="set-1rm">1RM ${nf(e1rm(s), 0)}</span></div>`).join('')}
      </div>`).join('')}
    <button type="button" class="primary" id="wd-repeat">${ICON.play} Herhaal deze workout</button>
    <button type="button" class="text-btn danger-text" id="wd-delete">Workout verwijderen</button>`);
  sheet.el.querySelector('#wd-repeat').addEventListener('click', () => {
    sheet.close();
    if (getState().activeWorkout) { toast('Er loopt al een workout'); return; }
    startWorkout({ name: w.legacy ? defaultName() : w.name, items: [...groups].map(([exerciseId, list]) => ({ exerciseId, sets: list.length })) });
  });
  sheet.el.querySelector('#wd-delete').addEventListener('click', async () => {
    if (!(await ask('Deze workout en al zijn sets verwijderen? Dit verdwijnt ook uit je grafieken.', 'Verwijderen'))) return;
    const ids = new Set(w.sets.map((s) => s.id));
    update((s) => {
      s.sets = s.sets.filter((x) => !ids.has(x.id));
      s.workouts = s.workouts.filter((x) => x.id !== w.id);
    });
    sheet.close();
    toast('Workout verwijderd');
    renderLog();
  });
}

/* ---------- Routines ---------- */

function routineMenu(id) {
  const r = getState().routines.find((x) => x.id === id);
  if (!r) return;
  const sheet = openSheet(`
    <h2 class="sheet-title">${esc(r.name)}</h2>
    <div class="menu-list">
      <button type="button" data-act="edit">Bewerken</button>
      <button type="button" data-act="delete" class="danger">Routine verwijderen</button>
    </div>`);
  sheet.el.querySelector('[data-act="edit"]').addEventListener('click', () => { sheet.close(); setTimeout(() => editRoutine(r), 240); });
  sheet.el.querySelector('[data-act="delete"]').addEventListener('click', () => {
    update((s) => { s.routines = s.routines.filter((x) => x.id !== id); });
    sheet.close();
    toast('Routine verwijderd');
    renderLog();
  });
}

function editRoutine(existing) {
  const draft = existing ? { ...existing, items: existing.items.map((i) => ({ ...i })) } : { id: 'r-' + uid(), name: '', items: [] };
  const sheet = openSheet(`
    <h2 class="sheet-title">${existing ? 'Routine bewerken' : 'Nieuwe routine'}</h2>
    <label>Naam <input id="rt-name" maxlength="40" placeholder="bv. Push day" value="${esc(draft.name)}"></label>
    <div id="rt-items"></div>
    <button type="button" class="add-ex" id="rt-add">${ICON.plus} Oefening toevoegen</button>
    <button type="button" class="primary" id="rt-save">Routine opslaan</button>`);
  const root = sheet.el;

  function draw() {
    root.querySelector('#rt-items').innerHTML = draft.items.length
      ? draft.items.map((i, idx) => `<div class="rt-item">
          <span>${esc(findExercise(i.exerciseId).name)}</span>
          <div class="rt-sets">
            <button type="button" data-dec="${idx}" aria-label="Minder sets">−</button><b>${i.sets}</b><small>sets</small><button type="button" data-inc="${idx}" aria-label="Meer sets">+</button>
          </div>
          <button type="button" class="icon" data-rm="${idx}" aria-label="Verwijderen">✕</button>
        </div>`).join('')
      : '<p class="hint">Nog geen oefeningen.</p>';
    root.querySelectorAll('[data-dec]').forEach((b) => b.onclick = () => { const i = draft.items[b.dataset.dec]; i.sets = Math.max(1, i.sets - 1); draw(); });
    root.querySelectorAll('[data-inc]').forEach((b) => b.onclick = () => { const i = draft.items[b.dataset.inc]; i.sets = Math.min(10, i.sets + 1); draw(); });
    root.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { draft.items.splice(b.dataset.rm, 1); draw(); });
  }
  root.querySelector('#rt-add').addEventListener('click', () => openExercisePicker({
    onPick: (ids) => { ids.forEach((exerciseId) => draft.items.push({ exerciseId, sets: 3 })); draw(); },
  }));
  root.querySelector('#rt-save').addEventListener('click', () => {
    draft.name = root.querySelector('#rt-name').value.trim();
    if (!draft.name) { toast('Geef de routine een naam'); return; }
    if (!draft.items.length) { toast('Voeg minstens één oefening toe'); return; }
    update((s) => {
      const i = s.routines.findIndex((x) => x.id === draft.id);
      if (i >= 0) s.routines[i] = draft; else s.routines.unshift(draft);
    });
    sheet.close();
    toast('Routine opgeslagen');
    renderLog();
  });
  draw();
}

/* ---------- Oefeningkiezer (meerdere tegelijk) ---------- */

function recentExercises(limit = 6) {
  const seen = [];
  for (const s of [...getState().sets].reverse()) {
    if (!seen.includes(s.exerciseId)) seen.push(s.exerciseId);
    if (seen.length >= limit) break;
  }
  return seen.map(findExercise);
}

// opts.replaceIndex: één oefening vervangen · opts.onPick(ids): voor routines
function openExercisePicker(opts = {}) {
  const single = opts.replaceIndex != null;
  const selected = [];
  let filter = 'Alle';
  const sheet = openSheet(`
    <h2 class="sheet-title">${single ? 'Andere oefening' : 'Oefeningen toevoegen'}</h2>
    <div class="search-box">
      <svg class="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
      <input type="search" id="ex-search" placeholder="Zoek oefening" autocomplete="off" enterkeyhint="search">
    </div>
    <div class="chip-scroll" id="ex-filters">${['Alle', ...MUSCLES].map((m) => `<button type="button" class="chip" data-m="${m}" aria-pressed="${m === 'Alle'}">${m}</button>`).join('')}</div>
    <div class="sheet-body" id="ex-list"></div>
    <details class="sheet-new">
      <summary>Eigen oefening maken</summary>
      <form id="ex-form">
        <input id="ex-name" required maxlength="50" placeholder="Naam van de oefening">
        <div class="chip-scroll" id="ex-muscle">${MUSCLES.map((m, i) => `<button type="button" class="chip" data-m="${m}" aria-pressed="${i === 0}">${m}</button>`).join('')}</div>
        <button type="submit">Oefening maken</button>
      </form>
    </details>
    ${single ? '' : '<div class="sheet-footer"><button type="button" class="primary" id="ex-confirm" disabled>Kies oefeningen</button></div>'}`, 'ex-sheet');
  const root = sheet.el;

  const row = (ex) => {
    const idx = selected.indexOf(ex.id);
    return `<button type="button" class="ex-row${idx >= 0 ? ' sel' : ''}" data-id="${esc(ex.id)}" aria-pressed="${idx >= 0}">
      <span>${esc(ex.name)}</span>${idx >= 0 ? `<i class="ex-num">${idx + 1}</i>` : `<small>${esc(ex.muscle)}</small>`}</button>`;
  };

  function draw() {
    const q = root.querySelector('#ex-search').value.trim().toLowerCase();
    const all = getExercises().filter((e) => (filter === 'Alle' || e.muscle === filter) && (!q || (e.name + ' ' + (e.alias || '')).toLowerCase().includes(q)));
    let html = '';
    const recent = recentExercises().filter((e) => all.some((a) => a.id === e.id));
    if (!q && recent.length) html += `<p class="sugg-head">Recent</p>` + recent.map(row).join('');
    for (const m of MUSCLES) {
      const list = all.filter((e) => e.muscle === m).sort((a, b) => a.name.localeCompare(b.name, 'nl'));
      if (list.length) html += `<p class="sugg-head">${m}</p>` + list.map(row).join('');
    }
    root.querySelector('#ex-list').innerHTML = html || '<p class="sugg-status">Geen oefening gevonden. Maak hem hieronder aan.</p>';
    root.querySelectorAll('.ex-row').forEach((b) => b.addEventListener('click', () => toggle(b.dataset.id)));
    const btn = root.querySelector('#ex-confirm');
    if (btn) {
      btn.disabled = !selected.length;
      btn.textContent = selected.length ? `Voeg ${selected.length} ${selected.length === 1 ? 'oefening' : 'oefeningen'} toe` : 'Kies oefeningen';
    }
  }

  function toggle(id) {
    haptic();
    if (single) { confirm([id]); return; }
    const i = selected.indexOf(id);
    if (i >= 0) selected.splice(i, 1); else selected.push(id);
    draw();
  }

  function confirm(ids) {
    sheet.close();
    if (opts.onPick) { opts.onPick(ids); return; }
    update((st) => {
      const list = st.activeWorkout.exercises;
      if (single) list[opts.replaceIndex] = { uid: uid(), exerciseId: ids[0], sets: newSetRows(ids[0], list[opts.replaceIndex].sets.length) };
      else ids.forEach((id) => list.push({ uid: uid(), exerciseId: id, sets: newSetRows(id) }));
    });
    renderExercises();
    if (!single) setTimeout(() => view().querySelector('.wo-ex:last-of-type')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 250);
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
    toast('Oefening gemaakt');
    root.querySelector('#ex-name').value = '';
    root.querySelector('.sheet-new').open = false;
    toggle(id);
  });
  root.querySelector('#ex-confirm')?.addEventListener('click', () => confirm([...selected]));
  draw();
}
