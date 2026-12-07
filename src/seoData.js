export const DEFAULT_SITE_ORIGIN = "https://miapaprikapage.vercel.app";

export const ROUTE_SEO = {
  "/": {
    title: "Mia Paprika — Live2D VTuber Model Artist & Character Illustrator",
    description:
      "Official portfolio and commission hub for Mia Paprika — specialist in Live2D VTuber model PSD art, Live2D rigging with SrCalabazaVT, and character illustrations. English & Spanish welcome.",
    ogType: "website",
    ogImageKey: "figma/hero-background.webp",
    robots: "index, follow, max-image-preview:large, max-snippet:-1",
    chunkMatch: "Home-",
    lcpPreloads: [
      {
        key: "figma/hero-background.webp",
        srcSetKeys: [
          { key: "figma/hero-background-768w.webp", width: 768 },
          { key: "figma/hero-background-1080w.webp", width: 1080 },
          { key: "figma/hero-background.webp", width: 1920 },
        ],
        sizes: "100vw",
      },
      {
        key: "videos/showcase-1-poster.webp",
        srcSetKeys: [
          { key: "videos/showcase-1-poster-480w.webp", width: 480 },
          { key: "videos/showcase-1-poster-768w.webp", width: 768 },
          { key: "videos/showcase-1-poster.webp", width: 1280 },
        ],
        sizes: "(max-width: 767px) 100vw, 75vw",
      },
    ],
  },
  "/commissions": {
    title: "VTuber Model & Illustration Commissions — Mia Paprika",
    description:
      "Detailed Live2D VTuber model art ($1,700–$3,000+ USD), Live2D rigging tiers with SrCalabazaVT ($1,000–$3,500+ USD), Art + Rig bundles, add-ons, and character illustrations ($70–$600+ USD).",
    ogType: "website",
    ogImageKey: "figma/comm-mia-full.webp",
    robots: "index, follow, max-image-preview:large, max-snippet:-1",
    chunkMatch: "Commissions-",
    lcpPreloads: [
      {
        key: "figma/comm-hero-bg.webp",
      },
      {
        key: "figma/comm-mia-full.webp",
        srcSetKeys: [
          { key: "figma/comm-mia-full-384w.webp", width: 384 },
          { key: "figma/comm-mia-full-512w.webp", width: 512 },
          { key: "figma/comm-mia-full-768w.webp", width: 768 },
          { key: "figma/comm-mia-full-1024w.webp", width: 1024 },
          { key: "figma/comm-mia-full.webp", width: 1400 },
        ],
        sizes: "(max-width: 767px) 144px, 540px",
      },
    ],
  },
  "/portfolio": {
    title: "Portfolio & Client Showcase — Mia Paprika",
    description:
      "Explore Mia Paprika's Live2D VTuber showcase animations, featured illustrations, and 51+ commissioned VTuber client character sheets from 2021 to 2026.",
    ogType: "website",
    ogImageKey: "figma/portfolio-1.webp",
    robots: "index, follow, max-image-preview:large, max-snippet:-1",
    chunkMatch: "Portfolio-",
    lcpPreloads: [{ key: "videos/showcase-1-poster.webp" }],
  },
  "/terms": {
    title: "Terms and Conditions & Commission Guidelines — Mia Paprika",
    description:
      "Commission Terms of Service for Mia Paprika and Live2D rigger SrCalabazaVT: deposits, payment plans (PayPal, Wise & USDT 10% off), turnaround times, revisions, delivery, and commercial licensing.",
    ogType: "website",
    ogImageKey: "figma/terms-hero-bg.webp",
    robots: "index, follow, max-image-preview:large, max-snippet:-1",
    chunkMatch: "Terms-",
    lcpPreloads: [
      {
        key: "figma/terms-hero-bg.webp",
        srcSetKeys: [
          { key: "figma/terms-hero-bg-768w.webp", width: 768 },
          { key: "figma/terms-hero-bg-1080w.webp", width: 1080 },
          { key: "figma/terms-hero-bg.webp", width: 1920 },
        ],
        sizes: "100vw",
      },
    ],
  },
  "/admin": {
    title: "Admin CMS — Mia Paprika",
    description: "Private content management panel for Mia Paprika.",
    ogType: "website",
    ogImageKey: "figma/hero-background.webp",
    robots: "noindex, nofollow, noarchive",
    lcpPreloads: [],
  },
  "/admin/preview": {
    title: "Preview Mode — Mia Paprika CMS",
    description: "Private draft preview for Mia Paprika.",
    ogType: "website",
    ogImageKey: "figma/hero-background.webp",
    robots: "noindex, nofollow, noarchive",
    lcpPreloads: [],
  },
};

export const SOCIAL_URLS = [
  "https://www.twitch.tv/miapaprika",
  "https://discord.com/users/764920341494759425",
  "https://twitter.com/MiaPaprika",
  "https://www.youtube.com/channel/UCOL0LMgV0xYA6-QCTErpuGQ",
  "https://ko-fi.com/miapaprika",
  "https://vgen.co/MiaPaprika",
  "https://www.pixiv.net/en/users/67165832",
];

/** Builds route-specific schema.org `@graph` JSON-LD usable identically at build time and runtime. */
export function buildStructuredData(pathname, origin, mediaResolve) {
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/u, "");
  const pageUrl = `${origin}${cleanPath}`;
  const personId = `${origin}/#person`;
  const websiteId = `${origin}/#website`;
  const serviceId = `${origin}/commissions#service`;
  const meta = ROUTE_SEO[cleanPath] || ROUTE_SEO["/"];

  const baseNodes = [
    {
      "@type": "WebSite",
      "@id": websiteId,
      name: "Mia Paprika",
      url: origin,
      inLanguage: ["en", "es"],
      publisher: { "@id": personId },
      potentialAction: {
        "@type": "CommunicateAction",
        target: `${origin}/#contact`,
        name: "Request a Commission",
      },
    },
    {
      "@type": "Person",
      "@id": personId,
      name: "Mia Paprika",
      url: origin,
      image: mediaResolve("figma/comm-mia-full.webp"),
      email: "mailto:miapaprikacontact@gmail.com",
      jobTitle: "Live2D VTuber Model Artist & Character Illustrator",
      description:
        "Character artist specializing in layered Live2D VTuber model PSD artwork, character design, and high-resolution digital illustrations.",
      knowsLanguage: ["en", "es"],
      sameAs: SOCIAL_URLS,
    },
  ];

  if (cleanPath === "/") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        ...baseNodes,
        {
          "@type": "WebPage",
          "@id": `${pageUrl}#webpage`,
          url: pageUrl,
          name: meta.title,
          description: meta.description,
          isPartOf: { "@id": websiteId },
          about: { "@id": personId },
          primaryImageOfPage: {
            "@type": "ImageObject",
            url: mediaResolve("figma/hero-background.webp"),
          },
        },
        {
          "@type": "ProfessionalService",
          "@id": serviceId,
          name: "Mia Paprika Live2D & Illustration Commissions",
          url: `${origin}/commissions`,
          provider: { "@id": personId },
          areaServed: "Worldwide",
          availableLanguage: ["English", "Spanish"],
          priceRange: "$70 - $6,500+ USD",
        },
      ],
    };
  }

  if (cleanPath === "/commissions") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        ...baseNodes,
        {
          "@type": "WebPage",
          "@id": `${pageUrl}#webpage`,
          url: pageUrl,
          name: meta.title,
          description: meta.description,
          isPartOf: { "@id": websiteId },
          breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${pageUrl}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
            { "@type": "ListItem", position: 2, name: "Commissions", item: pageUrl },
          ],
        },
        {
          "@type": "Service",
          "@id": serviceId,
          name: "Live2D VTuber Model Art, Rigging & Character Illustrations",
          provider: { "@id": personId },
          serviceType: "Digital Art & Live2D VTuber Modeling",
          areaServed: "Worldwide",
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Commission Price Catalog",
            itemListElement: [
              {
                "@type": "Offer",
                name: "Live2D Model Art Only (Fullbody PSD)",
                price: "3000",
                priceCurrency: "USD",
                url: `${pageUrl}#vtuber-models`,
              },
              {
                "@type": "Offer",
                name: "Live2D Model Art Only (Halfbody PSD)",
                price: "1700",
                priceCurrency: "USD",
                url: `${pageUrl}#vtuber-models`,
              },
              {
                "@type": "AggregateOffer",
                name: "Live2D Rigging Only (Starter / Balanced / Complete by SrCalabazaVT)",
                lowPrice: "1000",
                highPrice: "3500",
                priceCurrency: "USD",
                url: `${pageUrl}#vtuber-models`,
              },
              {
                "@type": "AggregateOffer",
                name: "Live2D Model Art + Rigging Bundle",
                lowPrice: "2700",
                highPrice: "6500",
                priceCurrency: "USD",
                url: `${pageUrl}#vtuber-models`,
              },
              {
                "@type": "AggregateOffer",
                name: "Character Illustrations (Portrait, Half-Body, Full-Body)",
                lowPrice: "70",
                highPrice: "600",
                priceCurrency: "USD",
                url: `${pageUrl}#illustrations`,
              },
            ],
          },
        },
      ],
    };
  }

  if (cleanPath === "/portfolio") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        ...baseNodes,
        {
          "@type": "CollectionPage",
          "@id": `${pageUrl}#webpage`,
          url: pageUrl,
          name: meta.title,
          description: meta.description,
          isPartOf: { "@id": websiteId },
          creator: { "@id": personId },
          breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${pageUrl}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
            { "@type": "ListItem", position: 2, name: "Portfolio", item: pageUrl },
          ],
        },
      ],
    };
  }

  if (cleanPath === "/terms") {
    return {
      "@context": "https://schema.org",
      "@graph": [
        ...baseNodes,
        {
          "@type": "WebPage",
          "@id": `${pageUrl}#webpage`,
          url: pageUrl,
          name: meta.title,
          description: meta.description,
          isPartOf: { "@id": websiteId },
          breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${pageUrl}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
            { "@type": "ListItem", position: 2, name: "Terms and Conditions", item: pageUrl },
          ],
        },
        {
          "@type": "FAQPage",
          "@id": `${pageUrl}#faq`,
          mainEntity: [
            {
              "@type": "Question",
              name: "What payment methods and discounts does Mia Paprika accept?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Payments are accepted via PayPal, Wise, or stablecoins such as USDT. A 10% discount applies to payments via Wise or USDT, and payment plans up to 4 installments are available after a 50% waitlist deposit.",
              },
            },
            {
              "@type": "Question",
              name: "What are the typical commission turnaround times?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Illustrations take 2–6 days, Live2D Art or Rig Only takes around 2 months each (rigging 1–3 months by complexity), and a full Live2D Model (Art + Rig) typically takes 3–4+ months.",
              },
            },
            {
              "@type": "Question",
              name: "Are Live2D VTuber models cleared for streaming monetization?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Yes. Live2D models include usage rights for monetized content creation such as VTubing and streaming. Additional commercial licensing (merchandise, ads, sponsors) is available. No AI training, NFTs, or .cmo3 source files are permitted.",
              },
            },
          ],
        },
      ],
    };
  }

  return { "@context": "https://schema.org", "@graph": baseNodes };
}
