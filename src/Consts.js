const MEDIA_BASE_URL = (import.meta.env.VITE_MEDIA_URL ?? "").replace(/\/+$/u, "");
const CMS_API_URL = (import.meta.env.VITE_CMS_API_URL ?? "").trim().replace(/\/+$/u, "");

const mediaUrl = (key) => {
  if (!key) return "";
  if (/^(https?:)?\/\//u.test(key) || key.startsWith("/")) return key;
  const cleanKey = key.replace(/^\/+/u, "");
  return MEDIA_BASE_URL ? `${MEDIA_BASE_URL}/${cleanKey}` : `/${cleanKey}`;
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

const PRICING = {
  models: {
    labels: ["Art only", "Rig only", "Art + Rig"],
    content: [
      {
        title: "Art Only",
        credit: "Provided by Mia Paprika",
        tagline: "Fully layered & named PSD with clean cutting, under fill method, and extended textures.",
        fullbody: 3000,
        halfbody: 1700,
        features: [
          "Layered PSD file (clean cutting, under fill, extended textures)",
          "Nude base body included",
          "Model with main outfit",
          "1 hairstyle included",
          "5 simple expressions included",
          "Clean PNG version & respective toggles",
        ],
        note: "Base price covers 1 main outfit, 1 hairstyle, and 5 simple expressions. Complex designs may adjust the final quote.",
        addons: [
          { id: "art-expressions", label: "Extra expressions", price: 80, priceLabel: "$12 - 80+ USD" },
          { id: "art-hand", label: "Hand variation", price: 55, priceLabel: "$55+ USD each" },
          { id: "art-pet", label: "Pet", price: 400, priceLabel: "$100 - 400+ USD" },
          { id: "art-outfit", label: "Extra outfit", price: 815, priceLabel: "$170 - 815+ USD" },
          { id: "art-hairstyle", label: "Extra hairstyle", price: 555, priceLabel: "$90 - 555+ USD" },
          { id: "art-design", label: "Character design", price: 200, priceLabel: "$200+ USD" },
        ],
        addonsOther: "Other custom add-ons: Up to discussion",
        priceUpdated: "Last price update 25/11/2026",
      },
      {
        title: "Live2D Rigging Tiers",
        credit: "Provided by SrCalabazaVT",
        defaultTier: 2,
        tiers: [
          {
            id: 1,
            code: "TIER 1",
            name: "Starter",
            tagline: "Basic movements and physics.",
            fullbody: 1500,
            halfbody: 1000,
            summary: "9 mouth forms · 3 expr.",
            features: [
              "9 mouth forms",
              "Head XYZ: X18° · Y8°",
              "Body XZ: X15° · Z10°",
              "Eye open/close with simple physics",
              "Eyebrows tracking",
              "Basic mouth tracking",
              "Simple hair physics",
              "Basic accessory physics",
              "3 simple expressions included",
            ],
          },
          {
            id: 2,
            code: "TIER 2",
            name: "Balanced",
            badge: "Popular",
            tagline: "More dynamic movements and detailed physics.",
            fullbody: 2500,
            halfbody: 1600,
            summary: "12 mouth forms · 4 expr.",
            features: [
              "12 mouth forms",
              "Head XYZ: X30° · Y10° · Z18°",
              "Body XZ: X20° · Z15°",
              "Eye open/close with physics",
              "Eyebrows tracking",
              "Mouth physics",
              "Mouth X and cheek puff",
              "Eye and hair physics",
              "Simple body physics",
              "4 simple expressions included",
            ],
          },
          {
            id: 3,
            code: "TIER 3",
            name: "Complete",
            badge: "Max Detail",
            tagline: "Maximum motion range, advanced physics and character expressiveness.",
            fullbody: 3500,
            halfbody: 2300,
            summary: "12 mouth forms · 5 expr.",
            features: [
              "12 mouth forms",
              "Head XYZ: X40° · Y20° · Z25°",
              "Body XZ: X30° · Z20°",
              "Advanced eye open/close physics",
              "Eye smile",
              "Eyebrows tracking with physics",
              "Advanced mouth physics",
              "Mouth X and cheek puff",
              "Very detailed eye and hair physics",
              "Full body complex physics",
              "Advanced accessory and clothing physics",
              "Sleeping animation",
              "5 simple expressions included",
            ],
          },
        ],
        note: "Note: Some features may vary depending on the model's design and available artwork. Halfbody models do not include leg or hip movement.",
        addons: [
          { id: "expressions", label: "Extra Expressions", price: 10, priceLabel: "$10+ USD" },
          { id: "animations", label: "Animations / Animated Expressions", price: 50, priceLabel: "$15 - 50+ USD" },
          { id: "hand", label: "Hand variation", price: 100, priceLabel: "$100+ USD each" },
          { id: "pet", label: "Pet", price: 155, priceLabel: "$155+ USD" },
          { id: "outfit", label: "Extra outfit", price: 750, priceLabel: "$115 - 750+ USD" },
          { id: "hairstyle", label: "Extra Hairstyle", price: 500, priceLabel: "$90 - 500+ USD" },
          { id: "ears", label: "Animal Ears Physics", price: 75, priceLabel: "$75+ USD" },
          { id: "tail", label: "Animal Tail Physics", price: 60, priceLabel: "$60+ USD" },
          { id: "horns", label: "Horns", price: 80, priceLabel: "$80+ USD" },
          { id: "tongue", label: "Tongue Out", price: 57, priceLabel: "$57 USD" },
          { id: "vbridger", label: "VBridger (+$90 with tongue)", price: 300, priceLabel: "$300 USD" },
        ],
        addonsOther: "Others: Up to discussion",
        priceUpdated: "Last price update 28/11/2026",
      },
      {
        title: "Art + Rig",
        credit: "Provided by Mia Paprika and SrCalabazaVT",
        scopes: {
          fullbody: {
            label: "Fullbody",
            tagline: "Complete full-length model PSD artwork paired with full-body Live2D rigging (legs & hips included).",
            artFeature: "Fullbody layered PSD (clean cutting, under fill, extended textures)",
          },
          halfbody: {
            label: "Halfbody",
            tagline: "Waist-up model PSD artwork paired with halfbody Live2D rigging (excludes leg & hip movement).",
            artFeature: "Halfbody waist-up layered PSD (clean cutting, under fill, textures)",
          },
        },
        sharedArtFeatures: [
          "Nude base, main outfit, 1 hairstyle & PNG toggles",
          "5 base expressions (plus tier rigged expressions)",
        ],
        note: "Pricing equals the combined Art Only + Rig Only tier rates. Halfbody models cover waist-up and do not include leg or hip movement.",
        addons: [
          { id: "bundle-expressions", label: "Extra Expressions (Art + Rig)", price: 90, priceLabel: "$22 - 90+ USD" },
          { id: "bundle-animations", label: "Animations / Animated Expr.", price: 50, priceLabel: "$15 - 50+ USD" },
          { id: "bundle-hand", label: "Hand variation (Art + Rig)", price: 155, priceLabel: "$155+ USD each" },
          { id: "bundle-pet", label: "Pet (Art + Rig)", price: 555, priceLabel: "$255 - 555+ USD" },
          { id: "bundle-outfit", label: "Extra outfit (Art + Rig)", price: 1565, priceLabel: "$285 - 1,565+ USD" },
          { id: "bundle-hairstyle", label: "Extra hairstyle (Art + Rig)", price: 1055, priceLabel: "$180 - 1,055+ USD" },
          { id: "bundle-design", label: "Character design (Art)", price: 200, priceLabel: "$200+ USD" },
          { id: "bundle-ears", label: "Animal Ears Physics (Rig)", price: 75, priceLabel: "$75+ USD" },
          { id: "bundle-tail", label: "Animal Tail Physics (Rig)", price: 60, priceLabel: "$60+ USD" },
          { id: "bundle-horns", label: "Horns (Rig)", price: 80, priceLabel: "$80+ USD" },
          { id: "bundle-tongue", label: "Tongue Out (Rig)", price: 57, priceLabel: "$57 USD" },
          { id: "bundle-vbridger", label: "VBridger (Rig)", price: 300, priceLabel: "$300 USD" },
        ],
        addonsOther: "Other custom Art + Rig add-ons: Up to discussion",
        priceUpdated: "Last price update 28/11/2026",
      },
    ],
  },
  illustrations: {
    labels: ["Full-Body", "Half-Body", "Portrait"],
    note: "Delivered in high-resolution PNG format, with both a simple background and a transparent background version.",
    content: [
      {
        id: "fullbody",
        title: "Full-Body",
        scopeDesc: "Head to toe",
        rangeLabel: "$300 - 600+ USD",
        maxPrice: 600,
        extraCharPrice: 90,
        extraCharLabel: "$90+ USD",
        // Image renders at max zoom (2.3x) and downscales cleanly so Portrait never upscales a low-res GPU layer
        artStyle: { objectPosition: "50% 18%", transform: "scale(0.434783)", transformOrigin: "55.3% 12%" },
        prices: ["head to toe $300 - 600+ (USD)", "extra character $90+ (USD)"],
      },
      {
        id: "halfbody",
        title: "Half-Body",
        scopeDesc: "Head to waist",
        rangeLabel: "$150 - 300+ USD",
        maxPrice: 300,
        badge: "Popular",
        extraCharPrice: 70,
        extraCharLabel: "$70+ USD",
        artStyle: { objectPosition: "50% 18%", transform: "scale(0.717391)", transformOrigin: "55.3% 12%" },
        prices: ["head to waist $150 - 300+ (USD)", "extra character $70+ (USD)"],
      },
      {
        id: "portrait",
        title: "Portrait",
        scopeDesc: "Only head",
        rangeLabel: "$70 - 200+ USD",
        maxPrice: 200,
        extraCharPrice: 45,
        extraCharLabel: "$45+ USD",
        artStyle: { objectPosition: "50% 18%", transform: "scale(1)", transformOrigin: "55.3% 12%" },
        prices: ["only head $70 - 200+ (USD)", "extra character $45+ (USD)"],
      },
    ],
  },
};

const CONTACT_EMAIL = "miapaprikacontact@gmail.com";
const CONTACT_ENDPOINT =
  (import.meta.env.VITE_CONTACT_ENDPOINT ?? "").trim() || "https://formsubmit.co/ajax/23bf91a458650a340519b69507677168";
const EMAILJS = {
  serviceId: (import.meta.env.VITE_EMAILJS_SERVICE_ID ?? "").trim(),
  templateId: (import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? "").trim(),
  publicKey: (import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? "").trim(),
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
// Entry shape: { file: "<client-file>", name: "Client", source: "VGEN Review", stars: 5, text: "..." }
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

// Newest commissions first by year (2026 -> 2021). `zoom` overrides the
// default head crop for arts whose framing needs it.
const CLIENTS = [
  // 2026
  { file: "caldaira", name: "Caldaira", year: 2026, zoom: "h-[350%] mt-[-22px]" },
  { file: "kibbie", name: "Kibbie", year: 2026, zoom: "h-[380%] mt-[-24px]" },
  { file: "besarexia-s", name: "Besaxeria", year: 2026 },
  { file: "luca-lullaby", name: "LucaLullaby", year: 2026 },
  { file: "vexoria", name: "Vexoria", year: 2026 },
  // 2025
  { file: "coventryy", name: "Coventryy", year: 2025 },
  { file: "glitchy", name: "Glitchy", year: 2025 },
  { file: "ludo", name: "Ludo", year: 2025 },
  { file: "megan", name: "Megan", year: 2025 },
  { file: "moomi", name: "Moomi", year: 2025 },
  { file: "reo-techiya", name: "Reo Techiya", year: 2025 },
  { file: "sordidj", name: "Sordidj", year: 2025 },
  // 2024
  { file: "kabuki", name: "Kabuki", year: 2024 },
  { file: "koara", name: "Koara", year: 2024 },
  { file: "lunar-elsa-v2", name: "LunarElsa", year: 2024 },
  { file: "may-kitsune", name: "May Kitsune", year: 2024 },
  { file: "mochi-braids", name: "Mirune Mochi", year: 2024 },
  { file: "octo", name: "Octo", year: 2024 },
  { file: "vivi-fellow", name: "Vivi Fellow", year: 2024 },
  // 2023
  { file: "azu-ryuna", name: "AzuRyuna", year: 2023 },
  { file: "cuchu-nemurin", name: "CuchuNemurin", year: 2023 },
  { file: "demize", name: "Demize", year: 2023 },
  { file: "demythical", name: "Demythical", year: 2023 },
  { file: "eremes-ng", name: "Eremes", year: 2023 },
  { file: "lunar-elsa", name: "LunarElsa", year: 2023, zoom: "h-[250%]" },
  { file: "muimina", name: "Muimina", year: 2023, zoom: "h-[360%] mt-[-145px]" },
  { file: "psycho-veee", name: "Psycho Veee", year: 2023 },
  { file: "taiga-pipe", name: "Taiga", year: 2023 },
  { file: "zavalr", name: "Zavalr", year: 2023 },
  // 2022
  { file: "alyss-sourscream", name: "Alyss Sourscream", year: 2022 },
  { file: "cindyrockssch", name: "Cindyrocks", year: 2022 },
  { file: "coventryywt", name: "Coventryy", year: 2022 },
  { file: "cryoladyx", name: "CryoLadyx", year: 2022, zoom: "h-[340%] mt-[-95px]" },
  { file: "demythical-2022", name: "Demythical", year: 2022 },
  { file: "fabitoh", name: "Fabitoh", year: 2022, zoom: "h-[250%] mt-[-15px]" },
  { file: "galaxy", name: "Galaxy", year: 2022 },
  { file: "girlofnox", name: "GirlOfNox", year: 2022 },
  { file: "grin", name: "Grin", year: 2022 },
  { file: "halo", name: "Halo", year: 2022, zoom: "h-[230%] mt-[-85px]" },
  { file: "itsfirekeeperqa", name: "Itsfirekeeperqa", year: 2022, zoom: "h-[220%] mt-[-45px]" },
  { file: "maevey", name: "Maevey", year: 2022 },
  { file: "remmychu", name: "Remmychu", year: 2022, zoom: "left-[62%] -translate-x-1/2 h-[330%] mt-[-15px]" },
  { file: "skatinmonkgu", name: "SkatinmonkGU", year: 2022 },
  { file: "soreyya", name: "Soreyya", year: 2022 },
  { file: "trace", name: "Träce", year: 2022, zoom: "h-[340%] mt-[-45px]" },
  { file: "zayaorejas", name: "Zaya", year: 2022 },
  // 2021
  { file: "y2021-4", name: "Maaka", year: 2021 },
  { file: "y2021-2", name: "Meizu", year: 2021 },
  { file: "y2021-3", name: "Moon", year: 2021 },
  { file: "y2021-5", name: "Prelettis", year: 2021 },
  { file: "y2021-1", name: "Yasashi", year: 2021 },
];

const CLIENT_DIMENSIONS = {
  caldaira: [900, 1172],
  kibbie: [900, 1728],
  "besarexia-s": [900, 999],
  vexoria: [900, 988],
  "luca-lullaby": [900, 2362],
  "reo-techiya": [900, 3035],
  moomi: [900, 1606],
  coventryy: [900, 1010],
  megan: [900, 2044],
  glitchy: [900, 3310],
  ludo: [900, 2361],
  sordidj: [900, 726],
  "mochi-braids": [900, 2727],
  "lunar-elsa-v2": [900, 2120],
  "may-kitsune": [900, 2158],
  "vivi-fellow": [900, 3297],
  kabuki: [900, 2849],
  octo: [900, 2396],
  koara: [900, 2112],
  "psycho-veee": [900, 3418],
  "taiga-pipe": [900, 1697],
  demythical: [900, 2414],
  "azu-ryuna": [900, 1806],
  muimina: [900, 2181],
  zavalr: [900, 1743],
  "lunar-elsa": [900, 916],
  demize: [900, 2639],
  "eremes-ng": [900, 2990],
  "cuchu-nemurin": [900, 1190],
  galaxy: [900, 1645],
  "alyss-sourscream": [900, 997],
  cindyrockssch: [900, 2064],
  coventryywt: [900, 1635],
  cryoladyx: [900, 2369],
  "demythical-2022": [900, 2580],
  fabitoh: [900, 2179],
  girlofnox: [900, 1523],
  grin: [900, 2558],
  halo: [900, 1362],
  itsfirekeeperqa: [900, 1001],
  maevey: [900, 1843],
  remmychu: [900, 1415],
  skatinmonkgu: [900, 3456],
  soreyya: [900, 2382],
  trace: [900, 1974],
  zayaorejas: [900, 2935],
  "y2021-1": [900, 2658],
  "y2021-2": [900, 2198],
  "y2021-3": [900, 1454],
  "y2021-4": [900, 1408],
  "y2021-5": [900, 2372],
};

// Bullets support **bold** and [label](url) inline markers, straight from the Figma copy.
const TERMS_SECTIONS = [
  {
    id: "general-information",
    title: "General Information",
    items: [
      "❥ Before purchasing **please contact me via DM to check availability**, as I open limited slots per waiting list.",
      "❥ **Returning clients have priority** and may be accepted sooner depending on availability.",
      "❥ Models illustrated by Mia Paprika also receive prioritization.",
      "❥ Clients who fail to credit me will not receive priority in future commissions.",
      "❥ Submitting a form or inquiry does not guarantee acceptance.",
      "❥ I accept up to 2–4 commissions per open waitlist.",
      "❥ **All commissions are digital goods only** —no physical products will be shipped.",
      "❥ Commissions are for personal use unless you purchase commercial rights.",
      "❥ Live2D models include usage rights for monetized content creation (e.g., VTubing, streaming).",
      "❥ Pricing may vary depending on character design complexity, detail level, or custom requests.",
      "❥ Commissions are completed in the order of acceptance from the waitlist, unless a priority slot is purchased.",
    ],
  },
  {
    id: "payment-and-pricing",
    title: "Payment and Pricing",
    items: [
      "❥ Work will not begin until full payment is received.",
      "❥ To join the waitlist, a 50% deposit of the base price is required. The remaining balance must be paid before we start working.",
      "❥ **Payment plans are available**, up to a maximum of 4 installments, to offer flexibility.",
      "❥ We accept **payments** through **PayPal, Wise, or stable cryptocurrencies** (such as USDT). **Wise and USDT are preferred due to lower processing fees.**",
      "❥ **Prices listed include PayPal fees.** A 10% discount applies to payments made via Wise or USDT.",
      "❥ Characters with highly detailed, intricate designs or high complexity, level of detail, or custom requests may result in additional fees.",
      "❥ Pricing is subject to change over time as my skill and demand evolve. **Your quote is only guaranteed and freezed once you've joined the waitlist.**",
      "❥ If it's your turn on the list but you haven't paid in full, **your price will remain locked for 3 months.** After that, updated pricing applies.",
    ],
  },
  {
    id: "refund-policy",
    title: "Refund Policy",
    items: [
      "❥ **We do not offer refunds under any circumstances.**",
      "❥ We will continue to make adjustments and revisions until you're satisfied with the final result.",
      "❥ If you're unable to complete your payment plan, your commission will be paused until the issue is resolved. You may also request to switch your original order for something of lower value, so you don't lose your investment or have to wait longer than necessary. (Example: if you paid 50% for a VTuber model art but unexpectedly can't afford the remaining half, you can ask to use the amount already paid for illustrations or animations instead.)",
      "❥ **Please make sure you're confident in your decision before sending payment, as my country's financial system makes refunds impossible.**",
    ],
  },
  {
    id: "deadlines-and-work-schedule",
    title: "Deadlines and Work Schedule",
    items: [
      "❥ You'll receive an estimated completion time after acceptance.",
      "❥ Deadlines must be clearly discussed and agreed upon beforehand.",
      "❥ Approximate turnaround times:",
      "- Illustrations: 2–6 days.",
      "- Live2D Art or Rig Only: Around 2 months each.",
      "- Full Live2D Model: Typically 3–4+ months total.",
      "❥ We'll provide updates at key stages. If you'd like more frequent progress reports, feel free to ask.",
      "❥ Life happens—delays may occur due to unforeseen or personal matters. I will always communicate if any issues arise.",
    ],
  },
  {
    id: "revisions",
    title: "Revisions",
    items: [
      "❥ **Revisions should be requested during the sketch phase**—pose, expression, design tweaks, etc. Please be clear early on.",
      "❥ **I'm not a character designer**, so it's important to provide a character sheet or detailed reference. If you still want me to create your design, note that it's not my specialty—I recommend arriving with a pre-made ref sheet.",
      "❥ Once the sketch is approved, significant changes like a new pose or outfit will require a 50% additional fee.",
      "❥ A couple of color edits are fine, depending on the project.",
      "❥ Always try to give clear, specific feedback to help me bring your vision to life.",
    ],
  },
  {
    id: "usage-rights-and-copyright",
    title: "Usage Rights and Copyright",
    items: [
      "❥ I retain full ownership and copyright unless you purchase commercial rights.",
      "❥ You may use the commissioned work personally (icons, banners, posts) with proper credit.",
      "❥ My work may not be used for AI training, NFT creation, or blockchain purposes.",
      "❥ **Please credit: [@miapaprika](https://x.com/MiaPaprika) (for art) and [@SrCalabazaVT](https://x.com/SrCalabazaVT) (for rigging).**",
      "❥ No tracing, editing, or unauthorized modifications are allowed.",
      "❥ Recoloring Live2D assets via VTube Studio is permitted.",
      "❥ We may share WIPs or completed work on my social media or portfolio. Let me know if you'd prefer not to be tagged.",
      "❥ A 15% confidentiality fee applies if you want the project kept entirely private.",
    ],
  },
  {
    id: "communication-and-client-responsibility",
    title: "Communication and Client Responsibility",
    items: [
      "❥ **I prefer to communicate via Twitter or Discord.** If you contact me elsewhere and it's not comfortable for communication, I may redirect you.",
      "❥ Be courteous and responsive.",
      "❥ Failing to reply within a reasonable time may delay your commission.",
      "❥ If you become inactive for more than a month, your commission will be placed on hold.",
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    items: [
      "❥ Final deliverables may include .png, .jpg, .psd or compressed .zip files.",
      "❥ Files will be sent via Google Drive.",
      "❥ Make sure to download your files within 30 days. **We do not provide long-term storage.**",
    ],
  },
  {
    id: "commercial-use-and-extra-fees",
    title: "Commercial Use and Extra Fees",
    items: [
      "❥ Purchasing **commercial rights adds 50% to 200% to the base cost**, depending on use.",
      "❥ **Do not monetize, resell, or reproduce my work without proper licensing.**",
      "❥ Commercial use includes ads, merchandise, promotions, or sponsored content.",
    ],
  },
  {
    id: "blacklisting-and-denial-of-service",
    title: "Blacklisting and Denial of Service",
    items: [
      "❥ We reserve the right to blacklist you if:",
      "- You fail to credit our work.",
      "- You act rudely or disrespectfully.",
      "- You cross professional boundaries or ignore these terms.",
      "- You attempt to bypass the no-refund policy.",
      "❥ **Blacklisted clients are permanently denied future services.**",
    ],
  },
  {
    id: "live2d-rigging",
    title: "Live2D Rigging (Rig-only Terms)",
    items: [
      "❥ I, Mia, am not the one who rig the models, I'm only the artist and main tester, **the rigger is [SrCalabazaVT](https://x.com/SrCalabazaVT)**, we work together and I'm in charge of all communication and payments, but you can request to speak directly with him if you have any specific doubt, all the TOS mentioned above apply the same for the rigs.",
      "❥ If I'm only handling the rig, you **must provide a clean and properly layered PSD.**",
      "❥ If your artist cannot make required edits, additional charges will apply.",
      "❥ I do not separate or redraw parts. **Rig quality depends on PSD quality.**",
      "❥ **Final files include a VTS-ready folder**, not the original .cmo3 file.",
      "❥ **I do not share .cmo3 source files under any circumstance.**",
      "❥ Estimated **rigging time is 1–3 months**, depending on complexity.",
      "❥ Each commission includes a limit of:",
      "- 1 alternate outfit",
      "- 3 extra hairstyles",
      "- 3 arm toggles",
      "❥ If you want more features, you'll need to reapply to the waitlist (you will receive priority).",
      "❥ Keep in mind that **advanced motions (e.g., walking, leaning) may cause toggle conflicts.** Additional fees may apply if too many features are requested at once.",
      "❥ I provide support only for use inside VTube Studio and VBridger—I cannot assist with other programs.",
      "❥ **Models are fully tested before delivery.** You have 2 months to request any corrections for free.",
    ],
  },
  {
    id: "final-agreement",
    title: "Final Agreement",
    intro: "By commissioning us, you agree to the following:",
    items: [
      "❥ **You've read and accepted all terms.**",
      "❥ **You will credit us** accordingly.",
      "❥ You won't use the work in AI, NFTs, or blockchain-related content.",
      "❥ You will communicate respectfully and promptly.",
      "❥ You understand that **refunds are not available.**",
      "❥ **Violating these terms may result in permanent blacklisting.**",
    ],
  },
];

const PORTFOLIO_GALLERY = [
  { type: "video", src: mediaUrl("videos/showcase-1.mp4"), poster: mediaUrl("videos/showcase-1-poster.webp"), width: 1280, height: 720, label: "Showcase video 1" },
  { type: "video", src: mediaUrl("videos/showcase-2.mp4"), poster: mediaUrl("videos/showcase-2-poster.webp"), width: 1280, height: 720, label: "Showcase video 2" },
  { type: "image", src: mediaUrl("figma/portfolio-1.webp"), width: 1200, height: 675, label: "Portfolio artwork 1" },
  { type: "image", src: mediaUrl("figma/portfolio-2.webp"), width: 1600, height: 900, label: "Portfolio artwork 2" },
  { type: "image", src: mediaUrl("figma/portfolio-3.webp"), width: 1600, height: 900, label: "Portfolio artwork 3" },
  { type: "image", src: mediaUrl("figma/portfolio-4.webp"), width: 1200, height: 675, label: "Portfolio artwork 4" },
];

/**
 * Container of static site configuration exposed through getter functions.
 */
export const consts = {
  /** Resolves a media object key against the configured R2/CDN base URL. */
  media(key) {
    return mediaUrl(key);
  },

  /** Returns portfolio gallery video and image slide entries. */
  gallery() {
    return PORTFOLIO_GALLERY;
  },

  /** Returns section navigation dots for `"home"`, `"commissions"`, or `"portfolio"`, or all pages. */
  sections(page) {
    if (!page) return PAGE_SECTIONS;
    const list = PAGE_SECTIONS[page] ?? [];
    return page === "home" && REVIEWS.length === 0 ? list.filter((s) => s.id !== "reviews") : list;
  },

  /** Returns commission pricing tabs (`"models"` | `"illustrations"`), or both. */
  prices(kind) {
    return kind ? (PRICING[kind] ?? null) : PRICING;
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

  /** Returns portfolio client entries. */
  clients() {
    return CLIENTS;
  },

  /** Returns intrinsic `[width, height]` pixels for a client portrait key. */
  clientDimensions(file) {
    return CLIENT_DIMENSIONS[file] ?? null;
  },

  /** Returns EmailJS configuration when `VITE_EMAILJS_*` variables are provided. */
  emailJs() {
    return {
      ...EMAILJS,
      configured: Boolean(EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey),
    };
  },

  /** Returns Terms & Conditions sections. */
  terms() {
    return TERMS_SECTIONS;
  },

  /** Returns configured Cloudflare Worker CMS API base URL (empty string when static-only). */
  cmsApiUrl() {
    return CMS_API_URL;
  },

  /** Returns clean deep-cloned default sections matching the Cloudflare Worker D1 schema. */
  defaultCmsSections() {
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
      commissions: {
        modelsSection: {
          eyebrow: "Live2D Artwork & Rigging",
          title: "Vtuber Models",
          showcaseImage: "figma/comm-mia-full.webp",
          models: structuredClone(PRICING.models),
        },
        illustrationsSection: {
          eyebrow: "Character & Scene Artwork",
          title: "Illustrations",
          sampleImage: "figma/comm-reward4.webp",
          illustrations: structuredClone(PRICING.illustrations),
        },
      },
      portfolio: {
        gallerySection: {
          eyebrow: "Live2D Showcase & Featured Art",
          title: "Portfolio",
          slides: PORTFOLIO_GALLERY.map((item) => ({ ...item })),
        },
        clientsSection: {
          eyebrowPrefix: "Commission Archive",
          title: "Clients",
          subtitle: "Select any portrait to inspect the full-resolution character sheet.",
          defaultOpenYears: [2026, 2025],
          clients: structuredClone(CLIENTS),
        },
      },
      terms: {
        eyebrow: "Commission Guidelines & Policy",
        title: "Terms and Conditions",
        subtitle:
          "By commissioning me, you automatically agree to the terms outlined below. Please read everything carefully. If you do not agree with these conditions, I reserve the right to decline your commission. Any form of harassment or pressure—such as persistent DMs, inappropriate comments, or attempts to bargain for a spot—will result in immediate refusal and may lead to blacklisting.",
        sections: structuredClone(TERMS_SECTIONS),
      },
    };
  },
};

export default consts;
