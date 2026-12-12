# Revoluxion OS — Vision

## The problem

Hardware vendors keep raising the bar: every new "AI PC" ships with 16–32 GB of
RAM and a €600 GPU **just to run the operating system comfortably**. The OS
itself became the expensive part. Users buy machines they don't need, for an
interface that wastes what they have.

## The thesis

> **Basta un OS leggero per far costare il PC di meno.**
> *A light OS makes the PC cost less.*

Software weight is a choice, not a law. An OS written as **code, not packages of
pre-rendered GB**, can:

- boot on a 2005 single-core machine and still feel *fast*
- leave the RAM budget to the **applications the user actually opened**
- ship a AAA-looking animated interface at **60 fps on integrated graphics**
- cost manufacturers less → **cheaper PCs for everyone**

## The product

A serious Linux distribution — not a toy, not a demo:

1. **Base:** Debian stable (repos of the world, security, i386→arm64 reach).
2. **Shell:** `rlshell`, a custom desktop written in HTML/CSS/JS, composited
   by the GPU. It replaces megabytes of GTK/Qt chrome with a few hundred KB of
   tokens + code.
3. **Window manager:** `rlwm`, a native Wayland compositor (C) tuned for
   low-end GPUs, with the animation model of the shell built in.
4. **Browser:** Waterfox, integrated and pre-tuned (no Chromium bloat).
5. **Assistant:** Gemini, integrated at the system level, configurable, with a
   clear privacy model (your key, your requests).
6. **Philosophy:** *Everything is files.* Like macOS, every object —
   settings, windows, notes, devices — is reachable through the filesystem.

## The feeling

- **macOS** calmness and order.
- **Deepin** regarded visual polish — "best-looking Linux".
- **Android/Pixel** motion design: springs, overshoot, predictive responses.
- **Nothing** that feels like a web page pretending to be an OS.

## The non-goals

- No Electron apps in the core system.
- No telemetry, no ads, no account required.
- No chasing feature parity with Windows — chasing *delight per RAM byte*.

## Success criteria (v1.0)

| Metric | Target |
|---|---|
| Idle RAM after login | ≤ 480 MB |
| Session budget (shell + 5 apps) | ≤ 1.5 GB |
| Cold boot to desktop (SSD) | ≤ 12 s |
| Shell frame rate on Intel HD 4000 | 60 fps |
| Supported architectures | amd64, i386, armhf, arm64 |
| ISO size | ≤ 1.2 GB |
