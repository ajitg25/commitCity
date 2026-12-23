# PROGRESS

Branch: instabox-demo/christmas. Never push. Run `npm test` and `npm run typecheck` before each commit.

## Done
- Phase 1: tests/fixtures/defaultLook.json, pure `pickPedestrianColors(rng, palette)` /
  `pedestrianColorsForSeed(seed)` (Pedestrian.ts), tests/pedestrianColors.test.ts.
- Phase 2: game/themes/ (CityTheme, defaultTheme, resolveTheme, getTheme). Materials,
  LightingSystem, Environment, Pedestrian read from the theme; World(worldData, theme),
  Game(container, world, callbacks, { theme }); CityCanvas resolves from date + window.location.search.
  tests/themes.test.ts covers defaultTheme == fixture and resolveTheme.

## Next
Phase 3 (in progress): christmasTheme done; Santa hats, then snow caps (filler roofs, towers).

## Open problems
- getTheme() still always returns defaultTheme until christmasTheme exists.
- Skin tones are not in CityTheme on purpose (SKIN_TONES constant in Pedestrian.ts).
