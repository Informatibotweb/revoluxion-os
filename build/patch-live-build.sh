#!/bin/bash
# Workaround for a live-build bug hit by multi-kernel chroots.
#
# lb_binary_linux-image copies every vmlinuz/initrd it finds in chroot/boot;
# the later `mv binary/live/vmlinuz-* binary/live/vmlinuz` in
# lb_binary_syslinux fails when the glob matches more than one file (with
# multiple sources the target must be an existing directory). Security
# upgrades install a second kernel next to the base one, so this always
# bites when the security repo is enabled.
#
# Patch the copy step to keep only the newest kernel + initrd pair.
# Idempotent: exits early when the patch is already applied.
set -euo pipefail

F="/usr/lib/live/build/lb_binary_linux-image"
SYS="/usr/lib/live/build/lb_binary_syslinux"

if [ -f "$F" ] && ! grep -q 'sort -V' "$F"; then
  sed -i \
    -e 's#cp chroot/boot/"${LINUX}"-\* "${DESTDIR}"#cp "$(ls -1 chroot/boot/"${LINUX}"-* 2>/dev/null | sort -V | tail -n1)" "${DESTDIR}"#' \
    -e 's#cp chroot/boot/initrd.img-\* "${DESTDIR}"#cp "$(ls -1 chroot/boot/initrd.img-* 2>/dev/null | sort -V | tail -n1)" "${DESTDIR}"#' \
    "$F"
  echo "✓ live-build kernel copy patched (newest kernel only)"
fi

# lb_binary_syslinux interpolates the installed kernel versions into a
# 17-expression sed (the splash banner). With two kernels the value holds
# a newline and GNU sed splits it, dying with "unterminated s command".
# Keep the list to a single line.
if [ -f "$SYS" ] && ! grep -q 'sort -u | head' "$SYS"; then
  sed -i 's#done | sort -u)"#done | sort -u | head -n1)"#' "$SYS"
  echo "✓ live-build kernel version list flattened"
fi

# The splash step then runs `cpio -i < ${_TARGET}/bootlogo`, but the
# live-build theme ships no bootlogo (that was a gfxboot/Ubuntu thing)
# and the redirect kills the build under set -e. Tolerate the missing
# archive; the block re-creates it right after.
if [ -f "$SYS" ] && ! grep -q 'bootlogo 2>/dev/null' "$SYS"; then
  sed -i 's#(cd "$tmpdir" && cpio -i) < ${_TARGET}/bootlogo#(cd "$tmpdir" \&\& cpio -i) < ${_TARGET}/bootlogo 2>/dev/null || true#' "$SYS"
  echo "✓ live-build bootlogo step made tolerant"
fi
