# Contributing to Revoluxion OS

Thanks for wanting to make Revoluxion OS better. This project stays serious
because rules stay simple. Read this before opening a PR.

## Golden rules

1. **English everywhere.** Code, comments, commit messages, issues, PRs, docs.
2. **Lightweight is the feature.** Every new dependency, daemon or asset must
   justify its RAM cost in the PR description (see `docs/ram-budget.md`).
3. **Nothing pops.** Any new UI element must define: idle → hover → pressed →
   active → exit animations, using tokens from `shell/css/tokens.css`.
4. **The project stays ordered.** One concern per PR. No drive-by refactors.
5. **Be kind.** See `CODE_OF_CONDUCT.md`.

## Development setup

```bash
git clone https://github.com/revoluxion-os/revoluxion-os.git
cd revoluxion-os
cd shell && python3 -m http.server 8080   # shell preview
```

No build step for the shell: it is plain HTML/CSS/JS by design.

## Branch strategy

| Branch | Purpose |
|---|---|
| `main` | always releasable, protected, PR-only |
| `develop` | integration branch for the next release |
| `feat/<name>` | features, branched from `develop` |
| `fix/<name>` | bug fixes, branched from `develop` |
| `docs/<name>` | documentation only |
| `release/x.y.z` | release candidate freeze |

## Commit convention (Conventional Commits)

```
feat(shell): add spring minimize animation to windows
fix(wm): clamp window position on multi-monitor
docs(roadmap): mark phase 2 complete
perf(dock): cache icon geometry between frames
```

Types: `feat`, `fix`, `perf`, `refactor`, `docs`, `build`, `ci`, `style`, `test`.

## Pull request checklist

- [ ] PR targets `develop` (not `main`)
- [ ] Title follows Conventional Commits
- [ ] RAM impact stated (use the shell's Memory Monitor app)
- [ ] New UI uses design tokens only — no hardcoded hex/px for motion
- [ ] Animations degrade gracefully with `prefers-reduced-motion`
- [ ] Docs updated if behavior changed
- [ ] `CHANGELOG.md` entry added under `[Unreleased]`

## Reporting bugs

Use the issue templates. Include:

```
Revoluxion OS version:
Hardware / CPU:
RAM used at idle:
Steps to reproduce:
Expected vs actual:
Screenshot / log:
```

## Becoming a maintainer

Consistent, reviewed, high-quality PRs over time. Maintainers are nominated by
existing maintainers. There is no corporate overlord — this is a community OS.

## Release process

1. `release/x.y.z` branch cut from `develop`
2. version bumped in `docs/roadmap.md`, `CHANGELOG.md`, `build/config`
3. ISO built by CI (`.github/workflows/release.yml`)
4. smoke-tested on: modern x86_64, 2012 dual-core, Raspberry Pi 4
5. tagged `vx.y.z`, ISOs published to Releases
6. anyone may fork and ship their own remix — that's the point
