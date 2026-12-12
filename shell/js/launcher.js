/* launcher.js — Super / Ctrl+Space app launcher with fuzzy search */

export function initLauncher(apps, onLaunch) {
  const root = document.getElementById('launcher');
  const input = document.getElementById('ln-input');
  const grid = document.getElementById('ln-grid');
  const count = document.getElementById('ln-count');
  let selected = 0;
  let visible = apps;

  const score = (q, s) => {
    if (!q) return 1;
    s = s.toLowerCase();
    let i = 0;
    for (const ch of q.toLowerCase()) { i = s.indexOf(ch, i); if (i < 0) return 0; i++; }
    return s.startsWith(q.toLowerCase()) ? 2 : 1;
  };

  function render() {
    const q = input.value.trim();
    visible = apps
      .map(a => ({ a, s: Math.max(score(q, a.name), score(q, a.id) * 0.9, score(q, a.keywords || '')) }))
      .filter(x => x.s > 0)
      .sort((x, y) => y.s - x.s)
      .map(x => x.a);

    count.textContent = `${visible.length} app${visible.length === 1 ? '' : 's'}`;
    if (!visible.length) { grid.innerHTML = '<p class="ln-empty">No results — but every path is a file.</p>'; return; }

    grid.innerHTML = visible.map((a, i) => `
      <button class="ln-app ${i === selected ? 'selected' : ''}" style="--i:${i}" data-id="${a.id}">
        <span class="ln-ico">${a.icon}</span><span>${a.name}</span>
      </button>`).join('');
  }

  function open() {
    root.hidden = false;
    root.classList.remove('closing');
    input.value = '';
    selected = 0;
    render();
    setTimeout(() => input.focus(), 60);
  }

  function close() {
    if (root.hidden) return;
    root.classList.add('closing');
    root.addEventListener('animationend', () => { root.hidden = true; root.classList.remove('closing'); }, { once: true });
    input.blur();
  }

  const toggle = () => (root.hidden ? open() : close());

  input.addEventListener('input', () => { selected = 0; render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selected = Math.min(selected + 1, visible.length - 1); render(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selected = Math.max(selected - 1, 0); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (visible[selected]) { close(); onLaunch(visible[selected]); } }
    else if (e.key === 'Escape') close();
  });

  grid.addEventListener('click', e => {
    const b = e.target.closest('.ln-app');
    if (b) { const app = apps.find(a => a.id === b.dataset.id); close(); onLaunch(app); }
  });

  root.addEventListener('click', e => { if (e.target === root) close(); });

  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.key === 'Meta' && !e.repeat) { e.preventDefault(); toggle(); }
    else if (e.key === 'Escape') close();
  });

  return { open, close, toggle };
}
