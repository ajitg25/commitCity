import {
  GITROPOLIS_FAQ_ITEMS,
  GITROPOLIS_HOWTO_STEPS,
  type FaqItem,
  type HowToStepItem,
} from "@/lib/seo/faq-data";
import { PRODUCT_HUNT_URL } from "@/lib/launch/productHunt";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export function createWebSiteSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["GitHub Wrapped 2026", "Gitropolis 2026"],
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/developer/{search_term_string}/2026`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function createOrganizationSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon-512`,
    founder: {
      "@type": "Person",
      name: "Ajit J Gupta",
      url: "https://x.com/unfiltered_ajit",
    },
    sameAs: [
      "https://x.com/unfiltered_ajit",
      "https://github.com/ajitg25",
      PRODUCT_HUNT_URL,
    ],
  };
}

export function createSoftwareAppSchema(options?: {
  name?: string;
  url?: string;
  description?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: options?.name ?? `${SITE_NAME} — 2026 GitHub Wrapped & 3D Developer City`,
    alternateName: ["Gitropolis", "Gitropolis 2026", "2026 GitHub Wrapped"],
    url: options?.url ?? SITE_URL,
    description: options?.description ?? SITE_DESCRIPTION,
    applicationCategory: "DeveloperApplication",
    applicationSubCategory: "3D GitHub Contribution Visualizer",
    operatingSystem: "Any (Web Browser)",
    inLanguage: "en",
    isAccessibleForFree: true,
    browserRequirements: "Requires WebGL and JavaScript",
    screenshot: `${SITE_URL}/opengraph-image`,
    featureList: [
      "Free 2026 GitHub Wrapped with no OAuth login required",
      "Procedural Three.js 3D city with Orbit, Free-Flight Drone, and Skyline Tour modes",
      "Persistent developer plots and logarithmic tower height scaling",
      "Downloadable PNG tower share card and X Open Graph preview",
      "Global 2026 GitHub developer leaderboard and live city statistics",
    ],
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    creator: {
      "@type": "Person",
      name: "Ajit J Gupta",
      url: "https://x.com/unfiltered_ajit",
    },
  };
}

export const createWebAppSchema = createSoftwareAppSchema;

export function createFaqSchema(items: readonly FaqItem[] = GITROPOLIS_FAQ_ITEMS) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function createHowToSchema(
  steps: readonly HowToStepItem[] = GITROPOLIS_HOWTO_STEPS
) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to generate your free 2026 GitHub Wrapped tower in Gitropolis",
    description:
      "Turn your 2026 public GitHub commits into a 3D skyscraper in Gitropolis without logging in and share your tower card on X.",
    totalTime: "PT30S",
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.name,
      text: step.text,
      ...(step.url ? { url: `${SITE_URL}${step.url}` } : {}),
    })),
  };
}

export function createBreadcrumbSchema(
  crumbs: ReadonlyArray<{ name: string; path: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: crumb.name,
      item: `${SITE_URL}${crumb.path}`,
    })),
  };
}

export function createProfileSchema(options: {
  username: string;
  displayName: string;
  description: string;
  avatarUrl: string;
  githubUrl: string;
  profilePath: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${SITE_URL}${options.profilePath}`,
    name: `${options.displayName} (@${options.username}) — 2026 GitHub Wrapped · Gitropolis`,
    description: options.description,
    mainEntity: {
      "@type": "Person",
      name: options.displayName,
      alternateName: `@${options.username}`,
      image: options.avatarUrl,
      sameAs: [options.githubUrl],
    },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
