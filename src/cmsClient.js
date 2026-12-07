import consts from "./Consts";

export const TOKEN_STORAGE_KEY = "miapaprika_cms_token";
export const API_OVERRIDE_KEY = "miapaprika_cms_api_override";
export const DRAFT_STORAGE_KEY = "miapaprika_cms_draft";

export const CMS_TABS = [
  { id: "home", label: "Inicio y Estado", previewPage: "home" },
  { id: "commissions", label: "Precios y Comisiones", previewPage: "commissions" },
  { id: "portfolio", label: "Portfolio y Clientes", previewPage: "portfolio" },
  { id: "terms", label: "Términos y Condiciones", previewPage: "terms" },
  { id: "site", label: "Contacto y Redes", previewPage: "home" },
];

export function getStoredItem(key, fallback = "") {
  try {
    return window.sessionStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

export function setStoredItem(key, value) {
  try {
    if (value) window.sessionStorage.setItem(key, value);
    else window.sessionStorage.removeItem(key);
  } catch {
    // ignore storage block
  }
}

export function loadStoredDraftState() {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.draft) return null;
    return {
      draft: parsed.draft,
      dirtyTabs: parsed.dirtyTabs && typeof parsed.dirtyTabs === "object" ? parsed.dirtyTabs : {},
      activeTab: typeof parsed.activeTab === "string" ? parsed.activeTab : "home",
    };
  } catch {
    return null;
  }
}

export function saveStoredDraftState(payload) {
  try {
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage block
  }
}

export function clearStoredDraftState() {
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage block
  }
}

export function resolveCmsApiBase(overrideValue = "") {
  const override = overrideValue || getStoredItem(API_OVERRIDE_KEY);
  return (override || consts.cmsApiUrl()).trim().replace(/\/+$/u, "");
}

export function formatTodayDate(sep = "-") {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}${sep}${mm}${sep}${yyyy}`;
}

export function formatLocalDateTime(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(parsed);
}

const WEBP_PRESETS = {
  clients: { maxWidth: 1400, maxHeight: 3600, quality: 0.9 },
  mywork: { maxWidth: 1200, maxHeight: 2400, quality: 0.9 },
  videos: { maxWidth: 1280, maxHeight: 1280, quality: 0.88 },
  hero: { maxWidth: 1920, maxHeight: 1920, quality: 0.9 },
  figma: { maxWidth: 1600, maxHeight: 2400, quality: 0.9 },
  uploads: { maxWidth: 1600, maxHeight: 2400, quality: 0.9 },
};

export function resolveWebpPreset(folder = "uploads", filePrefix = "") {
  if (folder === "clients-hd") return null;
  const prefix = String(filePrefix || "").toLowerCase();
  if (prefix.includes("hero") || prefix.includes("portada")) return WEBP_PRESETS.hero;
  return WEBP_PRESETS[folder] || WEBP_PRESETS.uploads;
}

/**
 * Converts raster image uploads into standardized WebP matching the site's R2 asset parameters
 * (preserving transparency, aspect ratio, high-quality downscaling, and .webp extension).
 * Videos, SVGs, GIFs, and `clients-hd` / `preserveOriginal` uploads are returned untouched.
 */
export async function convertImageToSiteWebp(
  file,
  targetFilename,
  { folder = "uploads", filePrefix = "", preserveOriginal = false } = {}
) {
  if (!file || typeof document === "undefined" || preserveOriginal || folder === "clients-hd") {
    return { file, filename: targetFilename, converted: false, width: null, height: null };
  }
  const type = String(file.type || "").toLowerCase();
  const isConvertibleRaster =
    type.startsWith("image/") && type !== "image/svg+xml" && type !== "image/gif";
  if (!isConvertibleRaster) {
    return { file, filename: targetFilename, converted: false, width: null, height: null };
  }

  const preset = resolveWebpPreset(folder, filePrefix);
  if (!preset) {
    return { file, filename: targetFilename, converted: false, width: null, height: null };
  }
  let bitmap = null;
  let imgEl = null;
  let srcW = 0;
  let srcH = 0;

  try {
    if (typeof createImageBitmap === "function") {
      bitmap = await createImageBitmap(file);
      srcW = bitmap.width;
      srcH = bitmap.height;
    } else {
      const objectUrl = URL.createObjectURL(file);
      try {
        imgEl = await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("No se pudo decodificar la imagen."));
          img.src = objectUrl;
        });
        srcW = imgEl.naturalWidth || imgEl.width;
        srcH = imgEl.naturalHeight || imgEl.height;
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }

    if (!srcW || !srcH) {
      return { file, filename: targetFilename, converted: false, width: null, height: null };
    }

    const scale = Math.min(1, preset.maxWidth / srcW, preset.maxHeight / srcH);
    const outW = Math.max(1, Math.round(srcW * scale));
    const outH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return { file, filename: targetFilename, converted: false, width: srcW, height: srcH };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(bitmap || imgEl, 0, 0, outW, outH);

    const webpBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", preset.quality));
    if (!webpBlob) {
      return { file, filename: targetFilename, converted: false, width: srcW, height: srcH };
    }

    const webpName = String(targetFilename || "asset.webp").replace(/\.[^.]+$/u, "") + ".webp";
    const webpFile = new File([webpBlob], webpName, { type: "image/webp", lastModified: Date.now() });
    return {
      file: webpFile,
      filename: webpName,
      converted: true,
      width: outW,
      height: outH,
      originalBytes: file.size,
      webpBytes: webpFile.size,
    };
  } finally {
    if (bitmap && typeof bitmap.close === "function") bitmap.close();
  }
}

export function buildWithAutoDates(sourceDraft, targetSectionIds = []) {
  const touched = new Set(Array.isArray(targetSectionIds) ? targetSectionIds : [targetSectionIds]);
  const nextDraft = structuredClone(sourceDraft);
  const autoHeroDate = `Page updated ${formatTodayDate("-")}`;
  const autoPriceDate = `Last price update ${formatTodayDate("/")}`;

  const heroUpdatedChanged = nextDraft.home?.hero?.updatedLabel !== autoHeroDate;
  nextDraft.home = {
    ...nextDraft.home,
    hero: {
      ...nextDraft.home?.hero,
      updatedLabel: autoHeroDate,
    },
  };

  if (touched.has("commissions") && nextDraft.commissions?.modelsSection?.models?.content) {
    nextDraft.commissions = {
      ...nextDraft.commissions,
      modelsSection: {
        ...nextDraft.commissions.modelsSection,
        models: {
          ...nextDraft.commissions.modelsSection.models,
          content: nextDraft.commissions.modelsSection.models.content.map((pkg) => ({
            ...pkg,
            priceUpdated: autoPriceDate,
          })),
        },
      },
    };
  }

  return { nextDraft, heroUpdatedChanged, autoHeroDate };
}

export async function apiFetch(apiBase, path, { method = "GET", token = "", body, raw = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (raw) {
    headers["Content-Type"] = "application/octet-stream";
  } else if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${apiBase}${path}`, {
    method,
    headers,
    body: raw || body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Error en la solicitud (${res.status})`);
  }
  return payload;
}

export async function publishSectionsBatch(apiBase, token, draft, sectionIds) {
  const ids = [...new Set(sectionIds.filter(Boolean))];
  const { nextDraft, heroUpdatedChanged, autoHeroDate } = buildWithAutoDates(draft, ids);
  const sectionsPayload = {};
  for (const id of ids) {
    sectionsPayload[id] = nextDraft[id];
  }
  if (!sectionsPayload.home && heroUpdatedChanged) {
    sectionsPayload.home = nextDraft.home;
  }
  const res = await apiFetch(apiBase, "/api/admin/content", {
    method: "PUT",
    token,
    body: { sections: sectionsPayload },
  });
  return { nextDraft, autoHeroDate, updatedAt: res.updatedAt || null };
}
