# Hogfish and gag grouper behavior

The grouper upload is a gag grouper, so this behavior uses gag observations,
rather than transferring goliath-grouper behavior to a different species.
Sources were reviewed on December 26, 2026.

## Evidence used

- [Florida Museum: Hogfish](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/hogfish/)
  describes daytime bottom feeding and snout-rooting for buried invertebrates.
- [Muñoz et al., Bulletin of Marine Science 86(1), 2010](https://www.researchgate.net/publication/233579640_Reproduction_habitat_utilization_and_movements_of_Hogfish_Lachnolaimus_maximus_in_the_Florida_Keys_USA_comparisons_from_fished_versus_unfished_habitats)
  describes hogfish as generally neutral or curious toward observers. This does
  not mean every individual tolerates every approach.
- [SharkCam Fishes: A Guide to Nekton at Frying Pan Tower, p. 81](https://files.explore.org/files/SharkCam_FishID_version_2016-10-20.pdf#page=81)
  describes hogfish locomotion as mainly pectoral-fin driven, with little tail
  movement. Its local setting makes this especially relevant to Meg Ledge.
- [Lindberg et al., Ecological Applications 16(2), 2006](https://mbara.org/uploads/2023/03/MBARA_Lindberg-et-al-2006-Density-Dependent-Habitat-Selection-and-performance-by-a-large-mobile-reef_March6_2023.pdf)
  reports gag moving closer to shelter under disturbance and keeping structure
  between themselves and a threat; stronger disturbance can drive them into
  cavities. Gag can associate in loose groups. Independent residents here retain
  the requested game design, rather than portraying synchronized schooling.
- [Burge et al., 2009 grouper video-survey report, p. 40](https://repository.library.noaa.gov/view/noaa/46086/noaa_46086_DS1.pdf#page=40)
  records initial interest but relatively guarded approaches by larger gag around
  divers. The authors explicitly identify these diver-response observations as
  anecdotal, so they guide behavior rather than establish a universal rule.

## Game implementation

Hogfish make independent short moves over sand, stop and tip their snouts down
to feed, and use localized pectoral flutter with a steady torso and small tail
movement. Calm divers can be ignored or occasionally inspected with a stand-off;
very close or rapidly approaching divers cause a brief move aside. The fish then
returns to its own feeding activity.

Gag normally hover or reposition slowly near rock/wreck shelter. Approaching
divers trigger a brief faster retreat around the feature to its protected side.
Collision-checked waypoints keep the route outside solid geometry, and a new
nearby holding spot prevents an immediate return toward the diver. Gentle
caudal-fin motion continues while the fish is hovering; it uses simulation time,
not travel distance or a walking animation.

Pause timers are normally 8–32 real seconds. A separate watchdog measures
actual post-collision displacement. After 150 seconds without a half-foot
position change, the fish seeks another reachable waypoint. If every horizontal
route is blocked it requests a slow escape lift, respecting overhead clearance.
This starts recovery before the requested three-minute stationary limit.
Menu pauses do not advance simulation timers. Tiny hover bobbing does not reset
the watchdog.

Distances, speeds, reaction thresholds, probabilities, fin masks, and the
three-minute rule are game tuning, not measurements claimed by the research.
Fin movements are shader approximations on the provided rest meshes; the uploads
contain no authored animation clips.
