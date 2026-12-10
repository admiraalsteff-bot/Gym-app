// settings.js — lichaamsgewicht, back-up maken/terugzetten, alles wissen.
import { getState, update, replaceAll, resetAll, today } from './storage.js';
import { $, toast, ask } from './util.js';

export function renderSettings() {
  const st = getState();
  $('#view-settings').innerHTML = `
    <h1>Instellingen</h1>
    <form id="bw-form" class="card">
      <label>Lichaamsgewicht (kg)
        <input type="number" id="bw" inputmode="decimal" step="0.1" min="30" max="250" value="${st.settings.bodyweight}">
      </label>
      <p class="hint">Gebruikt voor de krachtscore in de radar chart en voor oefeningen met je eigen lichaamsgewicht.</p>
      <button type="submit">Opslaan</button>
    </form>
    <div class="card">
      <h3>Back-up</h3>
      <p class="hint">Je data staat alleen op dit toestel. Maak af en toe een back-up, bijvoorbeeld naar je cloudopslag.</p>
      <button id="export">⬇ Exporteer back-up (JSON)</button>
      <label class="file-btn">⬆ Importeer back-up<input type="file" id="import" accept="application/json,.json" hidden></label>
    </div>
    <div class="card">
      <h3>Gevarenzone</h3>
      <button id="wipe" class="danger">Alle data wissen</button>
    </div>
    <p class="hint center">${st.sets.length} sets · ${st.food.length} voedingsitems opgeslagen</p>`;

  $('#bw-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = parseFloat($('#bw').value);
    if (v > 0) update((s) => { s.settings.bodyweight = v; });
    toast('Opgeslagen');
  });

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
    toast('Alles gewist');
    renderSettings();
  });
}
