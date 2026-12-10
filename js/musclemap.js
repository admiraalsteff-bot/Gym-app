// musclemap.js — figuurtje (voor- en achterkant) waarop de spieren oplichten
// die je deze week hebt getraind. Hoe feller, hoe meer sets.
import { MUSCLES } from './exercises.js';

// Elke vorm hoort bij een spiergroep uit MUSCLES (of 'body' = geen spier, alleen silhouet).
// Coördinaten voor de linkerhelft (x < 60); de rechterhelft wordt gespiegeld.
const FRONT = [
  ['body', 'ellipse', { cx: 60, cy: 20, rx: 12, ry: 15 }, true],             // hoofd
  ['body', 'rect', { x: 54, y: 33, width: 12, height: 10, rx: 3 }, true],    // nek
  ['Rug', 'path', { d: 'M54 40 Q46 42 40 47 L54 47 Z' }],                    // trapezius (voorkant)
  ['Borst', 'path', { d: 'M58.5 48 L45 48 Q38 54 40 67 Q47 76 58.5 72 Z' }],
  ['Schouders', 'ellipse', { cx: 35, cy: 56, rx: 9.5, ry: 11 }],
  ['Armen', 'ellipse', { cx: 31, cy: 80, rx: 6.5, ry: 13 }],                  // biceps
  ['Armen', 'path', { d: 'M27 95 Q21 108 22 122 L28 123 Q33 108 33 96 Z' }],  // onderarm
  ['body', 'ellipse', { cx: 25, cy: 129, rx: 4.5, ry: 6 }],                  // hand
  ['Core', 'rect', { x: 51, y: 76, width: 8, height: 14, rx: 3 }],            // buikspieren (3 rijen)
  ['Core', 'rect', { x: 51, y: 92, width: 8, height: 14, rx: 3 }],
  ['Core', 'rect', { x: 51, y: 108, width: 8, height: 16, rx: 3 }],
  ['Core', 'path', { d: 'M48.5 76 Q42 92 44 118 L49 124 L49 77 Z' }],        // schuine buikspieren
  ['body', 'path', { d: 'M44 124 L76 124 L72 140 L48 140 Z' }, true],        // heup
  ['Benen', 'path', { d: 'M46 132 Q39 160 43 196 L57 196 Q60 166 58.5 140 Z' }], // quadriceps
  ['body', 'ellipse', { cx: 50, cy: 202, rx: 6.5, ry: 6 }],                  // knie
  ['Benen', 'path', { d: 'M45 210 Q42 228 46 248 L53 248 Q56 228 55 210 Z' }], // scheen/kuit
  ['body', 'ellipse', { cx: 49, cy: 254, rx: 6, ry: 4 }],                    // voet
];

const BACK = [
  ['body', 'ellipse', { cx: 60, cy: 20, rx: 12, ry: 15 }, true],
  ['body', 'rect', { x: 54, y: 33, width: 12, height: 8, rx: 3 }, true],
  ['Rug', 'path', { d: 'M60 37 L42 47 Q50 58 60 74 L60 37 Z' }],            // trapezius
  ['Schouders', 'ellipse', { cx: 35, cy: 56, rx: 9.5, ry: 11 }],              // achterkant schouder
  ['Rug', 'path', { d: 'M58.5 76 L45 62 Q38 74 44 98 L58.5 104 Z' }],        // brede rugspier
  ['Rug', 'rect', { x: 51, y: 106, width: 18, height: 17, rx: 4 }, true],    // onderrug
  ['Armen', 'ellipse', { cx: 31, cy: 80, rx: 6.5, ry: 13 }],                  // triceps
  ['Armen', 'path', { d: 'M27 95 Q21 108 22 122 L28 123 Q33 108 33 96 Z' }],
  ['body', 'ellipse', { cx: 25, cy: 129, rx: 4.5, ry: 6 }],
  ['Benen', 'ellipse', { cx: 51.5, cy: 136, rx: 8.5, ry: 11 }],               // billen
  ['Benen', 'path', { d: 'M44 148 Q40 172 44 196 L57 196 Q59 172 58.5 148 Z' }], // hamstrings
  ['body', 'ellipse', { cx: 50, cy: 202, rx: 6.5, ry: 6 }],
  ['Benen', 'ellipse', { cx: 49.5, cy: 223, rx: 7, ry: 14 }],                 // kuit
  ['body', 'path', { d: 'M46 236 L53 236 L53 249 L46 249 Z' }],              // achillespees
  ['body', 'ellipse', { cx: 49, cy: 254, rx: 6, ry: 4 }],
];

const attrs = (o) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');

function figure(parts, level, label) {
  const shape = ([group, tag, a, centered]) => {
    const cls = group === 'body' ? 'mm-body' : `mm-m mm-l${level(group)}`;
    const title = group === 'body' ? '' : `<title>${group}</title>`;
    const one = `<${tag} class="${cls}" ${attrs(a)}>${title}</${tag}>`;
    // vormen in het midden (hoofd, buik…) niet spiegelen
    return centered ? one : one + `<${tag} class="${cls}" ${attrs(a)} transform="matrix(-1 0 0 1 120 0)">${title}</${tag}>`;
  };
  return `<figure class="mm-fig"><svg viewBox="0 0 120 262" role="img" aria-label="${label}">${parts.map(shape).join('')}</svg><figcaption>${label}</figcaption></figure>`;
}

// 0 sets → uit, 1–3 → zacht, 4–7 → half, 8+ → vol
export function levelFor(n) {
  return n >= 8 ? 3 : n >= 4 ? 2 : n >= 1 ? 1 : 0;
}

/** counts = { Borst: 6, Rug: 0, ... } aantal sets deze week */
export function muscleMap(counts) {
  const level = (g) => levelFor(counts[g] || 0);
  const missing = MUSCLES.filter((m) => !counts[m]);
  return `
    <div class="mm">
      ${figure(FRONT, level, 'Voorkant')}
      ${figure(BACK, level, 'Achterkant')}
    </div>
    <div class="mm-legend" aria-hidden="true">
      <span><i class="mm-l0"></i>0</span><span><i class="mm-l1"></i>1–3</span><span><i class="mm-l2"></i>4–7</span><span><i class="mm-l3"></i>8+ sets</span>
    </div>
    <div class="mm-counts">${MUSCLES.map((m) => `<div class="${counts[m] ? '' : 'zero'}"><b>${counts[m] || 0}</b><span>${m}</span></div>`).join('')}</div>
    <p class="hint">${missing.length === 0 ? 'Alle spiergroepen getraind deze week. Lekker bezig!'
      : missing.length === MUSCLES.length ? 'Nog niets getraind deze week.'
      : `Nog niet getraind deze week: <b>${missing.join(', ')}</b>.`}
      Richtlijn: zo'n 10 sets per spiergroep per week.</p>`;
}
