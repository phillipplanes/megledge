successfully downloaded text file (SHA: 2330a5809c81916f56e43b147fffd6896726efda)

## Assets

- `assets/shark.b64`, `assets/bait.b64`, `assets/yellowtail.b64` - full base64 GLB model exports.
- `assets/barracuda.b64.partaa|.partab|.partac` - barracuda GLB split into 3 parts (API size limits). Reassemble with:
  `cat assets/barracuda.b64.partaa assets/barracuda.b64.partab assets/barracuda.b64.partac > assets/barracuda.b64`
  then `base64 -d assets/barracuda.b64 > barracuda.glb` (works the same for the other .b64 files).

## Missing / next

- `megledge.html` - the current live build (~v50) still needs to be attached in chat and committed here.