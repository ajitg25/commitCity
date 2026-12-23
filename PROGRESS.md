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

## Next
Phase 3 remaining: snow caps (filler roofs in InstancedBuildings.ts, towers in TowerRenderer.ts), pure placement maths in game/rendering/snowCaps.ts, tests/snowCaps.test.ts, then STOP (CHECKPOINT).

## Open problems
- getTheme() still always returns defaultTheme until christmasTheme exists.
- Skin tones are not in CityTheme on purpose (SKIN_TONES constant in Pedestrian.ts).
