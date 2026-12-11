import type { FaqItem } from "@/lib/seo/faq-data";

export const YEAR_IN_REVIEW_FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "What is a GitHub Year in Review?",
    answer:
      "A GitHub Year in Review is a summary of what you built over the year: total commits, your longest contribution streak, your most-used language and your most active repository. Gitropolis builds yours from public 2026 GitHub activity and shows it as a 3D tower, a contribution heatmap and a shareable PNG card.",
  },
  {
    question: "How do I get my GitHub Year in Review for 2026?",
    answer:
      "Type any public GitHub username into the search box on this page. Gitropolis fetches the public 2026 contribution data and opens your recap at /developer/<username>/2026. No login, OAuth grant or signup is required.",
  },
  {
    question: "Does the year in review include private repository commits?",
    answer:
      "No. Tower height, rank and streaks use public 2026 activity only. Gitropolis never asks for private repository scopes, so private contributions cannot raise your public rank or tower height.",
  },
  {
    question: "How is the longest streak calculated?",
    answer:
      "The longest streak is the greatest number of consecutive calendar days with at least one public contribution inside the 2026 window. It is computed from the same public contribution calendar that powers the heatmap on your profile.",
  },
  {
    question: "How is my top language chosen?",
    answer:
      "Gitropolis reports your primary public language from your non-fork public repositories, alongside your most active public repository. Forks are excluded so the result reflects code you wrote.",
  },
  {
    question: "Can I share or download my year in review?",
    answer:
      "Yes. Every profile has Share on X, Copy Image, native mobile sharing and a PNG download of a 1200x630 tower card.",
  },
  {
    question: "How often does my recap update?",
    answer:
      "Profiles use a 15-minute cache window. Searching your username again after that, or requesting a manual refresh, updates your commit count and grows your tower on the same plot.",
  },
  {
    question: "Is Gitropolis an alternative to GitHub's own year-in-review?",
    answer:
      "It covers the same idea with a different approach: it keeps your tower in a persistent shared 3D city with a leaderboard, tiers and a share card, instead of a one-off graphic. See the GitHub Wrapped alternatives comparison for details.",
  },
];

export const STATS_FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Where do the Gitropolis statistics come from?",
    answer:
      "Every number on this page is computed live from the Gitropolis database: developers whose public GitHub usernames have been searched, their towers, and their public 2026 commit totals. Nothing is estimated or sampled from outside sources.",
  },
  {
    question: "Do these statistics represent all GitHub developers?",
    answer:
      "No. They describe only the developers who have been searched on Gitropolis, so languages, tiers and heights reflect that group and not GitHub as a whole.",
  },
  {
    question: "What does 'verified from live synced users' mean?",
    answer:
      "Total commits represented includes every tower. The verified figure counts only profiles that were synced from live GitHub data, as opposed to placeholder or seeded records.",
  },
  {
    question: "How is tower height measured?",
    answer:
      "Virtual height in meters is H = 5 + 7.2 * (log10(commits + 1) ^ 1.65) using public 2026 commits. The logarithmic curve keeps small contributors visible while very active developers still stand out.",
  },
  {
    question: "What are the city districts and tiers?",
    answer:
      "Towers are placed on concentric rings across four districts and graded into five architectural tiers, from Tier 1 Starter Cottage to Tier 5 Skyline Monument. The breakdown above shows how many towers sit in each.",
  },
  {
    question: "Are country or city location statistics available?",
    answer:
      "No. Gitropolis does not store country or home-city metadata for developers, so geographic breakdowns are intentionally not published.",
  },
  {
    question: "How often is this report refreshed?",
    answer:
      "The page is rendered on every request from the live database. Individual developer profiles refresh on a 15-minute cache window, so totals move as people search and revisit.",
  },
];

export const ALTERNATIVES_FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "What is the best free GitHub Wrapped alternative?",
    answer:
      "It depends on what you want. Gitropolis suits people who want a recap with rank, tiers and a share card in a shared, explorable 3D city. GitHub's own Skyline is better if you want a 3D-printable model of your contribution graph. Profile README stats cards suit people who want a small badge embedded in their README.",
  },
  {
    question: "Does Gitropolis need a login?",
    answer:
      "Not to get your Wrapped: you enter a public username and it reads public contribution data only, with no login or signup. GitHub sign-in is only needed if you want to post in City Chat or leave a guestbook note.",
  },
  {
    question: "Can I see someone else's GitHub Wrapped?",
    answer:
      "On Gitropolis, yes: any public username works, so you can look up teammates or open-source maintainers and compare towers on the leaderboard.",
  },
  {
    question: "Does Gitropolis count private contributions?",
    answer:
      "No. Only public 2026 activity counts, which keeps every tower verifiable by anyone.",
  },
  {
    question: "How is Gitropolis different from GitHub Skyline?",
    answer:
      "GitHub Skyline turns a contribution graph into a 3D model you can view or print. Gitropolis turns public commit totals into a tower placed in a shared city with a leaderboard, tiers and a share card.",
  },
];

export const CITY_CHAT_FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "What is City Chat in Gitropolis?",
    answer:
      "City Chat is one live chat room for every developer in Gitropolis. It opens as a see-through panel over the 3D city, so the city keeps moving while you talk. Anyone can read it; signing in with GitHub lets you post.",
  },
  {
    question: "Who can post in City Chat?",
    answer:
      "Only people who sign in with GitHub. To keep spam bots out, the GitHub account must be at least 30 days old, links are only allowed from accounts older than 6 months, and there is a short limit on how fast you can send messages.",
  },
  {
    question: "What is a tower guestbook?",
    answer:
      "Every developer tower in Gitropolis has a guestbook. Hover any tower in the 3D city to see 'Leave a note for @username', click it, and a book opens where you can leave that developer a note. Notes also appear at the top of each developer's /developer/<username>/2026 profile.",
  },
  {
    question: "How many notes can I leave on one tower?",
    answer:
      "One note per person per tower, so every note counts. You can leave a note on as many different towers as you like.",
  },
  {
    question: "Are chat messages and guestbook notes public?",
    answer:
      "Yes. City Chat messages and guestbook notes are public and can be read by anyone, including people who are not signed in. Do not share anything private in them.",
  },
  {
    question: "Do I need to search my username before I can chat?",
    answer:
      "No. When you sign in with GitHub for the first time, Gitropolis builds your tower automatically, the same way a username search does, so you show up on the skyline and the leaderboard.",
  },
  {
    question: "Does signing in give Gitropolis access to my repositories?",
    answer:
      "No. GitHub sign-in is only used to know who is posting. Gitropolis never asks for repository access, and getting your GitHub Wrapped still needs no login at all.",
  },
  {
    question: "Can I use emojis?",
    answer:
      "Yes. On phones, use your keyboard's emojis. On laptops and desktops, click the smiley button next to the message box to pick one.",
  },
];
