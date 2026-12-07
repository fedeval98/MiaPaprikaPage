import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { consts } from "./Consts.js";
import { ROUTE_SEO, buildStructuredData } from "./seoData.js";

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/** Keeps document `<title>`, canonical, OpenGraph, robots, and JSON-LD synchronized per route. */
export default function Seo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/u, "");
    const meta = ROUTE_SEO[cleanPath] || ROUTE_SEO["/"];
    const origin = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/u, "");
    const canonicalUrl = `${origin}${cleanPath}`;
    const ogImage = consts.media(meta.ogImageKey);

    document.title = meta.title;
    upsertMeta("name", "description", meta.description);
    upsertMeta("name", "robots", meta.robots);
    upsertMeta("property", "og:type", meta.ogType);
    upsertMeta("property", "og:title", meta.title);
    upsertMeta("property", "og:description", meta.description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", ogImage);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", meta.title);
    upsertMeta("name", "twitter:description", meta.description);
    upsertMeta("name", "twitter:image", ogImage);
    upsertLink("canonical", canonicalUrl);

    if (!cleanPath.startsWith("/admin")) {
      const ld = buildStructuredData(cleanPath, origin, (k) => consts.media(k));
      let scriptEl = document.head.querySelector('script[data-seo-jsonld="true"]');
      if (!scriptEl) {
        scriptEl = document.createElement("script");
        scriptEl.type = "application/ld+json";
        scriptEl.setAttribute("data-seo-jsonld", "true");
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(ld);
    }
  }, [pathname]);

  return null;
}
