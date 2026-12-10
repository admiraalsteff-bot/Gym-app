// storage.js — alle data wordt lokaal op je telefoon bewaard (localStorage).
// Eén JSON-object onder één sleutel: simpel, en makkelijk te exporteren als back-up.

const KEY = 'gymapp-v1';

function defaults() {
  return {
    sets: [],             // { id, date: 'YYYY-MM-DD', exerciseId, weight, reps, workoutId }
    workouts: [],         // { id, name, date, startedAt, endedAt, duration (sec), exerciseIds }
    routines: [],         // eigen routines: { id, name, items: [{ exerciseId, sets }] }
    activeWorkout: null,  // de workout die nu bezig is (blijft bewaard als je de app sluit)
    customExercises: [],  // { id, name, muscle, std, bw }
    settings: { bodyweight: 75, weekGoal: 3, waterGoal: 8 },
    weights: [],          // lichaamsgewicht: { date, kg }
    food: [],             // { id, date, name, amount, grams, kcal, protein, carbs, fat, foodKey }
    water: {},            // glazen water (250 ml) per dag: { 'YYYY-MM-DD': 5 }
    myFoods: {},          // jouw producten: { [key]: { key, source, name, brand, per100, piece, count, lastUsed, lastAmount } }
    goals: { kcal: 2200, protein: 140 },
  };
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    const d = defaults();
    return { ...d, ...saved, settings: { ...d.settings, ...saved?.settings }, goals: { ...d.goals, ...saved?.goals } };
  } catch {
    return defaults();
  }
}

let state = load();

export function getState() {
  return state;
}

// Pas de data aan en sla meteen op: update(s => s.sets.push(...))
export function update(fn) {
  fn(state);
  localStorage.setItem(KEY, JSON.stringify(state));
}

// Voor het importeren van een back-up
export function replaceAll(obj) {
  state = { ...defaults(), ...obj };
  localStorage.setItem(KEY, JSON.stringify(state));
}

// Lichaamsgewicht vastleggen (één meting per dag; ook als "huidig gewicht" gebruikt)
export function logWeight(kg, date = today()) {
  update((s) => {
    s.weights ??= [];
    s.weights = s.weights.filter((w) => w.date !== date);
    s.weights.push({ date, kg });
    s.weights.sort((a, b) => a.date.localeCompare(b.date));
    const latest = s.weights.at(-1);
    s.settings.bodyweight = latest.kg;
  });
}

export function resetAll() {
  replaceAll(defaults());
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Datum als 'YYYY-MM-DD' in je eigen tijdzone (niet UTC)
export function toISODate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today() {
  return toISODate(new Date());
}

export function formatDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('nl-NL', opts);
}

// Vraag de browser de data niet automatisch op te ruimen bij weinig opslagruimte
if (navigator.storage?.persist) navigator.storage.persist();
