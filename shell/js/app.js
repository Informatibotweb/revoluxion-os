/* app.js — rlshell bootstrap: boot → desktop → everything wired */

import { state, set } from './store.js';
import { APPS, applyWallpaper, openInEditor } from './apps.js';
import { createWindow, windows, windowsOf, focusWindow, updateDockState } from './wm.js';
import { initDock } from './dock.js';
import { initLauncher } from './launcher.js';
import { initNotifications, notify, closePanel } from './notifications.js';

/* ── launch flow ── */
function launch(app) {
  if (!app) return;
  const rec = createWindow({
    app,
    title: app.name,
    width: app.width,
    height: app.height,
    content: (body, win) => app.render(body, win),
  });
  return rec;
}

/* ── clock ── */
function tickClock() {
  const d = new Date();
  const hh = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  document.getElementById('tb-clock').textContent = hh;
  document.getElementById('tb-time-small').textContent = hh;
  document.getElementById('tb-date').textContent =
    d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
}

/* ── glass sheen follows pointer ── */
function initSheen() {
  document.addEventListener('pointermove', e => {
    const g = e.target.closest?.('.glass, .glass-thin, .glass-deep, .glass-solid');
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty('--mx', `${e.clientX - r.left}px`);
    g.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
}

/* ── top bar ── */
function initTopbar(launcher) {
  const menu = document.getElementById('tb-menu');
  const logo = document.getElementById('tb-logo');

  logo.addEventListener('click', e => {
    e.stopPropagation();
    menu.hidden = !menu.hidden;
    if (!menu.hidden) menu.style.animation = 'none', void menu.offsetWidth, menu.style.animation = '';
  });
  document.addEventListener('click', e => {
    if (!menu.hidden && !menu.contains(e.target) && !logo.contains(e.target)) menu.hidden = true;
  });
  menu.addEventListener('click', e => {
    const open = e.target.dataset.open;
    if (open) { menu.hidden = true; launch(APPS.find(a => a.id === open)); }
  });
  document.getElementById('tb-about').addEventListener('click', () => {
    menu.hidden = true;
    launch(APPS.find(a => a.id === 'settings'));
  });
  document.getElementById('tb-lock').addEventListener('click', () => {
    menu.hidden = true;
    notify({ title: 'Lock screen', body: 'Not in preview mode — coming with rlwm.', icon: '🔒' });
  });

  /* control center */
  const cc = document.getElementById('control-center');
  const status = document.getElementById('tb-status');
  status.addEventListener('click', e => {
    e.stopPropagation();
    const nc = document.getElementById('notif-center');
    if (!nc.hidden) closePanel(nc);
    if (!cc.hidden) return closePanel(cc);
    cc.hidden = false;
  });
  document.addEventListener('click', e => {
    if (!cc.hidden && !cc.contains(e.target) && !status.contains(e.target)) closePanel(cc);
  });

  cc.querySelectorAll('[data-toggle]').forEach(t => {
    const key = t.dataset.toggle;
    const on = state.tiles[key];
    t.classList.toggle('on', on);
    if (key === 'bt') t.querySelector('small').textContent = on ? 'On' : 'Off';
    if (key === 'night') t.querySelector('small').textContent = on ? 'On' : 'Off';
    if (key === 'focus') t.querySelector('small').textContent = on ? 'On' : 'Off';
    if (key === 'wifi') t.querySelector('small').textContent = on ? 'Revoluxion-5G' : 'Off';
    t.addEventListener('click', () => {
      const v = !state.tiles[key];
      set({ tiles: { ...state.tiles, [key]: v } });
      t.classList.toggle('on', v);
      t.querySelector('small').textContent =
        key === 'wifi' ? (v ? 'Revoluxion-5G' : 'Off') : (v ? 'On' : 'Off');
      t.animate([{ transform: 'scale(.95)' }, { transform: 'scale(1)' }],
        { duration: 220, easing: 'cubic-bezier(.3,1.4,.4,1)' });
    });
  });

  /* sliders with live fill */
  ['cc-brightness', 'cc-volume'].forEach(id => {
    const el = document.getElementById(id);
    const sync = () => el.style.setProperty('--val', `${el.value}%`);
    el.addEventListener('input', sync);
    sync();
  });
  document.getElementById('cc-brightness').addEventListener('input', e => {
    document.getElementById('wallpaper').style.filter = `brightness(${e.target.value / 100})`;
  });

  const media = document.getElementById('cc-media');
  const play = document.getElementById('cc-play');
  play.addEventListener('click', () => {
    const playing = media.classList.toggle('playing');
    play.textContent = playing ? '⏸' : '▶';
  });

  document.getElementById('cc-lock')?.addEventListener('click', () =>
    notify({ title: 'Lock screen', body: 'Not in preview mode — coming with rlwm.', icon: '🔒' }));
  document.getElementById('cc-power')?.addEventListener('click', () => {
    notify({ title: 'Shutting down', body: 'Revoluxion OS would power off in 2 seconds.', icon: '⏻' });
    document.getElementById('boot').classList.remove('done');
    setTimeout(() => location.reload(), 1400);
  });

  document.querySelectorAll('[data-open]').forEach(b =>
    b.addEventListener('click', () => launch(APPS.find(a => a.id === b.dataset.open))));
}

/* ── keyboard ── */
function initKeys(launcher) {
  document.addEventListener('keydown', e => {
    /* Alt+Tab style window cycling */
    if (e.altKey && e.key === 'Tab') {
      e.preventDefault();
      const list = [...windows.values()];
      if (list.length) focusWindow(list[(list.indexOf(list.find(w => w.el.classList.contains('focused'))) + 1) % list.length].id);
    }
    /* Ctrl+Alt+T terminal */
    if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 't') {
      e.preventDefault();
      const existing = windowsOf('terminal').find(w => !w.minimized);
      if (existing) focusWindow(existing.id);
      else launch(APPS.find(a => a.id === 'terminal'));
    }
  });
}

/* ── welcome + first boot notification ── */
function initWelcome() {
  const w = document.getElementById('welcome');
  if (!state.firstRun) { w.remove(); return; }
  document.getElementById('wc-start').addEventListener('click', () => {
    w.classList.add('closing');
    w.addEventListener('animationend', () => w.remove(), { once: true });
    set({ firstRun: false });
    setTimeout(() => notify({
      title: 'Welcome to Revoluxion OS',
      body: 'Press Super or Ctrl+Space for the launcher. Everything is a file.',
      icon: '✦', ttl: 7000,
    }), 500);
  });
  document.getElementById('wc-docs').addEventListener('click', () => {
    w.classList.add('closing');
    w.addEventListener('animationend', () => w.remove(), { once: true });
    set({ firstRun: false });
    launch(APPS.find(a => a.id === 'browser'));
  });
}

/* ── boot ── */
function boot() {
  /* theme + motion from saved settings */
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.style.setProperty('--rl-accent', state.accent);
  if (state.reduceMotion) document.body.classList.add('reduce-motion');
  applyWallpaper(state.wallpaper);

  const launcher = initLauncher(APPS, launch);
  initDock(APPS, launch);
  initNotifications();
  initTopbar(launcher);
  initKeys(launcher);
  initSheen();
  initWelcome();

  /* Files → Editor bridge */
  window.addEventListener('rl:open-editor', ev => {
    if (!windowsOf('editor').length) launch(APPS.find(a => a.id === 'editor'));
    openInEditor(ev.detail.path);
  });

  tickClock();
  setInterval(tickClock, 10_000);

  /* reveal desktop */
  setTimeout(() => {
    document.getElementById('boot').classList.add('done');
    document.getElementById('desktop').hidden = false;
    updateDockState();
  }, 1750);
}

/* ── start ── */
boot();
