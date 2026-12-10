// log.js — trainingen loggen: oefening, gewicht, herhalingen per set.
import { getState, update, uid, today, formatDate } from './storage.js';
import { MUSCLES, getExercises, findExercise, e1rm } from './exercises.js';
import { esc, $, toast, ask } from './util.js';

const view = () => $('#view-log');
let selectedDate = today();
let lastExerciseId = null;

export function renderLog() {
  const exercises = getExercises();
  const options = MUSCLES.map((m) => {
    const list = exercises.filter((e) => e.muscle === m);
    return `<optgroup label="${m}">${list.map((e) => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</optgroup>`;
  }).join('');

  view().innerHTML = `
    <h1>Training loggen</h1>
    <form id="set-form" class="card">
      <label>Datum <input type="date" id="log-date" value="${selectedDate}" max="${today()}"></label>
      <label>Oefening <select id="log-exercise">${options}</select></label>
      <p id="last-time" class="hint"></p>
      <div class="row">
        <label>Gewicht (kg) <input type="number" id="log-weight" inputmode="decimal" step="0.5" min="0" required></label>
        <label>Herhalingen <input type="number" id="log-reps" inputmode="numeric" step="1" min="1" required></label>
      </div>
      <p id="bw-hint" class="hint"></p>
      <button type="submit" class="primary">+ Set toevoegen</button>
    </form>
    <div id="day-sets"></div>
    <details class="card">
      <summary>Eigen oefening toevoegen</summary>
      <form id="ex-form">
        <label>Naam <input id="ex-name" required maxlength="50"></label>
        <label>Spiergroep <select id="ex-muscle">${MUSCLES.map((m) => `<option>${m}</option>`).join('')}</select></label>
        <button type="submit">Oefening opslaan</button>
      </form>
    </details>`;

  const sel = $('#log-exercise');
  if (lastExerciseId && exercises.some((e) => e.id === lastExerciseId)) sel.value = lastExerciseId;

  sel.addEventListener('change', () => { lastExerciseId = sel.value; showLastTime(); });
  $('#log-date').addEventListener('change', (e) => { selectedDate = e.target.value || today(); renderDaySets(); showLastTime(); });
  $('#set-form').addEventListener('submit', addSet);
  $('#ex-form').addEventListener('submit', addExercise);

  showLastTime();
  renderDaySets();
}

// "Vorige keer" — laat zien wat je de laatste keer deed, zodat je weet wat je moet tillen
function showLastTime() {
  const exId = $('#log-exercise').value;
  const ex = findExercise(exId);
  $('#bw-hint').textContent = ex.bw ? 'Lichaamsgewicht-oefening: vul alleen extra gewicht in (meestal 0).' : '';

  const earlier = getState().sets.filter((s) => s.exerciseId === exId && s.date < selectedDate);
  const el = $('#last-time');
  if (!earlier.length) {
    el.textContent = 'Nog niet eerder gedaan. Begin licht en focus op techniek.';
    return;
  }
  const lastDate = earlier.reduce((a, s) => (s.date > a ? s.date : a), '');
  const sets = earlier.filter((s) => s.date === lastDate);
  el.textContent = `Vorige keer (${formatDate(lastDate)}): ` + sets.map((s) => `${s.weight} kg × ${s.reps}`).join(', ');

  // Vul de velden alvast in met de laatste set, als ze nog leeg zijn
  const last = sets[sets.length - 1];
  if (!$('#log-weight').value) $('#log-weight').value = last.weight;
  if (!$('#log-reps').value) $('#log-reps').value = last.reps;
}

function addSet(e) {
  e.preventDefault();
  const weight = parseFloat($('#log-weight').value.replace(',', '.'));
  const reps = parseInt($('#log-reps').value, 10);
  if (isNaN(weight) || isNaN(reps) || reps < 1) return;
  const exerciseId = $('#log-exercise').value;
  lastExerciseId = exerciseId;
  const newSet = { id: uid(), date: selectedDate, exerciseId, weight, reps };
  // Nieuw persoonlijk record? (beter geschat 1RM dan ooit voor deze oefening)
  const previous = getState().sets.filter((s) => s.exerciseId === exerciseId);
  const isPR = previous.length > 0 && e1rm(newSet) > Math.max(...previous.map(e1rm));
  update((s) => s.sets.push(newSet));
  toast(isPR ? 'Nieuw persoonlijk record! 🎉' : 'Set opgeslagen 💪');
  renderDaySets();
}

function addExercise(e) {
  e.preventDefault();
  const name = $('#ex-name').value.trim();
  if (!name) return;
  const id = 'c-' + uid();
  // std 0.75 = neutrale referentie voor eigen oefeningen in de radar chart
  update((s) => s.customExercises.push({ id, name, muscle: $('#ex-muscle').value, std: 0.75 }));
  lastExerciseId = id;
  toast('Oefening toegevoegd');
  renderLog();
}

function renderDaySets() {
  const sets = getState().sets.filter((s) => s.date === selectedDate);
  const el = $('#day-sets');
  if (!sets.length) {
    el.innerHTML = `<p class="empty">Nog geen sets op ${formatDate(selectedDate)}.</p>`;
    return;
  }
  // Groepeer per oefening, in de volgorde waarin je ze deed
  const groups = new Map();
  for (const s of sets) {
    if (!groups.has(s.exerciseId)) groups.set(s.exerciseId, []);
    groups.get(s.exerciseId).push(s);
  }
  el.innerHTML = `<h2>${formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>` +
    [...groups].map(([exId, list]) => `
      <div class="card">
        <h3>${esc(findExercise(exId).name)}</h3>
        <table class="sets">
          <thead><tr><th>Set</th><th>Gewicht</th><th>Herh.</th><th></th></tr></thead>
          <tbody>${list.map((s, i) => `
            <tr><td>${i + 1}</td><td>${s.weight} kg</td><td>${s.reps}</td>
            <td><button class="icon" data-del="${s.id}" aria-label="Set verwijderen">✕</button></td></tr>`).join('')}
          </tbody>
        </table>
      </div>`).join('');

  el.querySelectorAll('[data-del]').forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (!(await ask('Deze set verwijderen?', 'Verwijderen'))) return;
      update((s) => { s.sets = s.sets.filter((x) => x.id !== btn.dataset.del); });
      renderDaySets();
    }));
}
