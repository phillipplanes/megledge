# NC Meg Ledge: Deep Fossil Dive

A single-file Three.js scuba & megalodon-tooth hunting simulator set on the Frying Pan Shoals fossil ledges off Wrightsville Beach, NC. Ride the charter out, drop onto the ledge, and hunt meg teeth while managing gas, deco, current, and visibility.

**© 2026 Phillip Planes**

## Repo layout

- `megledge.html` — **the current game build.** Committed here after every revision so sandbox wipes can't lose work again. (Pending: latest build ~v50 to be committed once re-uploaded.)
- `baseline-pre-glb.html` — archival snapshot of the last version before the embedded 3D models were added.
- `assets/*.b64` — source GLB model uploads (shark, bait fish, yellowtail school fish, barracuda), base64-encoded.

## Notes

- The game is a self-contained HTML file (~1.4MB with embedded models) — open it in any browser with internet (needed for the three.js/Tailwind CDNs).
- New revisions are committed with their version number in the message (e.g. `v51: mobile/iPad improvements`).
