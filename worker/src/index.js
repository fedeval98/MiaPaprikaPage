const VALID_SECTIONS = new Set(["site", "home", "commissions", "portfolio", "terms"]);
const VALID_FOLDERS = new Set(["clients", "clients-hd", "clients-thumb", "mywork", "my-work", "figma", "videos", "uploads"]);
const ALLOWED_MIME_TYPES = new Set([
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/avif",
  "image/svg+xml",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const MAX_MULTIPART_BYTES = 1024 * 1024 * 1024; // 1 GB
const MAX_PART_BYTES = 50 * 1024 * 1024;
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

const encoder = new TextEncoder();

function base64UrlEncode(input) {
  const bytes = typeof input === "string" ? encoder.encode(input) : new Uint8Array(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function base64UrlDecode(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(str.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function timingSafeStringEqual(provided, expected) {
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

async function importHmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signJwt(payload, secret) {
  const headerPart = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payloadPart = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const key = await importHmacKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(data));
  return `${data}.${base64UrlEncode(sig)}`;
}

async function verifyJwt(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, sigPart] = parts;
  const data = `${headerPart}.${payloadPart}`;
  const key = await importHmacKey(secret);
  let sigBytes;
  try {
    sigBytes = base64UrlDecode(sigPart);
  } catch {
    return null;
  }
  const valid = await crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(data));
  if (!valid) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(payloadPart)));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

function isOriginAllowed(origin, env) {
  if (!origin) return true;
  const raw = (env.ALLOWED_ORIGINS || "*").trim();
  if (raw === "*") return true;
  const patterns = raw.split(",").map((s) => s.trim()).filter(Boolean);
  for (const pattern of patterns) {
    if (pattern === origin) return true;
    if (pattern === "http://localhost:*" || pattern === "http://127.0.0.1:*") {
      try {
        const parsed = new URL(origin);
        if (parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")) {
          return true;
        }
      } catch {
        // Ignore malformed origin header
      }
    }
    if (pattern.startsWith("https://*.")) {
      const domain = pattern.slice("https://*.".length);
      try {
        const parsed = new URL(origin);
        if (parsed.protocol === "https:" && (parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`))) {
          return true;
        }
      } catch {
        // Ignore malformed origin header
      }
    }
  }
  return false;
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = isOriginAllowed(origin, env);
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && allowed) {
    headers["Access-Control-Allow-Origin"] = origin;
  } else if (!origin && (env.ALLOWED_ORIGINS || "*").trim() === "*") {
    headers["Access-Control-Allow-Origin"] = "*";
  }
  return headers;
}

function jsonResponse(request, env, data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: {
      ...corsHeaders(request, env),
      ...extraHeaders,
    },
  });
}

function publicCorsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
    "Access-Control-Max-Age": "86400",
  };
}

async function loadSectionsMap(env) {
  const { results } = await env.DB.prepare("SELECT key, data, updated_at FROM sections").all();
  const sections = {};
  let latest = null;
  for (const row of results || []) {
    try {
      sections[row.key] = JSON.parse(row.data);
    } catch {
      // Skip malformed row gracefully
    }
    if (!latest || row.updated_at > latest) latest = row.updated_at;
  }
  return { updatedAt: latest, sections };
}

function renderMarkdownPage(page, sections, mediaBase) {
  const cleanPage = String(page || "home").toLowerCase();
  const home = sections.home || {};
  const site = sections.site || {};
  const comm = sections.commissions || {};
  const portfolio = sections.portfolio || {};
  const terms = sections.terms || {};

  if (cleanPage === "commissions") {
    const m = comm.modelsSection?.models?.content || [];
    const art = m[0] || {};
    const rigTiers = m[1]?.tiers || [];
    const illus = comm.illustrationsSection?.illustrations?.content || [];
    return [
      `# ${comm.modelsSection?.title || "Vtuber Models & Commissions"} — Mia Paprika`,
      "",
      `> ${comm.modelsSection?.eyebrow || "Live2D Artwork & Rigging"}`,
      "",
      "## Live2D Art Only (Provided by Mia Paprika)",
      art.fullbody ? `- **Fullbody PSD Model**: $${art.fullbody} USD` : "- **Fullbody PSD Model**: $3,000 USD",
      art.halfbody ? `- **Halfbody PSD Model**: $${art.halfbody} USD` : "- **Halfbody PSD Model**: $1,700 USD",
      ...(art.features || []).map((f) => `  - ${f}`),
      "",
      "## Live2D Rig Only (Provided by SrCalabazaVT)",
      ...rigTiers.map((t) => `- **${t.code} ${t.name}**: Fullbody $${t.fullbody} USD · Halfbody $${t.halfbody} USD — ${t.tagline}`),
      "",
      "## Illustrations",
      ...illus.map((item) => `- **${item.title}** (${item.scopeDesc}): ${item.rangeLabel} · Extra character ${item.extraCharLabel}`),
      "",
      `- Contact: ${site.contactEmail || "miapaprikacontact@gmail.com"}`,
    ].join("\n");
  }

  if (cleanPage === "portfolio") {
    const clients = portfolio.clientsSection?.clients || [];
    const slides = portfolio.gallerySection?.slides || [];
    return [
      `# ${portfolio.gallerySection?.title || "Portfolio"} — Mia Paprika`,
      "",
      `> ${portfolio.gallerySection?.eyebrow || "Live2D Showcase & Featured Art"} (${clients.length} client models archived)`,
      "",
      "## Featured Showcase",
      ...slides.map((s) => `- **${s.label}** (${s.type}): ${s.src}`),
      "",
      "## Client Models",
      ...clients.map((c) => `- **${c.name}** (${c.year}): ${c.hdUrl || c.imageUrl || `${mediaBase}/clients-hd/${c.file}.webp`}`),
    ].join("\n");
  }

  if (cleanPage === "terms") {
    const secs = terms.sections || [];
    return [
      `# ${terms.title || "Terms and Conditions"} — Mia Paprika`,
      "",
      `> ${terms.subtitle || "Commission Guidelines & Policy"}`,
      "",
      ...secs.flatMap((s) => [
        `## ${s.title}`,
        ...(s.items || []).map((it) => `- ${it.replace(/^❥\s*/u, "")}`),
        "",
      ]),
    ].join("\n");
  }

  const statuses = home.status?.items || [];
  return [
    `# ${home.hero?.title || "Mia Paprika"} — ${home.hero?.eyebrow || "Live2D Artist & Character Illustrator"}`,
    "",
    `> ${home.hero?.bio || "Live2D models & character illustrations."} (${home.hero?.bioHighlight || "English / Spanish = OK!"})`,
    "",
    `Last updated: ${home.hero?.updatedLabel || ""}`,
    "",
    "## Live Commission Availability",
    ...statuses.map((s) => `- **${s.label}**: ${s.open ? "Open" : "Closed"}`),
    "",
    home.status?.description || "",
    "",
    `- Response time: ${home.status?.responseTime || "Usually 1–2 days"}`,
    `- Contact Email: ${site.contactEmail || "miapaprikacontact@gmail.com"}`,
    "",
    "## Navigation",
    "- Commissions & Pricing: `/commissions`",
    "- Portfolio & Clients: `/portfolio`",
    "- Terms and Conditions: `/terms`",
  ].join("\n");
}

const MCP_TOOLS = [
  {
    name: "get_commission_status",
    description: "Returns real-time commission availability (Illustrations, Live2D Art, Live2D Rigging), response time, and contact info from live D1.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "estimate_commission_quote",
    description: "Calculates an estimated USD commission cost (art_only, rig_only, art_and_rig, or illustration) including 10% Wise/USDT discount.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", enum: ["art_only", "rig_only", "art_and_rig", "illustration"] },
        scope: { type: "string", enum: ["fullbody", "halfbody", "portrait"] },
        rigTier: { type: "integer", enum: [1, 2, 3] },
        extraCharacters: { type: "integer", minimum: 0, maximum: 10 },
        addonIds: { type: "array", items: { type: "string" } },
      },
      required: ["category"],
    },
  },
  {
    name: "search_portfolio",
    description: "Searches commissioned VTuber client models by year or name and returns showcase gallery entries.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        year: { type: "integer" },
        limit: { type: "integer", minimum: 1, maximum: 60 },
      },
    },
  },
  {
    name: "get_terms_summary",
    description: "Returns Terms and Conditions sections, optionally filtered by topic keyword (payment, refund, deadline, revision, rigging, commercial).",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string" },
      },
    },
  },
];

function executeMcpTool(name, args, sections) {
  if (name === "get_commission_status") {
    const home = sections.home || {};
    const site = sections.site || {};
    return {
      updatedLabel: home.hero?.updatedLabel || null,
      statuses: home.status?.items || [],
      responseTime: home.status?.responseTime || "1–2 days",
      languages: ["English", "Spanish"],
      contactEmail: site.contactEmail || "miapaprikacontact@gmail.com",
    };
  }
  if (name === "estimate_commission_quote") {
    const comm = sections.commissions || {};
    const models = comm.modelsSection?.models?.content || [];
    const category = args?.category || "art_and_rig";
    const scope = args?.scope || "fullbody";
    const bodyKey = scope === "halfbody" ? "halfbody" : "fullbody";
    if (category === "illustration") {
      const list = comm.illustrationsSection?.illustrations?.content || [];
      const match = list.find((x) => x.id === scope) || list[0] || { id: "fullbody", maxPrice: 600, extraCharPrice: 90 };
      const extraCost = Math.max(0, Number(args?.extraCharacters) || 0) * (match.extraCharPrice || 0);
      const total = (match.maxPrice || 0) + extraCost;
      return { category, scope: match.id, rangeLabel: match.rangeLabel, estimatedMaxUsd: total, wiseOrUsdtDiscountedMaxUsd: Math.round(total * 0.9), currency: "USD" };
    }
    const art = models[0] || { fullbody: 3000, halfbody: 1700, addons: [] };
    const rig = models[1] || { tiers: [{ id: 1, name: "Starter", fullbody: 1500, halfbody: 1000 }, { id: 2, name: "Balanced", fullbody: 2500, halfbody: 1600 }, { id: 3, name: "Complete", fullbody: 3500, halfbody: 2300 }], addons: [] };
    const bundle = models[2] || { addons: [] };
    const tierObj = (rig.tiers || []).find((t) => t.id === Number(args?.rigTier || 2)) || rig.tiers?.[1] || { name: "Balanced", fullbody: 2500, halfbody: 1600 };
    const baseUsd = category === "art_only" ? art[bodyKey] : category === "rig_only" ? tierObj[bodyKey] : (art[bodyKey] || 0) + (tierObj[bodyKey] || 0);
    const addonSource = category === "art_only" ? (art.addons || []) : category === "rig_only" ? (rig.addons || []) : (bundle.addons || []);
    const selected = new Set(Array.isArray(args?.addonIds) ? args.addonIds : []);
    const chosen = addonSource.filter((a) => selected.has(a.id));
    const totalUsd = baseUsd + chosen.reduce((s, a) => s + (Number(a.price) || 0), 0);
    return {
      category,
      scope: bodyKey,
      rigTier: category === "art_only" ? null : tierObj.name,
      baseUsd,
      addons: chosen.map((a) => ({ id: a.id, label: a.label, priceUsd: a.price })),
      estimatedTotalUsd: totalUsd,
      wiseOrUsdtDiscountedUsd: Math.round(totalUsd * 0.9),
      deposit50PercentUsd: Math.round(totalUsd * 0.5),
      currency: "USD",
    };
  }
  if (name === "search_portfolio") {
    const portfolio = sections.portfolio || {};
    const q = String(args?.query || "").trim().toLowerCase();
    const yr = args?.year ? Number(args.year) : null;
    const limit = Math.min(60, Math.max(1, Number(args?.limit) || 20));
    let clients = portfolio.clientsSection?.clients || [];
    if (yr) clients = clients.filter((c) => Number(c.year) === yr);
    if (q) clients = clients.filter((c) => String(c.name || "").toLowerCase().includes(q));
    return {
      totalMatched: clients.length,
      clients: clients.slice(0, limit).map((c) => ({ name: c.name, year: c.year, file: c.file })),
      showcaseSlides: (portfolio.gallerySection?.slides || []).map((s) => ({ label: s.label, type: s.type })),
    };
  }
  if (name === "get_terms_summary") {
    const secs = sections.terms?.sections || [];
    const topic = String(args?.topic || "").trim().toLowerCase();
    const filtered = topic
      ? secs.filter((s) => s.title.toLowerCase().includes(topic) || (s.items || []).some((it) => it.toLowerCase().includes(topic)))
      : secs;
    return {
      count: filtered.length,
      sections: filtered.map((s) => ({ id: s.id, title: s.title, items: (s.items || []).map((it) => it.replace(/^❥\s*/u, "")) })),
    };
  }
  return null;
}

async function requireAdmin(request, env) {
  const secret = env.SESSION_SECRET || env.ADMIN_PASSWORD;
  if (!secret) {
    return { error: jsonResponse(request, env, { error: "Admin auth is not configured on Worker" }, 503) };
  }
  const authHeader = request.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return { error: jsonResponse(request, env, { error: "Missing authorization token" }, 401) };
  }
  const payload = await verifyJwt(token, secret);
  if (!payload || payload.role !== "admin") {
    return { error: jsonResponse(request, env, { error: "Invalid or expired session" }, 401) };
  }
  return { payload };
}

function sanitizeFilename(rawName) {
  const trimmed = String(rawName || "upload").trim().toLowerCase();
  const dotIdx = trimmed.lastIndexOf(".");
  const base = dotIdx > 0 ? trimmed.slice(0, dotIdx) : trimmed;
  const ext = dotIdx > 0 ? trimmed.slice(dotIdx).replace(/[^a-z0-9.]/g, "") : "";
  const cleanBase = base.replace(/[^a-z0-9-_]+/g, "-").replace(/^-+|-+$/g, "") || "asset";
  return `${cleanBase}${ext}`;
}

function formatArgentinaIso(date = new Date()) {
  const shifted = new Date(date.getTime() - 3 * 60 * 60 * 1000);
  const pad = (n, len = 2) => String(n).padStart(len, "0");
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}T${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}:${pad(shifted.getUTCSeconds())}.${pad(shifted.getUTCMilliseconds(), 3)}-03:00`;
}

async function saveSectionWithHistory(env, key, dataObj) {
  const now = formatArgentinaIso();
  const jsonText = JSON.stringify(dataObj);
  const prevRow = await env.DB.prepare("SELECT data FROM sections WHERE key = ?1").bind(key).first();
  const backupJson = prevRow?.data ?? jsonText;
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO sections (key, data, updated_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
    ).bind(key, jsonText, now),
    env.DB.prepare(
      `INSERT INTO section_history (section_key, data, created_at) VALUES (?1, ?2, ?3)`
    ).bind(key, backupJson, now),
    env.DB.prepare(
      `DELETE FROM section_history
       WHERE section_key = ?1
         AND id NOT IN (SELECT id FROM section_history WHERE section_key = ?1 ORDER BY id DESC LIMIT 20)`
    ).bind(key),
  ]);
  return now;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname.startsWith("/media/") && (request.method === "GET" || request.method === "HEAD")) {
      const key = decodeURIComponent(pathname.slice("/media/".length)).replace(/^\/+/u, "");
      if (!key || key.includes("..") || !env.MEDIA) {
        return new Response("Not found", { status: 404 });
      }
      const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
      const cacheKey = new Request(url.toString(), { method: "GET" });
      if (cache && request.method === "GET") {
        const cached = await cache.match(cacheKey);
        if (cached) return cached;
      }
      const obj = await env.MEDIA.get(key);
      if (!obj) {
        return new Response("Not found", { status: 404 });
      }
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set("etag", obj.httpEtag);
      headers.set("cache-control", "public, max-age=31536000, immutable");
      headers.set("access-control-allow-origin", "*");
      headers.set("timing-allow-origin", "*");
      if (!headers.get("content-type")) {
        if (key.endsWith(".svg")) headers.set("content-type", "image/svg+xml");
        else if (key.endsWith(".webp")) headers.set("content-type", "image/webp");
      }
      const response = new Response(request.method === "HEAD" ? null : obj.body, { headers });
      if (cache && request.method === "GET" && ctx?.waitUntil) {
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      return response;
    }

    if (request.method === "OPTIONS") {
      if (pathname === "/api/mcp" || pathname === "/api/content" || pathname === "/api/health" || pathname.startsWith("/api/markdown")) {
        return new Response(null, { status: 204, headers: publicCorsHeaders() });
      }
      if (!isOriginAllowed(request.headers.get("Origin") || "", env)) {
        return new Response("Forbidden origin", { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    try {
      if (pathname === "/api/health" && request.method === "GET") {
        return Response.json(
          {
            ok: true,
            hasDb: Boolean(env.DB),
            hasMedia: Boolean(env.MEDIA),
            agentic: { mcp: "/api/mcp", markdown: "/api/markdown" },
          },
          { status: 200, headers: publicCorsHeaders() }
        );
      }

      if (pathname === "/api/content" && request.method === "GET") {
        const { updatedAt, sections } = await loadSectionsMap(env);
        const accept = request.headers.get("Accept") || "";
        if (accept.includes("text/markdown")) {
          const md = renderMarkdownPage("home", sections, env.MEDIA_PUBLIC_URL || "");
          return new Response(md, {
            status: 200,
            headers: {
              ...publicCorsHeaders(),
              "Content-Type": "text/markdown; charset=utf-8",
              "Vary": "Accept",
              "Cache-Control": "public, max-age=15, stale-while-revalidate=60",
            },
          });
        }
        return Response.json(
          { updatedAt, sections },
          {
            status: 200,
            headers: {
              ...publicCorsHeaders(),
              "Vary": "Accept",
              "Cache-Control": "public, max-age=15, stale-while-revalidate=60",
            },
          }
        );
      }

      if ((pathname === "/api/markdown" || pathname.startsWith("/api/markdown/")) && request.method === "GET") {
        const page = pathname === "/api/markdown" ? "home" : pathname.slice("/api/markdown/".length);
        const { sections } = await loadSectionsMap(env);
        const md = renderMarkdownPage(page, sections, env.MEDIA_PUBLIC_URL || "");
        return new Response(md, {
          status: 200,
          headers: {
            ...publicCorsHeaders(),
            "Content-Type": "text/markdown; charset=utf-8",
            "Cache-Control": "public, max-age=30, stale-while-revalidate=120",
          },
        });
      }

      if (pathname === "/api/mcp") {
        if (request.method === "GET") {
          return Response.json(
            {
              protocolVersion: "2025-03-26",
              serverInfo: { name: "miapaprika-cms-mcp", version: "1.0.0" },
              capabilities: { tools: {} },
              tools: MCP_TOOLS,
            },
            { status: 200, headers: publicCorsHeaders() }
          );
        }
        if (request.method === "POST") {
          const msg = await request.json().catch(() => null);
          const id = msg?.id ?? null;
          const method = msg?.method;
          if (!msg || typeof method !== "string") {
            return Response.json(
              { jsonrpc: "2.0", id, error: { code: -32600, message: "Invalid JSON-RPC request" } },
              { status: 400, headers: publicCorsHeaders() }
            );
          }
          if (method === "notifications/initialized") {
            return new Response(null, { status: 204, headers: publicCorsHeaders() });
          }
          let result;
          if (method === "initialize") {
            result = {
              protocolVersion: "2025-03-26",
              serverInfo: { name: "miapaprika-cms-mcp", version: "1.0.0" },
              capabilities: { tools: {} },
            };
          } else if (method === "ping") {
            result = {};
          } else if (method === "tools/list") {
            result = { tools: MCP_TOOLS };
          } else if (method === "tools/call") {
            const toolName = msg.params?.name;
            const args = msg.params?.arguments || {};
            const { sections } = await loadSectionsMap(env);
            const toolOut = executeMcpTool(toolName, args, sections);
            if (!toolOut) {
              return Response.json(
                { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${toolName}` } },
                { status: 404, headers: publicCorsHeaders() }
              );
            }
            result = {
              content: [{ type: "text", text: JSON.stringify(toolOut, null, 2) }],
              isError: false,
            };
          } else {
            return Response.json(
              { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } },
              { status: 404, headers: publicCorsHeaders() }
            );
          }
          return Response.json({ jsonrpc: "2.0", id, result }, { status: 200, headers: publicCorsHeaders() });
        }
      }

      if (pathname === "/api/auth/login" && request.method === "POST") {
        if (!env.ADMIN_PASSWORD) {
          return jsonResponse(request, env, { error: "ADMIN_PASSWORD secret is not set" }, 503);
        }
        const body = await request.json().catch(() => null);
        const password = typeof body?.password === "string" ? body.password : "";
        if (!password) {
          return jsonResponse(request, env, { error: "Password is required" }, 400);
        }
        const valid = await timingSafeStringEqual(password, env.ADMIN_PASSWORD);
        if (!valid) {
          return jsonResponse(request, env, { error: "Incorrect password" }, 401);
        }
        const now = Math.floor(Date.now() / 1000);
        const exp = now + TOKEN_TTL_SECONDS;
        const secret = env.SESSION_SECRET || env.ADMIN_PASSWORD;
        const token = await signJwt({ role: "admin", iat: now, exp }, secret);
        return jsonResponse(request, env, { token, exp });
      }

      if (pathname === "/api/auth/verify" && request.method === "GET") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        return jsonResponse(request, env, { authenticated: true, exp: auth.payload.exp });
      }

      if (pathname === "/api/admin/content" && request.method === "PUT") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        const body = await request.json().catch(() => null);
        const sectionsObj = body?.sections;
        if (!sectionsObj || typeof sectionsObj !== "object") {
          return jsonResponse(request, env, { error: "Expected { sections: {...} }" }, 400);
        }
        let saved = 0;
        let lastUpdatedAt = null;
        for (const [key, data] of Object.entries(sectionsObj)) {
          if (!VALID_SECTIONS.has(key) || !data || typeof data !== "object") continue;
          lastUpdatedAt = await saveSectionWithHistory(env, key, data);
          saved += 1;
        }
        return jsonResponse(request, env, { ok: true, saved, updatedAt: lastUpdatedAt });
      }

      const sectionMatch = pathname.match(/^\/api\/admin\/content\/([a-z]+)$/u);
      if (sectionMatch && request.method === "PUT") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        const key = sectionMatch[1];
        if (!VALID_SECTIONS.has(key)) {
          return jsonResponse(request, env, { error: `Invalid section: ${key}` }, 400);
        }
        const body = await request.json().catch(() => null);
        if (!body || typeof body.data !== "object" || body.data === null) {
          return jsonResponse(request, env, { error: "Expected { data: {...} }" }, 400);
        }
        const updatedAt = await saveSectionWithHistory(env, key, body.data);
        return jsonResponse(request, env, { ok: true, key, updatedAt });
      }

      const historyMatch = pathname.match(/^\/api\/admin\/history\/([a-z]+)$/u);
      if (historyMatch && request.method === "GET") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        const key = historyMatch[1];
        if (!VALID_SECTIONS.has(key)) {
          return jsonResponse(request, env, { error: `Invalid section: ${key}` }, 400);
        }
        const { results } = await env.DB.prepare(
          "SELECT id, data, created_at FROM section_history WHERE section_key = ?1 ORDER BY id DESC LIMIT 15"
        )
          .bind(key)
          .all();
        const items = (results || []).map((row) => ({
          id: row.id,
          createdAt: row.created_at,
          data: JSON.parse(row.data),
        }));
        return jsonResponse(request, env, { key, items });
      }

      if (pathname === "/api/admin/upload" && request.method === "POST") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        if (!env.MEDIA) {
          return jsonResponse(request, env, { error: "MEDIA R2 binding is not configured" }, 503);
        }
        const form = await request.formData();
        const file = form.get("file");
        const rawFolder = String(form.get("folder") || "uploads").trim();
        const folder = VALID_FOLDERS.has(rawFolder) ? rawFolder : "uploads";
        if (!(file instanceof File)) {
          return jsonResponse(request, env, { error: "Missing file field" }, 400);
        }
        if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
          return jsonResponse(
            request,
            env,
            { error: "Single-request upload must be under 50 MB (use multipart endpoints for larger videos)" },
            400
          );
        }
        if (!ALLOWED_MIME_TYPES.has(file.type)) {
          return jsonResponse(request, env, { error: `Unsupported file type: ${file.type || "unknown"}` }, 400);
        }
        const requestedName = form.get("filename");
        const cleanName = sanitizeFilename(requestedName || file.name);
        const key = `${folder}/${cleanName}`;

        await env.MEDIA.put(key, file.stream(), {
          httpMetadata: {
            contentType: file.type,
            cacheControl: "public, max-age=31536000, immutable",
          },
        });

        const baseUrl = String(env.MEDIA_PUBLIC_URL || "").replace(/\/+$/u, "");
        const version = Date.now();
        const mediaCache = typeof caches !== "undefined" && caches.default ? caches.default : null;
        if (mediaCache && ctx?.waitUntil) {
          ctx.waitUntil(mediaCache.delete(new Request(`${url.origin}/media/${key}`)).catch(() => {}));
        }
        return jsonResponse(request, env, {
          ok: true,
          key,
          url: baseUrl ? `${baseUrl}/${key}?v=${version}` : `${key}?v=${version}`,
        });
      }

      if (pathname === "/api/admin/upload/multipart/start" && request.method === "POST") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        if (!env.MEDIA) {
          return jsonResponse(request, env, { error: "MEDIA R2 binding is not configured" }, 503);
        }
        const body = await request.json().catch(() => null);
        const filename = typeof body?.filename === "string" ? body.filename : "";
        const contentType = typeof body?.contentType === "string" ? body.contentType : "";
        const size = Number(body?.size || 0);
        const rawFolder = String(body?.folder || "uploads").trim();
        const folder = VALID_FOLDERS.has(rawFolder) ? rawFolder : "uploads";
        if (!filename || size <= 0 || size > MAX_MULTIPART_BYTES) {
          return jsonResponse(request, env, { error: "File size must be between 1 byte and 1 GB" }, 400);
        }
        if (!ALLOWED_MIME_TYPES.has(contentType)) {
          return jsonResponse(request, env, { error: `Unsupported file type: ${contentType || "unknown"}` }, 400);
        }
        const cleanName = sanitizeFilename(filename);
        const key = `${folder}/${cleanName}`;
        const multipart = await env.MEDIA.createMultipartUpload(key, {
          httpMetadata: {
            contentType,
            cacheControl: "public, max-age=31536000, immutable",
          },
        });
        return jsonResponse(request, env, {
          ok: true,
          key: multipart.key,
          uploadId: multipart.uploadId,
        });
      }

      if (pathname === "/api/admin/upload/multipart/part" && request.method === "PUT") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        if (!env.MEDIA) {
          return jsonResponse(request, env, { error: "MEDIA R2 binding is not configured" }, 503);
        }
        const key = url.searchParams.get("key") || "";
        const uploadId = url.searchParams.get("uploadId") || "";
        const partNumber = Number(url.searchParams.get("partNumber") || 0);
        if (!key || key.includes("..") || !uploadId || !Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
          return jsonResponse(request, env, { error: "Invalid multipart upload parameters" }, 400);
        }
        const chunk = await request.arrayBuffer();
        if (chunk.byteLength <= 0 || chunk.byteLength > MAX_PART_BYTES) {
          return jsonResponse(request, env, { error: "Invalid chunk byte size" }, 400);
        }
        const multipart = env.MEDIA.resumeMultipartUpload(key, uploadId);
        const uploadedPart = await multipart.uploadPart(partNumber, chunk);
        return jsonResponse(request, env, {
          ok: true,
          partNumber: uploadedPart.partNumber,
          etag: uploadedPart.etag,
        });
      }

      if (pathname === "/api/admin/upload/multipart/complete" && request.method === "POST") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        if (!env.MEDIA) {
          return jsonResponse(request, env, { error: "MEDIA R2 binding is not configured" }, 503);
        }
        const body = await request.json().catch(() => null);
        const key = typeof body?.key === "string" ? body.key : "";
        const uploadId = typeof body?.uploadId === "string" ? body.uploadId : "";
        const parts = Array.isArray(body?.parts) ? body.parts : null;
        if (!key || key.includes("..") || !uploadId || !parts || parts.length === 0) {
          return jsonResponse(request, env, { error: "Missing multipart completion payload" }, 400);
        }
        const multipart = env.MEDIA.resumeMultipartUpload(key, uploadId);
        await multipart.complete(parts);
        const baseUrl = String(env.MEDIA_PUBLIC_URL || "").replace(/\/+$/u, "");
        const version = Date.now();
        const mediaCache = typeof caches !== "undefined" && caches.default ? caches.default : null;
        if (mediaCache && ctx?.waitUntil) {
          ctx.waitUntil(mediaCache.delete(new Request(`${url.origin}/media/${key}`)).catch(() => {}));
        }
        return jsonResponse(request, env, {
          ok: true,
          key,
          url: baseUrl ? `${baseUrl}/${key}?v=${version}` : `${key}?v=${version}`,
        });
      }

      if (pathname === "/api/admin/upload/multipart/abort" && request.method === "POST") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        if (!env.MEDIA) {
          return jsonResponse(request, env, { error: "MEDIA R2 binding is not configured" }, 503);
        }
        const body = await request.json().catch(() => null);
        const key = typeof body?.key === "string" ? body.key : "";
        const uploadId = typeof body?.uploadId === "string" ? body.uploadId : "";
        if (!key || key.includes("..") || !uploadId) {
          return jsonResponse(request, env, { error: "Missing multipart abort payload" }, 400);
        }
        await env.MEDIA.resumeMultipartUpload(key, uploadId).abort().catch(() => {});
        return jsonResponse(request, env, { ok: true });
      }

      if (pathname === "/api/admin/media" && request.method === "DELETE") {
        const auth = await requireAdmin(request, env);
        if (auth.error) return auth.error;
        const body = await request.json().catch(() => null);
        const key = typeof body?.key === "string" ? body.key.replace(/^\/+/u, "") : "";
        if (!key || key.includes("..")) {
          return jsonResponse(request, env, { error: "Invalid key" }, 400);
        }
        await env.MEDIA.delete(key);
        return jsonResponse(request, env, { ok: true, deleted: key });
      }

      return jsonResponse(request, env, { error: "Not found" }, 404);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error(JSON.stringify({ message: "worker unhandled error", error: message, pathname }));
      return jsonResponse(request, env, { error: "Internal server error" }, 500);
    }
  },
};
