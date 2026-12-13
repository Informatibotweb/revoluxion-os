# Changelog

All notable changes to Revoluxion OS. Format: [Keep a Changelog](https://keepachangelog.com/), versioning: SemVer.

## [Unreleased]

### Added
- **UEFI boot** — the first public ISO only carried the legacy `isolinux`
  entry and stranded UEFI machines (UTM, modern PCs) in the EDK II
  interactive shell. The image is now hybrid:
  - `build/efi/make-efi-image.sh` builds `binary/efi.img` (FAT16 holding a
    self-contained `EFI/BOOT/BOOTX64.EFI` built with `grub-mkstandalone`,
    with the same two menu entries as `isolinux`) as a live-build binary hook
  - `GENISOIMAGE_OPTIONS_EXTRA="-eltorito-alt-boot -e efi.img -no-emul-boot"`
    exposes it as the El Torito platform 0xEF entry (CD/ISO boot),
    `ISOHYBRID_OPTIONS="--uefi"` adds the MBR partition UEFI firmware needs
    when the image is written to USB in DD mode
  - `build/verify-iso-boot.py` runs after every build and fails it when the
    BIOS entry, the UEFI entry, the FAT/`BOOTX64.EFI` payload or the MBR is
    missing — the exact defect that shipped before
- Repository foundation: README, CONTRIBUTING, vision, design system,
  architecture, RAM budget, roadmap docs
- `rlshell` desktop shell: liquid glass design tokens, spring animation
  system, window manager chrome, dock, launcher, control center,
  notifications, boot sequence
- Built-in applications: Files, Terminal, Text Editor, Settings,
  Memory Monitor, Waterfox browser window, Gemini assistant panel
- ISO pipeline: `build/build-iso.sh` (Debian live-build), minimal package
  lists for amd64/i386, base design patches
- GitHub issue templates and release workflow skeleton
