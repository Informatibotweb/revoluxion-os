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
  apt-get update -qq && apt-get install -y -qq live-build debootstrap curl
}

# ── 2. project skeleton ─────────────────────────────────────────
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR" "$ISO_DIR"
cd "$BUILD_DIR"

# ── 3. configure (live-build creates config/, we layer ours on top) ──
lb config \
  --distribution stable \
  --architectures "$ARCH" \
  --binary-images iso-hybrid \
  --bootloaders isolinux \
  --debian-installer false \
  --iso-application "Revoluxion OS" \
  --iso-publisher "Revoluxion OS Project" \
  --iso-volume "RevoluxionOS_${VERSION}" \
  --apt-indices false \
  --apt-recommends false \
  --firmware-binary false \
  --firmware-chroot false \
  --memtest false \
  --security true \
  --updates true \
  --clean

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
cat > "$BUILD_DIR/config/hooks/revoluxion-branding.chroot" <<'HOOK'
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
${LB_ISO_VOLUME}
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
exit 0
HOOK
chmod +x "$BUILD_DIR/config/hooks/revoluxion-branding.chroot"

# ── 4. build ────────────────────────────────────────────────────
lb build 2>&1 | tee build.log

# ── 5. collect artifact ─────────────────────────────────────────
ISO="$(ls -t binary.iso live-image-*.iso 2>/dev/null | head -1 || true)"
if [[ -z "$ISO" ]]; then
  echo "ERROR: no ISO produced — see $BUILD_DIR/build.log" >&2
  exit 1
fi
OUT="$ISO_DIR/revoluxion-os-${VERSION}-${ARCH}.iso"
mv "$ISO" "$OUT"

# checksums for the release
( cd "$ISO_DIR" && shasum -a 256 "$(basename "$OUT")" > "$(basename "$OUT").sha256" )

echo "═══ done ═══"
echo "  ISO:    $OUT"
echo "  size:   $(du -h "$OUT" | cut -f1)   (target ≤ 1.2 GB)"
echo "  sha256: $(cut -d' ' -f1 "$OUT.sha256")"
echo
echo "Test it: qemu-system-x86_64 -m 1536 -cdrom $(basename "$OUT") -enable-kvm"
