// musclemap.js — anatomisch figuurtje (voor- en achterkant) dat oplicht
// per spier die je deze week hebt getraind.
//
// Elke oefening raakt hoofd-spieren (telt als 1 set) en hulp-spieren (telt als ½ set).
import { MUSCLES, findExercise } from './exercises.js';

export const REGIONS = {
  chest: 'Borst',
  fdelt: 'Voorkant schouders',
  sdelt: 'Zijkant schouders',
  rdelt: 'Achterkant schouders',
  traps: 'Trapezius (nek / bovenrug)',
  lats: 'Brede rugspier',
  midback: 'Midden rug',
  lowback: 'Onderrug',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Onderarmen',
  abs: 'Buikspieren',
  obliques: 'Schuine buikspieren',
  quads: 'Voorkant bovenbenen',
  hamstrings: 'Hamstrings',
  glutes: 'Billen',
  adductors: 'Binnenkant dijen',
  calves: 'Kuiten',
};

// 'hoofdspieren|hulpspieren' per oefening
const EX = {
  bench: 'chest|fdelt triceps', 'db-bench': 'chest|fdelt triceps', 'chest-press': 'chest|fdelt triceps',
  pushup: 'chest|fdelt triceps abs', dips: 'chest triceps|fdelt', deadlift: 'glutes hamstrings lowback|traps quads forearms lats',
  row: 'lats midback|biceps rdelt lowback', lat: 'lats|biceps midback', 'cable-row': 'midback lats|biceps rdelt',
  pullup: 'lats|biceps midback forearms', squat: 'quads glutes|adductors lowback hamstrings', legpress: 'quads glutes|adductors',
  rdl: 'hamstrings glutes|lowback forearms', lunge: 'quads glutes|adductors hamstrings', legcurl: 'hamstrings|calves',
  ohp: 'fdelt sdelt|triceps traps', 'db-ohp': 'fdelt sdelt|triceps', lateral: 'sdelt|traps',
  curl: 'biceps|forearms', 'db-curl': 'biceps|forearms', pushdown: 'triceps|', 'cable-crunch': 'abs|obliques',
  'leg-raise': 'abs|obliques forearms',
  'incline-bench': 'chest fdelt|triceps', 'incline-db': 'chest fdelt|triceps', 'decline-bench': 'chest|triceps',
  'smith-bench': 'chest|fdelt triceps', 'incline-machine': 'chest fdelt|triceps', 'pec-deck': 'chest|fdelt',
  'cable-fly': 'chest|fdelt', 'db-fly': 'chest|fdelt', pullover: 'chest lats|triceps', 'knee-pushup': 'chest|fdelt triceps',
  'db-row': 'lats midback|biceps rdelt', 'tbar-row': 'midback lats|biceps rdelt lowback', 'machine-row': 'midback lats|biceps rdelt',
  'close-lat': 'lats|biceps midback', 'straight-arm': 'lats|triceps', chinup: 'lats biceps|midback',
  'inverted-row': 'midback lats|biceps rdelt', 'back-ext': 'lowback glutes|hamstrings', 'rack-pull': 'lowback traps glutes|hamstrings forearms',
  'trap-bar': 'quads glutes|hamstrings lowback traps forearms', shrug: 'traps|forearms',
  'front-squat': 'quads|glutes abs', goblet: 'quads glutes|abs adductors', hack: 'quads|glutes', 'smith-squat': 'quads glutes|',
  'bw-squat': 'quads glutes|', bulgarian: 'quads glutes|adductors hamstrings', 'step-up': 'quads glutes|hamstrings',
  legext: 'quads|', 'seated-legcurl': 'hamstrings|', 'db-rdl': 'hamstrings glutes|lowback', 'sumo-dl': 'glutes adductors quads|hamstrings lowback traps',
  'good-morning': 'hamstrings lowback|glutes', hipthrust: 'glutes|hamstrings', 'glute-bridge': 'glutes|hamstrings',
  abductor: 'glutes|', adductor: 'adductors|', calf: 'calves|', 'seated-calf': 'calves|', 'kb-swing': 'glutes hamstrings|lowback fdelt',
  'machine-shoulder': 'fdelt sdelt|triceps', arnold: 'fdelt sdelt|triceps', landmine: 'fdelt chest|triceps',
  'pike-pushup': 'fdelt sdelt|triceps', 'cable-lateral': 'sdelt|', 'front-raise': 'fdelt|', 'rear-delt': 'rdelt|midback',
  'reverse-pec': 'rdelt|midback', 'face-pull': 'rdelt midback|traps', 'upright-row': 'sdelt traps|biceps',
  hammer: 'biceps forearms|', 'ez-curl': 'biceps|forearms', preacher: 'biceps|', 'cable-curl': 'biceps|forearms',
  'incline-curl': 'biceps|', concentration: 'biceps|', 'rope-pushdown': 'triceps|', 'overhead-ext': 'triceps|',
  'db-overhead': 'triceps|', skullcrusher: 'triceps|', 'close-bench': 'triceps chest|fdelt', kickback: 'triceps|',
  'bench-dips': 'triceps|chest fdelt', 'wrist-curl': 'forearms|',
  crunch: 'abs|', situp: 'abs|obliques', 'decline-situp': 'abs|obliques', 'knee-raise': 'abs|', 'ab-wheel': 'abs|obliques lats',
  'ab-machine': 'abs|', 'russian-twist': 'obliques|abs', woodchop: 'obliques|abs', pallof: 'obliques abs|', 'side-bend': 'obliques|',
};
// eigen oefeningen: op basis van de spiergroep
const BY_GROUP = {
  Borst: 'chest|fdelt triceps', Rug: 'lats midback|biceps rdelt', Benen: 'quads glutes|hamstrings',
  Schouders: 'fdelt sdelt|triceps', Armen: 'biceps triceps|forearms', Core: 'abs|obliques',
};

function targets(exerciseId) {
  const ex = findExercise(exerciseId);
  const [p, s] = (EX[exerciseId] || BY_GROUP[ex.muscle] || '|').split('|');
  return { primary: p.split(' ').filter(Boolean), secondary: s.split(' ').filter(Boolean) };
}

/** Sets per spier, voor een lijst sets: { chest: 6, triceps: 3, ... } */
export function regionLoad(sets) {
  const load = {};
  for (const set of sets) {
    const t = targets(set.exerciseId);
    t.primary.forEach((r) => { load[r] = (load[r] || 0) + 1; });
    t.secondary.forEach((r) => { load[r] = (load[r] || 0) + 0.5; });
  }
  return load;
}

// 0 → uit, tot 4 → zacht, tot 8 → half, 8+ → vol
export function levelFor(n) {
  return n >= 8 ? 3 : n >= 4 ? 2 : n > 0 ? 1 : 0;
}

/* ---------- Tekening ----------
   viewBox 200 × 400, midden op x = 100. Vormen staan op de linkerhelft
   en worden gespiegeld; 'mid' = op het midden, niet spiegelen. */
const HEAD = 'M100 8 C112 8 119 18 119 31 C119 44 111 54 100 54 C89 54 81 44 81 31 C81 18 88 8 100 8 Z';
const HAND = 'M28 216 C24 222 24 236 29 244 C33 248 38 245 38 238 C39 230 37 220 35 216 Z';
const DELT_SIDE = 'M61 71 C49 71 42 80 40 93 C39 102 41 110 44 116 C45 104 49 94 55 86 Z';
const UPPER_ARM = 'M45 120 C39 130 36 142 37 154 C39 160 45 162 50 158 C54 148 56 134 55 122 C52 118 48 117 45 120 Z';
const FOREARM = 'M37 161 C32 172 29 188 28 206 C28 212 31 215 35 214 C41 200 47 184 51 166 C48 161 41 158 37 161 Z';

const FRONT = [
  ['body', HEAD, 'mid'],
  ['body', 'M90 50 L110 50 L112 66 L88 66 Z', 'mid'],
  ['traps', 'M89 58 C84 63 74 67 63 70 C72 72 82 72 90 69 Z'],
  ['sdelt', DELT_SIDE],
  ['fdelt', 'M63 71 C72 72 78 75 80 78 C74 84 66 92 60 104 C56 110 50 114 46 117 C46 104 50 92 56 84 C58 79 60 75 63 71 Z'],
  ['chest', 'M98 76 C92 74 86 74 81 79 C72 87 64 96 60 107 C63 119 72 126 84 127 C91 127 96 125 98 122 Z'],
  ['biceps', UPPER_ARM],
  ['forearms', FOREARM],
  ['body', HAND],
  ['obliques', 'M80 131 C74 134 70 138 69 145 C68 160 70 176 76 190 C79 195 83 197 86 197 L86 134 C84 132 82 131 80 131 Z'],
  ['abs', 'M89 130 L98 130 L98 148 L89 148 C88 140 88 134 89 130 Z'],
  ['abs', 'M89 151 L98 151 L98 168 L89 168 Z'],
  ['abs', 'M89 171 L98 171 L98 189 L89 189 Z'],
  ['abs', 'M89 192 L98 192 L98 214 C93 212 90 206 89 200 Z'],
  ['quads', 'M71 199 C64 214 61 234 62 256 C63 272 66 284 72 292 C73 270 74 248 78 226 C79 216 77 206 71 199 Z'],
  ['quads', 'M80 210 C76 230 75 254 76 276 C77 284 80 290 84 293 C88 282 91 262 92 242 C92 230 90 220 86 212 C84 209 82 209 80 210 Z'],
  ['quads', 'M91 252 C88 264 87 278 89 292 C94 292 98 286 98 278 C98 268 95 258 91 252 Z'],
  ['adductors', 'M88 212 C92 216 96 222 98 228 L98 262 C95 252 92 242 90 234 C89 226 88 218 88 212 Z'],
  ['body', 'M74 294 C78 290 90 290 95 296 C96 302 93 308 86 309 C79 309 73 304 74 294 Z'],
  ['calves', 'M73 308 C67 318 65 334 67 350 C68 358 71 364 74 366 C75 348 77 330 80 314 C78 310 76 308 73 308 Z'],
  ['calves', 'M83 312 C82 330 82 348 84 366 L90 366 C93 346 94 328 92 312 C89 310 86 310 83 312 Z'],
  ['body', 'M74 370 L92 370 C94 378 92 386 86 390 C80 392 71 390 70 384 C70 378 72 373 74 370 Z'],
];

const BACK = [
  ['body', HEAD, 'mid'],
  ['body', 'M90 50 L110 50 L112 62 L88 62 Z', 'mid'],
  ['traps', 'M100 52 L100 132 C96 120 92 108 86 98 C80 88 72 80 63 73 C74 69 84 64 90 56 C94 54 97 52 100 52 Z'],
  ['sdelt', DELT_SIDE],
  ['rdelt', 'M63 74 C71 79 78 86 82 92 C76 94 68 98 62 104 C56 110 50 114 46 117 C46 104 50 92 56 84 C58 80 60 77 63 74 Z'],
  ['midback', 'M84 96 C88 104 91 112 92 120 C86 122 76 120 68 114 C66 108 70 102 76 98 C79 96 82 95 84 96 Z'],
  ['lats', 'M66 117 C76 124 86 126 93 124 C96 140 96 156 94 172 C90 182 86 188 82 190 C74 180 68 166 65 150 C63 138 63 126 66 117 Z'],
  ['lowback', 'M97 136 L99 136 L99 200 L88 200 C88 194 90 186 93 176 C96 164 97 150 97 136 Z'],
  ['triceps', UPPER_ARM],
  ['forearms', FOREARM],
  ['body', HAND],
  ['obliques', 'M80 192 C76 190 71 184 68 176 C68 186 70 196 74 202 Z'],
  ['glutes', 'M99 202 L99 240 C92 244 82 244 74 238 C67 232 65 222 67 212 C69 206 74 202 80 201 C86 200 93 200 99 202 Z'],
  ['hamstrings', 'M70 244 C66 258 64 274 66 290 C68 296 72 298 76 296 C78 280 80 264 84 248 C80 247 74 246 70 244 Z'],
  ['hamstrings', 'M87 248 C85 264 85 280 87 296 C92 298 96 294 97 288 C98 274 98 260 97 248 C94 249 90 249 87 248 Z'],
  ['body', 'M74 298 C80 302 90 302 96 298 C96 304 92 308 85 308 C78 308 74 304 74 298 Z'],
  ['calves', 'M74 310 C67 318 64 330 66 342 C68 350 72 354 77 352 C80 340 82 326 83 312 C80 309 77 309 74 310 Z'],
  ['calves', 'M86 312 C86 326 88 340 91 352 C96 354 99 348 99 340 C99 328 96 318 92 311 C90 310 88 310 86 312 Z'],
  ['body', 'M80 354 C84 358 90 358 94 354 L92 372 L82 372 Z'],
  ['body', 'M78 372 L94 372 C96 380 94 387 88 390 C82 392 74 390 73 384 C73 379 75 375 78 372 Z'],
];

function figure(parts, load, label) {
  const gid = 'mmShade' + label;
  const shape = ([region, d, mid]) => {
    if (region === 'body') {
      const p = `<path class="mm-body" d="${d}"/>`;
      return mid ? p : p + `<path class="mm-body" d="${d}" transform="matrix(-1 0 0 1 200 0)"/>`;
    }
    const cls = `mm-m mm-l${levelFor(load[region] || 0)}`;
    // spier + glans-laagje erover (licht van boven) voor wat diepte
    const p = (t = '') => `<path class="${cls}" data-r="${region}" d="${d}"${t}><title>${REGIONS[region]}</title></path><path class="mm-shine" d="${d}"${t} fill="url(#${gid})"/>`;
    return mid ? p() : p() + p(' transform="matrix(-1 0 0 1 200 0)"');
  };
  // silhouet: alle vormen met een dikke rand eromheen, zodat het één lichaam wordt
  const MIRROR = ' transform="matrix(-1 0 0 1 200 0)"';
  const sil = parts.map(([, d, mid]) => `<path d="${d}"/>` + (mid ? '' : `<path d="${d}"${MIRROR}/>`)).join('');
  return `<figure class="mm-fig"><svg viewBox="16 2 168 396" role="img" aria-label="${label}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><g class="mm-sil">${sil}</g>${parts.map(shape).join('')}</svg><figcaption>${label}</figcaption></figure>`;
}

const fmt = (n) => String(Math.round(n * 2) / 2).replace('.', ',');

/** sets = alle sets van deze week */
export function muscleMap(sets) {
  const load = regionLoad(sets);
  const groups = {};
  for (const s of sets) {
    const m = findExercise(s.exerciseId).muscle;
    groups[m] = (groups[m] || 0) + 1;
  }
  const missing = MUSCLES.filter((m) => !groups[m]);
  const top = Object.entries(load).sort((a, b) => b[1] - a[1])[0];
  return `
    <div class="mm">
      ${figure(FRONT, load, 'Voorkant')}
      ${figure(BACK, load, 'Achterkant')}
    </div>
    <p class="mm-info" aria-live="polite">${top ? `Meest getraind: <b>${REGIONS[top[0]]}</b> (${fmt(top[1])} sets). Tik op een spier.` : 'Tik op een spier voor details.'}</p>
    <div class="mm-legend" aria-hidden="true">
      <span><i class="mm-l0"></i>0</span><span><i class="mm-l1"></i>1–3</span><span><i class="mm-l2"></i>4–7</span><span><i class="mm-l3"></i>8+ sets</span>
    </div>
    <div class="mm-counts">${MUSCLES.map((m) => `<div class="${groups[m] ? '' : 'zero'}"><b>${groups[m] || 0}</b><span>${m}</span></div>`).join('')}</div>
    <p class="hint">${missing.length === 0 ? 'Alle spiergroepen getraind deze week. Lekker bezig!'
      : missing.length === MUSCLES.length ? 'Nog niets getraind deze week.'
      : `Nog niet getraind deze week: <b>${missing.join(', ')}</b>.`}
      Richtlijn: zo'n 10 sets per spier per week. Hulpspieren (bv. triceps bij bankdrukken) tellen als een halve set.</p>`;
}

/** Tikken op een spier → naam en aantal sets tonen */
export function bindMuscleMap(root, sets) {
  const load = regionLoad(sets);
  const info = root.querySelector('.mm-info');
  root.querySelectorAll('[data-r]').forEach((el) => el.addEventListener('click', () => {
    const r = el.dataset.r;
    root.querySelectorAll('.mm-m.sel').forEach((x) => x.classList.remove('sel'));
    root.querySelectorAll(`[data-r="${r}"]`).forEach((x) => x.classList.add('sel'));
    const n = load[r] || 0;
    info.innerHTML = `<b>${REGIONS[r]}</b>: ${n ? `${fmt(n)} ${n === 1 ? 'set' : 'sets'} deze week` : 'nog niet getraind deze week'}`;
  }));
}
