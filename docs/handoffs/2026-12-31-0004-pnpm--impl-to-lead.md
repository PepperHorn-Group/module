# Handoff: 0004 — Move Module to pnpm (implementer → lead)

- **Date:** 2026-12-31
- **Type:** return
- **Item:** 0004
- **Branch:** `orch/0004-pnpm`
- **Worktree:** prepared by T3
- **Draft PR:** 0004: Move Module to pnpm, targeting `main`
- **Base tested:** `8cc26b57676d8330b2c924b095611429a7a0fb66`
- **Implementation tested:** `7080e6c4a64e7c277e3ccf1972b5bf7a35d292c3`
- **Scope and acceptance:** [Dispatch handoff](2026-12-31-0004-pnpm--lead-to-impl.md)
- **Outcome:** done
- **Status:** closed
- **Merged commit:** `636f3544c4d3b4708954e19692b2505b19e8ebe6`
- **Self-check:** 0 findings on the verified implementation. Ran the orch-review correctness and breakage checklist and the orch-deslop cleanup and verification pass.

## Proof of done

- Imported `package-lock.json` with pnpm 10.33.0 before deleting it. Compared every package name, resolved version, integrity and instance peer vector using Python 3.14.6 and PyYAML. All 601 distinct package identities, integrity values and peer vectors matched after accounting for the optional metadata entry described below. npm had 602 paths because it installed Vite 7.3.6 twice with the same peer vector. pnpm represents them with one snapshot. The comparison includes off-platform optional packages. Repeated it after removing the hoist setting. The lockfile and package manifest matched the first draft byte for byte.
- The first strict app build failed to resolve `workbox-window` from the PWA plugin's virtual module. Declaring `workbox-window@7.4.1` at the root, matching the npm baseline, restored the app build and service worker. The plugin's `^7.4.1` peer still binds to 7.4.1. The packed keyboard host fixture builds all 60 sampler files and rewrites their URLs with both managers. It now links its direct dependencies and lets React DOM resolve its own scheduler.
- Ran a fresh frozen install from a clean Git archive, then verified the full command set on Node 22.24.0 with pnpm 10.33.0. Typecheck, all 285 tests in 39 files, the app build and both package builds and verifiers passed. The focused command `pnpm test testSmoke` passed. `pnpm test __module_0004_no_matching_test__` exited 1. Adding `--passWithNoTests` to that command reproduced the broken behavior, exit 0. No active command required npm's extra argument separator. One host run while Docker builds were active hit the five-second timeout in the existing drawer test. The isolated Node 22 suite passed on both drafts.
- Built both clean Git archives through their Dockerfiles on Docker 29.10.2 and Buildx 0.39.1, linux/amd64. Rebuilt each build stage with `--no-cache`. The baseline ran `npm ci` and installed 494 packages. The candidate ran `pnpm install --frozen-lockfile` from an empty `node_modules`. Both resolved the same `node:22-alpine` digest (`83d923b3c744…`) and `nginx:alpine` digest (`25a0ee122bb0…`, nginx 1.31.11). All 114 served files matched by path and SHA-256. HTTP checks returned 200 and the expected bytes for those files, `/`, and `/some/deep/route`. Both URLs served `index.html`. The service worker and manifest had `no-cache`, and the manifest used `application/manifest+json`. The baseline also matched the independently saved hashes.
- Built both libraries in each Docker build stage with Node 22.24.0 and packed with npm 10.9.9 using `npm pack --ignore-scripts` in temporary output directories. Compared extracted relative paths and SHA-256 hashes for all 108 keyboard files and all 50 sound-module files. Both README payloads and both package manifests matched. The independently saved baseline archives matched too.
- Parsed both workflow pairs and compared their structure after reversing installer, cache and package-manager command substitutions. The resulting workflows were equal, including runners, conditions, tag patterns, version checks, build verification steps, OIDC permission and npm publish steps. GitHub-hosted checks run on the draft. Release execution is outside this proof.

## Resolution details

`debug@4.4.3` lists `supports-color` only in its optional peer metadata. pnpm records the implicit `*` range explicitly. Neither manager binds that optional peer. All other declared peer ranges and bindings compare equal.

npm's lock lists six registry dependency edges for `@tailwindcss/oxide-wasm32-wasi@4.2.2`. pnpm uses the dependencies bundled in the same tarball. A forced wasm32 install with npm 11.20.0 and pnpm 10.33.0 on Node 26.12.0 verified the same embedded versions in both trees.

| Dependency | Declared range | npm lock registry edge | Embedded version in both installs |
| --- | --- | --- | --- |
| `@emnapi/core` | `^1.8.1` | 1.9.2 | 1.8.1 |
| `@emnapi/runtime` | `^1.8.1` | 1.9.2 | 1.8.1 |
| `@emnapi/wasi-threads` | `^1.1.0` | 1.2.1 | 1.1.0 |
| `@napi-rs/wasm-runtime` | `^1.1.1` | 1.1.3 | 1.1.1 |
| `@tybys/wasm-util` | `^0.10.1` | 0.10.1 | 0.10.1 |
| `tslib` | `^2.8.1` | 2.8.1 | 2.8.1 |

## Decisions made

- Use pnpm's default isolated linker. The workspace file records prebuilt dependencies whose lifecycle scripts can be skipped. Parcel Watcher, esbuild, fsevents and sharp ship prebuilt binaries. The full build and a sharp PNG encode exercised the Linux install.
- Docker and the GitHub setup action read the pnpm pin from `package.json`. The release workflows retain the Node 24 and npm upgrade steps for trusted publishing. See [pnpm action setup](https://github.com/pnpm/action-setup) and [GitHub Node setup](https://github.com/actions/setup-node).
- Kept both consumer READMEs byte-for-byte and updated the root developer README. Assumptions: none.

## Follow-ups

The lead owns the merge-policy commands, deployment watch paths and local-path consumer inventory. This handoff covers the local migration checks and package comparison. Hosted CI results are a review gate.

## For GBrain (lead to promote)

A PWA plugin may resolve its own peers under pnpm while its virtual module still needs a root declaration. An npm lock can also record registry edges for dependencies that the installed package already bundles. Check the installed paths and versions before classing those edges as upgrades.
