// onboarding.js — welkomstscherm: lichaamsgegevens + doel → calorie- en eiwitdoel.
//
// Berekening:
//  1. Ruststofwisseling (BMR) met de Mifflin-St Jeor-formule:
//     man:   10 × gewicht + 6,25 × lengte − 5 × leeftijd + 5
//     vrouw: 10 × gewicht + 6,25 × lengte − 5 × leeftijd − 161
//  2. × activiteitsfactor = wat je per dag verbruikt (TDEE)
//  3. Doel: afvallen −450 kcal, op gewicht 0, spieren opbouwen +250 kcal
//  4. Eiwit: 2,0 g/kg (afvallen en spieropbouw) of 1,8 g/kg (op gewicht)
//  5. Vet 25% van de calorieën, de rest koolhydraten
import { getState, update, logWeight } from './storage.js';
import { esc, toast } from './util.js';
import { nf, parseNum, haptic, openSheet } from './ui.js';

const ACTIVITY = [
  { id: 'low', label: 'Weinig', sub: 'zittend werk, 2–3× sporten', f: 1.375 },
  { id: 'mid', label: 'Gemiddeld', sub: '3–5× sporten of actief werk', f: 1.55 },
  { id: 'high', label: 'Veel', sub: '6–7× sporten of zwaar werk', f: 1.725 },
];
const GOALS = [
  { id: 'cut', label: 'Afvallen', kcal: -450, pkg: 2.0 },
  { id: 'keep', label: 'Op gewicht', kcal: 0, pkg: 1.8 },
  { id: 'bulk', label: 'Spieren opbouwen', kcal: 250, pkg: 2.0 },
];

export function calcGoals(p) {
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
  const tdee = bmr * ACTIVITY.find((a) => a.id === p.activity).f;
  const goal = GOALS.find((g) => g.id === p.goal);
  const kcal = Math.round((tdee + goal.kcal) / 50) * 50;
  const protein = Math.round((p.weight * goal.pkg) / 5) * 5;
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, tdee: Math.round(tdee) };
}

const seg = (name, items, value) => `<div class="seg choice" role="group" data-name="${name}">
  ${items.map((i) => `<button type="button" data-v="${i.id}" aria-pressed="${i.id === value}">${esc(i.label)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</button>`).join('')}
</div>`;

/** Opent het welkomstscherm. onDone wordt aangeroepen na opslaan. */
export function openOnboarding({ first = false, onDone } = {}) {
  const st = getState();
  const p = {
    sex: 'm', age: 30, height: 180, activity: 'mid', goal: 'keep',
    ...st.settings.profile,
    weight: st.settings.bodyweight || 75,
  };

  const sheet = openSheet(`
    <div class="onb">
      ${first ? '<p class="eyebrow">Welkom bij Gym Log</p>' : ''}
      <h2 class="sheet-title">${first ? 'Even kennismaken' : 'Doelen berekenen'}</h2>
      <p class="hint">Hiermee berekenen we je calorie- en eiwitdoel. Alles blijft op je telefoon.</p>

      <span class="field-label">Geslacht</span>
      ${seg('sex', [{ id: 'm', label: 'Man' }, { id: 'v', label: 'Vrouw' }], p.sex)}
      <div class="row three">
        <label>Leeftijd <input id="onb-age" inputmode="numeric" value="${p.age}"></label>
        <label>Lengte (cm) <input id="onb-height" inputmode="numeric" value="${p.height}"></label>
        <label>Gewicht (kg) <input id="onb-weight" inputmode="decimal" value="${nf(p.weight)}"></label>
      </div>
      <span class="field-label">Hoe actief ben je?</span>
      ${seg('activity', ACTIVITY, p.activity)}
      <span class="field-label">Wat is je doel?</span>
      ${seg('goal', GOALS, p.goal)}

      <div class="onb-result" id="onb-result" aria-live="polite"></div>
      <button type="button" class="primary" id="onb-save">${first ? 'Start' : 'Doelen opslaan'}</button>
      ${first ? '<button type="button" class="text-btn" id="onb-skip">Later instellen</button>' : ''}
    </div>`, 'onb-sheet');
  const root = sheet.el;

  function read() {
    p.age = parseInt(root.querySelector('#onb-age').value, 10) || 0;
    p.height = parseNum(root.querySelector('#onb-height').value) || 0;
    p.weight = parseNum(root.querySelector('#onb-weight').value) || 0;
    return p.age >= 12 && p.age <= 100 && p.height >= 120 && p.height <= 230 && p.weight >= 30 && p.weight <= 250;
  }

  function show() {
    const el = root.querySelector('#onb-result');
    if (!read()) { el.innerHTML = '<p class="hint">Vul een geldige leeftijd, lengte en gewicht in.</p>'; return; }
    const g = calcGoals(p);
    el.innerHTML = `
      <div class="onb-kcal"><b>${nf(g.kcal, 0)}</b><span>kcal per dag</span></div>
      <div class="onb-macros">
        <div><b>${g.protein} g</b><span>eiwit</span></div>
        <div><b>${g.carbs} g</b><span>koolhydraten</span></div>
        <div><b>${g.fat} g</b><span>vet</span></div>
      </div>
      <p class="hint">Je verbruikt naar schatting ${nf(g.tdee, 0)} kcal per dag. Bijstellen kan altijd bij Voeding → Dagdoelen.</p>`;
  }

  root.querySelectorAll('.choice').forEach((group) => group.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    haptic();
    p[group.dataset.name] = b.dataset.v;
    group.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    show();
  })));
  root.querySelectorAll('input').forEach((i) => i.addEventListener('input', show));

  let done = false;
  function save() {
    const g = calcGoals(p);
    update((s) => {
      s.settings.bodyweight = p.weight;
      s.settings.profile = { sex: p.sex, age: p.age, height: p.height, activity: p.activity, goal: p.goal };
      s.settings.onboarded = true;
      s.goals = { kcal: g.kcal, protein: g.protein, carbs: g.carbs, fat: g.fat };
    });
    logWeight(p.weight);
    done = true;
  }

  root.querySelector('#onb-save').addEventListener('click', () => {
    if (!read()) { toast('Vul je gegevens in'); return; }
    haptic(15);
    save();
    sheet.close();
    toast('Doelen opgeslagen');
    onDone?.();
  });
  root.querySelector('#onb-skip')?.addEventListener('click', () => {
    update((s) => { s.settings.onboarded = true; });
    done = true;
    sheet.close();
  });

  // Welkomstscherm weggeveegd of naast getikt i.p.v. op Start gedrukt?
  // Bewaar dan toch wat je hebt ingevuld, en toon het scherm niet opnieuw.
  if (first) {
    root.addEventListener('close', () => {
      if (done) return;
      if (read()) { save(); toast('Gegevens opgeslagen'); onDone?.(); }
      else update((s) => { s.settings.onboarded = true; });
    });
  }
  show();
}
