import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { consts } from "./Consts.js";

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function deepMerge(base, override) {
  if (override === undefined || override === null) return structuredClone(base);
  if (Array.isArray(base)) return Array.isArray(override) ? structuredClone(override) : structuredClone(base);
  if (!isPlainObject(base) || !isPlainObject(override)) return override;
  const next = { ...structuredClone(base) };
  for (const [k, v] of Object.entries(override)) {
    next[k] = k in base && isPlainObject(base[k]) && isPlainObject(v) ? deepMerge(base[k], v) : structuredClone(v);
  }
  return next;
}

export function resolveSiteMedia(value, legacyFolder = "") {
  if (!value) return "";
  if (value.startsWith("data:") || value.startsWith("blob:")) return value;
  if (/^\/(?:videos|figma|clients|clients-hd|clients-thumb|mywork|my-work|uploads)\//u.test(value)) {
    return consts.media(value.replace(/^\/+/u, ""));
  }
  if (value.startsWith("/")) return value;
  if (/^(https?:)?\/\//u.test(value)) return consts.media(value);
  const clean = value.replace(/^\/+/u, "");
  if (clean.includes("/") || clean.includes(".")) return consts.media(clean);
  return consts.media(legacyFolder ? `${legacyFolder}/${clean}.webp` : clean);
}

const DEFAULT_BASE_SECTIONS = consts.defaultBaseCmsSections();

function mergeBaseWithServer(candidate, fallback) {
  const base = consts.defaultBaseCmsSections();
  const prev = fallback || base;
  return {
    site: deepMerge(base.site, candidate.site ?? prev.site),
    home: deepMerge(base.home, candidate.home ?? prev.home),
    commissions: candidate.commissions ?? prev.commissions ?? null,
    portfolio: candidate.portfolio ?? prev.portfolio ?? null,
    terms: candidate.terms ?? prev.terms ?? null,
  };
}

const SiteContentContext = createContext({
  sections: DEFAULT_BASE_SECTIONS,
  liveSections: DEFAULT_BASE_SECTIONS,
  previewActive: false,
  source: "default",
  updatedAt: null,
  loading: false,
  refreshContent: async () => {},
  applyLocalSections: () => {},
  setPreviewSections: () => {},
});

export function SiteContentProvider({ children }) {
  const [liveSections, setLiveSections] = useState(DEFAULT_BASE_SECTIONS);
  const [previewOverride, setPreviewOverride] = useState(null);
  const [source, setSource] = useState("default");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(consts.cmsApiUrl()));

  const applyLocalSections = useCallback((nextSections) => {
    if (!nextSections || typeof nextSections !== "object") return;
    setLiveSections((prev) => mergeBaseWithServer(nextSections, prev));
    setSource("local");
  }, []);

  const refreshContent = useCallback(async () => {
    const apiBase = consts.cmsApiUrl();
    if (!apiBase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/content`, { cache: "no-store" });
      if (!res.ok) throw new Error(`CMS HTTP ${res.status}`);
      const data = await res.json();
      if (data && data.sections && typeof data.sections === "object") {
        setLiveSections((prev) => mergeBaseWithServer(data.sections, prev));
        setSource(data.source || "d1");
        if (data.updatedAt) setUpdatedAt(data.updatedAt);
      }
    } catch (err) {
      console.warn("CMS fallback to bundled defaults:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  const setPreviewSections = useCallback((draftSections) => {
    setPreviewOverride(draftSections && typeof draftSections === "object" ? draftSections : null);
  }, []);

  const activeSections = useMemo(
    () => (previewOverride ? mergeBaseWithServer(previewOverride, liveSections) : liveSections),
    [previewOverride, liveSections]
  );

  const value = useMemo(
    () => ({
      sections: activeSections,
      liveSections,
      previewActive: Boolean(previewOverride),
      source,
      updatedAt,
      loading,
      refreshContent,
      applyLocalSections,
      setPreviewSections,
    }),
    [activeSections, liveSections, previewOverride, source, updatedAt, loading, refreshContent, applyLocalSections, setPreviewSections]
  );

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}

/** Merges a lazy route's local default schema with any live D1/preview section payload. */
export function useResolvedSection(sectionKey, fallbackDefault) {
  const { sections } = useSiteContent();
  const raw = sections[sectionKey];
  return useMemo(() => (raw ? deepMerge(fallbackDefault, raw) : fallbackDefault), [fallbackDefault, raw]);
}
