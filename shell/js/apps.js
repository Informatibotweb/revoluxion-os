/* apps.js — built-in applications of rlshell
   Philosophy: everything is files (vfs in store.js). */

import { vfs, vfsList, vfsRead, vfsWrite, resolve, state, set } from './store.js';
import { notify } from './notifications.js';

const svg = (p, sw = 1.75) =>
  `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;

const ICONS = {
  files: svg(`<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`),
  terminal: svg(`<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m7 9 3 3-3 3M12.5 15H17"/>`),
  editor: svg(`<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>`),
  settings: svg(`<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.6 1.6 0 0 0 9 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.6 1.6 0 0 0 4.6 9a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>`),
  monitor: svg(`<path d="M4 19V10M10 19V5M16 19v-7M22 19H2"/>`),
  browser: svg(`<circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>`),
  assistant: svg(`<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.4"/>`),
};

/* ════════════════ FILES ════════════════ */
function renderFiles(container) {
  let cwd = '/home/guest';
  const side = [
    ['/home/guest', '🏠', 'Home'], ['/home/guest/Desktop', '🖥️', 'Desktop'],
    ['/home/guest/Documents', '📄', 'Documents'], ['/home/guest/Downloads', '⬇️', 'Downloads'],
    ['/home/guest/Pictures', '🖼️', 'Pictures'], ['/home/guest/Music', '🎵', 'Music'],
    ['/etc/revoluxion', '⚙️', 'System'],
  ];
  container.innerHTML = `<div class="files-wrap"><nav class="files-side"></nav><div class="files-main"></div></div>`;

  function draw() {
    container.querySelector('.files-side').innerHTML = side.map(([p, ic, n]) =>
      `<button class="fs-item ${p === cwd ? 'on' : ''}" data-p="${p}">${ic} ${n}</button>`).join('');

    const items = vfsList(cwd) || [];
    container.querySelector('.files-main').innerHTML = `
      <div class="files-crumb">${cwd.split('/').filter(Boolean).map(s => `<span>/${s}</span>`).join('')}</div>
      <div class="file-grid">
        ${cwd !== '/home/guest' && cwd !== '/' ? `<button class="file-item" data-up style="--i:0"><span class="f-ico">↩︎</span><span>Up</span></button>` : ''}
        ${items.map((it, i) => {
          const full = `${cwd === '/' ? '' : cwd}/${it.name}`;
          const isDir = vfs[full]?.type === 'dir';
          const ico = isDir ? '📁' : (it.name.endsWith('.md') ? '📝' : it.name.endsWith('.txt') ? '📃' : '📄');
          return `<button class="file-item" data-open="${full}" data-dir="${isDir}" style="--i:${i + 1}"><span class="f-ico">${ico}</span><span>${it.name}</span></button>`;
        }).join('') || '<p class="ln-empty">Empty folder — create something.</p>'}
      </div>`;
  }

  container.addEventListener('click', e => {
    const up = e.target.closest('[data-up]');
    if (up) { cwd = resolve(cwd, '..'); return draw(); }
    const fs = e.target.closest('.fs-item');
    if (fs) { cwd = fs.dataset.p; return draw(); }
    const f = e.target.closest('[data-open]');
    if (f) {
      const p = f.dataset.open;
      if (f.dataset.dir === 'true') { cwd = p; draw(); }
      else window.dispatchEvent(new CustomEvent('rl:open-editor', { detail: { path: p } }));
    }
  });
  draw();
}

/* ════════════════ TERMINAL ════════════════ */
function renderTerminal(container) {
  let cwd = '/home/guest';
  container.innerHTML = `<div class="term"></div>`;
  const term = container.querySelector('.term');

  const print = (html, cls = '') => {
    const l = document.createElement('div');
    l.className = `t-line ${cls}`;
    l.innerHTML = html;
    term.insertBefore(l, term.querySelector('.term-in-line') || null);
    term.scrollTop = term.scrollHeight;
  };

  const promptHTML = () => `<span class="t-prompt">guest@revoluxion</span><span class="t-dim">:${cwd}$</span> `;

  const banner = () => print(
    `<span class="t-ok">Revoluxion OS</span> <span class="t-dim">0.9.0-dev · Linux · rlshell</span><br>
     <span class="t-dim">A light OS makes the PC cost less. Type</span> <span class="t-dir">help</span> <span class="t-dim">for commands.</span>`, 't-dim');

  const CMDS = {
    help: () => `Available commands:<br>
  <span class="t-dir">ls</span> <span class="t-dim">list directory</span>   <span class="t-dir">cd</span> <span class="t-dim">change dir</span>   <span class="t-dir">cat</span> <span class="t-dim">read file</span>
  <span class="t-dir">pwd</span> <span class="t-dim">print cwd</span>    <span class="t-dir">echo</span> <span class="t-dim">say it</span>     <span class="t-dir">touch</span> <span class="t-dim">new file</span>
  <span class="t-dir">free</span> <span class="t-dim">RAM report</span>   <span class="t-dir">uname</span> <span class="t-dim">kernel</span>     <span class="t-dir">neofetch</span> <span class="t-dim">system</span>
  <span class="t-dir">date</span> <span class="t-dim">time</span>        <span class="t-dir">whoami</span> <span class="t-dim">you</span>       <span class="t-dir">clear</span> <span class="t-dim">wipe</span>`,
    pwd: () => cwd,
    whoami: () => 'guest',
    date: () => new Date().toString(),
    uname: () => 'Revoluxion OS 0.9.0-dev rlwm #1 SMP Debian x86_64 GNU/Linux',
    clear: () => { term.innerHTML = ''; return null; },
    echo: a => a.join(' '),
    free: () => `<span class="t-dim">              total        used        free</span><br>
Mem:           <span class="t-ok">1536 MiB</span>     462 MiB     1074 MiB<br>
<span class="t-dim">Budget: 1.5 GB hard cap — you are well inside it.</span>`,
    neofetch: () => `<span class="t-ok">      ◜◜</span>     <span class="t-dir">guest</span>@<span class="t-dir">revoluxion</span>
<span class="t-ok">    ◜    ◝</span>    ─────────────────
<span class="t-ok">   ◟      ◞</span>   OS: Revoluxion OS 0.9.0-dev (Liquid Glass)
<span class="t-ok">   ◞      ◟</span>   Kernel: Linux · Shell: rlshell
<span class="t-ok">    ◝    ◟</span>    WM: rlwm (spring compositor)
<span class="t-ok">      ◝◞</span>     Browser: Waterfox · Assistant: Gemini
             RAM: 462 MiB / 1536 MiB <span class="t-ok">[30%]</span>
             Uptime: ${Math.floor(performance.now() / 60000)} mins`,
    ls: a => {
      const p = resolve(cwd, a[0] || '.');
      const items = vfsList(p);
      if (!items) return `<span class="t-err">ls: cannot access '${a[0] || p}': Not a directory</span>`;
      if (!items.length) return '<span class="t-dim">(empty)</span>';
      return items.map(i => {
        const full = `${p === '/' ? '' : p}/${i.name}`;
        return vfs[full]?.type === 'dir' ? `<span class="t-dir">${i.name}/</span>` : i.name;
      }).join('  ');
    },
    cd: a => {
      const p = resolve(cwd, a[0] || '/home/guest');
      if (vfs[p]?.type === 'dir') { cwd = p; return null; }
      return `<span class="t-err">cd: no such directory: ${a[0]}</span>`;
    },
    cat: a => {
      if (!a[0]) return '<span class="t-err">cat: missing operand</span>';
      const c = vfsRead(resolve(cwd, a[0]));
      return c === null ? `<span class="t-err">cat: ${a[0]}: No such file</span>` : c.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    },
    touch: a => {
      if (!a[0]) return '<span class="t-err">touch: missing operand</span>';
      vfsWrite(resolve(cwd, a[0]), '');
      return null;
    },
  };

  banner();
  const line = document.createElement('div');
  line.className = 'term-in-line';
  line.innerHTML = `${promptHTML()}<input class="term-in" spellcheck="false" autocomplete="off">`;
  term.appendChild(line);
  const input = line.querySelector('input');

  term.addEventListener('click', () => input.focus());
  setTimeout(() => input.focus(), 120);

  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const raw = input.value.trim();
    input.value = '';
    const prev = document.createElement('div');
    prev.className = 't-line';
    prev.innerHTML = `${promptHTML()}${raw.replace(/&/g, '&amp;').replace(/</g, '&lt;')}`;
    term.insertBefore(prev, line);

    if (raw) {
      const [cmd, ...args] = raw.split(/\s+/);
      if (CMDS[cmd]) {
        const out = CMDS[cmd](args);
        if (out !== null && out !== undefined) print(out);
      } else {
        print(`<span class="t-err">rlsh: command not found: ${cmd}</span> <span class="t-dim">— try 'help'</span>`);
      }
    }
    line.innerHTML = `${promptHTML()}<input class="term-in" spellcheck="false" autocomplete="off">`;
    term.appendChild(line);
    term.scrollTop = term.scrollHeight;
    line.querySelector('input').focus();
  });
}

/* ════════════════ EDITOR ════════════════ */
function renderEditor(container, win, path = '/home/guest/Notes/welcome.txt') {
  container.innerHTML = `
    <div class="editor">
      <div class="ed-bar">
        <span class="ed-name"></span>
        <button class="chip" data-act="save">Save</button>
        <button class="chip" data-act="revert">Revert</button>
      </div>
      <textarea class="ed-area" spellcheck="false"></textarea>
    </div>`;
  const name = container.querySelector('.ed-name');
  const area = container.querySelector('.ed-area');

  const instance = {
    load(p) {
      path = p;
      name.textContent = p;
      area.value = vfsRead(p) ?? '';
      win?.setTitle(`${p.split('/').pop()} — Editor`);
    },
  };
  editorInstances.push(instance);
  instance.load(path);

  container.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'save') {
      vfsWrite(path, area.value);
      notify({ title: 'Saved', body: path, icon: '💾' });
    }
    if (act === 'revert') area.value = vfsRead(path) ?? '';
  });
}

const editorInstances = [];
export function openInEditor(p) {
  if (editorInstances.length) editorInstances[editorInstances.length - 1].load(p);
}

/* ════════════════ MEMORY MONITOR ════════════════ */
function renderMonitor(container) {
  container.innerHTML = `
    <div class="app-pad">
      <div class="mon-hero">
        <div class="mon-num"><span class="mon-val">462</span> <small>MiB</small></div>
        <p class="app-sub" style="margin:0">of 1536 MiB session budget · <span class="mon-pct">30%</span></p>
      </div>
      <div class="mon-bar"><i class="mon-fill" style="width:30%"></i></div>
      <div class="mon-list"></div>
    </div>`;

  const rows = [
    ['kernel + systemd', 148], ['rlwm compositor', 54], ['rlshell (this)', 96],
    ['PipeWire + network', 47], ['Waterfox', 0], ['Assistant', 6],
  ];

  let t;
  function tick() {
    if (t && !container.isConnected) return clearInterval(t);
    const val = container.querySelector('.mon-val');
    if (!val) return;

    const jitter = () => Math.round((Math.random() - .5) * 14);
    const live = rows.map(([n, v]) => [n, Math.max(4, v + (v ? jitter() : 0))]);
    const winCount = document.querySelectorAll('.window').length;
    for (let i = 0; i < winCount; i++) live.push([`app window #${i + 1}`, 30 + Math.round(Math.random() * 60)]);

    const total = live.reduce((s, [, v]) => s + v, 0);
    const pct = Math.min(100, Math.round(total / 1536 * 100));

    val.textContent = total;
    container.querySelector('.mon-pct').textContent = `${pct}%`;
    container.querySelector('.mon-fill').style.width = `${pct}%`;

    container.querySelector('.mon-list').innerHTML = live
      .sort((a, b) => b[1] - a[1]).map(([n, v], i) => `
      <div class="mon-row ${v > 400 ? 'hot' : ''}" style="--i:${i}">
        <span class="m-dot"></span><span class="m-name">${n}</span><span class="m-val">${v} MiB</span>
      </div>`).join('');
  }

  tick();
  t = setInterval(tick, 2400);
}

/* ════════════════ SETTINGS ════════════════ */
const WALLPAPERS = [
  { name: 'Aurora Deep', css: `radial-gradient(1200px 800px at 18% 12%, #2b3a67, transparent 60%), radial-gradient(1000px 900px at 85% 80%, #6d3b6b, transparent 62%), linear-gradient(135deg,#0b0d16,#10131f,#0a0b12)` },
  { name: 'Emerald Night', css: `radial-gradient(1100px 700px at 20% 80%, #10443a, transparent 60%), radial-gradient(900px 800px at 80% 15%, #1d5c4d, transparent 62%), linear-gradient(135deg,#07120f,#0b1a16,#060d0b)` },
  { name: 'Solar Flare', css: `radial-gradient(1200px 800px at 80% 20%, #7a3b12, transparent 60%), radial-gradient(900px 900px at 15% 85%, #7a2f4a, transparent 62%), linear-gradient(135deg,#140b08,#1c100c,#100806)` },
  { name: 'Monochrome', css: `radial-gradient(1100px 800px at 30% 30%, #2a2d36, transparent 62%), radial-gradient(900px 800px at 75% 75%, #171920, transparent 62%), linear-gradient(135deg,#0c0d11,#14161c,#0a0b0e)` },
];
const ACCENTS = ['#7c9cff', '#4ade80', '#fbbf24', '#fb7185', '#b388ff', '#4dd0e1'];

function renderSettings(container, win) {
  const pages = [
    ['appearance', '🎨', 'Appearance'], ['wallpaper', '🏞️', 'Wallpaper'],
    ['system', '⚡', 'System'], ['assistant', '✨', 'Assistant'], ['about', 'ℹ️', 'About'],
  ];
  container.innerHTML = `<div class="set-wrap"><nav class="set-nav"></nav><div class="set-page"></div></div>`;
  let page = 'appearance';

  const tgl = (on, act) => `<button class="tgl ${on ? 'on' : ''}" data-tgl="${act}" role="switch" aria-checked="${on}"></button>`;

  const pages_html = {
    appearance: () => `
      <h2 class="app-h">Appearance</h2><p class="app-sub">Liquid Glass — every surface reacts to the light behind it.</p>
      <div class="card"><div class="row"><div class="row-label"><b>Light theme</b><small>Swap the raw color layer only</small></div>${tgl(state.theme === 'light', 'theme')}</div>
      <div class="row"><div class="row-label"><b>Reduce motion</b><small>Accessibility: near-zero animation</small></div>${tgl(state.reduceMotion, 'motion')}</div></div>
      <div class="card" style="margin-top:12px"><div class="row-label" style="margin-bottom:11px"><b>Accent color</b><small>Drives buttons, focus rings and glass tint</small></div>
        <div class="swatches">${ACCENTS.map(c => `<button class="swatch ${state.accent === c ? 'on' : ''}" data-accent="${c}" style="background:${c}"></button>`).join('')}</div></div>`,
    wallpaper: () => `
      <h2 class="app-h">Wallpaper</h2><p class="app-sub">Pure CSS gradients — zero image bytes in the ISO.</p>
      <div class="wp-grid">${WALLPAPERS.map((w, i) => `<button class="wp-thumb ${state.wallpaper === i ? 'on' : ''}" data-wp="${i}" style="background:${w.css}" title="${w.name}"></button>`).join('')}</div>`,
    system: () => `
      <h2 class="app-h">System</h2><p class="app-sub">Revoluxion OS keeps the session under 1.5 GB. Always.</p>
      <div class="card"><div class="row"><div class="row-label"><b>RAM budget</b><small>Hard cap enforced by CI on every release</small></div><span class="chip on">1536 MiB</span></div>
      <div class="row"><div class="row-label"><b>Idle after boot</b><small>Measured in QEMU smoke test</small></div><span class="chip">≤ 480 MiB</span></div>
      <div class="row"><div class="row-label"><b>zram swap</b><small>Compression ratio 2.0</small></div>${tgl(true, 'zram')}</div>
      <div class="row"><div class="row-label"><b>Auto-suspend idle apps</b><small>Kill background apps after 10 minutes</small></div>${tgl(true, 'suspend')}</div></div>`,
    assistant: () => `
      <h2 class="app-h">Assistant</h2><p class="app-sub">Gemini, integrated. Your key stays on this machine — requests go straight to Google.</p>
      <div class="card"><div class="row-label"><b>API key</b><small>Stored locally in the browser keychain (localStorage)</small></div>
        <input id="set-key" type="password" placeholder="AIza…" value="${state.geminiKey || ''}"
          style="width:100%;margin-top:10px;padding:11px 14px;border-radius:12px;background:var(--rl-fill-0);border:1px solid var(--rl-line);outline:0;color:var(--rl-ink-0);font-family:var(--rl-mono);font-size:12px;user-select:text">
        <div class="row" style="margin-top:10px"><small style="color:var(--rl-ink-2)">Get a key at aistudio.google.com</small><button class="chip" data-act="save-key">Save key</button></div></div>`,
    about: () => `
      <div class="about-logo">
        <svg viewBox="0 0 32 32" width="52" height="52"><circle cx="16" cy="16" r="14" fill="var(--rl-accent)"/><path d="M10 21V11h6a3.5 3.5 0 0 1 0 7h-3l5 3" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>
        <div><h2>Revoluxion OS</h2><p>0.9.0-dev “Lumen preview” · Debian base · GPL-3.0</p></div>
      </div>
      <div class="card"><div class="row"><div class="row-label"><b>Desktop shell</b><small>rlshell · HTML/CSS/JS · GPU-composited</small></div><span class="chip">running</span></div>
      <div class="row"><div class="row-label"><b>Window manager</b><small>rlwm spring compositor</small></div><span class="chip">running</span></div>
      <div class="row"><div class="row-label"><b>Browser</b><small>Waterfox — default, no Chromium</small></div><span class="chip">integrated</span></div>
      <div class="row"><div class="row-label"><b>Architectures</b><small>amd64 · i386 · armhf · arm64</small></div><span class="chip">4</span></div></div>
      <div class="motto-box">“Basta un OS leggero per far costare il PC di meno.”<br>
      <span style="opacity:.75">Non serve un processore da tremila euro,<br>basta un sistema leggero ed è questo il vero!</span></div>`,
  };

  function draw() {
    container.querySelector('.set-nav').innerHTML = pages.map(([id, ic, n]) =>
      `<button class="fs-item ${page === id ? 'on' : ''}" data-page="${id}">${ic} ${n}</button>`).join('');
    container.querySelector('.set-page').innerHTML = pages_html[page]();
  }

  container.addEventListener('click', e => {
    const p = e.target.closest('[data-page]');
    if (p) { page = p.dataset.page; return draw(); }

    const t = e.target.closest('[data-tgl]');
    if (t) {
      const k = t.dataset.tgl;
      if (k === 'theme') { const v = state.theme === 'light' ? 'dark' : 'light'; set({ theme: v }); document.documentElement.dataset.theme = v; }
      if (k === 'motion') { const v = !state.reduceMotion; set({ reduceMotion: v }); document.body.classList.toggle('reduce-motion', v); }
      if (k === 'zram' || k === 'suspend') t.classList.toggle('on');
      return draw();
    }

    const a = e.target.closest('[data-accent]');
    if (a) {
      set({ accent: a.dataset.accent });
      document.documentElement.style.setProperty('--rl-accent', a.dataset.accent);
      return draw();
    }

    const w = e.target.closest('[data-wp]');
    if (w) {
      const i = +w.dataset.wp;
      set({ wallpaper: i });
      applyWallpaper(i);
      return draw();
    }

    if (e.target.closest('[data-act="save-key"]')) {
      set({ geminiKey: container.querySelector('#set-key').value.trim() });
      notify({ title: 'Assistant', body: 'API key saved locally.', icon: '✨' });
    }
  });
  draw();
}

export function applyWallpaper(i) {
  const w = WALLPAPERS[i % WALLPAPERS.length];
  const wp = document.getElementById('wallpaper');
  if (!wp) return;
  wp.style.background = `${w.css}, linear-gradient(135deg,#0b0d16,#10131f)`;
  wp.style.backgroundSize = '200% 200%, 200% 200%, 200% 200%, 100% 100%';
  wp.style.animation = 'rl-aurora 46s ease-in-out infinite';
}

/* ════════════════ WATERFOX BROWSER ════════════════ */
function renderBrowser(container, win) {
  container.innerHTML = `
    <div class="bw">
      <div class="bw-bar">
        <div class="bw-nav">
          <button title="Back">←</button><button title="Forward">→</button><button title="Reload" data-act="reload">⟳</button>
        </div>
        <label class="bw-url">🔒 <input value="revoluxion://start" spellcheck="false"></label>
        <span class="bw-badge">🦊 Waterfox</span>
      </div>
      <div class="bw-view">
        <iframe hidden sandbox="allow-scripts allow-popups allow-forms" title="Waterfox"></iframe>
        <div class="bw-start">
          <span class="bw-badge">🦊 Waterfox G6 · integrated</span>
          <h2>The web, without the bloat.</h2>
          <p>Waterfox ships as Revoluxion OS's default browser — no Chromium engine eating your RAM.</p>
          <div class="bw-links">
            <button class="bw-link" data-url="https://revoluxion-os.github.io">Revoluxion OS</button>
            <button class="bw-link" data-url="https://www.waterfox.net">Waterfox</button>
            <button class="bw-link" data-url="https://wiki.debian.org">Debian</button>
            <button class="bw-link" data-url="https://gemini.google.com">Gemini</button>
          </div>
        </div>
      </div>
    </div>`;

  const iframe = container.querySelector('iframe');
  const start = container.querySelector('.bw-start');
  const urlInput = container.querySelector('.bw-url input');

  function go(raw) {
    let u = raw.trim();
    if (!u || u === 'revoluxion://start') { iframe.hidden = true; start.style.display = ''; return; }
    if (!/^https?:\/\//.test(u)) u = 'https://' + u;
    urlInput.value = u;
    start.style.display = 'none';
    iframe.hidden = false;
    iframe.src = u;
    win.setTitle(`${new URL(u).hostname} — Waterfox`);
    notify({ title: 'Waterfox', body: `Loading ${new URL(u).hostname}…`, icon: '🦊', ttl: 2600 });
  }

  urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') go(urlInput.value); });
  container.addEventListener('click', e => {
    const link = e.target.closest('[data-url]');
    if (link) go(link.dataset.url);
    if (e.target.closest('[data-act="reload"]') && !iframe.hidden) iframe.src = iframe.src;
  });
}

/* ════════════════ GEMINI ASSISTANT ════════════════ */
function renderAssistant(container) {
  container.innerHTML = `
    <div class="gm">
      <div class="gm-head">
        <span class="gm-orb"></span>
        <div><b>Gemini</b><small id="gm-status">on-device key · system-level assistant</small></div>
      </div>
      <div class="gm-log" id="gm-log">
        <div class="gm-msg bot">Hi — I'm <b>Gemini</b>, built into Revoluxion OS.
Ask me anything, or try: <i>"write a shell command to find big files"</i>.

${state.geminiKey ? '' : '⚠ No API key yet — open <b>Settings → Assistant</b> to connect, or keep chatting in demo mode.'}</div>
      </div>
      <div class="gm-input">
        <textarea id="gm-text" placeholder="Ask Gemini… (Enter to send)" spellcheck="false"></textarea>
        <button class="gm-send" id="gm-send">➤</button>
      </div>
    </div>`;

  const log = container.querySelector('#gm-log');
  const text = container.querySelector('#gm-text');
  const send = container.querySelector('#gm-send');
  const status = container.querySelector('#gm-status');

  const DEMO = [
    "Demo mode (no API key). Here's a real answer anyway:\n\nfind / -type f -size +500M 2>/dev/null\n\n— that lists files bigger than 500 MB. In Revoluxion OS you'd rarely find any: the whole ISO is ~1.1 GB.",
    "In demo mode I can still help with the OS:\n\n• Super / Ctrl+Space → launcher\n• Everything you see is a file under /home/guest\n• The session never exceeds 1.5 GB of RAM — check it in Memory Monitor.",
    "Connect your Gemini API key in Settings → Assistant for full answers. Your key stays on this machine; only the prompts go to Google.",
  ];
  let demoI = 0;

  function add(cls, html) {
    const m = document.createElement('div');
    m.className = `gm-msg ${cls}`;
    m.innerHTML = html;
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }

  async function ask() {
    const q = text.value.trim();
    if (!q) return;
    text.value = '';
    add('user', q.replace(/</g, '&lt;'));

    const thinking = add('bot thinking', '<span class="gm-typing"><i></i><i></i><i></i></span> thinking…');

    if (state.geminiKey) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(state.geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `You are the built-in assistant of Revoluxion OS, a lightweight Linux distro. Answer concisely and helpfully.\n\nUser: ${q}` }] }],
              generationConfig: { maxOutputTokens: 800 },
            }),
          }
        );
        const data = await res.json();
        const out = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        thinking.remove();
        if (out) add('bot', out.replace(/</g, '&lt;'));
        else throw new Error(data?.error?.message || 'empty');
      } catch (err) {
        thinking.remove();
        add('bot', `⚠ Gemini error: ${String(err.message || err).replace(/</g, '&lt;')}\n\nCheck the key in Settings → Assistant.`);
      }
    } else {
      status.textContent = 'demo mode · add a key for full answers';
      setTimeout(() => {
        thinking.remove();
        add('bot', DEMO[demoI++ % DEMO.length].replace(/</g, '&lt;'));
      }, 700);
    }
  }

  send.addEventListener('click', ask);
  text.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } });
}

/* ════════════════ APP REGISTRY ════════════════ */
export const APPS = [
  { id: 'files', name: 'Files', icon: ICONS.files, keywords: 'finder explorer directory vfs', width: 820, height: 540, render: renderFiles },
  { id: 'terminal', name: 'Terminal', icon: ICONS.terminal, keywords: 'shell console cli rlsh', width: 720, height: 460, render: renderTerminal },
  { id: 'editor', name: 'Text Editor', icon: ICONS.editor, keywords: 'write notes text code', width: 700, height: 500, render: renderEditor },
  { id: 'browser', name: 'Waterfox', icon: ICONS.browser, keywords: 'web firefox browser internet', width: 900, height: 600, render: renderBrowser },
  { id: 'assistant', name: 'Gemini', icon: ICONS.assistant, keywords: 'ai help chat gemini google', width: 560, height: 640, render: renderAssistant },
  { id: 'monitor', name: 'Memory Monitor', icon: ICONS.monitor, keywords: 'ram usage performance sysinfo', width: 520, height: 560, render: renderMonitor },
  { id: 'settings', name: 'Settings', icon: ICONS.settings, keywords: 'preferences control config system', width: 780, height: 540, render: renderSettings },
];
