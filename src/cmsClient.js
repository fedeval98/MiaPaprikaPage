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
