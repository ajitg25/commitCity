export interface FaqItem {
  question: string;
  answer: string;
}

export interface HowToStepItem {
  name: string;
  text: string;
  url?: string;
}

export const GITROPOLIS_FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "How do I get my 2026 GitHub Wrapped in Gitropolis without logging in?",
    answer:
      "You do not need GitHub OAuth or an account. Enter any public GitHub username on Gitropolis or visit /github-wrapped-2026 to retrieve your 2026 public commits, generate your 3D tower in the global metropolis, and download or share your 1200x630 wrap card on X.",
  },
  {
    question: "How is my Gitropolis tower height calculated?",
    answer:
      "Gitropolis calculates virtual tower height from your 2026 public GitHub commits using the power-log formula H = 5 + 7.2 * (log10(commits + 1) ^ 1.65). Emerging contributors start as cozy 1-3 story cottages while prolific builders soar into Tier 4 and Tier 5 skyscrapers.",
  },
  {
    question: "Are private GitHub repository commits counted toward tower height?",
    answer:
      "No. Tower height and leaderboard rankings use public 2026 commits only. Private repository contributions are excluded so every developer is compared fairly on public work.",
  },
  {
    question: "Does my persistent plot change when my commit count grows?",
    answer:
      "No. Once Gitropolis assigns your persistent plot code (such as GLB-R02-INNOVATION-000048), your plot coordinates remain locked in the database. When your 2026 commits increase, your tower grows taller in-place on the exact same plot.",
  },
  {
    question: "How can I share my 2026 GitHub Wrapped card on X?",
    answer:
      "Open your developer tower panel in the 3D World Explorer or visit /developer/<your-username> and click Share on X, Copy Image, or Download Card to export your custom 1200x630 PNG tower card.",
  },
  {
    question: "How does Gitropolis scale as thousands of developers join?",
    answer:
      "The global city expands outward in concentric rings around the central civic plaza. Whenever active rings approach capacity, new outer rings open automatically without shifting any existing developer plots.",
  },
];

export const GITROPOLIS_HOWTO_STEPS: readonly HowToStepItem[] = [
  {
    name: "Enter any public GitHub username",
    text: "Type your GitHub username on Gitropolis or /github-wrapped-2026 with zero OAuth login required.",
    url: "/github-wrapped-2026",
  },
  {
    name: "Claim your persistent plot and 2026 3D tower",
    text: "Gitropolis verifies your 2026 public commit count, assigns an immutable plot ID in one of four districts, and builds your procedural 3D skyscraper.",
    url: "/world",
  },
  {
    name: "Explore the skyline and share your 2026 GitHub Wrapped card",
    text: "Fly through the 3D city using Orbit, Free-Flight Drone, or Skyline Tour mode, and share or download your 1200x630 PNG tower card for X.",
    url: "/leaderboard",
  },
];
