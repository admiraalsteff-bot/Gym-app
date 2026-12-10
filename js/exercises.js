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
  // ---- extra oefeningen ----
  // inc = aanbevolen gewichtsstap voor de suggesties (standaard 2,5 kg)
  // alias = extra zoekwoorden
  { id: 'incline-bench', name: 'Schuin bankdrukken (barbell)',   muscle: 'Borst', std: 0.8, alias: 'incline' },
  { id: 'incline-db',  name: 'Schuin bankdrukken (dumbbell, per stuk)', muscle: 'Borst', std: 0.33, alias: 'incline' },
  { id: 'decline-bench', name: 'Decline bankdrukken (barbell)',  muscle: 'Borst', std: 1.0 },
  { id: 'smith-bench', name: 'Bankdrukken (Smith machine)',      muscle: 'Borst', std: 0.95 },
  { id: 'incline-machine', name: 'Incline chest press (machine)', muscle: 'Borst', std: 0.75, inc: 5 },
  { id: 'pec-deck',    name: 'Pec deck / butterfly (machine)',   muscle: 'Borst', std: 0.7, inc: 5, alias: 'fly vlinder' },
  { id: 'cable-fly',   name: 'Cable fly (per kant)',             muscle: 'Borst', std: 0.15, inc: 1.25, alias: 'crossover kabel' },
  { id: 'db-fly',      name: 'Dumbbell fly (per stuk)',          muscle: 'Borst', std: 0.18 },
  { id: 'pullover',    name: 'Dumbbell pullover',                muscle: 'Borst', std: 0.35 },
  { id: 'knee-pushup', name: 'Push-up op je knieën',             muscle: 'Borst', std: 1.0, bw: 0.5, alias: 'opdrukken' },

  { id: 'db-row',      name: 'Roeien met dumbbell (per stuk)',   muscle: 'Rug', std: 0.45, alias: 'row' },
  { id: 'tbar-row',    name: 'T-bar row',                         muscle: 'Rug', std: 0.8, alias: 'roeien' },
  { id: 'machine-row', name: 'Roeien (machine)',                  muscle: 'Rug', std: 0.8, inc: 5, alias: 'row chest supported' },
  { id: 'close-lat',   name: 'Lat pulldown (smalle greep)',       muscle: 'Rug', std: 0.8 },
  { id: 'straight-arm', name: 'Straight-arm pulldown',            muscle: 'Rug', std: 0.4 },
  { id: 'chinup',      name: 'Chin-up',                           muscle: 'Rug', std: 1.35, bw: 1.0, alias: 'optrekken' },
  { id: 'inverted-row', name: 'Inverted row',                     muscle: 'Rug', std: 0.9, bw: 0.6, alias: 'australian pull-up' },
  { id: 'back-ext',    name: 'Back extension (rugstrekken)',      muscle: 'Rug', std: 0.9, bw: 0.5, alias: 'hyperextension' },
  { id: 'rack-pull',   name: 'Rack pull',                         muscle: 'Rug', std: 1.7, inc: 5 },
  { id: 'trap-bar',    name: 'Trap bar deadlift',                 muscle: 'Rug', std: 1.6, inc: 5, alias: 'hex bar' },
  { id: 'shrug',       name: 'Shrugs (dumbbell, per stuk)',       muscle: 'Rug', std: 0.5, alias: 'trapezius schouders ophalen' },

  { id: 'front-squat', name: 'Front squat',                       muscle: 'Benen', std: 1.0 },
  { id: 'goblet',      name: 'Goblet squat (dumbbell)',           muscle: 'Benen', std: 0.5 },
  { id: 'hack',        name: 'Hack squat (machine)',              muscle: 'Benen', std: 1.4, inc: 5 },
  { id: 'smith-squat', name: 'Squat (Smith machine)',             muscle: 'Benen', std: 1.2 },
  { id: 'bw-squat',    name: 'Squat met lichaamsgewicht',         muscle: 'Benen', std: 1.2, bw: 0.7, alias: 'air squat' },
  { id: 'bulgarian',   name: 'Bulgarian split squat (dumbbells totaal)', muscle: 'Benen', std: 0.5 },
  { id: 'step-up',     name: 'Step-up (dumbbells totaal)',        muscle: 'Benen', std: 0.45 },
  { id: 'legext',      name: 'Leg extension (machine)',           muscle: 'Benen', std: 0.7, inc: 5, alias: 'quadriceps beenstrekken' },
  { id: 'seated-legcurl', name: 'Seated leg curl (machine)',      muscle: 'Benen', std: 0.6, inc: 5, alias: 'hamstrings' },
  { id: 'db-rdl',      name: 'Roemeense deadlift (dumbbells totaal)', muscle: 'Benen', std: 0.9, alias: 'rdl' },
  { id: 'sumo-dl',     name: 'Sumo deadlift',                     muscle: 'Benen', std: 1.5, inc: 5 },
  { id: 'good-morning', name: 'Good morning',                     muscle: 'Benen', std: 0.6 },
  { id: 'hipthrust',   name: 'Hip thrust (barbell)',              muscle: 'Benen', std: 1.5, inc: 5, alias: 'billen glutes' },
  { id: 'glute-bridge', name: 'Glute bridge',                     muscle: 'Benen', std: 1.0, bw: 0.5, alias: 'billen bruggetje' },
  { id: 'abductor',    name: 'Abductor (machine, benen naar buiten)', muscle: 'Benen', std: 0.9, inc: 5, alias: 'billen' },
  { id: 'adductor',    name: 'Adductor (machine, benen naar binnen)', muscle: 'Benen', std: 0.9, inc: 5, alias: 'binnenkant' },
  { id: 'calf',        name: 'Kuitheffen staand',                 muscle: 'Benen', std: 1.2, inc: 5, alias: 'calf raise kuiten' },
  { id: 'seated-calf', name: 'Kuitheffen zittend (machine)',      muscle: 'Benen', std: 0.8, inc: 5, alias: 'calf raise kuiten' },
  { id: 'kb-swing',    name: 'Kettlebell swing',                  muscle: 'Benen', std: 0.4, inc: 4 },

  { id: 'machine-shoulder', name: 'Shoulder press (machine)',     muscle: 'Schouders', std: 0.55, inc: 5, alias: 'schouderpress' },
  { id: 'arnold',      name: 'Arnold press (dumbbell, per stuk)', muscle: 'Schouders', std: 0.25 },
  { id: 'landmine',    name: 'Landmine press',                    muscle: 'Schouders', std: 0.45 },
  { id: 'pike-pushup', name: 'Pike push-up',                      muscle: 'Schouders', std: 0.9, bw: 0.6 },
  { id: 'cable-lateral', name: 'Lateral raise (kabel, per kant)', muscle: 'Schouders', std: 0.08, inc: 1.25, alias: 'zijwaarts heffen' },
  { id: 'front-raise', name: 'Front raise (per dumbbell)',        muscle: 'Schouders', std: 0.12, inc: 1, alias: 'voorwaarts heffen' },
  { id: 'rear-delt',   name: 'Reverse fly (per dumbbell)',        muscle: 'Schouders', std: 0.1, inc: 1, alias: 'achterkant schouder rear delt' },
  { id: 'reverse-pec', name: 'Reverse pec deck (machine)',        muscle: 'Schouders', std: 0.45, inc: 5, alias: 'rear delt' },
  { id: 'face-pull',   name: 'Face pull (kabel)',                 muscle: 'Schouders', std: 0.35 },
  { id: 'upright-row', name: 'Upright row (EZ-stang)',            muscle: 'Schouders', std: 0.45 },

  { id: 'hammer',      name: 'Hammer curl (dumbbell, per stuk)',  muscle: 'Armen', std: 0.22, alias: 'biceps' },
  { id: 'ez-curl',     name: 'Biceps curl (EZ-stang)',            muscle: 'Armen', std: 0.45 },
  { id: 'preacher',    name: 'Preacher curl',                     muscle: 'Armen', std: 0.4, alias: 'biceps scott curl' },
  { id: 'cable-curl',  name: 'Biceps curl (kabel)',               muscle: 'Armen', std: 0.4 },
  { id: 'incline-curl', name: 'Incline curl (dumbbell, per stuk)', muscle: 'Armen', std: 0.17, alias: 'biceps' },
  { id: 'concentration', name: 'Concentration curl (per stuk)',   muscle: 'Armen', std: 0.18, alias: 'biceps' },
  { id: 'rope-pushdown', name: 'Triceps pushdown (touw)',         muscle: 'Armen', std: 0.45 },
  { id: 'overhead-ext', name: 'Overhead triceps extension (kabel)', muscle: 'Armen', std: 0.45 },
  { id: 'db-overhead', name: 'Triceps extension boven je hoofd (dumbbell)', muscle: 'Armen', std: 0.3 },
  { id: 'skullcrusher', name: 'Skullcrusher (EZ-stang)',          muscle: 'Armen', std: 0.4, alias: 'triceps french press' },
  { id: 'close-bench', name: 'Bankdrukken smalle greep',          muscle: 'Armen', std: 0.85, alias: 'triceps close grip' },
  { id: 'kickback',    name: 'Triceps kickback (per stuk)',       muscle: 'Armen', std: 0.1, inc: 1 },
  { id: 'bench-dips',  name: 'Bench dips',                        muscle: 'Armen', std: 1.0, bw: 0.5, alias: 'triceps' },
  { id: 'wrist-curl',  name: 'Wrist curl (onderarmen)',           muscle: 'Armen', std: 0.35, inc: 1 },

  { id: 'crunch',      name: 'Crunch',                            muscle: 'Core', std: 0.5, bw: 0.3, alias: 'buikspieren' },
  { id: 'situp',       name: 'Sit-up',                            muscle: 'Core', std: 0.6, bw: 0.35, alias: 'buikspieren' },
  { id: 'decline-situp', name: 'Decline sit-up',                  muscle: 'Core', std: 0.7, bw: 0.4, alias: 'buikspieren' },
  { id: 'knee-raise',  name: 'Knee raise (in het rek)',           muscle: 'Core', std: 0.45, bw: 0.3, alias: 'captain chair buikspieren' },
  { id: 'ab-wheel',    name: 'Ab wheel rollout',                  muscle: 'Core', std: 0.75, bw: 0.5, alias: 'buikwiel' },
  { id: 'ab-machine',  name: 'Ab crunch (machine)',               muscle: 'Core', std: 0.7, inc: 5, alias: 'buikspieren' },
  { id: 'russian-twist', name: 'Russian twist (met gewicht)',     muscle: 'Core', std: 0.2, inc: 2, alias: 'schuine buikspieren' },
  { id: 'woodchop',    name: 'Cable woodchop (per kant)',         muscle: 'Core', std: 0.3, alias: 'schuine buikspieren' },
  { id: 'pallof',      name: 'Pallof press (kabel)',              muscle: 'Core', std: 0.25 },
  { id: 'side-bend',   name: 'Side bend (dumbbell)',              muscle: 'Core', std: 0.4, alias: 'schuine buikspieren' },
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
