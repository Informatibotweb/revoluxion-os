/* store.js — tiny reactive store + settings persistence (no framework, no deps) */

const KEY = 'revoluxion.settings.v1';

const defaults = {
  theme: 'dark',
  accent: '#7c9cff',
  wallpaper: 0,
  reduceMotion: false,
  animations: true,
  geminiKey: '',
  firstRun: true,
  tiles: { wifi: true, bt: false, night: false, focus: false },
  brightness: 92,
  volume: 65,
};

function load() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch { return { ...defaults }; }
}

export const state = load();
const subs = new Set();

export function set(patch) {
  Object.assign(state, patch);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  subs.forEach(fn => fn(state));
}

export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }

/* ── Virtual filesystem — "everything is files" ── */
const now = () => new Date().toISOString();

export const vfs = {
  '/home/guest': {
    type: 'dir', modified: now(), children: [
      'Desktop', 'Documents', 'Downloads', 'Music', 'Pictures', 'Videos', 'Notes'
    ]
  },
  '/home/guest/Documents': { type: 'dir', modified: now(), children: ['report.txt', 'ideas.md'] },
  '/home/guest/Documents/report.txt': {
    type: 'file', modified: now(),
    content: `Revoluxion OS — first report

The thesis is simple: software weight is a choice.
An OS made of code instead of pre-rendered gigabytes
can look better AND run on hardware others discard.

Budget: 1.5 GB RAM for the whole session. Not a byte more.
`
  },
  '/home/guest/Documents/ideas.md': {
    type: 'file', modified: now(),
    content: `# Ideas

- [x] Liquid glass design system
- [x] Spring animations everywhere
- [ ] rlwm native compositor
- [ ] Waterfox default profile
- [ ] Gemini assistant daemon
`
  },
  '/home/guest/Notes': { type: 'dir', modified: now(), children: ['welcome.txt'] },
  '/home/guest/Notes/welcome.txt': {
    type: 'file', modified: now(),
    content: `Welcome to Revoluxion OS.

"Basta un OS leggero per far costare il PC di meno."

Everything here is a file — including your settings,
your notes and the assistant history. Nothing hides from you.
`
  },
  '/home/guest/Downloads': { type: 'dir', modified: now(), children: [] },
  '/home/guest/Music': { type: 'dir', modified: now(), children: [] },
  '/home/guest/Pictures': { type: 'dir', modified: now(), children: ['wallpapers'] },
  '/home/guest/Pictures/wallpapers': { type: 'dir', modified: now(), children: [] },
  '/home/guest/Videos': { type: 'dir', modified: now(), children: [] },
  '/home/guest/Desktop': { type: 'dir', modified: now(), children: [] },
  '/etc/revoluxion': { type: 'dir', modified: now(), children: ['version', 'shell.conf'] },
  '/etc/revoluxion/version': { type: 'file', modified: now(), content: '0.9.0-dev (Lumen preview)\n' },
  '/etc/revoluxion/shell.conf': { type: 'file', modified: now(), content: 'shell=rlshell\nwm=rlwm\ntheme=liquid-glass\nbudget_ram_mb=1536\n' },
};

export function vfsRead(path) {
  const n = vfs[path];
  return n && n.type === 'file' ? n.content : null;
}

export function vfsWrite(path, content) {
  vfs[path] = { type: 'file', modified: now(), content };
  const parent = path.slice(0, path.lastIndexOf('/')) || '/';
  if (vfs[parent] && !vfs[parent].children.includes(path.split('/').pop())) {
    vfs[parent].children.push(path.split('/').pop());
  }
}

export function vfsList(path) {
  const n = vfs[path];
  if (!n || n.type !== 'dir') return null;
  return n.children.map(name => {
    const child = vfs[`${path === '/' ? '' : path}/${name}`];
    return { name, type: child?.type || 'file' };
  });
}

export function resolve(cwd, arg) {
  if (!arg || arg === '.') return cwd;
  let p = arg.startsWith('/') ? arg : `${cwd}/${arg}`;
  p = p.replace(/\/+/g, '/');
  const parts = [];
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return '/' + parts.join('/');
}
