# Revoluxion OS

<p align="center">
  <strong>The lightest full-featured Linux desktop in the world.</strong><br/>
  Liquid glass design. Serious engineering. Under 1.5 GB of RAM.
</p>

<p align="center">
  <img alt="License" src="https://img.shields.io/badge/license-GPL--3.0-blue">
  <img alt="RAM" src="https://img.shields.io/badge/RAM-%E2%89%A4%201.5%20GB-brightgreen">
  <img alt="Arch" src="https://img.shields.io/badge/arch-amd64%20%7C%20i386%20%7C%20armhf%20%7C%20arm64-lightgrey">
  <img alt="Base" src="https://img.shields.io/badge/base-Debian%20stable-orange">
</p>

---

## "A light OS makes the PC cost less."

---

## What is Revoluxion OS?

Revoluxion OS is a Linux distribution built on **Debian stable** that proves one thing:
**you don't need expensive hardware to run a beautiful, complete desktop.**

Every other vendor ships gigabytes of pre-rendered assets, Electron shells and
background daemons, then sells you a €2.000 machine to run them. We ship code —
not bloat — and spend the RAM budget on *design and animation* instead of *waste*.

| | Revoluxion OS | Typical "modern" desktop |
|---|---|---|
| RAM at idle (boot → desktop) | **≤ 480 MB** | 1.8 – 3.5 GB |
| Full session budget | **≤ 1.5 GB** | 6 – 12 GB |
| ISO size | **~ 1.1 GB** | 3 – 6 GB |
| Window manager | **custom `rlwm` (C)** | Mutter / KWin / Electron |
| Desktop shell | **`rlshell` (HTML/CSS/JS, GPU-composited)** | GTK / Qt full stacks |
| Supported CPUs | **from 2005 onwards (i386)** | usually x86_64 only |
| Animations on everything | **yes, 60 fps, spring physics** | mixed |

## Design language — "Liquid Glass"

Inspired by macOS vibrancy, Deepin's polish and Android's motion curves:

- **Glass surfaces** with real-time backdrop blur + saturation boost
- **Spring physics** (`cubic-bezier`) on every open/close/minimize/focus
- **Depth hierarchy**: elevation = blur radius + shadow + tint
- **Nothing pops — everything arrives.** Every control, icon, tile and
  notification has a defined entrance, hover, pressed and exit animation.

See [`docs/design-system.md`](docs/design-system.md) for the full token set.

## Repository layout

```
revoluxion-os/
├── README.md                ← you are here
├── CONTRIBUTING.md          ← how to collaborate
├── CHANGELOG.md             ← release history
├── LICENSE                  ← GPL-3.0
├── docs/                    ← vision, design system, architecture, roadmap
│   ├── vision.md
│   ├── design-system.md
│   ├── architecture.md
│   ├── ram-budget.md
│   └── roadmap.md
├── shell/                   ← rlshell: the desktop shell (HTML/CSS/JS)
│   ├── index.html
│   ├── css/                 ← tokens, glass, animation, layout
│   └── js/                  ← wm, dock, launcher, apps, assistant
├── build/                   ← ISO pipeline (Debian live-build)
│   ├── build-iso.sh
│   ├── config/              ← live-build project config
│   ├── package-lists/       ← minimal package sets
│   └── patches/             ← design overrides for the base system
├── site/                    ← lunariaos.com-style presentation site (later)
└── .github/                 ← issue templates + release workflow
```

## Building the ISO

```bash
./build/build-iso.sh            # produces distro/revoluxion-os-<ver>-amd64.iso
```

Requirements: Debian/Ubuntu host, ~10 GB free disk, `live-build` (the script
installs it). Builds `amd64` by default; pass `--arch i386|arm64` for others.
The image boots **legacy BIOS and UEFI** — from optical media, a VM, or a USB
stick written in DD mode. The script builds the El Torito EFI image itself
(`build/efi/make-efi-image.sh`, pulls in `grub-common grub-efi-amd64-bin
dosfstools mtools` on amd64) and ends with `build/verify-iso-boot.py`, which
fails the build if either boot path is missing from the finished image.

## Trying it

Download the ISO from the [latest release](https://github.com/Informatibotweb/revoluxion-os/releases),
check the checksum, then boot it in QEMU or UTM — setup tables, the expected
boot sequence and a troubleshooting table for the real-world failure modes are
in [`docs/testing.md`](docs/testing.md).

## Quick preview of the shell

The shell is standalone — open it in any browser to explore the design:

```bash
cd shell && python3 -m http.server 8080
# → http://localhost:8080
```

## Roadmap

- [x] Phase 0 — vision, docs, repository skeleton
- [x] Phase 1 — `rlshell` desktop (glass WM, dock, launcher, apps)
- [x] Phase 2 — ISO pipeline on Debian live-build
- [ ] Phase 3 — `rlwm` native compositor (Wayland, C, < 40 MB RSS)
- [ ] Phase 4 — Waterfox as default browser, Gemini assistant daemon
- [ ] Phase 5 — public launch + presentation site
- [ ] Phase 6 — v1.0 "Lumen"

Full details in [`docs/roadmap.md`](docs/roadmap.md).

## Contributing

Read [`CONTRIBUTING.md`](CONTRIBUTING.md). All communication, code, commit
messages and documentation are in **English**. Fork → branch → PR.

## License

GPL-3.0. See [`LICENSE`](LICENSE).

---

*"Basta un OS leggero per far costare il PC di meno."*
