# Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                       APPLICATIONS                          │
│  Waterfox │ Files │ Terminal │ Editor │ Settings │ Gemini    │
├──────────────────────────────────────────────────────────────┤
│  rlshell  (HTML/CSS/JS) — dock, launcher, panels, notifs,    │
│           window chrome, design system, assistant UI         │
├──────────────────────────────────────────────────────────────┤
│  rlwm     (C, Wayland compositor) — surfaces, spring         │
│           animations, damage tracking, low-GPU path          │
├──────────────────────────────────────────────────────────────┤
│  rlhost   — embeds the shell WebView + bridges to the OS     │
│             (D-Bus: files, notifications, settings, Gemini)  │
├──────────────────────────────────────────────────────────────┤
│  Debian base — kernel, systemd, PipeWire, network, zram      │
└──────────────────────────────────────────────────────────────┘
```

## Principles

1. **Split by lifetime.** The shell (JS) owns *layout and look*; `rlwm` (C)
   owns *pixels and input*. Neither does the other's job.
2. **One renderer.** All windows are surfaces in one compositor process —
   sharing GPU contexts, memory and frame scheduling.
3. **Files are the API.** Everything the user can see is a path:
   settings live in `/etc/revoluxion/` and `~/.config/revoluxion/`,
   notes in `~/Notes/`, the assistant history in `~/.local/share/gemini/`.
   Apps communicate through files first, D-Bus second.
4. **The shell is replaceable.** Because it is plain HTML/CSS/JS, anyone can
   fork a different shell without touching the compositor.

## Communication

| From → To | Mechanism |
|---|---|
| shell → wm | `rlhost` JSON-RPC over unix socket (`/run/rlwm.sock`) |
| shell → files/settings/assistant | D-Bus (`org.revoluxion.Shell`) |
| apps → notifications | D-Bus `org.freedesktop.Notifications` (standard) |
| apps → shell theming | CSS custom properties injected by `rlhost` |

## Boot path

```
firmware → GRUB → kernel (tinyconfig + drivers)
→ systemd (target: revoluxion-graphical)
→ zram, PipeWire, NetworkManager, rlwm
→ rlhost → rlshell (wallpaper → top bar → dock → welcome)
```

Target: **≤ 12 s** cold boot on SSD, ≤ 480 MB idle RAM.

## Repository ↔ build mapping

| Repo path | Ships as |
|---|---|
| `shell/` | `/usr/share/revoluxion/shell/` |
| `build/config/` | live-build project (`lb config` args) |
| `build/package-lists/` | `.list` package sets |
| `build/patches/` | applied at image build (`chroot`) |
