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
if [ ! -f "$F" ]; then
  exit 0
fi
if grep -q 'sort -V' "$F"; then
  exit 0   # already patched
fi

sed -i \
  -e 's#cp chroot/boot/"${LINUX}"-\* "${DESTDIR}"#cp "$(ls -1 chroot/boot/"${LINUX}"-* 2>/dev/null | sort -V | tail -n1)" "${DESTDIR}"#' \
  -e 's#cp chroot/boot/initrd.img-\* "${DESTDIR}"#cp "$(ls -1 chroot/boot/initrd.img-* 2>/dev/null | sort -V | tail -n1)" "${DESTDIR}"#' \
  "$F"

echo "✓ live-build kernel copy patched (newest kernel only)"
