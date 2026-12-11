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
    question: "What is GitHub Wrapped 2026?",
    answer:
      "GitHub Wrapped 2026 is an annual coding recap of your 2026 public GitHub commits, activity streaks, primary programming language, and top repository. Instead of a static slide deck, Gitropolis turns your 2026 public GitHub activity into a virtual skyscraper inside a shared 3D developer city.",
  },
  {
    question: "How can I see my GitHub Wrapped?",
    answer:
      "Enter any public GitHub username in the search bar on Gitropolis or /github-wrapped-2026. Gitropolis fetches your 2026 public GitHub commit stats, builds your virtual 3D tower on a persistent city plot, and opens your shareable /developer/<username>/2026 profile in seconds.",
  },
  {
    question: "How does Gitropolis work?",
    answer:
      "Gitropolis retrieves your 2026 public GitHub commit totals, determines an architectural tier (Tier 1 Starter Cottage through Tier 5 Skyline Monument), assigns an immutable concentric-ring plot ID across four city districts, and renders your tower inside an interactive Three.js 3D metropolis alongside other builders.",
  },
  {
    question: "How is tower height calculated?",
    answer:
      "Virtual tower height in meters is computed from your 2026 public GitHub commits using the power-log formula H = 5 + 7.2 * (log10(commits + 1) ^ 1.65). This keeps early contributors visible as 1–3 story workshops while prolific builders soar into supertall monuments.",
  },
  {
    question: "Does Gitropolis require GitHub login?",
    answer:
      "No, not to get your GitHub Wrapped. Looking up any public GitHub username needs no login, password or signup and reads only public contribution data. GitHub sign-in is optional and only needed to post in City Chat or leave a note in a tower guestbook; it never asks for repository access.",
  },
  {
    question: "Can I chat with other developers on Gitropolis?",
    answer:
      "Yes. City Chat is one live chat room for every developer in the city. Open it from the homepage, the navbar or the 3D world; anyone can read it, and signing in with GitHub lets you post. See /city-chat.",
  },
  {
    question: "Can I leave a note for a developer?",
    answer:
      "Yes. Every tower has a guestbook. Hover a tower in the 3D world to see 'Leave a note for @username', click it, and write one note. Notes also appear on that developer's /developer/<username>/2026 profile.",
  },
  {
    question: "Does it access private repositories?",
    answer:
      "No. Tower heights, rankings, and architectural tiers strictly use public 2026 GitHub commits and public profile metadata. Gitropolis never requests private repository access scopes and excludes private commits from tower height calculations.",
  },
  {
    question: "How frequently are statistics updated?",
    answer:
      "Saved developer profiles use a 15-minute cache freshness window on Gitropolis. Revisiting your profile or searching your username after 15 minutes (or requesting an explicit refresh via ?refresh=1) updates your 2026 commit count and grows your tower in-place on your existing plot.",
  },
  {
    question: "Can I share my tower?",
    answer:
      "Yes. Every developer profile at /developer/<username>/2026 includes a Share on X button, one-click Copy Image to clipboard on larger screens, direct PNG Download Card export, native mobile Web Share support, and a dynamic 1200x630 Open Graph preview card.",
  },
  {
    question: "Can I compare my tower with a friend?",
    answer:
      "Yes. Search any friend's GitHub username in the 3D World Explorer or on the 2026 Global Leaderboard (/leaderboard) to compare virtual height in meters, architectural tier, city rank, public commit totals, primary language, and district placement.",
  },
  {
    question: "What happens to my tower next year?",
    answer:
      "Your assigned 2026 plot ID (such as GLB-R02-INNOVATION-000048) remains locked to your developer record in PostgreSQL, and your 2026 recap stays reachable under its permanent /developer/<username>/2026 URL as the platform preserves annual editions.",
  },
];

export const GITROPOLIS_HOWTO_STEPS: readonly HowToStepItem[] = [
  {
    name: "Enter any public GitHub username",
    text: "Search your GitHub username on Gitropolis or /github-wrapped-2026 with zero OAuth login required.",
    url: "/github-wrapped-2026",
  },
  {
    name: "Claim your persistent plot and 2026 3D tower",
    text: "Gitropolis retrieves your 2026 public commit count, assigns an immutable plot ID in one of four districts, and generates your procedural 3D skyscraper.",
    url: "/world",
  },
  {
    name: "Explore the city and share your 2026 tower card",
    text: "Fly through the 3D metropolis in Orbit, Drone, or Skyline Tour mode, compare rankings on /leaderboard, and share your 2026 developer wrap card on X.",
    url: "/leaderboard",
  },
];
