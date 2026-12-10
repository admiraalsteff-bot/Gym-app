// ui.js — herbruikbare bouwstenen: getallen, weekstrip, vegen, schuifpaneel, trillen.
import { toISODate, today } from './storage.js';
import { esc } from './util.js';

/* ---------- Nederlandse getallen: 60,7 en 2.350 ---------- */
const formatters = {};
export function nf(n, decimals = 1) {
  if (n == null || isNaN(n)) return '–';
  formatters[decimals] ??= new Intl.NumberFormat('nl-NL', { maximumFractionDigits: decimals });
  return formatters[decimals].format(n);
}

// "41,25" of "41.25" → 41.25
export function parseNum(s) {
  return parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
}

/* ---------- Trillen bij tikken (Android; iPhone ondersteunt dit niet vanuit een website) ---------- */
export function haptic(ms = 8) {
  try { navigator.vibrate?.(ms); } catch { /* niet ondersteund */ }
}

/* ---------- Weekstrip: ma t/m zo, tik om van dag te wisselen ---------- */
function mondayOf(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date;
}

/**
 * weekStrip(el, { selected, hasData(iso) → bool, onChange(iso) })
 */
export function weekStrip(el, opts) {
  let weekStart = mondayOf(opts.selected);

  function draw() {
    const todayIso = today();
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return d;
    });
    const nextStart = new Date(weekStart);
    nextStart.setDate(weekStart.getDate() + 7);
    const canNext = toISODate(nextStart) <= todayIso;
    const month = days[3].toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });

    el.innerHTML = `
      <div class="ws-head">
        <span class="ws-month">${month.charAt(0).toUpperCase() + month.slice(1)}</span>
        ${opts.selected !== todayIso ? '<button type="button" class="ws-today">Vandaag</button>' : ''}
        <span class="ws-nav">
          <button type="button" class="ws-prev" aria-label="Vorige week"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg></button>
          <button type="button" class="ws-next" aria-label="Volgende week" ${canNext ? '' : 'disabled'}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg></button>
        </span>
      </div>
      <div class="ws-days" role="group" aria-label="Kies een dag">
        ${days.map((d) => {
          const iso = toISODate(d);
          const future = iso > todayIso;
          const cls = ['ws-day', iso === opts.selected && 'sel', iso === todayIso && 'today', opts.hasData(iso) && 'has'].filter(Boolean).join(' ');
          const long = d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
          return `<button type="button" class="${cls}" data-iso="${iso}" ${future ? 'disabled' : ''} aria-pressed="${iso === opts.selected}" aria-label="${esc(long)}">
            <span>${d.toLocaleDateString('nl-NL', { weekday: 'short' }).slice(0, 2)}</span><b>${d.getDate()}</b><i></i></button>`;
        }).join('')}
      </div>`;

    el.querySelector('.ws-prev').onclick = () => { weekStart.setDate(weekStart.getDate() - 7); draw(); };
    el.querySelector('.ws-next').onclick = () => { if (canNext) { weekStart.setDate(weekStart.getDate() + 7); draw(); } };
    el.querySelector('.ws-today')?.addEventListener('click', () => select(todayIso));
    el.querySelectorAll('[data-iso]').forEach((b) => b.addEventListener('click', () => select(b.dataset.iso)));
  }

  function select(iso) {
    haptic();
    opts.selected = iso;
    weekStart = mondayOf(iso);
    draw();
    opts.onChange(iso);
  }

  draw();
  return { redraw: draw };
}

/* ---------- Vegen om te verwijderen ---------- */
// Verwacht rijen met: <li class="swipe" data-id="..."><button class="swipe-del">Verwijder</button><div class="swipe-fg">…</div></li>
// Kort vegen = knop tonen, ver vegen = meteen verwijderen.
export function enableSwipe(root, onDelete) {
  const OPEN = -92;
  root.querySelectorAll('.swipe').forEach((row) => {
    const fg = row.querySelector('.swipe-fg');
    let startX = 0, startY = 0, dx = 0, base = 0, dragging = false, decided = false;

    const setX = (x, animate) => {
      fg.style.transition = animate ? 'transform .28s cubic-bezier(.2,.8,.2,1)' : 'none';
      fg.style.transform = x ? `translateX(${x}px)` : '';
      row.classList.toggle('open', x < 0);
    };

    fg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      startX = e.clientX; startY = e.clientY; dx = 0; dragging = true; decided = false;
      base = row.classList.contains('open') ? OPEN : 0;
      // andere open rijen sluiten
      root.querySelectorAll('.swipe.open').forEach((r) => {
        if (r !== row) { const f = r.querySelector('.swipe-fg'); f.style.transition = 'transform .28s'; f.style.transform = ''; r.classList.remove('open'); }
      });
    });
    fg.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const mx = e.clientX - startX, my = e.clientY - startY;
      if (!decided) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        decided = true;
        if (Math.abs(my) > Math.abs(mx)) { dragging = false; return; } // verticaal scrollen
        fg.setPointerCapture(e.pointerId);
      }
      dx = Math.min(0, base + mx);
      setX(dx, false);
    });
    const end = () => {
      if (!dragging) return;
      dragging = false;
      if (!decided) return;
      if (dx < -170) { haptic(15); remove(); }
      else if (dx < -46) setX(OPEN, true);
      else setX(0, true);
    };
    fg.addEventListener('pointerup', end);
    fg.addEventListener('pointercancel', end);

    const remove = () => {
      fg.style.transition = 'transform .25s ease-in';
      fg.style.transform = 'translateX(-110%)';
      row.style.transition = 'height .25s .15s, opacity .25s .15s';
      row.style.height = row.offsetHeight + 'px';
      requestAnimationFrame(() => { row.style.height = '0px'; row.style.opacity = '0'; });
      setTimeout(() => onDelete(row.dataset.id), 400);
    };
    row.querySelector('.swipe-del').addEventListener('click', () => { haptic(15); remove(); });
  });
}

export function swipeRow(id, inner, extraClass = '') {
  return `<li class="swipe ${extraClass}" data-id="${esc(id)}">
    <button type="button" class="swipe-del" aria-label="Verwijderen">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>
    </button>
    <div class="swipe-fg">${inner}</div>
  </li>`;
}

/* ---------- Schuifpaneel van onderen ---------- */
export function openSheet(html, className = '') {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet ' + className;
  dlg.innerHTML = `<div class="sheet-grip" aria-hidden="true"></div>${html}`;
  document.body.append(dlg);
  const close = () => {
    dlg.classList.add('closing');
    setTimeout(() => { dlg.close(); dlg.remove(); }, 220);
  };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); }); // tik op de achtergrond
  dlg.showModal();
  return { el: dlg, close };
}

/* ---------- Voortgangsring (SVG) ---------- */
export function ring(pct, size, stroke, cls = '') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct || 0));
  return `<svg class="ring ${cls}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="ring-track"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="ring-fill"
      stroke-dasharray="${c}" stroke-dashoffset="${c}" data-offset="${c * (1 - p)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

// Laat ringen vloeiend vollopen nadat ze in beeld zijn gezet
export function animateRings(root) {
  requestAnimationFrame(() => requestAnimationFrame(() =>
    root.querySelectorAll('.ring-fill').forEach((c) => { c.style.strokeDashoffset = c.dataset.offset; })));
}

/* ---------- Confetti ---------- */
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  const colors = ['#c6f432', '#f2f2f3', '#8e8e94', '#93bf2b'];
  for (let i = 0; i < 60; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--x', (Math.random() * 160 - 80) + 'px');
    p.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
    p.style.animationDelay = Math.random() * 0.4 + 's';
    p.style.animationDuration = 1.8 + Math.random() * 1.2 + 's';
    if (i % 3 === 0) p.style.borderRadius = '50%';
    box.append(p);
  }
  document.body.append(box);
  // Als popover komt het in de 'top layer', dus ook boven een open venster (zoals de samenvatting)
  if (box.showPopover) { box.popover = 'manual'; box.showPopover(); }
  setTimeout(() => box.remove(), 3600);
}
