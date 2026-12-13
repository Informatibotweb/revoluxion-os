#!/usr/bin/env python3
"""Static bootability check for a Revoluxion OS ISO.

Answers, without booting anything, the question "can a machine actually
start this image?":

  1. El Torito boot catalog with a BIOS entry (platform 0x00) and a UEFI
     entry (platform 0xEF) — what a CD/ISO booting firmware reads;
  2. the EFI boot image really is a FAT volume containing BOOTX64.EFI;
  3. the hybrid MBR carries a partition pointing at that FAT image —
     what a UEFI-only machine needs when the ISO is written to USB with
     dd / balenaEtcher / UTM.

Exit codes: 0 = bootable both ways, 1 = something essential is missing,
2 = usage error. Warnings (non-fatal) are printed with a "!" prefix.
"""
import struct
import sys

ISO_SECTOR = 2048


def fail(msg: str) -> int:
    print(f"✗ {msg}")
    return 1


def main(path: str) -> int:
    try:
        with open(path, "rb") as fh:
            data = fh.read()
    except OSError as exc:
        print(f"! cannot read {path}: {exc}")
        return 2

    # ── 1. find the El Torito boot record among the volume descriptors ──
    # ISO 9660 starts them at LBA 16: primary volume descriptor first,
    # then the boot record, then the terminator (0xFF).
    record_lba = None
    for lba in range(16, 32):
        descriptor = data[lba * ISO_SECTOR : (lba + 1) * ISO_SECTOR]
        if descriptor[7:30] == b"EL TORITO SPECIFICATION":
            record_lba = lba
            break
        if descriptor[0] == 0xFF:
            break
    if record_lba is None:
        return fail("no El Torito boot record — the image is not bootable at all")

    record = data[record_lba * ISO_SECTOR : (record_lba + 1) * ISO_SECTOR]
    catalog_lba = struct.unpack_from("<I", record, 0x47)[0]
    catalog = data[catalog_lba * ISO_SECTOR : catalog_lba * ISO_SECTOR + 512]
    if catalog[0] != 0x01:
        return fail("invalid El Torito boot catalog (missing validation entry)")

    # Walk the catalog: section headers (0x90/0x91) carry the platform id
    # that applies to the bootable entries (0x88) that follow them.
    platform = catalog[1]
    entries = []
    for index in range(1, 16):  # index 1 = initial/default entry
        offset = index * 32
        kind = catalog[offset]
        if kind in (0x90, 0x91):
            platform = catalog[offset + 1]
        elif kind == 0x88:
            lba = struct.unpack_from("<I", catalog, offset + 8)[0]
            entries.append((platform, lba))

    bios = [lba for plat, lba in entries if plat == 0x00]
    uefi = [lba for plat, lba in entries if plat == 0xEF]
    if not bios:
        return fail("no BIOS El Torito entry — legacy machines cannot boot")
    print(f"✓ El Torito: BIOS entry at LBA {bios[0]}")
    if not uefi:
        return fail("no UEFI El Torito entry (platform 0xEF) — add efi.img "
                    "via GENISOIMAGE_OPTIONS_EXTRA")
    print(f"✓ El Torito: UEFI entry at LBA {uefi[0]}")

    # ── 2. the EFI image must be a FAT volume holding BOOTX64.EFI ──
    fat = data[uefi[0] * ISO_SECTOR : uefi[0] * ISO_SECTOR + 32 * 1024 * 1024]
    signatures = (fat[0x36:0x3E], fat[0x52:0x5A])
    if not any(sig.startswith(b"FAT") for sig in signatures):
        return fail("the UEFI boot image is not a FAT filesystem")
    # The file can appear as a padded 8.3 directory entry ("BOOTX64 EFI"),
    # an unpadded one, or a UTF-16 long file name entry.
    names = (
        b"BOOTX64 EFI",
        b"BOOTX64EFI",
        "BOOTX64.EFI".encode("utf-16-le"),
    )
    if not any(name in fat for name in names):
        return fail("EFI image has no /EFI/BOOT/BOOTX64.EFI")
    print("✓ EFI image: FAT volume with /EFI/BOOT/BOOTX64.EFI")

    # ── 3. hybrid MBR: partition pointing at the EFI image ──
    mbr = data[:512]
    if mbr[510:512] != b"\x55\xaa":
        return fail("no MBR boot signature — isohybrid did not run")
    efi_partition = None
    for slot in range(4):
        entry = mbr[0x1BE + slot * 16 : 0x1BE + (slot + 1) * 16]
        ptype = entry[4]
        if ptype in (0x00, 0xEE):  # empty / GPT protective
            continue
        if ptype == 0xEF:
            efi_partition = struct.unpack_from("<I", entry, 8)[0]
    if efi_partition is None:
        print("! no 0xEF partition in the MBR — USB written with dd may not "
              "boot on UEFI-only machines (isohybrid --uefi?)")
    else:
        # El Torito LBAs count 2048-byte sectors, MBR partitions count
        # 512-byte ones: 43 × 2048 and 172 × 512 are the same offset.
        if efi_partition != uefi[0] * (ISO_SECTOR // 512):
            print(f"! MBR EFI partition starts at 512-byte LBA {efi_partition}, "
                  f"EFI image at {uefi[0] * (ISO_SECTOR // 512)} — "
                  f"USB UEFI boot may fail")
        else:
            print("✓ hybrid MBR: EFI partition points at the boot image")

    print("✓ ISO boots: legacy BIOS + UEFI")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(f"usage: {sys.argv[0]} image.iso")
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
