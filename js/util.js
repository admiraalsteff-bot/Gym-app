// util.js — kleine hulpjes
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function $(sel, root = document) {
  return root.querySelector(sel);
}

let toastTimer;
// toast('Opgeslagen') of toast('Set verwijderd', { action: 'Ongedaan maken', onAction: () => … })
export function toast(msg, opts = {}) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.toggle('has-action', !!opts.action);
  if (opts.action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = opts.action;
    b.onclick = () => { el.classList.remove('show'); opts.onAction(); };
    el.append(b);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), opts.action ? 4500 : 2000);
}

// Lees een CSS-variabele (handig voor grafiekkleuren in licht/donker)
export function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Eigen bevestigingsvenster (werkt overal, ook waar confirm() geblokkeerd is)
export function ask(message, okLabel = 'Ja, doorgaan') {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'ask';
    dlg.innerHTML = `<p>${esc(message)}</p>
      <div class="ask-buttons"><button value="no">Annuleren</button><button value="yes" class="danger">${esc(okLabel)}</button></div>`;
    document.body.append(dlg);
    dlg.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => dlg.close(b.value)));
    dlg.addEventListener('close', () => { resolve(dlg.returnValue === 'yes'); dlg.remove(); });
    dlg.showModal();
  });
}

// Eén keer de stijl voor alle grafieken instellen: Inter, grijze labels, subtiel raster
export function setupCharts() {
  if (!window.Chart) return;
  Chart.defaults.font.family = '"Inter", system-ui, sans-serif';
  Chart.defaults.font.size = 11;
  Chart.defaults.color = cssVar('--text-3');
  Chart.defaults.borderColor = cssVar('--grid');
  Chart.defaults.animation.duration = 700;
  Chart.defaults.animation.easing = 'easeOutQuart';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) Chart.defaults.animation = false;
}

// Gedeelde tooltip-stijl
export function tooltipStyle() {
  return {
    backgroundColor: cssVar('--tooltip'),
    titleColor: cssVar('--text'),
    bodyColor: cssVar('--text'),
    titleFont: { weight: '600' },
    padding: 12,
    cornerRadius: 12,
    boxPadding: 4,
    caretSize: 0,
  };
}

// "Woensdag 10 december"
export function longToday() {
  const s = new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
