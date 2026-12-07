import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { consts } from "./Consts.js";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function deepMerge(base, override) {
  if (!isPlainObject(override)) return base;
  const next = { ...base };
  for (const [k, v] of Object.entries(override)) {
    if (v === undefined) continue;
    next[k] = isPlainObject(v) && isPlainObject(base[k]) ? deepMerge(base[k], v) : v;
  }
  return next;
}

export function resolveSiteMedia(value, legacyFolder = "") {
  if (!value) return "";
  if (/^(https?:)?\/\//u.test(value) || value.startsWith("/")) return value;
  const clean = value.replace(/^\/+/u, "");
  if (clean.includes("/") || clean.includes(".")) return consts.media(clean);
  return consts.media(legacyFolder ? `${legacyFolder}/${clean}.webp` : clean);
}

const DEFAULT_SECTIONS = consts.defaultCmsSections();

function mergeWithDefaults(candidate, fallback) {
  const defaults = consts.defaultCmsSections();
  const prev = fallback || defaults;
  return {
    site: deepMerge(defaults.site, candidate.site ?? prev.site),
    home: deepMerge(defaults.home, candidate.home ?? prev.home),
    commissions: deepMerge(defaults.commissions, candidate.commissions ?? prev.commissions),
    portfolio: deepMerge(defaults.portfolio, candidate.portfolio ?? prev.portfolio),
    terms: deepMerge(defaults.terms, candidate.terms ?? prev.terms),
  };
}

const SiteContentContext = createContext({
  sections: DEFAULT_SECTIONS,
  liveSections: DEFAULT_SECTIONS,
  previewActive: false,
  source: "default",
  loading: false,
  updatedAt: null,
  refreshContent: async () => {},
  applyLocalSections: () => {},
  setPreviewSections: () => {},
});

export function SiteContentProvider({ children }) {
  const [sections, setSections] = useState(DEFAULT_SECTIONS);
  const [previewSections, setPreviewSectionsState] = useState(null);
  const [source, setSource] = useState("default");
  const [loading, setLoading] = useState(() => Boolean(consts.cmsApiUrl()));
  const [updatedAt, setUpdatedAt] = useState(null);

  const applyServerSections = useCallback((remoteSections, remoteUpdatedAt = null) => {
    if (!isPlainObject(remoteSections)) return;
    setSections((prev) => mergeWithDefaults(remoteSections, prev));
    setSource("api");
    if (remoteUpdatedAt) setUpdatedAt(remoteUpdatedAt);
  }, []);

  const refreshContent = useCallback(async () => {
    const apiBase = consts.cmsApiUrl();
    if (!apiBase) return;
    try {
      const response = await fetch(`${apiBase}/api/content`, { cache: "no-store" });
      if (!response.ok) return;
      const payload = await response.json();
      if (payload?.sections && Object.keys(payload.sections).length > 0) {
        applyServerSections(payload.sections, payload.updatedAt ?? null);
      }
    } catch {
      // Keep built-in defaults gracefully if Worker API is unreachable
    } finally {
      setLoading(false);
    }
  }, [applyServerSections]);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  const applyLocalSections = useCallback((nextSections) => {
    applyServerSections(nextSections, new Date().toISOString());
  }, [applyServerSections]);

  const setPreviewSections = useCallback((nextSections) => {
    if (!nextSections || !isPlainObject(nextSections)) {
      setPreviewSectionsState(null);
      return;
    }
    setPreviewSectionsState(mergeWithDefaults(nextSections, DEFAULT_SECTIONS));
  }, []);

  const value = useMemo(
    () => ({
      sections: previewSections ?? sections,
      liveSections: sections,
      previewActive: Boolean(previewSections),
      source,
      loading,
      updatedAt,
      refreshContent,
      applyLocalSections,
      setPreviewSections,
    }),
    [sections, previewSections, source, loading, updatedAt, refreshContent, applyLocalSections, setPreviewSections]
  );

  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
