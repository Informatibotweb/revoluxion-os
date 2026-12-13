# Testing the ISO

How to boot, verify and troubleshoot `revoluxion-os-<version>-<arch>.iso`.
The image is **hybrid**: one file boots legacy BIOS and UEFI, from optical
media, a VM, or a USB stick written in DD mode.

## 1. Verify before you boot

```bash
shasum -a 256 -c revoluxion-os-0.9.0-amd64.iso.sha256   # macOS
sha256sum -c    revoluxion-os-0.9.0-amd64.iso.sha256    # Linux

python3 build/verify-iso-boot.py distro/revoluxion-os-0.9.0-amd64.iso
```

The verifier reads the El Torito catalog, the FAT boot image and the MBR
without booting anything. Expected output:

```
✓ El Torito: BIOS entry at LBA …
✓ El Torito: UEFI entry at LBA …
✓ EFI image: FAT volume with /EFI/BOOT/BOOTX64.EFI
✓ hybrid MBR: EFI partition points at the boot image
✓ ISO boots: legacy BIOS + UEFI
```

It exits non-zero if any boot path is broken, and the release build runs it
automatically — a regression here fails CI instead of shipping an image that
strands machines in a UEFI shell.

> **macOS will not double-click-mount this image** — `hdiutil attach` reports
> *no attachable filesystem*. That is normal for any hybrid image carrying an
> EFI (`0xEF`) partition: Debian's own `13.8.0` netinst was checked side by
> side and fails with the exact same error, while its MBR, GPT and FAT layout
> match ours entry for entry. Verify with the two commands above instead of
> mounting; to inspect the boot payload, extract the EFI partition (it is a
> plain FAT volume holding `EFI/BOOT/BOOTX64.EFI`).

## 2. QEMU

```bash
# Linux (KVM)
qemu-system-x86_64 -m 2048 -smp 2 -enable-kvm \
  -cdrom distro/revoluxion-os-0.9.0-amd64.iso

# macOS (HVF)
qemu-system-x86_64 -m 2048 -smp 2 -accel hvf \
  -cdrom distro/revoluxion-os-0.9.0-amd64.iso
```

2 GB of RAM and 2 CPUs are the comfortable minimum; the budget contract
targets a full session ≤ 1.5 GB (see [`ram-budget.md`](ram-budget.md)).

## 3. UTM (macOS)

**New VM → Emulate → x86_64**, then:

| Panel | Setting | Value |
|---|---|---|
| System | RAM | 2048 MB |
| System | CPU | 2 cores |
| System | Boot | **EFI** (the image carries both paths) |
| Display | GPU | **VirtIO** or **VGA** — never a `*-gl` variant |
| Display | Renderer | **Apple Core OpenGL** (or *Disabled*) |
| Drives | CD/DVD | the ISO file |

Then **Start**. Expected sequence:

1. GRUB menu — *Revoluxion OS (live)*, 3 s timeout (press <kbd>Esc</kbd> to
   browse; the second entry is the `nomodeset` failsafe)
2. systemd + `live-config` (autologin, no password prompt)
3. LightDM → the Liquid Glass desktop: `rlshell` runs fullscreen inside a
   kiosk browser window (Waterfox, Firefox ESR as fallback)

## 4. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `SPICE GL failed to initialize ANGLE display`, then "internal error … SPICE server" | QEMU's GL backend cannot start; the second error is only the fallout of the first | Display → renderer **Apple Core OpenGL** or *Disabled*; GPU **VirtIO/VGA** |
| `UEFI Interactive Shell v2.2` and `'startup.nsh' is not recognized` | An ISO without an EFI boot entry (any image older than the hybrid rebuild) | Re-download the current release, keep **EFI** enabled |
| `hdiutil: attach failed … no attachable filesystem` when double-clicking the ISO on macOS | macOS refuses to attach the `0xEF` EFI partition of a hybrid image — Debian and Ubuntu ISOs fail identically | Expected, not a defect: verify with `shasum -a 256 -c` and `verify-iso-boot.py`, then boot in UTM/QEMU |
| Black screen right after the GRUB menu | renderer / modesetting | apply the SPICE fix above, or pick the *failsafe* entry (`nomodeset`) |
| Text login prompt instead of the desktop | LightDM not reached | `systemctl status lightdm`, check `/etc/lightdm/lightdm.conf.d/10-revoluxion.conf` and `default.target → graphical.target` |
| Desktop is a bare window manager | `rlshell` found no browser | `rlshell` needs `waterfox` or `firefox-esr`; without one it execs `openbox-session` |
| VM boots but everything is sluggish | guest RAM too small | raise the VM to 2048 MB |

## 5. Check the RAM budget inside the session

```bash
free -h      # "used" for the whole session should stay under 1.5 GB
```

Idle is expected to sit near 480 MB — the number the site and README quote.
If a change pushes it over the ceiling, [`check-ram.sh`](../build/check-ram.sh)
is the contract gate.
