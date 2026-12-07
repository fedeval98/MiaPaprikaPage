const VALID_SECTIONS = new Set(["site", "home", "commissions", "portfolio", "terms"]);
const VALID_FOLDERS = new Set(["clients", "clients-hd", "my-work", "figma", "videos", "uploads"]);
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

async function saveSectionWithHistory(env, key, dataObj) {
  const now = new Date().toISOString();
  const jsonText = JSON.stringify(dataObj);
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO sections (key, data, updated_at) VALUES (?1, ?2, ?3)
       ON CONFLICT(key) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
    ).bind(key, jsonText, now),
    env.DB.prepare(
      `INSERT INTO section_history (section_key, data, created_at) VALUES (?1, ?2, ?3)`
    ).bind(key, jsonText, now),
    env.DB.prepare(
      `DELETE FROM section_history
       WHERE section_key = ?1
         AND id NOT IN (SELECT id FROM section_history WHERE section_key = ?1 ORDER BY id DESC LIMIT 20)`
    ).bind(key),
  ]);
  return now;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "OPTIONS") {
      if (!isOriginAllowed(request.headers.get("Origin") || "", env)) {
        return new Response("Forbidden origin", { status: 403 });
      }
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    try {
      if (pathname === "/api/health" && request.method === "GET") {
        return jsonResponse(request, env, {
          ok: true,
          hasDb: Boolean(env.DB),
          hasMedia: Boolean(env.MEDIA),
        });
      }

      if (pathname === "/api/content" && request.method === "GET") {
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
        return jsonResponse(
          request,
          env,
          { updatedAt: latest, sections },
          200,
          { "Cache-Control": "public, max-age=15, stale-while-revalidate=60" }
        );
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
        return jsonResponse(request, env, {
          ok: true,
          key,
          url: baseUrl ? `${baseUrl}/${key}` : key,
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
        return jsonResponse(request, env, {
          ok: true,
          key,
          url: baseUrl ? `${baseUrl}/${key}` : key,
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
