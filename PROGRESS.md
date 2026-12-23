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

## Next
STOPPED at the Phase 3 CHECKPOINT. Exact next step: Phase 4 (not specified yet; wait for the
user's instructions). Suggested before that: look at ?theme=christmas in a real browser
(npm run dev) and tune christmasTheme colours by eye.

## Open problems
- Hut towers (developers with 0 public commits) get no snow cap: their roof is a pitched model
  from game/assets/hutModels.ts, not a flat block, so a flat box would float or clip.
- Nothing has been checked visually in a browser; all verification is unit tests + typecheck.
- Skin tones are not in CityTheme on purpose (SKIN_TONES constant in Pedestrian.ts).
- pedestrianColorsForSeed(seed) is a standalone stream; in the city the colour picks are
  interleaved with other draws from one shared SeededRandom, so keep the draw order.
- MaterialLook fields are optional in the type; a theme that omits e.g. roughness for an
  ocean/seawall material would pass undefined to three.js (warning only).
