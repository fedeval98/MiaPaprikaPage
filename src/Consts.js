const MEDIA_BASE_URL = (import.meta.env?.VITE_MEDIA_URL ?? "").replace(/\/+$/u, "");
const CMS_API_URL = (import.meta.env?.VITE_CMS_API_URL ?? "").trim().replace(/\/+$/u, "");

const isVideoKey = (value) => /\.(?:mp4|webm|mov)(?:$|\?)/iu.test(value);

const RESPONSIVE_VARIANTS = {
  "figma/hero-background.webp": [
    { key: "figma/hero-background-768w.webp", width: 768 },
    { key: "figma/hero-background-1080w.webp", width: 1080 },
    { key: "figma/hero-background.webp", width: 1920 },
  ],
  "figma/terms-hero-bg.webp": [
    { key: "figma/terms-hero-bg-768w.webp", width: 768 },
    { key: "figma/terms-hero-bg-1080w.webp", width: 1080 },
    { key: "figma/terms-hero-bg.webp", width: 1920 },
  ],
  "figma/comm-illus-bg.webp": [
    { key: "figma/comm-illus-bg-768w.webp", width: 768 },
    { key: "figma/comm-illus-bg.webp", width: 1920 },
  ],
  "figma/status-tombstone.webp": [
    { key: "figma/status-tombstone-480w.webp", width: 480 },
    { key: "figma/status-tombstone-640w.webp", width: 640 },
    { key: "figma/status-tombstone.webp", width: 1220 },
  ],
  "figma/portfolio-1.webp": [
    { key: "figma/portfolio-1-280w.webp", width: 280 },
    { key: "figma/portfolio-1-768w.webp", width: 768 },
    { key: "figma/portfolio-1.webp", width: 1200 },
  ],
  "figma/portfolio-2.webp": [
    { key: "figma/portfolio-2-280w.webp", width: 280 },
    { key: "figma/portfolio-2-768w.webp", width: 768 },
    { key: "figma/portfolio-2.webp", width: 1600 },
  ],
  "figma/portfolio-3.webp": [
    { key: "figma/portfolio-3-280w.webp", width: 280 },
    { key: "figma/portfolio-3-768w.webp", width: 768 },
    { key: "figma/portfolio-3.webp", width: 1600 },
  ],
  "figma/portfolio-4.webp": [
    { key: "figma/portfolio-4-280w.webp", width: 280 },
    { key: "figma/portfolio-4-768w.webp", width: 768 },
    { key: "figma/portfolio-4.webp", width: 1200 },
  ],
  "figma/main-logo.webp": [
    { key: "figma/main-logo-280w.webp", width: 280 },
    { key: "figma/main-logo-384w.webp", width: 384 },
    { key: "figma/main-logo.webp", width: 700 },
  ],
  "figma/comm-mia-full.webp": [
    { key: "figma/comm-mia-full-384w.webp", width: 384 },
    { key: "figma/comm-mia-full-512w.webp", width: 512 },
    { key: "figma/comm-mia-full-768w.webp", width: 768 },
    { key: "figma/comm-mia-full-1024w.webp", width: 1024 },
    { key: "figma/comm-mia-full.webp", width: 1400 },
  ],
  "videos/showcase-1-poster.webp": [
    { key: "videos/showcase-1-poster-480w.webp", width: 480 },
    { key: "videos/showcase-1-poster-768w.webp", width: 768 },
    { key: "videos/showcase-1-poster.webp", width: 1280 },
  ],
  "videos/showcase-2-poster.webp": [
    { key: "videos/showcase-2-poster-280w.webp", width: 280 },
    { key: "videos/showcase-2-poster-768w.webp", width: 768 },
    { key: "videos/showcase-2-poster.webp", width: 1280 },
  ],
  "figma/comm-reward4.webp": [
    { key: "figma/comm-reward4-768w.webp", width: 768 },
    { key: "figma/comm-reward4-1200w.webp", width: 1200 },
    { key: "figma/comm-reward4.webp", width: 4096 },
  ],
  "figma/posts-blog-left.webp": [
    { key: "figma/posts-blog-left-480w.webp", width: 480 },
    { key: "figma/posts-blog-left-768w.webp", width: 768 },
    { key: "figma/posts-blog-left-1024w.webp", width: 1024 },
  ],
  "figma/cta-background.webp": [
    { key: "figma/cta-background-768w.webp", width: 768 },
    { key: "figma/cta-background.webp", width: 1024 },
  ],
  "figma/cta-center.webp": [
    { key: "figma/cta-center-768w.webp", width: 768 },
    { key: "figma/cta-center.webp", width: 1024 },
  ],
};

/** Resolves an asset key or R2 URL, routing non-video images via HTTP/2 edge-cached Worker `/media/*`. */
export const mediaUrl = (key) => {
  if (!key) return "";
  if (key.startsWith("/") || key.startsWith("data:") || key.startsWith("blob:")) return key;
  if (/^(https?:)?\/\//u.test(key)) {
    if (CMS_API_URL && MEDIA_BASE_URL && key.startsWith(`${MEDIA_BASE_URL}/`) && !isVideoKey(key)) {
      return `${CMS_API_URL}/media/${key.slice(MEDIA_BASE_URL.length + 1)}`;
    }
    return key;
  }
  const cleanKey = key.replace(/^\/+/u, "");
  if (CMS_API_URL && !isVideoKey(cleanKey)) {
    return `${CMS_API_URL}/media/${cleanKey}`;
  }
  return MEDIA_BASE_URL ? `${MEDIA_BASE_URL}/${cleanKey}` : `/${cleanKey}`;
};

/** Returns a responsive `srcSet` string when `keyOrUrl` matches a known multi-resolution asset. */
export const mediaSrcSet = (keyOrUrl) => {
  if (!keyOrUrl || typeof keyOrUrl !== "string") return undefined;
  let rel = keyOrUrl.trim();
  const [rawPath, query] = rel.split("?");
  rel = rawPath;
  if (CMS_API_URL && rel.startsWith(`${CMS_API_URL}/media/`)) {
    rel = rel.slice(`${CMS_API_URL}/media/`.length);
  } else if (MEDIA_BASE_URL && rel.startsWith(`${MEDIA_BASE_URL}/`)) {
    rel = rel.slice(MEDIA_BASE_URL.length + 1);
  }
  rel = rel.replace(/^\/+/u, "");
  const variants = RESPONSIVE_VARIANTS[rel];
  const suffix = query ? `?${query}` : "";
  if (variants) {
    return variants.map((v) => `${mediaUrl(`${v.key}${suffix}`)} ${v.width}w`).join(", ");
  }
  const workMatch = rel.match(/^mywork\/([a-z0-9-]+)\.webp$/u);
  if (workMatch) {
    const baseName = workMatch[1];
    return `${mediaUrl(`mywork/${baseName}-480w.webp${suffix}`)} 480w, ${mediaUrl(`mywork/${baseName}-768w.webp${suffix}`)} 768w, ${mediaUrl(`${rel}${suffix}`)} 1200w`;
  }
  return undefined;
};

const PAGE_SECTIONS = {
  home: [
    { id: "hero", label: "Mia Paprika" },
    { id: "status", label: "Status" },
    { id: "reviews", label: "Community" },
    { id: "work", label: "My Work" },
    { id: "contact", label: "Contact" },
  ],
  commissions: [
    { id: "vtuber-models", label: "Vtuber Models" },
    { id: "illustrations", label: "Illustrations" },
    { id: "work", label: "My Work" },
    { id: "contact", label: "Contact" },
  ],
  portfolio: [
    { id: "gallery", label: "Showcase" },
    { id: "clients", label: "Clients" },
    { id: "work", label: "My Work" },
    { id: "contact", label: "Contact" },
  ],
};

const CONTACT_EMAIL = "miapaprikacontact@gmail.com";
const CONTACT_ENDPOINT =
  (import.meta.env?.VITE_CONTACT_ENDPOINT ?? "").trim() || "https://formsubmit.co/ajax/23bf91a458650a340519b69507677168";
const EMAILJS = {
  serviceId: (import.meta.env?.VITE_EMAILJS_SERVICE_ID ?? "").trim(),
  templateId: (import.meta.env?.VITE_EMAILJS_TEMPLATE_ID ?? "").trim(),
  publicKey: (import.meta.env?.VITE_EMAILJS_PUBLIC_KEY ?? "").trim(),
};

const SOCIALS = [
  { name: "Twitch", href: "https://www.twitch.tv/miapaprika", iconKey: "twitch" },
  { name: "Discord", href: "https://discord.com/users/764920341494759425", iconKey: "discord" },
  { name: "Twitter", href: "https://twitter.com/MiaPaprika", iconKey: "twitter" },
  { name: "YouTube", href: "https://www.youtube.com/channel/UCOL0LMgV0xYA6-QCTErpuGQ", iconKey: "youtube" },
  { name: "Ko-fi", href: "https://ko-fi.com/miapaprika", iconKey: "kofi" },
  { name: "VGen", href: "https://vgen.co/MiaPaprika", iconKey: "vgen" },
  { name: "Pixiv", href: "https://www.pixiv.net/en/users/67165832", iconKey: "pixiv" },
  { name: "Email", href: `mailto:${CONTACT_EMAIL}`, iconKey: "email" },
];

const COMMISSION_TYPES = [
  "Illustration",
  "Live2D Artwork",
  "Live2D Rigging",
  "Live2D Artwork + Rigging",
  "Other",
];

// Real VGen client reviews go here — when empty, the Community Reviews section stays hidden.
const REVIEWS = [];

const COMMISSION_STATUS = [
  { label: "Illustrations", open: false },
  { label: "Live2D Art", open: false },
  { label: "Live2D Rigging", open: false },
];

const MY_WORK = {
  portraits: ["ayano", "gomurya", "easter"],
  landscapes: ["asher", "coloso", "galaxy", "grand-mother-silk", "koto-pond", "nailpolish", "seikawallpaper"],
  mobileSlides: [
    ["ayano"],
    ["asher", "coloso"],
    ["gomurya"],
    ["galaxy", "grand-mother-silk"],
    ["easter"],
    ["koto-pond", "nailpolish"],
    ["seikawallpaper"],
  ],
  dimensions: {
    ayano: [1200, 1674],
    gomurya: [1200, 1860],
    easter: [1200, 1400],
    asher: [1200, 727],
    coloso: [1200, 673],
    galaxy: [1200, 669],
    "grand-mother-silk": [1200, 675],
    "koto-pond": [1200, 675],
    nailpolish: [1200, 783],
    seikawallpaper: [1200, 675],
  },
  anim: {
    duration: 260,
    stagger: 65,
    distance: 72,
  },
};

/**
 * Container of shared static site configuration exposed through getter functions.
 */
export const consts = {
  /** Resolves a media object key against the configured cached HTTP/2 Worker `/media/` or R2 base URL. */
  media(key) {
    return mediaUrl(key);
  },

  /** Returns a responsive `srcSet` string when responsive variants exist for the asset. */
  srcSet(keyOrUrl) {
    return mediaSrcSet(keyOrUrl);
  },

  /** Returns section navigation dots for `"home"`, `"commissions"`, or `"portfolio"`, or all pages. */
  sections(page) {
    if (!page) return PAGE_SECTIONS;
    const list = PAGE_SECTIONS[page] ?? [];
    return page === "home" && REVIEWS.length === 0 ? list.filter((s) => s.id !== "reviews") : list;
  },

  /** Returns social links metadata. */
  socials() {
    return SOCIALS;
  },

  /** Returns primary commission contact email address. */
  contactEmail() {
    return CONTACT_EMAIL;
  },

  /** Returns direct email submission endpoint (FormSubmit AJAX or VITE_CONTACT_ENDPOINT). */
  contactEndpoint() {
    return CONTACT_ENDPOINT;
  },

  /** Returns contact form commission type options. */
  commissionTypes() {
    return COMMISSION_TYPES;
  },

  /** Returns community review entries. */
  reviews() {
    return REVIEWS;
  },

  /** Returns commission status entries (`open: true | false`). */
  status() {
    return COMMISSION_STATUS;
  },

  /** Returns My Work gallery filenames, mobile groups, and transition timings. */
  myWork() {
    return MY_WORK;
  },

  /** Returns EmailJS configuration when `VITE_EMAILJS_*` variables are provided. */
  emailJs() {
    return {
      ...EMAILJS,
      configured: Boolean(EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey),
    };
  },

  /** Returns configured Cloudflare Worker CMS API base URL (empty string when static-only). */
  cmsApiUrl() {
    return CMS_API_URL;
  },

  /** Returns lightweight base defaults (`site` and `home`) so initial Home load skips heavy sub-route data. */
  defaultBaseCmsSections() {
    return {
      site: {
        brandName: "Mia Paprika",
        footerCopy: "© 2026 Mia Paprika",
        contactEmail: CONTACT_EMAIL,
        commissionTypes: structuredClone(COMMISSION_TYPES),
        socials: structuredClone(SOCIALS),
        contactSection: {
          title: "Contact Me!",
          descriptionHelp:
            "Share a short summary of your project: what do you need, what are you envisioning, what is your deadline and your future plans - are you planning to add anything to your model like extra outfits or expressions?",
          referencesHelp:
            "If you're requesting rigging or animation, please include your PSD file. For art, If you don't have any references yet, that's totally fine! Just try to describe your idea in as much detail as you can.",
        },
      },
      home: {
        hero: {
          eyebrow: "Live2D Artist & Character Illustrator",
          title: "Mia Paprika",
          bio: "I'm an artist who specialize in character design, live2D models and illustrations.",
          bioHighlight: "English / Spanish = OK!",
          primaryCtaLabel: "View Commissions",
          secondaryCtaLabel: "Explore Portfolio",
          updatedLabel: "Page updated 25-11-2026",
          bgImage: "figma/hero-background.webp",
          videoUrl: "videos/showcase-1.mp4",
          posterUrl: "videos/showcase-1-poster.webp",
        },
        status: {
          items: structuredClone(COMMISSION_STATUS),
          badgeOpen: "Commissions Open",
          badgeClosed: "Waitlist & Form Status",
          headingOpen: "Commission Applications — Currently Open",
          headingClosed: "Commission Applications — Currently Closed",
          description:
            "Commission requests will be accepted strictly through the following form. If the form is closed, you're still welcome to reach out via DM to ask about pricing or future availability—don't hesitate to ask!",
          responseTime: "Response time is usually within 1–2 days.",
          tombstoneTitle: "Status",
        },
        reviews: {
          eyebrow: "Client Testimonials",
          title: "Community Reviews",
          items: structuredClone(REVIEWS),
        },
        myWork: {
          eyebrow: "Selected Artwork",
          title: "My Work",
          portraits: structuredClone(MY_WORK.portraits),
          landscapes: structuredClone(MY_WORK.landscapes),
        },
      },
      commissions: null,
      portfolio: null,
      terms: null,
    };
  },
};

export default consts;
