# Billiards verification

The current 76,877-byte Rust 1.90.0 release build for `wasm32-unknown-unknown` has SHA-256 `31f7bdec10341aa950d7a005c9777484757e78dd2bd7f5fa2f14f223b07f85ac`. Both worker adapters verify those bytes. The server retains the 75,198-byte `legacy-flat.wasm` and 70,590-byte `legacy-grounded.wasm` for existing rooms and historical reviews. Each module selects its own table and material pins in `pins.ts`.

## Snooker cushions

The raised nose model in `sim-core/src/cushion.rs` integrates friction during compression and release. Rolling, draw and side spin affect both the rebound and the subsequent transition to rolling. The inclined contact uses a height of 1.25 radii to match the rendered nose. Snooker jaws use their local normals and the same rubber as the straight rails. Geometry, pocket capture lines, cloth coefficients, rules and pool contact dynamics are unchanged.

[Mathavan, Jackson and Parkin (2010), sections 3.4–4](https://doi.org/10.1243/09544062JMES1964) inform the normal work law, rubber restitution (0.98) and friction (0.14). Restitution applies to the normal contact work, so it does not give the fraction of centre speed retained after sliding. The extra softening above 2.5 m/s normal speed is an extrapolation. This implementation uses finite impulse steps and the game's bed friction. It still needs calibration against footage from a specific table.

The snooker rolling test in `tests/node-corpus.mjs` launches a naturally rolling white 0.4 m from the end rail. Incoming speed at normal incidence is 1.803 m/s. Travel during the first 320 ms after impact increased from 0.351 m to 0.471 m. At 45° from the normal, the first 16 ms of travel give an outgoing angle of 38.8° versus 43.4° previously.

Replaying the 36 individual inputs of the recorded maximum from each original starting layout returned the same ball to the same pocket on 10/10 direct pots, 8/13 jaw-only pots and 0/13 rail-contact pots. This selected sample measures sensitivity to the change. It is not a general pot probability. A two-ball reduction of the first black is included in the regression tests.

## Local elevated pool profile, 19 November 2026

A 30–60° downward centre stroke applies the slate rebound to the white. Continuous 3D sphere contact isolates time of impact under gravity, followed by bounded restitution and tangential friction at landings. At 45° and 53% power the bottom of the white reaches 82.6 mm above the cloth in the jump station. It clears ball two and strikes ball one. At 25% it hits ball two first. Flights crossing a rail are rejected before a trace is committed. Ordinary ground play retains its existing profile and deterministic traces. Experimental coefficients still require instrumented comparison with a real table. Competitive play uses the grounded profile.

Two elevated shots joined the twenty grounded worker cases. Chrome, Firefox and WebKit matched all 22 Node trace hashes on the M4. The Node stress corpus retains 6,000 seeded cases.

## Runs on 18 November 2026

Test host was an Apple M4, arm64, macOS 26.6.2, Node 26.0.0. Browser parity uses a foreground worker on a minimal local page. These measurements cover simulation and worker transfer. Renderer frame times belong to the integrated game report.

| Test | Observed result |
| --- | --- |
| `cargo test --locked` in `packages/sim-core` | Three tests passed. They check analytical slide-to-roll velocity, continuous grazing collision time, symmetric simultaneous impact, momentum and energy. |
| `node --test packages/physics/tests/node-corpus.mjs` | Nine test groups passed, including 4,000 seeded rack shots and 2,000 generated legal layouts with bounded outcomes, table position, rest overlap and finite-number checks. |
| `node packages/physics/tests/runtime-parity.mjs` | All 17 hash comparisons matched Node worker results in Chrome 157.0.8103.79, Firefox 157.0 and Playwright WebKit 27.2. |
| Warm Node worker round trip | 80 alternating pool and snooker maximum-speed rack shots. 1.51 ms p50, 2.81 ms p95, 3.12 ms maximum, including transfer of the sampled trace. |
| Opening-shot tuning | The straight-in setup exposed a follow scratch. The revised eight-degree cut potted the object ball without scratching at test speeds 1.1, 1.3, 1.5, 1.7, 2, 2.5, 3.25 and 4 m/s on each table. |
| Corpus-driven repairs | Corrected a backwards-facing corner jaw, a numerical loop on lightly loaded rack contacts and impulse-order asymmetry on simultaneous hits. |

The Wasm download is 28,156 bytes with gzip. The packed, uncompressed pose samples for the initial corpus maximum-speed breaks measured 88,416 bytes for the legacy pool rack and 177,336 bytes for snooker. These figures exclude event metadata and transport framing.

## Reproduction

Install the pinned Rust toolchain listed in `packages/sim-core/rust-toolchain.toml`, then run `packages/sim-core/build.sh` to rebuild and verify the binary. An existing `CARGO_TARGET_DIR` is respected. The web app runs from the checked-in, verified Wasm without requiring Rust. The tests above run from the game root unless a directory is specified. The parity tool accepts `CHROME_PATH`, `FIREFOX_PATH`, `WEBKIT_PATH` and `PLAYWRIGHT_DRIVER` for existing compatible local browser installations. On this machine the Playwright 1.64.1 driver matched the installed Firefox and WebKit revisions. The game has no Playwright dependency at runtime.

## Physical scope and remaining evidence

Original equal-mass, grounded solver with sliding and rolling cloth contact, independent side-spin decay, tangential impulses, speed-dependent cushion restitution, finite cushion segments and rounded snooker jaw polylines. Swept collision times split the 240 Hz cloth integration intervals. Capture begins when a ball crosses an unsupported throat segment after traversing the shelf. Gravity then lowers the visible ball. Event-split keyframes include true angular rotation. No renderer frame rate participates in outcome computation.

Dimensions follow the selected design profiles. Friction, restitution, throw and pocket geometry remain provisional pending measured, held-out real-table captures and experienced player review. Spin below the contact-speed tolerance is handled at the solver's resting precision. Exact pocket-template conformity, cue obstruction, napped-cloth directionality, swerve and miscue are outside the grounded profile. The separate local pool flight capability is described above. Cross-architecture comparison on x86-64 and physical mobile devices remains open.

The slide/roll formulation follows standard solid-sphere contact mechanics described in [Evan Kiefl’s billiards physics notes](https://ekiefl.github.io/2020/04/24/pooltool-theory/).

## American 8-ball rack revision and break audit

New pool racks use `rookie-pool-tight-rack-v2`. The 15 object balls make 30 neighbouring contacts at exactly one 57.15 mm diameter to floating-point precision. The apex is on the foot spot, the 8 is behind it in row three and each back corner holds a different group. `createLayout('pool','rack','rookie-pool-80um-rack-v1')` reproduces every coordinate of the original rack, which placed an 80 µm gap between neighbours. Both are immutable starting-position recipes. The table, friction, restitution, worker bytes, speed mapping and snooker recipe retain their original fingerprints. The WPA specifies a tight triangle for 8-ball and permits any first object on the break. [WPA Rules of Play, effective 21 October 2026, §§4.2–4.3](https://wpapool.com/wp-content/uploads/2026/10/WPA-Rules-2026-10-21-211.pdf#page=18)

The production solver gave these results on the deterministic practice numbering. Distance is final horizontal displacement from each ball's start. Rail counts are unique object balls making contact with a cushion's rail segment. Pocket jaws, the white and duplicate rail contacts are excluded. The early energy share estimates the corner pair's translational kinetic energy relative to all object balls, using the recorded centres 3–4 ms after first contact.

| Setup and stroke | Objects past 10 cm | Objects reaching a rail | Potted | Corner pair’s early energy share |
| --- | ---: | ---: | --- | ---: |
| Legacy head-on, 82% | 2 | 2 | None | 99.76% |
| Tight head-on, 82% | 11 | 9 | None | 76.65% |
| Tight head-on, 100% | 10 | 11 | None | 76.74% |
| Legacy side, 86% | 12 | 8 | None | 24.69% |
| Tight side, 86% | 11 | 8 | 6, 13 | 27.91% |

After the guided pool pot, free practice offers a second-ball break. The new setup places the white 180 mm in from the right cushion nose and 127 mm behind the head string. The aim line clears the apex ball’s surface by 7.43 mm before reaching the right-hand ball in row two. The default level, centre-tip stroke uses 86% power, corresponding to 5.253 m/s cue speed and 7.511 m/s initial cue-ball speed. The player can change aim, spin and power normally. A 0.013 rad aim change hit the apex and potted nothing. A −0.010 rad change scratched. At 20% with the original aim no ball was potted. The 27-case local perturbation sweep adjusted cue position by up to 20 mm, aim by 0.001 radians and power between 82 and 90%. Each run moved 11 balls beyond 10 cm and drove 7–8 distinct object balls to a rail. These results cover only the tested neighbourhood and the deterministic practice labels.

The solver uses hard-sphere collision times and coupled impulses for simultaneous closing contacts. It does not integrate deformation during an impact. When small gaps separate neighbours, successive collisions can pass momentum to the corner balls before other neighbours develop a reaction. Gismeros Moreno and colleagues found strong sensitivity to initial ball spacing when modelling a four-ball cluster with finite-duration contacts. Their work supports measuring actual rack gaps as part of calibration. [Gismeros Moreno et al., Nonlinear Dynamics](https://link.springer.com/article/10.1007/s11071-021-07117-4)

As an independent numerical comparison, the test-only velocity-Verlet solver reproduces Belk’s exactly touching, undamped Hertz-contact experiment. We measured 64.73% of object translational energy in the back pair. Halving its time step from 0.2 to 0.1 µs changed the largest dimensionless final speed by 0.000041 at input speed 10. Relative energy error was 7.2×10⁻⁸. The comparison uses ideal elastic spheres in free space. It supplies a sensitivity reference and has no role in the game's outcome. Real phenolic balls, damped contact and cloth need measured calibration. A future contact-model revision should compare outgoing velocities against held-out overhead footage with known initial cue-ball speed and rack gaps. David Alciatore’s footage includes a filmed square 8-ball break, HSV 7.6. [Belk’s 16-ball numerical experiment](https://mathoverflow.net/a/156407) · [Alciatore’s high-speed video index](https://drdavepoolinfo.com/high-speed-video/)

Reproduce the audit with `node packages/physics/tests/break-audit.mjs`. Set `ROOKIE_BREAK_AUDIT` to a path to save the complete JSON result. Ten Node test groups passed on the tight rack, including the retained 6,000 stress shots, a full-layout JSON round trip on each recipe, all 30 nearest-neighbour contacts and rejection of a 1 µm overlap. The expanded 20-stroke worker corpus, including both 82% centre recipes and the side break, produced identical complete trace hashes in Node, Chromium, Firefox and WebKit. The warm worker round trip measured 1.73 ms median, 2.58 ms p95 and 2.81 ms maximum over 80 alternating pool/snooker full-power strokes. Packed uncompressed centre/orientation samples for the tight full-power pool break occupied 160,344 bytes.
