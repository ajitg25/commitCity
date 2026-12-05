# City Scaling Plan

Measured on 2026-12-05 with 12 live developers.

## Expansion is automatic

`generateCityWorld` (`game/generation/CityGenerator.ts`) adds a ring whenever free plots drop below 12. No manual work, and saved plots keep their position and code (simulated up to 5,000 developers: 0 moved).

| Developers | Rings | Plots |
| --- | --- | --- |
| up to 184 | 3 | 196 |
| 200 | 4 | 312 |
| 500 | 6 | 656 |
| 1,000 | 8 | 1,080 |
| 2,000 | 12 | 2,208 |
| 5,000 | 19 | 5,184 |
| hard cap | 25 | 8,768 |

Beyond 8,768 developers no plot can be allocated.

## What breaks first: data size, not land

Each developer is about 18 KB in the roster, of which about 0.7 KB is everything except the daily calendar. The full roster is read on most page views and sent to the browser on the home and world pages.

| Developers | Roster with calendars | Without |
| --- | --- | --- |
| 12 | 0.2 MB | 9 KB |
| 200 | ~3.7 MB | ~0.14 MB |
| 1,000 | ~18 MB | ~0.7 MB |

## Plan

### Phase 1: before launch posts
- [ ] Leave `calendar` out of roster queries; load it only for a single profile (heatmap).
- [ ] When two new users claim the same plot at once, retry with the next free plot (`upsertBatchToSupabase`).
- [ ] Check current Vercel and Supabase plan limits (bandwidth, response size, log retention).

### Phase 2: around 500 developers
- [ ] Cache the roster and generated world for a short time instead of rebuilding per request.
- [ ] Paginate the leaderboard.
- [ ] Look up a single tower without loading every developer.

### Phase 3: around 1,000 to 2,000 developers
- [ ] Test frame rate and load time on a mid-range phone; add level of detail or distance culling if needed.
- [ ] Check camera range, sky, water and shadows against the larger world.

### Phase 4: before about 7,000 developers
- [ ] Raise the 25-ring cap, or split the city into regions.
