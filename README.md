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
