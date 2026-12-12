/* dock.js — dock rendering, spring magnification, tooltips, running dots */

import { windowsOf, updateDockState } from './wm.js';

export function initDock(apps, onLaunch) {
  const dock = document.getElementById('dock');
  dock.innerHTML = '';

  apps.forEach((app, i) => {
    const btn = document.createElement('button');
    btn.className = 'dock-app';
    btn.dataset.app = app.id;
    btn.style.setProperty('--i', i);
    btn.innerHTML = `
      <span class="dock-icon">${app.icon}</span>
      <span class="dock-dot"></span>
      <span class="dock-tip">${app.name}</span>
    `;
    btn.addEventListener('click', () => {
      const existing = windowsOf(app.id);
      if (existing.length) {
        const w = existing.find(w => !w.minimized) || existing[0];
        if (w.minimized) w.restoreFromMinimize();
        else {
          w.el.style.animation = 'none'; void w.el.offsetWidth; w.el.style.animation = '';
          import('./wm.js').then(({ focusWindow }) => focusWindow(w.id));
        }
      } else {
        onLaunch(app);
      }
    });
    dock.appendChild(btn);
  });

  if (apps.length > 4) {
    const sep = document.createElement('span');
    sep.className = 'dock-sep';
    dock.appendChild(sep);
    const term = apps.find(a => a.id === 'terminal');
    if (term) {
      const btn = document.createElement('button');
      btn.className = 'dock-app';
      btn.dataset.app = term.id;
      btn.innerHTML = `<span class="dock-icon">${term.icon}</span><span class="dock-dot"></span><span class="dock-tip">${term.name}</span>`;
      btn.addEventListener('click', () => onLaunch(term));
      dock.appendChild(btn);
    }
  }

  /* magnification: spring curve by pointer distance */
  const RADIUS = 130, MAX = 1.55;
  dock.addEventListener('pointermove', e => {
    if (document.body.classList.contains('reduce-motion')) return;
    dock.querySelectorAll('.dock-app').forEach(btn => {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const d = Math.abs(e.clientX - cx);
      const f = Math.max(0, 1 - d / RADIUS);
      const scale = 1 + (MAX - 1) * (f * f * (3 - 2 * f)); // smoothstep
      btn.style.transform = `scale(${scale.toFixed(3)}) translateY(${-(scale - 1) * 9}px)`;
    });
  });
  dock.addEventListener('pointerleave', () => {
    dock.querySelectorAll('.dock-app').forEach(btn => { btn.style.transform = ''; });
  });

  updateDockState();
}
