#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
#  Revoluxion OS — ISO builder
#  Base: Debian stable (live-build) · Desktop: rlshell
#  Usage: ./build/build-iso.sh [--arch amd64|i386|arm64] [--version x.y.z]
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

ARCH="amd64"
VERSION="$(cat "$(dirname "$0")/../docs/VERSION" 2>/dev/null || echo "0.9.0")"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUILD_DIR="$ROOT/build/.work"
ISO_DIR="$ROOT/distro"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --arch)    ARCH="$2"; shift 2 ;;
    --version) VERSION="$2"; shift 2 ;;
    *) echo "unknown option: $1" >&2; exit 1 ;;
  esac
done

echo "═══ Revoluxion OS build — v$VERSION ($ARCH) ═══"

# ── 1. host requirements ────────────────────────────────────────
if [[ $EUID -ne 0 ]]; then
  echo "→ requesting sudo (live-build needs root)…"
  exec sudo "$0" "$@"
fi

command -v lb >/dev/null || {
  echo "→ installing live-build…"
  apt-get update -qq && apt-get install -y -qq live-build debootstrap curl syslinux-utils
}
command -v isohybrid >/dev/null || apt-get install -y -qq syslinux-utils

# UEFI boot image (build/efi/make-efi-image.sh runs as a binary hook):
# grub-mkstandalone links a self-contained BOOTX64.EFI, mkfs.vfat/mtools
# pack it into binary/efi.img — the El Torito EFI entry of the ISO.
if [[ "$ARCH" == "amd64" ]]; then
  EFI_DEPS=()
  command -v grub-mkstandalone >/dev/null || EFI_DEPS+=(grub-common)
  [[ -d /usr/lib/grub/x86_64-efi ]]        || EFI_DEPS+=(grub-efi-amd64-bin)
  command -v mkfs.vfat           >/dev/null || EFI_DEPS+=(dosfstools)
  command -v mcopy               >/dev/null || EFI_DEPS+=(mtools)
  if ((${#EFI_DEPS[@]})); then
    echo "→ installing UEFI build deps: ${EFI_DEPS[*]}"
    apt-get update -qq && apt-get install -y -qq "${EFI_DEPS[@]}"
  fi
fi

# workaround: live-build's binary stage mishandles multi-kernel chroots
# (security upgrades add a second kernel; its mv of vmlinuz then fails).
# Keeps only the newest kernel — see build/patch-live-build.sh.
bash "$ROOT/build/patch-live-build.sh"

# ── 2. project skeleton ─────────────────────────────────────────
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR" "$ISO_DIR"
cd "$BUILD_DIR"

# ── 3. configure (live-build creates config/, we layer ours on top) ──
lb config \
  --distribution stable \
  --architectures "$ARCH" \
  --binary-images iso-hybrid \
  --debian-installer false \
  --iso-application "Revoluxion OS" \
  --iso-publisher "Revoluxion OS Project" \
  --iso-volume "RevoluxionOS_${VERSION}" \
  --apt-indices false \
  --apt-recommends false \
  --firmware-binary false \
  --firmware-chroot false \
  --memtest false \
  --security false \
  --ignore-system-defaults \
  --initramfs live-boot \
  --initsystem systemd \
  --mode debian \
  --syslinux-theme live-build \
  --linux-packages linux-image \
  --mirror-bootstrap http://deb.debian.org/debian/ \
  --mirror-chroot http://deb.debian.org/debian/ \
  --mirror-binary http://deb.debian.org/debian/ \
  --mirror-chroot-security http://security.debian.org/debian-security/ \
  --mirror-binary-security http://security.debian.org/debian-security/ \
  --parent-mirror-bootstrap http://deb.debian.org/debian/ \
  --parent-mirror-chroot http://deb.debian.org/debian/ \
  --parent-mirror-binary http://deb.debian.org/debian/ \
  --parent-mirror-chroot-security http://security.debian.org/debian-security/ \
  --parent-mirror-binary-security http://security.debian.org/debian-security/

# UEFI support (see build/efi/make-efi-image.sh):
#  · -eltorito-alt-boot -e efi.img  → second El Torito entry, platform 0xEF,
#    which is what UEFI firmware reads from a CD/ISO
#  · isohybrid --uefi              → MBR partition pointing at the same FAT
#    image, so a USB written in DD mode boots on UEFI-only machines
# These override the empty defaults written by lb config above.
cat >> "$BUILD_DIR/config/common" <<'ECFG'

# Revoluxion: UEFI boot (added by build/build-iso.sh)
GENISOIMAGE_OPTIONS_EXTRA="-eltorito-alt-boot -e efi.img -no-emul-boot"
ISOHYBRID_OPTIONS="--uefi"
ECFG

# package sets
cp "$ROOT/build/package-lists/"*.list.chroot "$BUILD_DIR/config/package-lists/" 2>/dev/null || true

# design patches for greeter/TTY + any rootfs overlay
if [[ -d "$ROOT/build/patches" ]]; then
  mkdir -p "$BUILD_DIR/config/includes.chroot"
  cp -r "$ROOT/build/patches/." "$BUILD_DIR/config/includes.chroot/"
fi

# shell payload → /usr/share/revoluxion/shell
mkdir -p "$BUILD_DIR/config/includes.chroot/usr/share/revoluxion"
cp -r "$ROOT/shell" "$BUILD_DIR/config/includes.chroot/usr/share/revoluxion/shell"

# build hook: brand the image + install rlshell desktop entry
mkdir -p "$BUILD_DIR/config/hooks"

# security suite: Ubuntu's live-build writes the obsolete "${dist}/updates"
# layout (removed from Debian); --security false drops it, this early hook
# (runs between apt sources setup and package install) adds the modern one.
cat > "$BUILD_DIR/config/hooks/revoluxion-security.chroot_early" <<'EHOOK'
#!/bin/sh
set -e
echo "deb http://security.debian.org/debian-security stable-security main" > /etc/apt/sources.list.d/revoluxion-security.list
exit 0
EHOOK
chmod +x "$BUILD_DIR/config/hooks/revoluxion-security.chroot_early"

# syslinux theme compat: live-build's built-in theme (from 2012) symlinks
# /usr/lib/syslinux/{isolinux.bin,vesamenu.c32}; Debian moved them to
# /usr/lib/ISOLINUX/ and /usr/lib/syslinux/modules/bios/. Provide the old
# paths as symlinks so the theme copy (cp -aL) can dereference them.
cat > "$BUILD_DIR/config/hooks/revoluxion-syslinux-compat.chroot_early" <<'EHOOK'
#!/bin/sh
set -e
mkdir -p /usr/lib/syslinux
ln -sfn /usr/lib/ISOLINUX/isolinux.bin /usr/lib/syslinux/isolinux.bin
ln -sfn /usr/lib/syslinux/modules/bios/vesamenu.c32 /usr/lib/syslinux/vesamenu.c32
# live-build calls the legacy `rsvg [opts] in.svg out.png` syntax;
# Debian's rsvg-convert wants `-o out.png in.svg`. Shim it.
cat > /usr/local/bin/rsvg <<'RSVG'
#!/bin/sh
set -e
N=$#
if [ "$N" -lt 2 ]; then
  exec /usr/bin/rsvg-convert "$@"
fi
eval "OUT=\${$N}"; N=$((N-1))
eval "IN=\${$N}"; N=$((N-1))
OPTS=""
i=1
while [ "$i" -le "$N" ]; do
  eval "A=\${$i}"
  OPTS="${OPTS}${A}
"
  i=$((i+1))
done
set --
oldifs=$IFS
IFS='
'
for A in $OPTS; do
  set -- "$@" "$A"
done
IFS=$oldifs
exec /usr/bin/rsvg-convert "$@" -o "$OUT" "$IN"
RSVG
chmod +x /usr/local/bin/rsvg
exit 0
EHOOK
chmod +x "$BUILD_DIR/config/hooks/revoluxion-syslinux-compat.chroot_early"

cat > "$BUILD_DIR/config/hooks/revoluxion-branding.chroot" <<HOOK
#!/bin/sh
set -e
mkdir -p /etc/revoluxion
cat > /etc/revoluxion/shell.conf <<EOF
shell=rlshell
wm=rlwm
theme=liquid-glass
budget_ram_mb=1536
EOF
cat > /etc/revoluxion/version <<EOF
${VERSION}
EOF
# default session → rlshell
if [ -d /usr/share/xsessions ]; then
  cat > /usr/share/xsessions/revoluxion.desktop <<EOF
[Desktop Entry]
Name=Revoluxion OS
Comment=Liquid Glass desktop
Exec=rlshell
Type=Application
EOF
fi
# welcome TTY banner
cat > /etc/motd <<'EOF'

  Revoluxion OS — a light OS makes the PC cost less.
  "Basta un OS leggero per far costare il PC di meno."

EOF

# Boot straight into the desktop. The image ships no xinit/startx, so
# lightdm is the only way to reach the GUI: pin the default target, pull
# the DM into it (its postinst may not enable it in a chroot) and make
# rlshell — not the openbox fallback — the session autologin starts.
mkdir -p /etc/systemd/system /etc/systemd/system/graphical.target.wants
ln -sfn /lib/systemd/system/graphical.target /etc/systemd/system/default.target
ln -sfn /lib/systemd/system/lightdm.service /etc/systemd/system/display-manager.service
ln -sfn /lib/systemd/system/lightdm.service /etc/systemd/system/graphical.target.wants/lightdm.service
mkdir -p /etc/lightdm/lightdm.conf.d
cat > /etc/lightdm/lightdm.conf.d/10-revoluxion.conf <<'LDM'
[Seat:*]
user-session=revoluxion
LDM
exit 0
HOOK
chmod +x "$BUILD_DIR/config/hooks/revoluxion-branding.chroot"

# Waterfox — the default browser. Installed from the official CDN inside
# the chroot; tolerated failure (firefox-esr from the package list is the
# guaranteed shell host, so the ISO boots either way).
mkdir -p "$BUILD_DIR/config/hooks"
cat > "$BUILD_DIR/config/hooks/revoluxion-waterfox.chroot" <<'HOOK'
#!/bin/sh
set -e
WF_VERSION="6.7.9"
WF_URL="https://cdn.waterfox.com/waterfox/releases/${WF_VERSION}/Linux_x86_64/waterfox-${WF_VERSION}.tar.bz2"
echo "→ installing Waterfox ${WF_VERSION}…"
if curl -fsSL --retry 3 -o /tmp/waterfox.tar.bz2 "$WF_URL" && \
   mkdir -p /opt/waterfox && \
   tar -xjf /tmp/waterfox.tar.bz2 -C /opt/waterfox --strip-components=1; then
  rm -f /tmp/waterfox.tar.bz2
  ln -sf /opt/waterfox/waterfox /usr/local/bin/waterfox
  cat > /usr/share/applications/waterfox.desktop <<EOF
[Desktop Entry]
Name=Waterfox
Comment=Revoluxion OS default browser
Exec=/opt/waterfox/waterfox %u
Type=Application
Categories=Network;WebBrowser;
EOF
  echo "✓ Waterfox installed"
else
  rm -f /tmp/waterfox.tar.bz2
  rm -rf /opt/waterfox
  echo "! Waterfox install failed — firefox-esr remains the shell host"
fi
exit 0
HOOK
chmod +x "$BUILD_DIR/config/hooks/revoluxion-waterfox.chroot"

# kernel cleanup: the security repo upgrades linux-image alongside the base
# kernel, leaving two vmlinuz/initrd pairs in /boot. live-build's binary
# stage does `mv binary/live/vmlinuz-* binary/live/vmlinuz`, which fails
# with more than one match. Purge every kernel but the newest.
cat > "$BUILD_DIR/config/hooks/revoluxion-kernel-cleanup.chroot" <<'HOOK'
#!/bin/sh
set -e
NEWEST="$(ls -1 /boot/vmlinuz-* 2>/dev/null | sort -V | tail -n1 || true)"
if [ -n "$NEWEST" ]; then
  KEEP="${NEWEST#/boot/vmlinuz-}"
  for PKG in $(dpkg-query -W -f='${Package}\n' 'linux-image-[0-9]*' 2>/dev/null || true); do
    if [ "${PKG#linux-image-}" != "$KEEP" ]; then
      echo "→ removing superseded kernel $PKG"
      dpkg --purge "$PKG" >/dev/null 2>&1 || true
    fi
  done
fi
echo "→ kernels in /boot: $(ls -1 /boot/vmlinuz-* 2>/dev/null | wc -l)"
exit 0
HOOK
chmod +x "$BUILD_DIR/config/hooks/revoluxion-kernel-cleanup.chroot"

# UEFI boot: builds binary/efi.img (El Torito EFI image) + binary/EFI/.
# Runs between lb binary_hooks and lb binary_iso, i.e. right before
# genisoimage needs efi.img and isohybrid needs the EFI catalog entry.
cp "$ROOT/build/efi/make-efi-image.sh" "$BUILD_DIR/config/hooks/revoluxion-efi.binary"
chmod +x "$BUILD_DIR/config/hooks/revoluxion-efi.binary"

# ensure the session script is executable in the image
chmod +x "$BUILD_DIR/config/includes.chroot/usr/local/bin/rlshell" 2>/dev/null || true

# ── 4. build ────────────────────────────────────────────────────
lb build 2>&1 | tee build.log

# ── 5. collect artifact ─────────────────────────────────────────
ISO="$(ls -t ./*.iso 2>/dev/null | head -1 || true)"
if [[ -z "$ISO" ]]; then
  echo "ERROR: no ISO produced — see $BUILD_DIR/build.log" >&2
  exit 1
fi
OUT="$ISO_DIR/revoluxion-os-${VERSION}-${ARCH}.iso"
mv "$ISO" "$OUT"

# checksums for the release (sha256sum on Linux, shasum on macOS)
if command -v sha256sum >/dev/null; then
  ( cd "$ISO_DIR" && sha256sum "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
else
  ( cd "$ISO_DIR" && shasum -a 256 "$(basename "$OUT")" > "$(basename "$OUT").sha256" )
fi

# ── 6. bootability check (BIOS + UEFI, no booting required) ─────
# Fails the build if the image would strand a machine in a UEFI shell —
# the exact failure mode of the first public ISO.
if command -v python3 >/dev/null 2>&1; then
  python3 "$ROOT/build/verify-iso-boot.py" "$OUT"
else
  echo "! python3 unavailable — skipped the bootability check"
fi

echo "═══ done ═══"
echo "  ISO:    $OUT"
echo "  size:   $(du -h "$OUT" | cut -f1)   (target ≤ 1.2 GB)"
echo "  sha256: $(cut -d' ' -f1 "$OUT.sha256")"
echo
echo "Test it: qemu-system-x86_64 -m 1536 -cdrom $(basename "$OUT") -enable-kvm"
