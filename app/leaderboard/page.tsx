import Link from "next/link";
import { Building2, Compass, Globe2, Trophy } from "lucide-react";
import { Navbar } from "@/components/navigation/Navbar";
import { CITIES } from "@/constants/cities";
import { generateCityWorld } from "@/game/generation/CityGenerator";
import { getBuildingTier } from "@/lib/calculations/buildingTier";
import type { TowerData } from "@/types/developer";

interface LeaderboardPageProps {
  searchParams: Promise<{ city?: string }>;
}

export default async function LeaderboardPage({
  searchParams,
}: LeaderboardPageProps) {
  const params = await searchParams;
  const selectedCity = params.city ?? "all";

  const worlds = CITIES.map((city) => generateCityWorld({ cityId: city.id }));
  const allTowers: TowerData[] = worlds.flatMap((w) => w.towers);

  const filteredTowers = (
    selectedCity === "all"
      ? allTowers
      : allTowers.filter((t) => t.developer.cityId === selectedCity)
  )
    .slice()
    .sort((a, b) => b.developer.publicCommits - a.developer.publicCommits)
    .slice(0, 50);

  const cityRankings = worlds
    .map((w) => ({
      city: w.config,
      towers: w.stats.towerCount,
      commits: w.stats.totalCommits,
      tallest: Math.max(...w.towers.map((t) => t.virtualHeight)),
    }))
    .sort((a, b) => b.commits - a.commits);

  return (
    <div className="min-h-screen bg-[#070d1a] text-slate-100">
      <Navbar activeRoute="leaderboard" />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>2026 CommitCity Rankings</span>
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">
              Tallest Towers & Top Cities
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Ranked by 2026 public commit volume and logarithmic virtual tower
              height (sample city dataset).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Link
              href="/leaderboard"
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                selectedCity === "all"
                  ? "bg-sky-500 text-slate-950"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              All Cities
            </Link>
            {CITIES.map((city) => (
              <Link
                key={city.id}
                href={`/leaderboard?city=${city.id}`}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCity === city.id
                    ? "bg-sky-500 text-slate-950"
                    : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {city.name}
              </Link>
            ))}
          </div>
        </div>

        {/* City Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cityRankings.map((entry, idx) => (
            <Link
              key={entry.city.id}
              href={`/world?city=${entry.city.id}`}
              className="group rounded-2xl border border-slate-400/15 bg-[#0b1428] p-4 transition hover:border-sky-400/40 hover:bg-[#0e1a33]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <Globe2 className="h-3.5 w-3.5" />
                  #{idx + 1} {entry.city.countryCode}
                </span>
                <span className="font-mono text-xs text-amber-300">
                  Max {entry.tallest.toFixed(1)}m
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-white group-hover:text-sky-300">
                {entry.city.name}
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-400">
                {entry.commits.toLocaleString()} commits • {entry.towers} towers
              </p>
            </Link>
          ))}
        </section>

        {/* Developer Tower Table */}
        <section className="overflow-hidden rounded-3xl border border-slate-400/20 bg-[#0b1428] shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-400/15 bg-slate-900/70 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5">Rank</th>
                  <th className="px-4 py-3.5">Developer</th>
                  <th className="px-4 py-3.5">City & Plot</th>
                  <th className="px-4 py-3.5">Tier</th>
                  <th className="px-4 py-3.5 text-right">2026 Commits</th>
                  <th className="px-4 py-3.5 text-right">Height</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-400/10">
                {filteredTowers.map((tower, idx) => {
                  const tier = getBuildingTier(tower.developer.publicCommits);
                  return (
                    <tr
                      key={tower.id}
                      className="transition hover:bg-slate-800/45"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-300">
                        #{idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/developer/${encodeURIComponent(
                            tower.developer.username
                          )}?city=${encodeURIComponent(tower.developer.cityId)}`}
                          className="flex items-center gap-3 hover:text-sky-300"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={tower.developer.avatarUrl}
                            alt={tower.developer.username}
                            className="h-9 w-9 rounded-xl border border-white/10 bg-slate-900"
                          />
                          <div>
                            <p className="font-semibold text-white">
                              {tower.developer.displayName}
                            </p>
                            <p className="font-mono text-xs text-sky-300">
                              @{tower.developer.username}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-slate-200">
                          {tower.developer.cityName}
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {tower.plotCode}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-slate-950"
                          style={{ backgroundColor: tier.badgeColor }}
                        >
                          <Building2 className="h-3 w-3" />
                          Tier {tower.tier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-white">
                        {tower.developer.publicCommits.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-amber-300">
                        {tower.virtualHeight.toFixed(1)}m
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/world?city=${encodeURIComponent(
                            tower.developer.cityId
                          )}&focus=${encodeURIComponent(
                            tower.developer.username
                          )}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          <span>Fly</span>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
