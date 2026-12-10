// app.js — startpunt: navigatie tussen de tabbladen + service worker registreren.
import { renderLog, updateActiveBar } from './log.js';
import { renderDashboard } from './dashboard.js';
import { renderNutrition } from './nutrition.js';
import { renderSettings } from './settings.js';
import { setupCharts } from './util.js';
import { haptic } from './ui.js';
import { openOnboarding } from './onboarding.js';
import { getState } from './storage.js';

// tabblad (in de URL na #) → welke sectie en welke functie tekent hem
const tabs = {
  training:  { view: 'view-log',       render: renderLog },
  voortgang: { view: 'view-dashboard', render: renderDashboard },
  voeding:   { view: 'view-food',      render: renderNutrition },
  profiel:   { view: 'view-settings',  render: renderSettings },
};

const order = Object.keys(tabs);
let current = null;

function show(tab) {
  if (!tabs[tab]) tab = 'training';
  // schuif-richting: naar rechts in het menu = van rechts binnenkomen
  const dir = current ? Math.sign(order.indexOf(tab) - order.indexOf(current)) : 0;
  document.documentElement.style.setProperty('--dir', dir);
  current = tab;
  document.querySelectorAll('.view').forEach((v) => (v.hidden = v.id !== tabs[tab].view));
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  tabs[tab].render();
  const view = document.getElementById(tabs[tab].view);
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
  window.scrollTo(0, 0);
  updateActiveBar();
}

document.getElementById('active-bar').addEventListener('click', () => { haptic(); location.hash = 'training'; });

setupCharts();
document.querySelectorAll('nav button').forEach((b) =>
  b.addEventListener('click', () => { haptic(); location.hash = b.dataset.tab; }));
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || 'training');

// Eerste keer (nog geen data)? Toon het welkomstscherm
const st = getState();
if (!st.settings.onboarded && !st.sets.length && !st.food.length) {
  setTimeout(() => openOnboarding({ first: true, onDone: () => show(current) }), 400);
}

// Service worker = maakt de app installeerbaar en offline bruikbaar
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {}); // kan geblokkeerd zijn in een preview
}
