// app.js — startpunt: navigatie tussen de tabbladen + service worker registreren.
import { renderLog } from './log.js';
import { renderDashboard } from './dashboard.js';
import { renderNutrition } from './nutrition.js';
import { renderSettings } from './settings.js';

const views = {
  log: renderLog,
  dashboard: renderDashboard,
  food: renderNutrition,
  settings: renderSettings,
};

function show(tab) {
  if (!views[tab]) tab = 'log';
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== `view-${tab}`));
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  views[tab]();
  window.scrollTo(0, 0);
}

document.querySelectorAll('nav button').forEach((b) =>
  b.addEventListener('click', () => { location.hash = b.dataset.tab; }));
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || 'log');

// Service worker = maakt de app installeerbaar en offline bruikbaar
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {}); // kan geblokkeerd zijn in een preview
}
