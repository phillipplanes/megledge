# Meg Ledge — Invariants and Change Rules

Hard-won facts about this codebase. Read before changing creature motion,
model orientation, or build/push process. `tools/verify.mjs` enforces these in
CI; if you need to change one of them deliberately, update this file and the
verify script in the same commit and say why in the PR.

## Model orientation (verified against GLB geometry, do not flip casually)
- All five GLB models (shark, cuda, bait, yellowtail, stingray) have their
  nose/forward at +z natively, which matches three.js `Object3D.lookAt`.
- The `*_MODEL_YAW` constants must stay 0. v175 flipped the yellowtail yaw on
  a hunch and every fish in the school swam tail-first until v176 reverted it.
- If a species ever looks backwards, verify the GLB head direction from the
  geometry (snout taper / caudal fin plane / skeleton bone cluster) before
  touching a yaw constant. Do not trust old code comments.

- Grouper, hogfish, and the archived first great-white source face -X. The preparation
  script rotates their POSITION/NORMAL data +90° about Y, so runtime GLBs face +Z.
  Lobster and the replacement great-white source already face +Z. Do not add another runtime yaw flip.
- `models/` contains untouched rigged originals. They have no animation clips;
  `tools/prepare-wildlife.py` produces static rest meshes with resized opaque
  textures for other wildlife. The replacement great white uses
  `tools/great_white_rig.py`: seven joints and a closed swim clip. Clone it with
  SkeletonUtils, keep its AnimationMixer outside userData, and do not apply
  shader body flex on top of skeletal swimming. Release mixers on world rebuild.
  Keep the originals for further rig work.
- New wildlife shares template geometry/materials across instances. Resources
  marked `sharedWildlife` must not be disposed when rerolling a world. Pending
  visual replacements must use current `wildlifeSlots`, preserving root metadata.

## Diver camera
- Active swimming uses the player's pitch/yaw with roll fixed at zero in YXZ
  order. Narcosis, turn rate, DPV use, and touch input must not add camera roll
  or automatic yaw/pitch drift. Keep impairment feedback in overlays and HUD.

## Creature orientation and motion
- Swimming fish face motion via `faceAlongMotion` -> quaternion slerp only.
  Lobster tail-flip escapes intentionally face opposite motion: +Z remains the
  head, local -Z propels the tail-first retreat. Never flip their model yaw.
  NEVER write `rotation.z` (world-frame Euler) on a creature whose quaternion
  is driven elsewhere. That is what made sharks swim on their side (v173).
- `SwimCore.bank` deliberately returns 0: all creatures swim upright (v174).
- `faceAlongMotion` clamps the vertical look share (~40 deg max pitch, v172).
- `diverRepel` eases the push over ~0.5 s; it must never return a one-frame
  full-gap displacement (v172).
- `SwimCore` is a frozen module; creature code calls it, never reimplements
  orbit logic.

## Stingray behavior
- Rays are slow gliders: cruise ~0.8-1.5 ft/s, flee burst 2.6 ft/s (v175).
  Do not "fix" them back to fast; the slow bird-like glide is intentional.

## Build and push process
- Never push to `main`. All work goes through feature branches and a PR that
  the owner merges.
- Repo `index.html` loads `assets/model-loader.js`. All nine animal assets use
  separate binary `assets/models/*.glb` files on web hosts, avoiding base64
  expansion and keeping the HTML small. Matching `*.js` payloads are loaded
  only for direct `file://` previews. Keep both representations identical.
  The older root `stingray-model.js` is retained as an archival source.
- Every revision is two commits: change with `commit pending` tag, then the
  tag stamped with the first commit's short sha. The downloadable single-file
  twin keeps the same tag.
- CI (`.github/workflows/ci.yml`) runs `tools/verify.mjs` on every push and
  PR. It must pass before a PR is merged.
- Recommended (repo Settings -> Branches, needs owner): protect `main` with
  "require a pull request before merging" + 1 approval, and forbid force
  pushes.