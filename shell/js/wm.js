/* wm.js — window manager chrome: drag, focus, resize, minimize genie, maximize */

const workspace = () => document.getElementById('workspace');
const dock = () => document.getElementById('dock');

let zTop = 100;
let idSeq = 0;
export const windows = new Map(); // id -> win record

export function createWindow({ app, title, width = 760, height = 520, x, y, content }) {
  const id = `w${++idSeq}`;
  const ws = workspace().getBoundingClientRect();

  width = Math.min(width, ws.width - 40);
  height = Math.min(height, ws.height - 60);

  const el = document.createElement('section');
  el.className = 'window glass focused';
  el.dataset.id = id;
  el.dataset.app = app.id;

  const off = (windows.size % 6) * 26;
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
  el.style.left = `${x ?? Math.round((ws.width - width) / 2 + off)}px`;
  el.style.top = `${y ?? Math.round((ws.height - height) / 2 + off * 0.7)}px`;
  el.style.zIndex = ++zTop;

  el.innerHTML = `
    <header class="win-head">
      <div class="win-traffic">
        <button class="win-close" data-act="close" aria-label="Close"></button>
        <button class="win-min" data-act="min" aria-label="Minimize"></button>
        <button class="win-max" data-act="max" aria-label="Maximize"></button>
      </div>
      <div class="win-title">${title}</div>
      <div class="win-actions">${app.headActions?.() ?? ''}</div>
    </header>
    <div class="win-body"></div>
    ${['e','w','s','n','se','sw','ne','nw'].map(d => `<div class="win-resize wr-${d}" data-resize="${d}"></div>`).join('')}
  `;

  const rec = {
    id, app, el, title,
    minimized: false, maximized: false,
    restore: null,
    close() {
      el.classList.add('closing');
      el.addEventListener('animationend', () => el.remove(), { once: true });
      windows.delete(id);
      updateDockState();
      const next = [...windows.values()].filter(w => !w.minimized).pop();
      if (next) focusWindow(next.id); else document.body.classList.remove('window-focused');
      document.getElementById('tb-app').textContent = 'Desktop';
    },
    minimize() {
      const icon = dock()?.querySelector(`[data-app="${app.id}"]`);
      const r = el.getBoundingClientRect();
      const t = icon?.getBoundingClientRect();
      if (t) {
        el.style.setProperty('--genie-x', `${t.left + t.width / 2 - (r.left + r.width / 2)}px`);
        el.style.setProperty('--genie-y', `${t.top - r.top}px`);
      }
      el.classList.add('minimizing');
      el.addEventListener('animationend', () => {
        el.style.display = 'none';
        el.classList.remove('minimizing');
      }, { once: true });
      rec.minimized = true;
      updateDockState();
      const next = [...windows.values()].filter(w => !w.minimized).pop();
      if (next) focusWindow(next.id); else document.body.classList.remove('window-focused');
    },
    restoreFromMinimize() {
      rec.minimized = false;
      el.style.display = '';
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      focusWindow(id);
      updateDockState();
    },
    toggleMax() {
      const wsR = workspace().getBoundingClientRect();
      if (!rec.maximized) {
        rec.restore = { l: el.style.left, t: el.style.top, w: el.style.width, h: el.style.height };
        Object.assign(el.style, { left: '0px', top: '0px', width: `${wsR.width}px`, height: `${wsR.height}px` });
        el.classList.add('maximized');
      } else {
        Object.assign(el.style, rec.restore);
        el.classList.remove('maximized');
      }
      rec.maximized = !rec.maximized;
    },
    setTitle(t) {
      rec.title = t;
      el.querySelector('.win-title').textContent = t;
    },
  };

  windows.set(id, rec);
  el.addEventListener('pointerdown', () => focusWindow(id), true);

  /* traffic lights */
  el.querySelector('.win-traffic').addEventListener('click', e => {
    const act = e.target.dataset.act;
    if (act === 'close') rec.close();
    if (act === 'min') rec.minimize();
    if (act === 'max') rec.toggleMax();
  });

  /* drag */
  const head = el.querySelector('.win-head');
  head.addEventListener('dblclick', e => { if (!e.target.closest('button')) rec.toggleMax(); });
  head.addEventListener('pointerdown', e => {
    if (e.target.closest('button') || rec.maximized) return;
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY;
    const ox = el.offsetLeft, oy = el.offsetTop;
    head.setPointerCapture(e.pointerId);
    const move = ev => {
      el.style.left = `${ox + ev.clientX - sx}px`;
      el.style.top = `${Math.max(0, oy + ev.clientY - sy)}px`;
    };
    const up = () => {
      head.removeEventListener('pointermove', move);
      head.removeEventListener('pointerup', up);
      el.style.transition = '';
      el.animate(
        [{ transform: 'scale(1.004)' }, { transform: 'scale(1)' }],
        { duration: 180, easing: 'cubic-bezier(.3,1.4,.4,1)' }
      );
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up);
  });

  /* resize */
  el.querySelectorAll('[data-resize]').forEach(h => {
    h.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      focusWindow(id);
      const dir = h.dataset.resize;
      const sx = e.clientX, sy = e.clientY;
      const r = { w: el.offsetWidth, h: el.offsetHeight, l: el.offsetLeft, t: el.offsetTop };
      h.setPointerCapture(e.pointerId);
      const move = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (dir.includes('e')) el.style.width = `${Math.max(340, r.w + dx)}px`;
        if (dir.includes('s')) el.style.height = `${Math.max(220, r.h + dy)}px`;
        if (dir.includes('w')) { const w = Math.max(340, r.w - dx); el.style.width = `${w}px`; el.style.left = `${r.l + r.w - w}px`; }
        if (dir.includes('n')) { const hgt = Math.max(220, r.h - dy); el.style.height = `${hgt}px`; el.style.top = `${r.t + r.h - hgt}px`; }
      };
      const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); };
      h.addEventListener('pointermove', move);
      h.addEventListener('pointerup', up);
    });
  });

  /* content */
  const body = el.querySelector('.win-body');
  content(body, rec);

  workspace().appendChild(el);
  focusWindow(id);
  updateDockState();
  return rec;
}

export function focusWindow(id) {
  const rec = windows.get(id);
  if (!rec) return;
  windows.forEach(w => w.el.classList.remove('focused'));
  rec.el.classList.add('focused');
  rec.el.style.zIndex = ++zTop;
  document.body.classList.add('window-focused');
  document.getElementById('tb-app').textContent = rec.title;
}

export function windowsOf(appId) {
  return [...windows.values()].filter(w => w.app.id === appId);
}

export function updateDockState() {
  const running = new Set([...windows.values()].map(w => w.app.id));
  const focused = document.querySelector('.window.focused');
  dock()?.querySelectorAll('.dock-app').forEach(btn => {
    btn.classList.toggle('running', running.has(btn.dataset.app));
    btn.classList.toggle('active', !!focused && focused.dataset.app === btn.dataset.app);
  });
}
