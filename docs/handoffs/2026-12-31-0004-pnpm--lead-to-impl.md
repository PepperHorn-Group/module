# Handoff: 0004 — Move Module to pnpm

- **Date:** 2026-12-31
- **Type:** quick
- **Ledger:** 0004
- **Branch:** `orch/0004-pnpm` · **Worktree:** created by T3
- **Base commit:** `08141a484fc199f6d936506af3669aaec83adc79` · **PR base:** `main`
- **Port:** 5240
- **Bulletin:** `docs/handoffs/0004-notes.md` on `main`
- **Status:** closed
- **PR:** [#22](https://github.com/PepperHorn-Group/module/pull/22)

## Goal

Open one draft PR to move the development, CI, release build and Docker build workflows to pnpm 10.33.0 while preserving the app and both npm packages.

## Scope

- **Files you own:** Root package metadata and lockfiles, `pnpm-workspace.yaml`, both GitHub workflows, `Dockerfile`, build and test scripts or configuration only where needed for strict pnpm resolution, root developer instructions, and the two task handoffs.
- **Out:** Application features, dependency upgrades, package releases, and live infrastructure. Keep GitHub-hosted runners, release tag triggers, package metadata, and npm trusted publishing. Preserve npm install instructions for package consumers. Keep private projects and hosts out of public repository material.

## Acceptance criteria

- [ ] Import the npm lock with `pnpm import` before removing it. Pin `packageManager` to `pnpm@10.33.0`. Compare all resolved versions and peer bindings with the npm baseline. Report each changed binding and its declared range in the PR. Declare any missing direct imports at the baseline version. Keep strict pnpm resolution and allow only necessary dependency build scripts.
- [ ] Use frozen installs. Preserve CI checks, build and verification steps, npm trusted publishing, release versions and tag checks. Do not run any publish command, including dry runs, or push tags.
- [ ] Remove obsolete argument separators where pnpm passes flags directly. A test filter that matches no tests must produce a nonzero exit. Audit build configs for paths tied to npm's installation layout.
- [ ] Install pinned pnpm with npm in Docker. Build both revisions and compare the files nginx serves, including the service worker, manifest and deep-route fallback. Report any byte difference and its cause.
- [ ] Compare the two `npm pack` tarballs from each revision. Use temporary folders, compare extracted paths and byte hashes, and preserve packaged consumer docs. Keep root developer instructions current.

## Verify with

Run `pnpm install --frozen-lockfile`, `pnpm run typecheck`, `pnpm test`, `pnpm run build`, `pnpm run build:lib && pnpm run verify:lib` and `pnpm run build:keyboard && pnpm run verify:keyboard`. Check an empty test filter explicitly. Record the tools and versions used for the lockfile, Docker and package comparisons and record any proof still missing.

Use public dependencies and local fixtures. Never run `npm config list` or `pnpm config list`. Use a clean, unauthenticated npm configuration for registry commands. Docker proofs are local builds. The lead checks deployment metadata and local consumers separately.

## Known gotchas / decisions already made

The GBrain page `gotchas/pnpm-nixpacks-astro-coolify` records strict-resolution failures that can survive a successful build and the need to move npm overrides into pnpm configuration when present. Module uses a Dockerfile, so validate both builds using that entry point.

## Receiver ack

I will migrate the development, CI, release build and Docker workflows to pnpm 10.33.0, audit the imported dependency graph, and compare both package archives and the served app against the pinned npm baseline. I will push this branch and open one draft PR for review.
