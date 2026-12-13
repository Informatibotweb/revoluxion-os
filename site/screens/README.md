# Screenshots — where to drop your screens

The site renders a styled placeholder for every screenshot until the file
exists. Just drop your PNG (or WebP/JPG) at the exact path below and refresh —
no HTML edits needed. If the file is missing the page still looks complete
(dashed glass frame with the path shown).

| File | What to capture | Used in |
|---|---|---|
| `screens/hero.png` | **The full desktop**, first impression: dock with magnification, 1–2 glass windows, wallpaper. 16:9, ≥1920×1080. | Hero (big frame) |
| `screens/memory.png` | **Memory Monitor** app open, showing live per-process RAM (the 1.5 GB contract in action). | Lightness section |
| `screens/control-center.png` | **Control Center** panel open (quick settings + notifications). | Design section (left) |
| `screens/windows.png` | **Windows mid-interaction**: one dragging/snapping, glass chrome visible. | Design section (right) |
| `screens/desktop.png` | Desktop from another angle — launcher or several apps running. | Features grid, card 1 |
| `screens/waterfox.png` | **Waterfox** in an rlshell window (dark theme, a couple of tabs). | Features grid, card 2 |
| `screens/gemini.png` | **Gemini side panel** open over the desktop with a conversation. | Features grid, card 3 |
| `screens/apps.png` | **Files + Terminal + Editor** side by side. | Features grid, card 4 |
| `screens/launcher.png` | **Launcher** (Super / Ctrl+Space) with fuzzy search results. | Features grid, card 5 |
| `screens/welcome.png` | **Welcome experience** on first boot (motto + choices). | Features grid, card 6 |

## Tips

- Capture at **1920×1080 or higher**, 16:9 (cards crop to 16:10).
- Dark wallpaper recommended — the site background is `#0a0b10`.
- Compress with `pngquant`/`oxipng` or export as WebP to keep the repo light.
- Keep total screenshot weight under ~4 MB (the site must stay as light as the OS).
