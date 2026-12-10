// util.js — kleine hulpjes
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function $(sel, root = document) {
  return root.querySelector(sel);
}

let toastTimer;
export function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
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
