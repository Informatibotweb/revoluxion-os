# Design system — "Liquid Glass"

Revoluxion OS motion language. Every pixel of UI follows these tokens.
**No hardcoded colors, radii or durations in component CSS. Ever.**

## Color

Semantic tokens only. Themes swap the raw layer, components never change.

```css
/* raw (dark theme default) */
--rl-ink-0:  #ffffff;   /* primary text on glass   */
--rl-ink-1:  rgba(255,255,255,.72);
--rl-ink-2:  rgba(255,255,255,.48);
--rl-accent: #7c9cff;   /* primary action          */
--rl-accent-hi: #a5b9ff;
--rl-good:   #4ade80;
--rl-warn:   #fbbf24;
--rl-bad:    #fb7185;
```

Wallpaper-derived tints are computed at runtime:
`--rl-tint-1`, `--rl-tint-2` = dominant colors of the current wallpaper,
so glass always matches the desktop.

## Surface hierarchy (the "glass stack")

| Level | Use | Blur | Fill | Border |
|---|---|---|---|---|
| `glass-thin` | dock, top bar, toasts | 20px | `rgba(255,255,255,.06)` | `rgba(255,255,255,.14)` |
| `glass` | windows, panels | 32px | `rgba(255,255,255,.09)` | `rgba(255,255,255,.16)` |
| `glass-deep` | launcher, control center | 48px | `rgba(255,255,255,.12)` | `rgba(255,255,255,.20)` |
| `glass-solid` | modals, menus | 64px + tint | `rgba(18,20,28,.62)` | `rgba(255,255,255,.18)` |

All glass layers share:

```css
backdrop-filter: blur(var(--rl-blur)) saturate(1.6) brightness(1.05);
box-shadow: 0 12px 40px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.18);
```

Elevation = more blur + darker fill + bigger shadow. **Never a different color.**

## Radii

```
--rl-r-sm: 10px   buttons, chips
--rl-r-md: 16px   tiles, inputs, menus
--rl-r-lg: 24px   windows, panels
--rl-r-xl: 32px   launcher, control center
--rl-r-full: 999px dock, pills, avatars
```

## Motion — spring curves

Everything moves with *arrival*, never with linear fades.

| Token | Curve | Use |
|---|---|---|
| `--ease-spring` | `cubic-bezier(.2,.9,.25,1.15)` | open, appear, dock magnify |
| `--ease-snap` | `cubic-bezier(.3,1.4,.4,1)` | buttons, toggles, chips |
| `--ease-out` | `cubic-bezier(.16,1,.3,1)` | window drag release, list scroll |
| `--ease-in` | `cubic-bezier(.7,0,.84,0)` | close, dismiss |

Durations: `--dur-1: 120ms` (press), `--dur-2: 220ms` (hover/toggle),
`--dur-3: 380ms` (panels), `--dur-4: 560ms` (windows/launcher).

## Canonical animations

Every interactive element implements at least:

1. **enter** — `scale(.92) translateY(8px) blur(6px)` → rest, `--ease-spring`
2. **hover** — brightness +2%, scale 1.02, `--dur-2`
3. **press** — scale .97, `--dur-1`
4. **exit** — reverse of enter at 0.7× duration, `--ease-in`

Window lifecycle:

- **open:** `scale(.94) translateY(16px)` + blur 10→0, 380ms spring
- **focus:** saturate 1.6→1.0 on the shell behind (focus dimming)
- **minimize:** genie toward its dock icon, 420ms
- **maximize:** springs to work-area, 380ms, no bounce overshoot > 2%
- **close:** scale .96 + blur out, 260ms

## Iconography

Inline SVG, 1.75px stroke, round caps, `currentColor`. Two-tone: base +
`--rl-accent` highlight. **No icon font, no PNG sets.**

## Type

```
--rl-font: "Inter var", "SF Pro Text", system-ui, sans-serif
--rl-mono: "JetBrains Mono", ui-monospace, monospace
Scale: 11 / 12 / 13 / 15 / 18 / 22 / 28 px, tracking -0.01em above 18px
```

## Accessibility (non-negotiable)

- `prefers-reduced-motion: reduce` → all durations → 1ms, no blur transitions.
- Focus rings: 2px `--rl-accent-hi` at 2px offset, always visible.
- Contrast on glass ≥ 4.5:1 — enforced by tinting the fill, not the text.
