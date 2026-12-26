# NC Meg Ledge: Deep Fossil Dive

A single-file Three.js scuba & megalodon-tooth hunting simulator set on the Frying Pan Shoals fossil ledges off Wrightsville Beach, NC. Ride the charter out, drop onto the ledge, and hunt meg teeth while managing gas, deco, current, and visibility.

**© 2026 Phillip Planes**

## Repo layout

- `index.html` — **the current game build.** Named `index.html` so a clone of this repo can be served directly by a web host / GitHub Pages. Committed after every revision so sandbox wipes can't lose work again.
- `baseline-pre-glb.html` — archival snapshot of the last version before the embedded 3D models were added.
- `assets/*.b64` — source GLB model uploads (shark, bait fish, yellowtail school fish, barracuda), base64-encoded.

## Notes

- The game is a self-contained HTML file (~1.4MB with embedded models) — open it in any browser with internet (needed for the three.js/Tailwind CDNs).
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
