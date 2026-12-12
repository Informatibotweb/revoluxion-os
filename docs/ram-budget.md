# RAM budget

**Hard rule: the whole session must never exceed 1.5 GB.** This document is the
contract. Any PR that breaks it must either reclaim RAM elsewhere or be rejected.

## Budget table

| Component | Idle | Active target | Hard cap |
|---|---|---|---|
| Kernel + init (systemd, no GUI) | 120 MB | 160 MB | 200 MB |
| `rlwm` compositor | 40 MB | 70 MB | 90 MB |
| `rlshell` (shell process) | 60 MB | 140 MB | 180 MB |
| Window manager chrome (dock, launcher) | — | included above | — |
| Waterfox (1 window, 4 tabs) | — | 550 MB | 700 MB |
| Files + Terminal + Editor open | — | 180 MB | 220 MB |
| Gemini assistant (HTTP client) | 5 MB | 25 MB | 40 MB |
| Audio (PipeWire) + network + tray | 45 MB | 60 MB | 80 MB |
| **Session total** | **≤ 480 MB** | **≤ 1.5 GB** | **1.5 GB** |

## Rules that keep us under budget

1. **No Electron in core.** The shell is hand-written HTML/CSS/JS in a single
   lightweight WebView host, not a browser per window.
2. **One compositor, one renderer.** Windows share a single GPU context.
3. **Lazy app start.** Apps are forked on first open, killed after 10 min in
   background (configurable in Settings → System → Memory).
4. **Assets are code.** Wallpapers, icons and glass effects are generated
   (gradients, SVG, CSS filters) — no multi-MB bitmap sets.
5. **Swap discipline.** zram on by default (comp-ratio 2), no spinning-disk
   swap thrash.
6. **Measure, don't guess.** The Memory Monitor app reads cgroup stats live;
   CI runs `build/check-ram.sh` on every release candidate.

## Measuring

```bash
./build/check-ram.sh            # boots ISO in QEMU, logs RSS per process
```

CI fails the release if idle > 480 MB or peak > 1.5 GB.
