/* notifications.js — toast stack + notification center */

const toasts = () => document.getElementById('toasts');
const list = () => document.getElementById('nc-list');
const badge = () => document.getElementById('tb-badge');

let stored = [];
let count = 0;

function renderBadge() {
  const b = badge();
  if (stored.length) { b.hidden = false; b.textContent = stored.length > 9 ? '9+' : stored.length; }
  else b.hidden = true;
}

function renderCenter() {
  const el = list();
  if (!stored.length) { el.innerHTML = '<p class="nc-empty">You\'re all caught up.</p>'; return; }
  el.innerHTML = stored.map((n, i) => `
    <div class="nc-item" style="animation-delay:${i * 40}ms">
      <span class="nc-ico">${n.icon || '🔔'}</span>
      <div><b>${n.title}</b><p>${n.body}</p><time>${n.time}</time></div>
    </div>`).join('');
}

export function notify({ title, body, icon = '🔔', ttl = 5200, sticky = false }) {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const rec = { title, body, icon, time };
  stored.unshift(rec);
  if (stored.length > 8) stored.pop();
  renderCenter();
  renderBadge();

  const t = document.createElement('div');
  t.className = 'toast glass';
  t.innerHTML = `
    <span class="t-ico">${icon}</span>
    <div><b>${title}</b><p>${body}</p></div>
  `;
  t.addEventListener('click', () => dismiss(t));
  toasts().appendChild(t);

  count++;
  if (!sticky) setTimeout(() => dismiss(t), ttl);
  return t;
}

function dismiss(t) {
  if (!t.isConnected || t.classList.contains('leaving')) return;
  t.classList.add('leaving');
  t.addEventListener('animationend', () => t.remove(), { once: true });
}

export function initNotifications() {
  const center = document.getElementById('notif-center');
  const btn = document.getElementById('tb-notif-btn');

  btn.addEventListener('click', e => {
    e.stopPropagation();
    const cc = document.getElementById('control-center');
    if (!cc.hidden) closePanel(cc);
    if (!center.hidden) return closePanel(center);
    center.hidden = false;
    renderCenter();
  });

  document.getElementById('nc-clear').addEventListener('click', () => {
    stored = [];
    renderCenter();
    renderBadge();
  });

  document.addEventListener('click', e => {
    if (!center.hidden && !center.contains(e.target) && !btn.contains(e.target)) closePanel(center);
  });
}

export function closePanel(panel) {
  panel.classList.add('closing');
  panel.addEventListener('animationend', () => {
    panel.hidden = true;
    panel.classList.remove('closing');
  }, { once: true });
}
