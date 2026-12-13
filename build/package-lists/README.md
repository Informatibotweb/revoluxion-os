# Package lists

`minimal.list.chroot` — the **entire** Revoluxion OS package set. One package
per line, no comments inside the list (live-build compatibility), documented here.

## What is in

| Group | Packages | Why |
|---|---|---|
| Live essentials | `live-boot`, `live-config`, `systemd`, `dbus*` | boot a live session at all |
| Kernel | `linux-image-amd64` | single flavour, no debug symbols |
| Graphics | `xserver-xorg-*`, `x11-xserver-utils`, `xauth` | Xorg only — no Wayland stacks, no 3D bloat |
| Session | `lightdm`, `openbox`, `xterm` | display manager + fallback WM |
| Shell host | `firefox-esr` | guaranteed rlshell host; **Waterfox** is installed by the `revoluxion-waterfox` chroot hook (official CDN, ~90 MB) |
| Splash | `librsvg2-bin` | live-build calls `rsvg` (Debian ships `rsvg-convert`; an early hook symlinks it) |
| ISO hybrid | `syslinux-utils` | live-build runs `isohybrid` **inside the chroot** (its `Check_package` wrongly maps the binary to `syslinux`, which doesn't ship it on Debian) |
| Audio/net | `pipewire*`, `wireplumber`, `network-manager`, `bluez` | thin, modern, no PulseAudio legacy |
| Utils | `sudo`, `curl`, `bzip2`, `isolinux`, `zram-tools`, fonts, `locales` | essentials only (`bzip2` = Waterfox tarball; `isolinux` = `/usr/lib/ISOLINUX/isolinux.bin` target for the live-build theme symlinks) |

## What is deliberately NOT in

GNOME, KDE, Electron, LibreOffice, games, snapd, aptitude, documentation
packages, `firmware-*` blobs (`--firmware-* false`).

**Every package here must justify its RAM** — see `docs/ram-budget.md`.
Adding a package = open a PR with the RAM impact stated.
