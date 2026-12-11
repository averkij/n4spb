# Driving collisions and damage

## Character and traffic integration (15.1.0)

Settings selects one of two playable characters, with the red-beret girl as
the default. V cycles near third person, distant third person and first person
on foot as well as in cars. The selection persists between districts.

E approaches the driver's door, opens it, pulls out an occupied car's driver,
climbs in and closes the door. The displaced driver raises and shakes his arms,
then walks away. Stop before exiting. The seated pose is constant between
frames; hands and feet follow vehicle-specific cabin anchors. Jump anticipation
finishes before physical takeoff. Character credits are in Settings and
`assets/characters/CREDITS.md`.

All fourteen ordinary traffic car models and seven bus variants can be taken,
retaining their paint, plate, livery and damage. Buses use the right-hand front
passenger door and a front-aisle entry path to the left-hand driver's seat.
Taking a bus removes it from its scheduled route; trams remain public transit.
Bus handling, mass, braking and durability differ from ordinary cars. A driven
articulated bus retains both body sections and three axles, but uses one rigid
full-length collision body; separate trailer/hitch dynamics are not simulated.
Detailed taken cars are a bounded nearby cache; distant parked cars return to
instanced traffic without losing their identity. Visible traffic is no longer
retired merely because it has waited at a red light.

Cars have 50% more impact durability. Damage persists, fully junked cars trigger
WASTED and cannot accelerate, and gameplay has no repair button or J action.
Vehicle masses and grip differ by class. Grounded wrecks receive explicit tyre
and brake resistance because their planar physics bodies have no normal floor
contact; collision restitution and water resistance remain separate.

The player car now uses an oriented rigid footprint against the existing spatial
physics grid. Box and cylinder contacts apply normal impulses, friction and yaw
spin based on the contact point. Speed-dependent substeps keep thin obstacles
solid at nitro speed; the existing terrain, water, hole and map guards remain.
Walking collision response is unchanged.

Character soles follow a compact index of the actual upward-facing paving
triangles, including streamed regions and paving above physical bridge/platform
supports. This is a render offset, preserving the walking collider, water bed,
underpass access and jump trajectory. The central aiming dot is hidden in both
third-person views. Car doors have opaque inward faces paired with the exterior
damage groups; window glass remains transparent. A positional door thud/latch
plays once at completed closure, respecting mute and audio unlock state.

Nearby traffic supplies its velocity and mass. Impact impulses exchange momentum
between the player and struck cars. Struck parked/moving cars switch to a Rapier
rigid body, slide and spin, and can push another parked car in a chain collision.
Their collider follows the wreck; the old parked collider and AI lane slot are
removed. AI cannot snap a wreck back onto its lane. Trams and articulated vehicles
retain their route simulation. Cars use terrain-following planar translation/yaw;
full suspension, rollover and soft-body simulation are outside this implementation.

The player's body, glazing and lamps acquire coherent front/rear/side crush zones
and paint scuffs. Plates remain planar until their bumper tears away; closed inner wheel wells prevent
see-through holes. The bonnet uses short panel edges so trim follows its folds.
Repeated impacts advance through **Scuffed, Dented, Crumpled and Wrecked**, with
stronger compression, collapsed roof/fenders and extinguished damaged lamps.
At severe damage, bumpers, lamps, plates, bonnet panels and small glass shards
break off. The exposed engine/chassis remains inside the shell. Detached pieces
use 3D gravity, angular motion, collision, friction and bounce, then expire after
18 seconds. The collision footprint shortens with the crushed nose/tail.
Heavy frontal damage emits smoke through the existing bounded
particle pool. Sparks originate at the actual contact point. Cosmetic damage
persists across exit/entry and teleports for this session, but does not change
engine power or survive a page reload. Struck parked and moving vehicles also
retain their own directional damage. Healthy traffic remains instanced; damaged
vehicles use a maximum of 24 private mesh sets, with ordinary instances as the
capacity fallback. Hidden sets are evicted without losing damage state. The
runtime physics pool is capped at 24 cars, 48 debris bodies and 512 nearby scenery
proxies. Untouched city colliders remain in the existing spatial grid.

The BODY readout shows persistent vehicle condition. Internal geometry reset
remains available to test fixtures only; players must find another car.

### 15.1.0 verification (2026-11-15)

CPU checks pass for 21 promoted traffic models, 25 inward-facing door panels,
seven bus takeover variants, 13 collision scenarios, the hop suite, 960 map-edge
runs, and 136 bridge checks. Articulated-bus checks use real Rapier impulses to
verify one 18-tonne body after demotion, synchronized rear-section motion,
preserved damage, clean reclaim and the 9.325 m effective steering wheelbase.
Collision impulses and impact yaw use the mass centre; damage coordinates and
ordinary steering retain their authored frame. Door tests cover transparent
windows, paired inner/exterior detachment, shared materials and disposal.

The bridge barrier test retains its 0.12/0.08 rad pitch/roll limits and 16-second
debris simulation, but measures the crossing only from -3 to +6 m around the
barrier. Its earlier failure came from a river fall 143 m farther along the
isolated bridge, after the changed collision trajectory; baseline `502387b8`
happened to remain on the deck. The Palace boat suite's interaction-list
assertion fails identically on that baseline and current code (27/28 pass).

Palace and Admiralty road/strict-marking commands from
[CHARACTER-ROAD-AUDIT.md](CHARACTER-ROAD-AUDIT.md) were rerun serially. All 954
nonempty output lines match the preceding integration logs in order after
removing elapsed times and PowerShell stderr wrappers, including every ribbon
category and geometry metric. No generators, thresholds or allowances changed.

| Audit | Palace | Admiralty |
| --- | --- | --- |
| Furniture | Existing 13 disallowed rows; fail | Existing 2 disallowed rows; fail |
| Surface | 80 / 256,600 residual samples; pass (budget 120) | 70 / 298,765; pass (budget 120) |
| Ribbon | Pass; all category counts unchanged | Pass; all category counts unchanged |
| Strict markings | Existing one missing stop bar; fail | Pass; no missing bars |
| Paint geometry | 51,874 triangles; 22,517 / 22,518 covered points | 54,572 triangles; 23,208 / 23,209 covered points |

The existing Palace stop-bar failure is signal `n1562060894`, approach 2,
lane `Lw142734279:0:f1`. Local evidence is
`shots/floor-{palace,admiralty}-{roads,markings}.log` and
`shots/floor-road-audit-comparison.json`. These results establish no new road
regression, not a clean result for every preexisting strict audit.

### Anichkov Bridge bus correction

Long buses previously treated rising deck slices as walls because ramp height
was compared with the chassis origin instead of its supported slope. Grounded
car contacts now compare both heights at the same ramp point. The rigid
articulated bus also samples its real front/rearmost axles (2.9 m ahead and
9.95 m behind its origin), with a weighted origin height. Remote support must
follow a continuous local surface: holes, trench gaps and abrupt raised slabs
remain invalid. Checks are bounded to 32 half-metre probes per axle path and
run once per frame only when the extended layout needs them; ordinary cars
retain the previous support calculation. Airborne and boat contacts are unchanged.

`node tools/area.mjs palace tools/anichkov-bus-test.mjs` passes 56 crossings
using the actual landmark module: seven buses, both directions, slow starts,
cruise, reverse and diagonal approaches, plus 14 crest restarts. It also checks
the real under-arch water/bed passages, solid piers, walls, steps and disconnected
support. The existing 13 collision scenarios, hop suite, 960 edge runs and 136
bridge checks pass. Browser verification reproduced eight blocked cases
on `183e8345`; all eight corrected cases crossed without impacts or lane drift.
Local evidence is `shots/anichkov-bus-after/result.json`.

A local CPU timing probe over repeated real-bridge crossings measured handling
means of 0.055 ms for the ordinary bus, 0.071 ms for the articulated bus forward
and 0.077 ms reversing (p95 0.086/0.097/0.111 ms). Observed extra support probes
were zero for the ordinary bus and at most 20 per frame for the articulated bus.
These are module timings, not full-city frame-rate measurements; the local
artifact is `shots/anichkov-support-timing.json`.

## Small test area

Run `npm start`, then open `http://localhost:5176/tools/collision-lab.html`.
The test yard loads production driving, handling, car meshes, materials, effects
and HUD without building the city. Buttons exercise a wall, an offset pole, a
production parked and oncoming fleet cars; WASD, drift and camera inputs
remain live. This page is a development fixture, not a new city region.
Damage preview buttons reproduce each stage through real impacts.

```sh
node tools/drive-collision-test.mjs
node tools/drive-damage-test.mjs
node tools/traffic-damage-test.mjs
node tools/wreck-physics-test.mjs
node tools/drive-collision-browser.mjs
node tools/physics-test.mjs
node tools/physics-surface-test.mjs
node tools/drive-input-test.mjs
node tools/drive-collision-bench.mjs --baseline-ref d7227f45^
```

Validation on 2026-10-13: 11 collision scenarios pass, including 66 m/s hits against
a 12 cm wall at 144/60/30/10 Hz, reverse, sliding, pole spin, parked and moving
vehicles, height filtering and reset. Damage checks cover localized/bounded
deformation, untouched panels, exact repair, smoke thresholds and traffic braking.
Existing checks pass 62 walking assertions, 5,004 surface/hole queries and entry
input regressions. Edge GPU tests cover real keyboard acceleration, impacts,
all four stages, reciprocal fleet damage, cache isolation/capacity/eviction,
damage persistence, smoke, keyboard/button repair, cockpit and mobile HUD with
no page or WebGL errors. Screenshots are in `shots/collision/`.

The main bootstrap was additionally checked with `tools/shot.mjs --only drive
--params "noroof=1" --q medium --t 0`: entry, a real handling collision at the
Nevsky lane (498.2286, 135.1625), damage 0.38, and repair back to 0 all pass with
zero module errors. This intentionally small module check does not prove full-city
FPS, region streaming or bridge integration. The larger module-subset load was
cancelled to avoid competing with the other agent's region tests.

## Knockable street furniture

Benches, litter bins, pots, urns, racks, post boxes, cabinets, kiosks, ad columns, bollard posts and the lamp / traffic-signal / sign poles are **instances of dynamic InstancedMeshes** that the
driven car can knock over (`src/core/knock.js`, `ctx.knock`; `window.__knock` in the page; `npm run knock` is the headless regression). A registered collider gets a `source` in the protocol
the traffic wrecks already use (`cx cz vx vz spin invMassRatio inertia applyCarImpulse onCarHit`), so `drive/collision.js` shares the impulse by mass (its `massK` already scales the target
for the three garage masses; a new car needs `spec.mass`, not a retune):

* **Free things** (`anchored: 0`) fly, bounce, tumble and settle on a side. A knock needs a velocity change of at least `minDv` (0.5 m/s by default; heavy things more).
* **Anchored things** (lamps, signal and sign poles, bollards, columns, cabinets: `anchored` = break speed in km/h of the CAR AT CONTACT) are static below it, they only wobble; above it they break
  off at the foot and topple along the hit. The speed test is made once, before the impulse: the `invMassRatio` getter latches an `armed` flag that `applyCarImpulse` consumes (a test after the
  impulse compared the already slowed car and held a lamp that a 30 km/h car should break). A traffic wreck is a legal target of free things (`wrecks.js` accepts a source without `record` / `spec`)
  but does not break anchored ones (no armed flag).
* **`hitK`** is the share of a wall-blow the car takes (damage, shake, flash, sound): `drive.js applyImpacts` scales the event by `obstacle.source.hitK` (a bin 0.12, a lamp 0.6, a column 1.0).
* **Rest colliders.** The collider is removed at the knock and a low static box replaces it at the resting pose; its top is capped at **0.42 m** (below the car's step height 0.45), so the car drives over
  lying debris and never crashes into its own thrown bench. Rest boxes carry no source.
* **Floor.** The body falls to the `ctx.physics.surfaceAt` floor: a walk box / ramp (bridge deck, steps, a pavement slab) or the terrain level where it stood; over **open water**
  (`L.waterLevelAt` is not null and no deck) it sinks and the record becomes `lost` (hidden, no rest collider). `L.heightAt` is the waterway bed there, so it is never used as a floor.
* **Parts.** A record carries any number of parts, each keeping its offset from the record origin: pole + head + lens instances of a signal, body + glow + light pool of a lamp (`hide: true` parts vanish at
  the knock, they follow a wobble). `{ obj }` parts must be created with `ctx.add` (dynamic root).
* **Not knockable:** anything built by `city/*` (baked colliders are plain data: a function in a baked collider breaks `encodeBaked`; `tools/check.mjs` fails on it), continuous runs (quay panels, bridge
  railings, fences, balustrades) and furniture on bridge decks / platforms / metro. People nav keeps a baked snapshot of the colliders: a knocked thing's old position stays an obstacle for pedestrians until the next bake.
* Metal knocks can still request the legacy `clank` one-shot (at most one per 0.15 s). The live mixer silently ignores it to keep construction-like strikes out of the street audio.

### Tuning of the break speeds (measured in the real page)

The thresholds are `anchored` (km/h of the car at contact) in the module that owns each family; the masses decide what a hit costs the car. Rules the table obeys: a parking-speed scrape
(< 15 km/h) never breaks a lamp or a signal pole; a 25-30 km/h hit breaks a pedestal lamp, a signal pole, a sign post; a mast arm and an advertising column need 40+; free small things (bins, pots,
A-frames, benches) always fly; every garage car can break things (the break test compares the car's SPEED, so the 3 t pickup and the Roadster break exactly what the 0.95 t Zhiguli breaks;
the mass only decides how much speed the car loses).

| family (kind) | mass kg | break speed km/h | where |
|---|---|---|---|
| street lamp A (pedestal, 500 kg) / S (swan neck, 280 kg) | 500 / 280 | 22 / 20 | streets/lamps.js |
| street lamp D (side street, 140 kg) / L (embankment, 160 kg) | 140 / 160 | 18 / 18 | streets/lamps.js |
| landmark lamps (forecourt, Palace Square, Oktyabrsky) | 500-600 | 23 | landmarksA/G, landmarksOktyabrsky |
| traffic-signal pole | 90 | 18 | streets/signals.js |
| sign post / bus-stop pole | 15-30 | 8-10 | streets/furn.js, signals.js |
| mast arm (8 m truss) | 900 | 40 | streets/signals.js |
| ad column | 1500 | 40-45 | props/state.js, landmarksA |
| wire mast | 350 | 24 | streets/wires.js |
| bollard post | 60 | 30 | streets/barriers.js |
| bus shelter | 350 | 28 | streets/stops.js |
| city-light box / cabinet / speed camera / post box | 150 / 120 / 120 / 70 | 20 / 20 / 18 / 18 | props/state.js, extras.js |
| bin, bench, pot, urn, planter, tub, kiosk, cart, A-frame | 6-650 | free (always fly, `minDv` 0.3-1.2 m/s) | props/state.js |

`node tools/knock-scene-test.mjs` (GPU, the real page; `baked=force` is added by itself while the bake is stale) drives each of the four cars (coupe, taxi pickup, Zhiguli, Roadster) at 15, 30 and
50 km/h into a bin, a bench, a pedestal lamp, a side lamp, a signal pole, a sign post and a mast arm (a fresh record with a clear run-up each time) and prints what holds, what breaks and the speed
lost 0.3 s after the contact. Last run (stale bake with every phase of the knock work, speed lost in % of the approach speed, range over the four cars):

| target | 15 km/h | 30 km/h | 50 km/h |
|---|---|---|---|
| bin (14-70 kg) | breaks, 14-19 % | breaks, 8-11 % | breaks, 5-12 % |
| bench (45-58 kg) | breaks, 16-18 % | breaks, 10-11 % | breaks, 7-9 % |
| pedestal lamp (500 kg) | holds (stops) | breaks, 24-45 % | breaks, 21-43 % |
| side lamp (140 kg) | holds (stops) | breaks, 13-21 % | breaks, 10-18 % |
| signal pole (90 kg) | holds (stops) | breaks, 11-16 % | breaks, 8-14 % |
| sign post (28 kg) | breaks, 15-17 % | breaks, 9-10 % | breaks, 6-7 % |
| mast arm (900 kg) | holds (stops) | holds (stops, 94-96 %) | breaks, 31-58 % |

The lightest car (Zhiguli 945 kg) loses the most against a lamp (45 %), the pickup the least (24 %). A mast arm holds at 38 km/h and breaks at 42; a pedestal lamp holds at 20 km/h and breaks
at 25. After every break the car rolls on over the lying debris (1.1 s later it is still moving at 6+ km/h).

**Rest boxes and the pavement.** The furniture stands on pavement that is drawn 0.1-0.12 m above the street level the car drives at (0.03, `handling.js groundAt`), so a rest box whose top
was 0.42 m above ITS floor (0.54 absolute) stopped the car (STEP_HEIGHT 0.45 above 0.03 = 0.48): a lying lamp blocked the street. The rest top is now capped at 0.42 above the road level too
(`b.level` in `knock.js floor()`; `tools/knock-test.mjs` case 4b: the car crosses a lying bench, bin and lamp that stood on a 0.12 m pavement).

## Shipping handoff

The user requested small-area verification while another agent adds regions.
Region files, existing cockpit edits and shipping bake assets were left untouched.
Source changes require `npm run bake` after the concurrent region work settles,
followed by normal-loading integrated checks and a matching-bake commit. Do not
force or relabel the old bake as current.

Follow-up checkpoint `31846588` also passed the browser suite serving committed
`drive.js`, `drive/model.js` and `drive/handling.js` directly from Git, confirming
that it does not depend on the concurrent cockpit edits. A full `npm run bake`
was attempted, then stopped before manifest publication: its source revision
included unfinished region/cockpit changes outside this checkpoint. Only that
attempt's unpublished products were removed; the last complete manifest remains
`84852ddeb471ec850927`. Final combined-source baking and integrated city QA remain
the shipping handoff after those edits settle.

Physical-wreck checkpoint `d90dd9e6` passed the GPU suite with only staged
collision changes in `drive.js` and committed model/handling files, independently
of the concurrent cockpit integration. The actual main bootstrap was rerun with
`tools/shot.mjs --only drive --params noroof=1 --q medium --t 0`: a real
45 m/s collision produced damage 0.926 and 7 debris bodies, repair succeeded,
and module errors were empty. This remains a module smoke test, not full-city QA.

Full `npm run roads` completed with exit 0: furniture strict failures 0 after
existing allowances; surface residuals 992 within 2170; ribbon walls 6 within 10
and surface triangles 848 within 1000. This used the shared working tree during
concurrent region work; no road generators were changed in this checkpoint.


## The edge of the map (strip build)

The edge of the play union is a soft wall for the car, not a footprint test: see `edgePush` in `drive/handling.js` and section 5 of [STRIP.md](STRIP.md). `tools/drive-edge-test.mjs` (npm run edge) drives the coupe, the taxi pickup and the Zhiguli into the real strip border from random points and headings (footprint never outside, always able to escape, a glancing hit keeps its speed), `tools/drive-edge-real.mjs` (npm run edgereal) does the same on real streets in the browser.
