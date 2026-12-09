// exercises.js — standaard oefeningen + hulpfuncties voor kracht.
import { getState } from './storage.js';

export const MUSCLES = ['Borst', 'Rug', 'Benen', 'Schouders', 'Armen', 'Core'];

// std = "gemiddeld getraind" geschat 1RM als veelvoud van je lichaamsgewicht.
//       Wordt gebruikt om oefeningen eerlijk te vergelijken in de radar chart.
// bw  = lichaamsgewicht-oefening: dit deel van je lichaamsgewicht telt mee als gewicht
//       (vul bij zo'n oefening alleen extra gewicht in, bv. 0 of een gewichtsvest).
export const DEFAULT_EXERCISES = [
  { id: 'bench',      name: 'Bankdrukken (barbell)',          muscle: 'Borst',     std: 1.0 },
  { id: 'db-bench',   name: 'Bankdrukken (dumbbell, per stuk)', muscle: 'Borst',   std: 0.4 },
  { id: 'chest-press',name: 'Chest press (machine)',          muscle: 'Borst',     std: 0.9 },
  { id: 'pushup',     name: 'Push-up',                         muscle: 'Borst',     std: 1.0, bw: 0.65 },
  { id: 'dips',       name: 'Dips',                            muscle: 'Borst',     std: 1.4, bw: 1.0 },
  { id: 'deadlift',   name: 'Deadlift',                        muscle: 'Rug',       std: 1.5 },
  { id: 'row',        name: 'Roeien (barbell)',                muscle: 'Rug',       std: 0.9 },
  { id: 'lat',        name: 'Lat pulldown',                    muscle: 'Rug',       std: 0.8 },
  { id: 'cable-row',  name: 'Seated cable row',                muscle: 'Rug',       std: 0.8 },
  { id: 'pullup',     name: 'Pull-up',                         muscle: 'Rug',       std: 1.3, bw: 1.0 },
  { id: 'squat',      name: 'Squat',                           muscle: 'Benen',     std: 1.25 },
  { id: 'legpress',   name: 'Leg press',                       muscle: 'Benen',     std: 2.0 },
  { id: 'rdl',        name: 'Roemeense deadlift',              muscle: 'Benen',     std: 1.1 },
  { id: 'lunge',      name: 'Lunges (dumbbells totaal)',       muscle: 'Benen',     std: 0.6 },
  { id: 'legcurl',    name: 'Leg curl (machine)',              muscle: 'Benen',     std: 0.6 },
  { id: 'ohp',        name: 'Overhead press (barbell)',        muscle: 'Schouders', std: 0.65 },
  { id: 'db-ohp',     name: 'Schouderpress (dumbbell, per stuk)', muscle: 'Schouders', std: 0.28 },
  { id: 'lateral',    name: 'Lateral raise (per dumbbell)',    muscle: 'Schouders', std: 0.12 },
  { id: 'curl',       name: 'Biceps curl (barbell)',           muscle: 'Armen',     std: 0.5 },
  { id: 'db-curl',    name: 'Biceps curl (dumbbell, per stuk)',muscle: 'Armen',     std: 0.22 },
  { id: 'pushdown',   name: 'Triceps pushdown',                muscle: 'Armen',     std: 0.5 },
  { id: 'cable-crunch', name: 'Cable crunch',                  muscle: 'Core',      std: 0.6 },
  { id: 'leg-raise',  name: 'Hanging leg raise',               muscle: 'Core',      std: 0.5, bw: 0.35 },
];

export function getExercises() {
  return [...DEFAULT_EXERCISES, ...getState().customExercises];
}

export function findExercise(id) {
  return getExercises().find((e) => e.id === id) ?? { id, name: '(verwijderde oefening)', muscle: 'Core', std: 1 };
}

// Het gewicht dat je echt verplaatst (incl. deel lichaamsgewicht bij bv. pull-ups)
export function effectiveLoad(set) {
  const ex = findExercise(set.exerciseId);
  const bw = getState().settings.bodyweight || 75;
  return set.weight + (ex.bw ? ex.bw * bw : 0);
}

// Geschat 1-rep-max (Epley-formule): gewicht × (1 + herhalingen / 30)
export function e1rm(set) {
  const load = effectiveLoad(set);
  if (set.reps <= 1) return load;
  return load * (1 + set.reps / 30);
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}
