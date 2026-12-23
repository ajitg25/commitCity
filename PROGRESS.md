# PROGRESS

Branch: instabox-demo/christmas. Never push. Run `npm test` and `npm run typecheck` before each commit.

## Done
- Phase 1: tests/fixtures/defaultLook.json, pure `pickPedestrianColors(rng, palette)` /
  `pedestrianColorsForSeed(seed)` (Pedestrian.ts), tests/pedestrianColors.test.ts.
- Phase 2: game/themes/ (CityTheme, defaultTheme, resolveTheme, getTheme). Materials,
  LightingSystem, Environment, Pedestrian read from the theme; World(worldData, theme),
  Game(container, world, callbacks, { theme }); CityCanvas resolves from date + window.location.search.
  tests/themes.test.ts covers defaultTheme == fixture and resolveTheme.

- Phase 3 so far: christmasTheme (+ getTheme("christmas")); Santa hats (game/entities/santaHat.ts,
  PedestrianSystem.hatMesh, only when theme.features.santaHats) with tests/santaHats.test.ts.

- Phase 3 complete: snow caps. Pure maths + shared mesh helper in game/rendering/snowCaps.ts;
  filler roofs ("FillerSnowCaps" in InstancedBuildings.ts) and towers ("TowerSnowCaps" in
  TowerRenderer.ts, updated during the growth animation); World passes the theme to both.
  tests/snowCaps.test.ts. With defaultTheme nothing extra is built.

- Phase 4a: tower snow is now a flat square ring (createSnowRingGeometry, same one instance per
  tower and same transform as before) with a hole wider than the crown's base (TOWER_CAP_HOLE,
  CROWN_FOOTPRINT in snowCaps.ts), so the crown is not buried. The crown was not moved.

- Phase 4b: hut snow ("HutSnowCaps" in TowerRenderer): a gable-shaped prism (createHutSnowGeometry,
  hutSnowProfile in snowCaps.ts) whose underside is the roof plane and whose top is 0.05 above it,
  instanced with the hut's own matrices (so it follows growth and rotation). HUT_ROOF in
  hutModels.ts holds the roof numbers; a test checks them against hutModels.json.

- Phase 4c: lookParams moved to game/themes/materialLook.ts and now used by Materials.ts and
  Environment.ts, so an unset MaterialLook field is never passed to three.js (tests/materialLook.test.ts).
  Note: Materials.ts itself needs `document` (canvas window textures), so it is not unit-tested in node.

- Phase 5: falling snow. Pure maths in game/rendering/snowfall.ts (MAX_SNOW_FLAKES 4000,
  wrapAround, createSnowState, stepSnow; own seeded stream, no shared RNG draws), one Points object
  in game/rendering/FallingSnow.ts. World builds it only when features.fallingSnow; World.update takes
  `view {focus, reducedMotion}`; Game passes the camera position and the live
  `prefers-reduced-motion` media query. Reduced motion: no falling or sway, but flakes still re-wrap
  around the camera. tests/fallingSnow.test.ts (mocks Materials/TowerLabels because node has no canvas).
  ThemeFeatures got a new `fallingSnow` switch; the two exact `features` assertions in
  tests/themes.test.ts were extended with the new key (still exact, default all false).

- Phase 6a: tree snow (feature `treeSnow`). game/rendering/treeSnow.ts copies the foliage's
  upward-facing triangles (normal.y >= 0.35) pushed 0.045 along their normals, so it has the exact
  foliage shape for oak, pine and voxel. One InstancedMesh per variant ("TreeSnow:<variant>") reusing
  the foliage matrices. createInstancedTrees(trees, materials, resources, theme) takes the theme.

- Phase 6b: pine lights (feature `treeLights`). game/rendering/pineLights.ts picks 9 bulb spots per
  pine on the foliage's visible faces (area-weighted, 0.07 off the surface, own seeded stream per tree
  id). One InstancedMesh "PineLights" with per-instance palette colours. Shared festive materials
  (game/rendering/festiveLights.ts, `materials.festive`, created lazily, never with defaultTheme);
  LightingSystem scales them day -> night using `theme.festive` (new CityTheme.festive block:
  palette, lightDay/lightNight, starDay/starNight; kept outside `lighting` so the locked fixture is untouched).

- Phase 6c: plaza tree (feature `plazaTree`). Pure placement in game/rendering/plazaTreeLayout.ts
  (placePlazaTree: ring search around the fountain, keeps >= 0.7 from the fountain basin (r 4.65),
  inside the lawn, away from benches and the other trees; no randomness). Meshes in PlazaTree.ts:
  trunk, one InstancedMesh of 4 cone tiers, one InstancedMesh of 64 bulbs, a gold extruded star.
  Built by World via createPlazaTree. NOTE: the city has no benches at all (only a code comment
  mentions them), so `benches` in PlazaObstacles is an empty hook.

- Phase 6d: string lights (feature `stringLights`). Pure maths in stringLightsLayout.ts: same side
  of the same road line, consecutive, <= 70 apart (lit segments alternate, so same-side neighbours are
  67 apart), segment must not touch any road rect or building footprint; parabola sag (0.35..1.4),
  bulbs every ~1.6 units from the pole tops (y 4.2). One InstancedMesh "StringLights" built by
  StringLights.ts. In the generated city only the OUTER EDGE roads qualify (12 strings): inside the
  grid every same-side neighbour has a cross road between it, so those are skipped by design.

- Phase 7 (looked at it). Falling-snow flakes are now round soft sprites (DataTexture) and smaller.

- Night lights (after the InstaBox run, on a laptop with real data): the bulbs were 1-2 pixels wide from
  the overview camera, so they could not be seen. game/rendering/festiveGlow.ts adds one additive Points
  halo per light group, built from the bulbs' own positions and colours, never smaller than 5 CSS pixels.
  World calls addFestiveGlow after the lights are built; LightingSystem fades it with
  `theme.festive.glowDay/glowNight`. tests/festiveGlow.test.ts. Checked by eye: overview and zoomed in at
  night, overview by day, and the default theme at night (no change).

- Santa's sleigh (feature `santaSleigh`, after the InstaBox run): replaces the helicopter in the Christmas
  theme only. The helicopter's path maths moved unchanged into game/entities/flightRoute.ts and both use it;
  tests/helicopterRoute.test.ts holds positions recorded before the move. SantaSleigh.ts places each of the
  nine reindeer on the route separately (three InstancedMesh), plus reins, lights, Rudolph's nose and a
  sparkle trail (Points, via createGlow in festiveGlow.ts). Models: game/assets/sleighModels.ts.
  AudioSystem plays sleigh bells made in code instead of the rotor (World.aircraftSound). The loading
  screen's CSS helicopter is unchanged. Checked by eye: close up by day and night on a temporary page, and
  from the overview at night; the bells have not been listened to.

- Christmas edition of the website: lib/season/christmas.ts marks <html data-season="christmas"> before first
  paint (same rule as resolveTheme, tests/season.test.ts). CSS in app/globals.css shows the .xmas-* pieces:
  hat on the wordmark, header lights, home badge and button (components/season/Christmas.tsx), loader sleigh.
  The Christmas city opens at night. Checked by eye: home, world, leaderboard, loader, phone, default theme.

## Status: FINISHED. 125 tests pass, `npm run typecheck` clean, `npm run build` OK.

## Checked by eye (demo/03-*.png, 1440x900, headless Chromium + software WebGL, overview camera only)
- default day/night, christmas day/night. Default looks as before. Christmas: snowy ground and
  parks, snow on roofs and trees, plaza tree visible next to the fountain, round falling flakes,
  cold night sky, no obvious floating or clipping at that distance.
- Console, both themes, identical: only two warnings (THREE.Clock deprecated, PCFSoftShadowMap
  removed). No errors, and Christmas adds none.

## NOT checked by eye
- Close-ups: crown ring, hut roof snow, perimeter string lights, flake density.
- Reduced-motion in a real browser (unit-tested only). Other cities, mobile, real data.

## How the city was loaded
`/world` cannot show a city here: with no env/Supabase the database has no developers, so
`TowerRenderer` crashes with an empty tower list ("Cannot read properties of undefined
(reading 'instanceMatrix')", applyInstanceTransforms, podiumMesh never built when count is 0).
That bug is pre-existing (same code at e9107d9), also with the default theme, and I did not fix it.
No env files were created. For the screenshots I used a temporary page (app/zz-harness, NOT
committed, deleted) that mounts Game with mock developers (tests/fixtures), 1 in 9 made a hut.
Dev server stopped.

## Open problems
- Empty-city crash above (needs a guard in TowerRenderer when towers.length is 0).
- String lights only appear on the outer-edge roads (12 strings, 67 units long each); inside the
  grid same-side neighbours always have a cross road between them.
- The city has no benches; PlazaObstacles.benches is an empty hook.
- Tests that checked `features` exactly (tests/themes.test.ts) were extended with each new switch
  (still exact, default all false); no assertion was removed or loosened.
- Skin tones are not in CityTheme on purpose (SKIN_TONES in Pedestrian.ts).
- pedestrianColorsForSeed(seed) is a standalone stream; in the city colour picks are interleaved
  with other draws from one shared SeededRandom, so keep the draw order.
- Materials.ts / TowerLabels need `document`, so World-level tests mock them.
