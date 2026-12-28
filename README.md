# NC Meg Ledge: Deep Fossil Dive

A Three.js scuba & megalodon-tooth hunting simulator set on the Frying Pan Shoals fossil ledges off Wrightsville Beach, NC. Ride the charter out, drop onto the ledge, and hunt meg teeth while managing gas, deco, current, and visibility.

**© 2026 Phillip Planes**

## Repo layout

- `index.html` — **the current game build.** Named `index.html` so a clone of this repo can be served directly by a web host / GitHub Pages. Committed after every revision so sandbox wipes can't lose work again.
- `baseline-pre-glb.html` — archival snapshot of the last version before the embedded 3D models were added.
- `assets/*.b64` — source GLB model uploads (shark, bait fish, yellowtail school fish, barracuda), base64-encoded.

## Notes

- Serve the repository with any static web host, or open `index.html` directly with internet access for the Three.js/Tailwind CDNs. Keep the `assets` directory alongside it.
- All five animal models use a shared loader: web hosts fetch cacheable binary GLBs; direct `file://` previews load matching base64 JavaScript fallbacks. Web loads avoid base64 decoding and its roughly 33% raw size overhead.
- Splash and shop artwork use resized transparent WebP files. Original PNGs, historical base64 exports, and `stingray-model.js` remain as source archives and are not requested by the hosted game.
- New revisions are committed with their version number in the message (e.g. `v51: mobile/iPad improvements`).

## Asset reassembly

- `assets/shark.b64`, `assets/bait.b64`, `assets/yellowtail.b64` — full base64 GLB exports; decode with `base64 -d assets/<name>.b64 > <name>.glb`.
- `assets/barracuda.b64.partaa|.partab|.partac` — barracuda GLB split into 3 parts (API size limits). Reassemble first:
  `cat assets/barracuda.b64.part* > assets/barracuda.b64` then decode as above.


## In-game certification tests

The dive shop's Certifications tab offers four-question checks for Nitrox,
Deep, Dry Suit, and Rebreather Diver. All four answers must be correct.
Attempts and retries are free; a passing attempt charges the existing in-game
certification fee while keeping the minimum dive reserve. Failed, incomplete,
and repeat passes do not spend money. Previously earned certifications remain
unlocked and can be reviewed for free.

These are simulator progression unlocks, not real-world diving qualifications.
The question bank uses original wording and references background material from
[DAN on nitrox](https://dan.org/alert-diver/article/nitrox-diving-safety/),
[PADI on deep diving](https://www.padi.com/us/en/blog/deep-diving-what-to-expect),
[DAN on dry suit buoyancy](https://dan.org/alert-diver/article/drysuit-buoyancy/),
and [DAN on rebreather scrubbers](https://world.dan.org/safety-prevention/diver-safety/divers-blog/proper-disposal-of-used-rebreather-scrubber/).

Run the question-bank, grading, reserve, and unlock-transaction tests with:

```sh
node --test tools/certifications.test.mjs
```


## Expedition tier progression

Intermediate and Advanced require the in-game Nitrox Diver certification.
Advanced also requires the Intermediate tier purchase and at least one completed
Intermediate dive. Completion is tracked at the tier selected at launch, after
returning from a dive that went at least 10 ft underwater without a fatal incident.
An entry followed by an immediate surface return does not earn credit.

Per-tier completion counts persist in the career save. Older saves retain their
purchased tiers, but historical dives cannot be assigned a tier retroactively;
Advanced becomes usable after one tracked Intermediate completion. Existing
purchases do not need to be paid for again.

Run all progression tests with `node --test tools/*.test.mjs`.


## BCD controls

The dive computer has a physical-style BCD control pod alongside its readouts.
Hold the red **Inflate** button or **Q**, and the black **Deflate** button or **Z**.
The buttons work with mouse, touch, and pen input; pointer cancellation, focus
loss, pausing, and dive transitions release held BCD controls.

The gauge shows bladder fill using the simulator's 1.65-unit capacity. Its green
mark indicates the calculated fill needed for neutral buoyancy at the current
load and depth. The signed buoyancy readout shows positive, negative, or neutral
trim. Hiding biometrics does not hide the BCD controls.


On touch screens the BCD pod is independently docked at the bottom-right, without
HUD scaling. Movement stays on the left; Action/DPV/Blow sit just left of the pod.
The dive readouts fit the remaining lower area, and the controls shortcut sits
bottom-left. Desktop positioning and the attached computer/BCD layout are retained.

## Loading size

Before the additional wildlife below, hosted HTML, loader, five GLBs, and two main graphics totaled about
1.72 MB, compared with 7.34 MB before this asset change (76.5% fewer raw bytes,
excluding unchanged CDN dependencies and HTTP compression). The animal GLBs
retain the exact existing geometry and textures. This improves download and
startup overhead; it is not an FPS benchmark. BCD HUD elements are also cached
to avoid querying the DOM on each update.

Run `node --test tools/*.test.mjs` to check gameplay and both model-loading paths.

## Ear pressure and descent

Press **E**, or tap **Equalize**, after each 30 feet of descent. An overdue
clear builds a red ear-pain vignette. Rapid descent requires slowing or stopping
before clearing. Prompts and pain stop during ascent and within 20 feet of the
local seabed, including ledges; they also hide in menus and reset each dive.
These thresholds are simulator tuning.

Run `node --test tools/ear-pressure.test.mjs` for pressure and recovery checks.

## Google Analytics 4

Measurement ID **G-WG8BJC7X68** is configured in the `google-analytics-id` meta
tag in `index.html`. The loader initializes `gtag`, configures the destination
once (sending the initial page view), and loads Google's `gtag/js` asynchronously.
Local files and localhost previews skip tracking. The previous GTM container is
not loaded alongside it.

Gameplay sends these custom events directly to GA4:

- `dive_planner_open`
- `dive_shop_open`
- `dive_start`: `tier`, `repetitive`
- `dive_end`: `tier`, `outcome`, `duration_seconds`, `max_depth_ft`, `fossils_collected`

Career saves and wallet data are not sent. Google signals and advertising
personalization signals are disabled. After deploying, verify the page view and
game events with Tag Assistant and the property's Realtime report. No GTM tag
publication is needed for this direct integration. Register gameplay parameters
as custom dimensions/metrics in GA4 if needed in standard reports.
See [Google's setup guide](https://developers.google.com/tag-platform/gtagjs).

## Added wildlife models

`models/` holds the original uploaded grouper, hogfish, great white, and spiny
lobster GLBs, including an archived earlier shark. Originals stay untouched.
Runtime copies under `assets/models/` use resized opaque JPEG textures. Grouper
and hogfish use the existing fin-flex shaders, and lobster uses appendage masks.
The replacement great white has an authored seven-joint skin and swim clip.
The four runtime GLBs total about 2.46 MB.

Regenerate them on macOS with `python3 tools/prepare-wildlife.py` (uses `sips`).
The build normalizes forward to +Z and emits matching local-file JS payloads.
Their approximate full model lengths are grouper 4 ft, hogfish 2 ft, great
white 20 ft, and lobster 2.1 ft including antennae.

These assets load on entering the planner, keeping their download off the splash
page. Late arrivals replace only the creature visual. Two grouper and two hogfish occupy separate territories. Gag hover near
structure, retreat around it when divers approach, and retain gentle tail motion
while stationary. Hogfish make pectoral-led foraging moves, dip to feed in sand,
and can tolerate or inspect calm divers while avoiding close/rapid approaches.
A post-collision movement watchdog begins recovery after 150 real seconds,
before the three-minute stationary limit. See the research and implementation
notes in [docs/wildlife-behavior.md](docs/wildlife-behavior.md).
A 20 ft great white patrols at half the site depth at 3.8 ft/s and approaches
at 4.9 ft/s. A diver near the line can attract a close flyby (about 10 ft from
the encounter center) or a brief inspection circle roughly 14–18 ft in radius.
Circles last 18–28 seconds and end early if the diver leaves the half-depth
area; the shark then departs tangentially. Encounters favor ascent but can also
occur during descent or while holding still, with a 75–120 second cooldown.
The existing sand tigers retain their patrols. Lobsters keep their original size, egg-bearing, bag-limit, and
collection metadata. Current-world slots are reset on site changes, and shared
model geometry/materials survive world disposal. Procedural fallbacks remain if
an asset fails to load.

Seagrass beds and short algae tufts follow the site current with a shared,
depth-attenuated swell cycle. Weak current allows surge to reverse the bend;
strong current keeps the plants leaning downstream. Roots stay fixed, and
instanced grass converts the world flow into each blade's rotated local space.
Vegetation flow is independent of the diver's temporary shelter reduction.

Lobster populations are explicitly seeded at 3–5 per dive, including repetitive
dives. Clear ground beside reef/wreck features is preferred; all placements
avoid rocks and overhead footprints and account for uneven seabed height. Bag
and legal-size rules stay unchanged. A startle cooldown prevents continuous
fleeing. Grouper home selection is randomized across suitable structure, with
a 33 ft exclusion around the anchor and the enlarged 4 ft model.

## Sand blowing performance

Sand blowing reuses a 96-mote pool prepared during world creation, with a fixed
12-puff/second emission budget. Expired motes return to the pool instead of
allocating new geometry/materials each frame. Tooth exposure and debris clearing
remain frame-time based. Lobster population creation runs at world creation or
a repetitive-dive start, never inside plume emission.

Run `node --test tools/sand-silt.test.mjs` for sustained-use and resource bounds.

Lobster escapes are tail-first: they face the disturbance, tuck their legs, flex
the abdomen in three short pulses, coast backwards, and settle with legs
extending again. The optimized lobster GLB retains two appendage-weight channels
from its source rig; per-lobster shader uniforms animate those weights without
a full runtime skeleton. Geometry stays shared and pose materials are owned by
each lobster, so collecting/rerolling one does not affect another. Collection
metadata and the startle cooldown remain intact.

## Mobile dive navigation

Touch devices have a compact compass above the movement joystick: numeric
heading/cardinal direction, a relative return arrow, and distance to the anchor
line. The target switches to the stern ladder when the dive's existing ladder
guidance activates. It stays available even when the desktop compass ribbon is
hidden or its HUD preference is off.

The right-thumb cluster uses a smaller BCD housing with two vertically stacked
44 px faces, the fill/neutral gauge, and trim. DPV and Blow are stacked above Inflate/Deflate in the same dock, with
matching 44 px faces. The separate context action appears only when usable. Bottom readouts reserve the
entire cluster width. Touch navigation updates skip the hidden desktop ribbon.

When equalization is overdue, a high-pitched sine tone increases in pitch and
level with pressure and elapsed warning time. It is capped below the main
alerts, follows the sound toggle, and fades out promptly on equalization, ascent,
entering the near-bottom exemption, or leaving active play. The oscillator is
reused; no audio asset downloads or per-frame oscillator creation are required.

## Replacement great white rig

`tools/great_white_rig.py`, invoked by the wildlife preparation script, uses
`models/Meshy_AI_great_white_shark_lowpoly_500_20261227_texture_remesh_tri.glb`.
Its +Z-forward orientation and 500 triangles are preserved; runtime length is
20 ft. Opaque base-color textures are resized to 1024 px and normal/roughness
maps to 512 px, reducing the 9.78 MB upload to about 515 KB including the rig.
A matching base64 fallback remains available for direct-file previews.

The rig has five spine/tail joints and two pectoral stabilizers with normalized
blended skin weights. Its 2.4-second loop keeps the head quiet while amplitude
and phase lag increase toward the tail. Subtle pectoral adjustments avoid a
flapping appearance. The game clones the skeleton independently, runs the clip
with AnimationMixer, and eases its tempo up slightly during flybys. Existing
half-depth encounters and ascent preference are retained. The old shader body
flex is disabled for this shark, preventing double deformation. Mixers and
owned skeleton resources are released when replacing visuals or rebuilding sites.

Run `node --test tools/great-white-rig.test.mjs` for bind-pose, skin-weight,
loop-continuity, swim-motion, and lifecycle checks.

On landscape touch screens at least 680 px wide, the planner places site and
exposure sections side by side and keeps tank/gas cards in two columns. The
difficulty row is horizontal; cards and decorative artwork use less vertical
space. Checkout uses item/total columns, certification questions use two columns,
and shop/debrief layouts use the available width. Narrow layouts retain readable
single-column fallbacks, and long content remains scrollable. An isolated Chrome
fixture at 844 px wide reduced planner content from 1,764 to 1,035 px; actual
height varies with loadout and live descriptions.

The mobile splash keeps its header, hero, and footer in normal flow so the
footer cannot overlap artwork or the launch button. Short landscape viewports
use a compact title/copy arrangement beside the shark; narrow layouts retain
vertical scrolling and wrapping footer/step content. Chrome phone emulation
checks covered 320×568, 375×667, 390×844, 430×932, 568×320, 667×375,
740×360, 844×390, and 932×430: no checked section overlaps or horizontal
overflow, with the launch button reachable at every size.

Desktop shortcuts: **E** equalizes; **X** or a mouse click collects teeth and lobsters.

On touch devices, the planner now uses one outer page scroll. Its header and
launch footer scroll with the options; neither reserves a fixed strip of the
short landscape viewport. Plan/shop panels expand naturally instead of creating
nested scroll areas. Changing planner/shop tabs returns the page to the top.
Desktop planner scrolling is unchanged.

The swimming camera follows look input directly, with a level horizon and no
automatic narcosis tilt or rotational sway. Existing impairment overlays, HUD
warnings, and wildlife swim animations remain active.
