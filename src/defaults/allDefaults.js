import { consts } from "../Consts.js";
import { deepMerge } from "../ContentContext.jsx";
import { DEFAULT_COMMISSIONS_SECTION } from "./commissionsDefaults.js";
import { DEFAULT_PORTFOLIO_SECTION } from "./portfolioDefaults.js";
import { DEFAULT_TERMS_SECTION } from "./termsDefaults.js";

/** Returns the complete deep-cloned CMS sections object for Admin and Preview views. */
export function buildDefaultCmsSections() {
  return {
    ...consts.defaultBaseCmsSections(),
    commissions: structuredClone(DEFAULT_COMMISSIONS_SECTION),
    portfolio: structuredClone(DEFAULT_PORTFOLIO_SECTION),
    terms: structuredClone(DEFAULT_TERMS_SECTION),
  };
}

/** Deep-merges partial live/D1 sections with complete CMS defaults across every tab. */
export function hydrateFullSections(partialSections) {
  const fullDefaults = buildDefaultCmsSections();
  if (!partialSections || typeof partialSections !== "object") return fullDefaults;
  return {
    site: deepMerge(fullDefaults.site, partialSections.site),
    home: deepMerge(fullDefaults.home, partialSections.home),
    commissions: deepMerge(fullDefaults.commissions, partialSections.commissions),
    portfolio: deepMerge(fullDefaults.portfolio, partialSections.portfolio),
    terms: deepMerge(fullDefaults.terms, partialSections.terms),
  };
}
