import { consts } from "./Consts.js";

let cachedCommDefaults = null;
let cachedPortfolioDefaults = null;
let cachedTermsDefaults = null;

async function getCommDefaults() {
  if (!cachedCommDefaults) {
    const mod = await import("./defaults/commissionsDefaults.js");
    cachedCommDefaults = mod.DEFAULT_COMMISSIONS_SECTION;
  }
  return cachedCommDefaults;
}

async function getPortfolioDefaults() {
  if (!cachedPortfolioDefaults) {
    const mod = await import("./defaults/portfolioDefaults.js");
    cachedPortfolioDefaults = mod.DEFAULT_PORTFOLIO_SECTION;
  }
  return cachedPortfolioDefaults;
}

async function getTermsDefaults() {
  if (!cachedTermsDefaults) {
    const mod = await import("./defaults/termsDefaults.js");
    cachedTermsDefaults = mod.DEFAULT_TERMS_SECTION;
  }
  return cachedTermsDefaults;
}

/**
 * Registers progressive WebMCP client tools (`navigator.modelContext`) and
 * structured discovery metadata for AI browser agents.
 */
export function registerAgenticTools(getLatestSections) {
  if (typeof window === "undefined") return () => {};

  const readSections = async () => {
    const current = typeof getLatestSections === "function" ? getLatestSections() : {};
    return {
      home: current?.home || consts.defaultBaseCmsSections().home,
      commissions: current?.commissions || (await getCommDefaults()),
      portfolio: current?.portfolio || (await getPortfolioDefaults()),
      terms: current?.terms || (await getTermsDefaults()),
      site: current?.site || consts.defaultBaseCmsSections().site,
    };
  };

  const readSyncHome = () => {
    const current = typeof getLatestSections === "function" ? getLatestSections() : {};
    return {
      home: current?.home || consts.defaultBaseCmsSections().home,
      site: current?.site || consts.defaultBaseCmsSections().site,
    };
  };

  const tools = [
    {
      name: "get_commission_status",
      description:
        "Returns real-time availability status for Mia Paprika's Illustrations, Live2D Model Art, and Live2D Rigging waitlists.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => {
        const s = readSyncHome();
        return {
          updatedLabel: s.home?.hero?.updatedLabel || null,
          statuses: s.home?.status?.items || [],
          responseTime: s.home?.status?.responseTime || "1–2 days",
          languages: ["English", "Spanish"],
          contactEmail: s.site?.contactEmail || consts.contactEmail(),
        };
      },
    },
    {
      name: "get_commissions_catalog",
      description:
        "Returns the complete Live2D Art Only, Rig Only (Tiers 1–3), Art + Rig bundle, add-on rates, and Illustration pricing tiers.",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: async () => {
        const { commissions } = await readSections();
        return commissions;
      },
    },
    {
      name: "estimate_commission_quote",
      description:
        "Calculates an estimated USD commission quote for Mia Paprika (art_only, rig_only, art_and_rig bundle, or illustration) plus 10% Wise/USDT discount and 50% deposit breakdown.",
      inputSchema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["art_only", "rig_only", "art_and_rig", "illustration"],
            description: "Commission service category.",
          },
          scope: {
            type: "string",
            enum: ["fullbody", "halfbody", "portrait"],
            description: "Body coverage scope (`fullbody`/`halfbody` for models; `fullbody`/`halfbody`/`portrait` for illustrations).",
          },
          rigTier: {
            type: "integer",
            enum: [1, 2, 3],
            description: "Live2D Rigging tier (1=Starter, 2=Balanced, 3=Complete). Applies to rig_only and art_and_rig.",
          },
          extraCharacters: {
            type: "integer",
            minimum: 0,
            maximum: 10,
            description: "Extra characters (for illustration estimates).",
          },
          addonIds: {
            type: "array",
            items: { type: "string" },
            description: "Optional add-on IDs from the Live2D pricing catalog.",
          },
        },
        required: ["category"],
      },
      execute: async ({ category, scope = "fullbody", rigTier = 2, extraCharacters = 0, addonIds = [] } = {}) => {
        const { commissions } = await readSections();
        const models = commissions.modelsSection.models.content;
        const artEntry = models[0];
        const rigEntry = models[1];
        const bundleEntry = models[2];
        const bodyKey = scope === "halfbody" ? "halfbody" : "fullbody";
        const selectedIds = new Set(Array.isArray(addonIds) ? addonIds : []);

        if (category === "illustration") {
          const illus = commissions.illustrationsSection.illustrations.content;
          const match = illus.find((item) => item.id === scope) || illus[0];
          const extraCost = Math.max(0, Number(extraCharacters) || 0) * (match.extraCharPrice || 0);
          const estimatedMaxUsd = (match.maxPrice || 0) + extraCost;
          return {
            category,
            scope: match.id,
            rangeLabel: match.rangeLabel,
            estimatedMaxUsd,
            wiseOrUsdtDiscountedMaxUsd: Math.round(estimatedMaxUsd * 0.9),
            deposit50PercentUsd: Math.round(estimatedMaxUsd * 0.5),
            currency: "USD",
          };
        }

        const tierObj = rigEntry.tiers.find((t) => t.id === Number(rigTier)) || rigEntry.tiers[1];
        let baseUsd = 0;
        let addonSource = [];
        if (category === "art_only") {
          baseUsd = artEntry[bodyKey];
          addonSource = artEntry.addons || [];
        } else if (category === "rig_only") {
          baseUsd = tierObj[bodyKey];
          addonSource = rigEntry.addons || [];
        } else {
          baseUsd = artEntry[bodyKey] + tierObj[bodyKey];
          addonSource = bundleEntry.addons || [];
        }
        const chosenAddons = addonSource.filter((a) => selectedIds.has(a.id));
        const addonsUsd = chosenAddons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
        const totalUsd = baseUsd + addonsUsd;

        return {
          category,
          scope: bodyKey,
          rigTier: category === "art_only" ? null : tierObj.name,
          baseUsd,
          addons: chosenAddons.map((a) => ({ id: a.id, label: a.label, priceUsd: a.price })),
          estimatedTotalUsd: totalUsd,
          wiseOrUsdtDiscountedUsd: Math.round(totalUsd * 0.9),
          deposit50PercentUsd: Math.round(totalUsd * 0.5),
          currency: "USD",
          termsUrl: `${window.location.origin}/terms`,
        };
      },
    },
    {
      name: "search_portfolio",
      description: "Searches commissioned VTuber client models by name or year and returns featured showcase artwork metadata.",
      inputSchema: {
        type: "object",
        properties: {
          query: { type: "string", description: "Optional client name filter." },
          year: { type: "integer", description: "Optional year filter (e.g. 2026, 2025)." },
          limit: { type: "integer", minimum: 1, maximum: 60 },
        },
      },
      execute: async ({ query = "", year = null, limit = 20 } = {}) => {
        const { portfolio } = await readSections();
        let clients = portfolio.clientsSection?.clients || [];
        if (year) clients = clients.filter((c) => Number(c.year) === Number(year));
        const q = String(query || "").trim().toLowerCase();
        if (q) clients = clients.filter((c) => String(c.name || "").toLowerCase().includes(q));
        const capped = Math.min(60, Math.max(1, Number(limit) || 20));
        return {
          totalMatched: clients.length,
          clients: clients.slice(0, capped).map((c) => ({
            name: c.name,
            year: c.year,
            hdImageUrl: c.hdUrl || consts.media(`clients-hd/${c.file}.webp`),
          })),
          showcaseSlides: (portfolio.gallerySection?.slides || []).map((s) => ({
            label: s.label,
            type: s.type,
            src: consts.media(s.src),
          })),
        };
      },
    },
    {
      name: "get_terms_summary",
      description: "Returns Mia Paprika's Terms and Conditions sections, optionally filtered by topic keyword (payment, refund, deadline, revision, rigging, commercial).",
      inputSchema: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Optional keyword filter." },
        },
      },
      execute: async ({ topic = "" } = {}) => {
        const { terms } = await readSections();
        const secs = terms.sections || [];
        const q = String(topic || "").trim().toLowerCase();
        const filtered = q
          ? secs.filter((s) => s.title.toLowerCase().includes(q) || (s.items || []).some((it) => it.toLowerCase().includes(q)))
          : secs;
        return {
          count: filtered.length,
          sections: filtered.map((s) => ({
            id: s.id,
            title: s.title,
            items: (s.items || []).map((it) => it.replace(/^❥\s*/u, "")),
          })),
        };
      },
    },
    {
      name: "prepare_commission_request",
      description:
        "Mounts and scrolls to the Commission Contact Form and prefills client details cleanly for human review and submission.",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string" },
          commissionType: {
            type: "string",
            enum: ["Illustration", "Live2D Artwork", "Live2D Rigging", "Live2D Artwork + Rigging", "Other"],
          },
          budget: { type: "string" },
          description: { type: "string" },
        },
      },
      execute: async (payload = {}) => {
        window.dispatchEvent(new CustomEvent("miapaprika:mount-section", { detail: { id: "contact" } }));
        await new Promise((r) => setTimeout(r, 80));
        window.dispatchEvent(new CustomEvent("miapaprika:prefill-contact", { detail: payload }));
        const el = document.getElementById("contact");
        if (el) el.scrollIntoView({ behavior: "smooth" });
        return { ok: true, prefilled: payload, formId: "commission-contact-form", readyForUserReview: true };
      },
    },
  ];

  const apiBase = consts.cmsApiUrl();
  window.__MIAPAPRIKA_AGENT_CONTEXT__ = {
    name: "Mia Paprika Studio",
    version: "1.1.0",
    languages: ["en", "es"],
    endpoints: {
      llmsTxt: `${window.location.origin}/llms.txt`,
      llmsFullTxt: `${window.location.origin}/llms-full.txt`,
      agentCard: `${window.location.origin}/.well-known/agent-card.json`,
      apiCatalog: `${window.location.origin}/.well-known/api-catalog`,
      mcpServerCard: `${window.location.origin}/.well-known/mcp/server-card.json`,
      openApi: `${window.location.origin}/.well-known/openapi.json`,
      liveCmsApi: apiBase ? `${apiBase}/api/content` : null,
      remoteMcpEndpoint: apiBase ? `${apiBase}/api/mcp` : null,
    },
    tools: Object.fromEntries(tools.map((t) => [t.name, t.execute])),
    getAvailability: () => readSyncHome().home?.status?.items ?? [],
    getCommissionCatalog: async () => (await readSections()).commissions,
  };

  const mc = typeof navigator !== "undefined" ? navigator.modelContext : null;
  if (!mc || typeof mc.registerTool !== "function") {
    return () => {
      delete window.__MIAPAPRIKA_AGENT_CONTEXT__;
    };
  }

  const cleanups = [];
  for (const tool of tools) {
    try {
      const reg = mc.registerTool(tool);
      if (typeof reg === "function") cleanups.push(reg);
      else if (reg && typeof reg.unregister === "function") cleanups.push(() => reg.unregister());
    } catch {
      // Ignore duplicate registration across hot-reloads
    }
  }

  return () => {
    delete window.__MIAPAPRIKA_AGENT_CONTEXT__;
    cleanups.forEach((fn) => fn());
  };
}
