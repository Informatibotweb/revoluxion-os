# Roadmap

## Phase 0 — Foundation ✅
- [x] Repository skeleton, English-only docs
- [x] Vision, design system, RAM budget, architecture
- [x] Contributing guide, issue templates, CI skeleton

## Phase 1 — rlshell desktop ✅
- [x] Liquid glass design tokens + animation system
- [x] Window manager chrome (drag, focus, minimize, maximize, close)
- [x] Dock with magnification + running indicators
- [x] Launcher (Super / Ctrl+Space) with fuzzy search
- [x] Control center (quick settings) + notifications
- [x] Built-in apps: Files, Terminal, Editor, Settings, Memory Monitor
- [x] Waterfox window + Gemini assistant panel
- [x] Boot sequence + welcome experience

## Phase 2 — ISO pipeline ✅
- [x] `build/build-iso.sh` on Debian live-build
- [x] Minimal package lists (i386 + amd64)
- [x] Design patches for greeter + TTY
- [x] Hybrid boot: legacy BIOS **and** UEFI (El Torito EFI image +
      `isohybrid --uefi`), gated by `build/verify-iso-boot.py`

## Phase 3 — rlwm compositor (Q1)
- [ ] Wayland compositor in C (wlroots-based)
- [ ] Spring animation engine shared with shell tokens
- [ ] Low-GPU path (software damage for Intel ≤ 2012)
- [ ] `rlhost` shell bridge + D-Bus API

## Phase 4 — Integration (Q2)
- [ ] Waterfox as default browser (pinned, tuned, profile presets)
- [ ] Gemini assistant daemon (`rlgemini`), API key in Keyring
- [ ] File-manager deep integration (*everything is files*)
- [ ] `check-ram.sh` CI gate

## Phase 5 — Launch (Q3)
- [x] Presentation site (lunariaos.com-inspired) — Liquid Glass, requirements table, screenshot containers → GitHub Pages
- [ ] Public announcement, mirrors, first testers
- [ ] Localization sprint (IT, EN, DE, ES, FR, PT, JA, ZH)

## Phase 6 — v1.0 "Lumen" (Q4)
- [ ] 12-month support release
- [ ] Hardware certification list (old laptops, Pi 4/5, thin clients)
- [ ] Theme store (community shells — the fork-friendly part)

---

### Versioning

SemVer for the distro: `MAJOR.MINOR.PATCH`. ISOs are `revoluxion-os-<version>-<arch>.iso`.
Tag format: `v1.0.0`.
