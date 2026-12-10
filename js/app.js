// app.js — startpunt: navigatie tussen de tabbladen + service worker registreren.
import { renderLog } from './log.js';
import { renderDashboard } from './dashboard.js';
import { renderNutrition } from './nutrition.js';
import { renderSettings } from './settings.js';
import { setupCharts } from './util.js';

// tabblad (in de URL na #) → welke sectie en welke functie tekent hem
const tabs = {
  training:  { view: 'view-log',       render: renderLog },
  voortgang: { view: 'view-dashboard', render: renderDashboard },
  voeding:   { view: 'view-food',      render: renderNutrition },
  profiel:   { view: 'view-settings',  render: renderSettings },
};

function show(tab) {
  if (!tabs[tab]) tab = 'training';
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== tabs[tab].view));
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  tabs[tab].render();
  window.scrollTo(0, 0);
}

setupCharts();
document.querySelectorAll('nav button').forEach((b) =>
  b.addEventListener('click', () => { location.hash = b.dataset.tab; }));
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || 'training');

// Service worker = maakt de app installeerbaar en offline bruikbaar
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {}); // kan geblokkeerd zijn in een preview
}
