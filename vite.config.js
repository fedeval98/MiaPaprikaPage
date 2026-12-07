import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { DEFAULT_SITE_ORIGIN, ROUTE_SEO, buildStructuredData } from "./src/seoData.js";

function escapeHtmlAttr(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function buildNavShell(resolveImg) {
  const logoSrc = resolveImg("figma/main-logo.webp");
  const logoSrcSet = `${resolveImg("figma/main-logo-280w.webp")} 280w, ${resolveImg("figma/main-logo-384w.webp")} 384w, ${logoSrc} 700w`;
  return `<nav class="sticky top-0 w-full h-15 md:h-19 bg-[#5c1a23]/95 backdrop-blur-sm border-b border-solid border-[rgba(255,255,255,0.8)] z-30"><div class="relative w-full max-w-360 2xl:max-w-420 mx-auto h-full px-4 md:px-6 xl:px-10 flex items-center justify-end md:justify-between"><a href="/" aria-label="Mia Paprika home" class="absolute left-4 md:left-1/2 md:-translate-x-1/2 top-1.5 lg:top-2 z-20 flex items-center justify-center"><img alt="Mia Paprika" width="700" height="411" class="h-16 sm:h-17.5 md:h-20 lg:h-24 xl:h-27.5 w-auto object-contain" src="${escapeHtmlAttr(logoSrc)}" srcset="${escapeHtmlAttr(logoSrcSet)}" sizes="(max-width: 767px) 120px, 190px" /></a></div></nav>`;
}

function buildRouteBodyShell(routePath, resolveImg) {
  const nav = buildNavShell(resolveImg);

  if (routePath === "/") {
    const bgSrc = resolveImg("figma/hero-background.webp");
    const bgSrcSet = `${resolveImg("figma/hero-background-768w.webp")} 768w, ${resolveImg("figma/hero-background-1080w.webp")} 1080w, ${bgSrc} 1920w`;
    const posterSrc = resolveImg("videos/showcase-1-poster.webp");
    const posterSrcSet = `${resolveImg("videos/showcase-1-poster-480w.webp")} 480w, ${resolveImg("videos/showcase-1-poster-768w.webp")} 768w, ${posterSrc} 1280w`;
    return `<div class="relative md:h-[calc(100dvh-76px)] md:overflow-hidden">${nav}<main id="main-content"><section id="hero" class="relative w-full overflow-hidden max-md:snap-start min-h-[calc(100dvh-60px)] md:min-h-[min(calc(100dvh-76px),960px)] flex items-center bg-[#2a080d]"><img alt="" width="1920" height="887" fetchpriority="high" decoding="sync" class="absolute inset-x-0 top-0 w-full h-[112%] object-cover object-top" src="${escapeHtmlAttr(bgSrc)}" srcset="${escapeHtmlAttr(bgSrcSet)}" sizes="100vw" /><div aria-hidden="true" class="hero-video-layer absolute pointer-events-none overflow-hidden"><img alt="" width="1280" height="720" fetchpriority="high" decoding="sync" src="${escapeHtmlAttr(posterSrc)}" srcset="${escapeHtmlAttr(posterSrcSet)}" sizes="(max-width: 767px) 100vw, 75vw" class="absolute inset-0 size-full object-cover saturate-[0.85]" /><div class="absolute inset-0 bg-[#3a0f15]/25"></div></div><div aria-hidden="true" class="absolute inset-0 bg-linear-to-b md:bg-linear-to-r from-[#1a0408]/80 via-[#24060b]/50 to-[#160306]/45 md:to-transparent pointer-events-none"></div><div class="relative z-10 w-full max-w-360 2xl:max-w-420 mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 py-8 md:py-12"><div class="flex flex-col gap-3.5 sm:gap-4 items-center text-center md:items-start md:text-left w-full md:w-[56%] lg:max-w-146 2xl:max-w-168"><p class="font-raleway uppercase tracking-[0.22em] text-[#efe8e9]/75 text-[10.5px] sm:text-[11px] m-0">Live2D Artist &amp; Character Illustrator</p><h1 class="font-cormorant font-normal leading-[1.04] text-[#efe8e9] text-[48px] sm:text-[58px] lg:text-[68px] 2xl:text-[80px] m-0">Mia Paprika</h1></div></div></section></main></div>`;
  }

  if (routePath === "/commissions") {
    const heroBg = resolveImg("figma/comm-hero-bg.webp");
    const miaSrc = resolveImg("figma/comm-mia-full.webp");
    const miaSrcSet = `${resolveImg("figma/comm-mia-full-384w.webp")} 384w, ${resolveImg("figma/comm-mia-full-512w.webp")} 512w, ${resolveImg("figma/comm-mia-full-768w.webp")} 768w, ${resolveImg("figma/comm-mia-full-1024w.webp")} 1024w, ${miaSrc} 1400w`;
    return `<div class="relative">${nav}<main id="main-content"><section id="vtuber-models" class="relative w-full overflow-hidden max-md:snap-start min-h-[calc(100dvh-60px)] md:min-h-[min(calc(100dvh-76px),920px)] flex items-start md:items-center"><img alt="" width="1920" height="848" fetchpriority="high" decoding="sync" class="absolute inset-0 size-full object-cover" src="${escapeHtmlAttr(heroBg)}" /><div class="relative z-10 w-full max-w-360 2xl:max-w-400 mx-auto px-4 sm:px-6 md:px-10 lg:px-14 2xl:px-18 pt-4 pb-6 md:py-4 lg:py-5 flex flex-col md:flex-row items-center justify-center gap-5 md:gap-8 lg:gap-12 2xl:gap-18"><div class="flex flex-col gap-2.5 md:gap-3 items-center text-center md:items-start md:text-left w-full md:w-[56%] lg:max-w-162"><header class="flex flex-col gap-1 items-center md:items-start w-full"><p class="font-raleway uppercase tracking-[0.2em] text-[#5c1a23]/80 text-[10.5px] sm:text-[11px] m-0">Live2D Artwork &amp; Rigging</p><h1 class="font-cormorant font-normal leading-[1.05] text-[#20090c] text-[36px] sm:text-[40px] lg:text-[44px] 2xl:text-[54px] m-0">Vtuber Models</h1></header></div><div class="flex flex-col gap-2 items-center w-full md:flex-1 lg:max-w-136"><div class="relative h-80 sm:h-92 md:h-[min(calc(100dvh-165px),540px)] w-full rounded-2xl overflow-hidden border border-[#5c1a23]/30 bg-radial from-[#4b121a] via-[#26090d] to-[#150406]"><img alt="Mia Paprika Live2D model artwork (Fullbody)" width="1400" height="1428" fetchpriority="high" decoding="sync" class="size-full object-contain object-center p-2.5 sm:p-4" src="${escapeHtmlAttr(miaSrc)}" srcset="${escapeHtmlAttr(miaSrcSet)}" sizes="(max-width: 767px) 144px, 540px" /></div></div></div></section></main></div>`;
  }

  if (routePath === "/portfolio") {
    const posterSrc = resolveImg("videos/showcase-1-poster.webp");
    return `<div class="relative">${nav}<main id="main-content"><section id="gallery" class="relative w-full overflow-hidden bg-linear-to-b from-[#2e090f] via-[#21060a] to-[#160306] min-h-[calc(100dvh-60px)] md:min-h-[min(calc(100dvh-76px),920px)] flex flex-col justify-center py-4 md:py-5 lg:py-6"><div class="relative z-10 w-full max-w-330 2xl:max-w-380 mx-auto px-4 sm:px-6 md:px-14 lg:px-18 flex flex-col items-center gap-3 md:gap-4"><header class="flex flex-col items-center text-center gap-1"><p class="font-raleway uppercase tracking-[0.22em] text-[#efe8e9]/70 text-[10.5px] sm:text-[11px] m-0">Live2D Showcase &amp; Featured Art</p><h1 class="font-cormorant font-normal leading-[1.06] text-[#efe8e9] text-[34px] sm:text-[38px] lg:text-[44px] m-0">Portfolio</h1></header><div class="relative w-full max-w-[min(100%,calc((100dvh-285px)*16/9),960px)] mx-auto"><div class="relative rounded-2xl overflow-hidden border border-[#efe8e9]/15 bg-[#0d0d0d] aspect-video"><img alt="Showcase video 1" width="1280" height="720" fetchpriority="high" decoding="sync" src="${escapeHtmlAttr(posterSrc)}" class="size-full object-contain" /></div></div></div></section></main></div>`;
  }

  if (routePath === "/terms") {
    const bgSrc = resolveImg("figma/terms-hero-bg.webp");
    const bgSrcSet = `${resolveImg("figma/terms-hero-bg-768w.webp")} 768w, ${resolveImg("figma/terms-hero-bg-1080w.webp")} 1080w, ${bgSrc} 1920w`;
    return `<div class="relative">${nav}<main id="main-content"><section id="terms-hero" class="relative w-full overflow-hidden min-h-[calc(100dvh-60px)] md:min-h-[calc(100dvh-76px)] flex items-center"><img alt="" width="1920" height="729" fetchpriority="high" decoding="sync" class="absolute inset-0 size-full object-cover" src="${escapeHtmlAttr(bgSrc)}" srcset="${escapeHtmlAttr(bgSrcSet)}" sizes="100vw" /><div aria-hidden="true" class="absolute inset-0 bg-linear-to-b from-[#23060a]/55 via-[#2e090f]/25 to-[#160306]/75 pointer-events-none"></div><div class="relative z-10 w-full max-w-360 mx-auto px-5 sm:px-8 lg:px-12 py-10 md:py-14 flex flex-col items-center text-center"><div class="flex flex-col items-center gap-4 md:gap-5 w-full max-w-2xl lg:max-w-3xl text-[#efe8e9]"><p class="font-raleway uppercase tracking-[0.22em] text-[#efe8e9]/75 text-[11px] sm:text-[12px] m-0">Commission Guidelines &amp; Policy</p><h1 class="font-cormorant font-normal leading-[1.08] text-[42px] sm:text-[52px] md:text-[60px] lg:text-[70px] 2xl:text-[78px] m-0 text-balance">Terms and Conditions</h1><div aria-hidden="true" class="flex items-center gap-3.5 w-full max-w-64 my-1"><span class="h-px flex-1 bg-[#efe8e9]/45"></span><span class="size-2 rotate-45 border border-[#efe8e9]/80 bg-[#efe8e9]/20 shrink-0"></span><span class="h-px flex-1 bg-[#efe8e9]/45"></span></div><div class="w-full mt-1 rounded-2xl bg-[#1b0509]/55 backdrop-blur-sm border border-[#efe8e9]/20 px-5 py-5 sm:px-8 sm:py-6"><p class="font-raleway font-semibold uppercase tracking-[0.18em] text-[#f5ccd2] text-[12px] m-0 mb-2.5">Important Disclaimer</p><p class="font-raleway leading-[1.6] text-[#efe8e9]/95 text-[14.5px] sm:text-[16px] md:text-[17px] m-0">By commissioning me, you automatically agree to the terms outlined below. Please read everything carefully.</p></div></div></div></section></main></div>`;
  }

  return "";
}

function seoAndPerfBuildPlugin(mediaBaseUrl, cmsApiUrl, siteOrigin) {
  const mediaBase = (mediaBaseUrl ?? "").trim().replace(/\/+$/u, "");
  const apiBase = (cmsApiUrl ?? "").trim().replace(/\/+$/u, "");
  const origin = (siteOrigin || DEFAULT_SITE_ORIGIN).trim().replace(/\/+$/u, "");

  const resolveBuildImage = (key) => {
    const clean = String(key || "").replace(/^\/+/u, "");
    if (apiBase) return `${apiBase}/media/${clean}`;
    return mediaBase ? `${mediaBase}/${clean}` : `/${clean}`;
  };

  return {
    name: "seo-and-perf-build",
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const rawUrl = (req.url || "/").split("?")[0];
        const accept = String(req.headers?.accept || "");
        if (accept.includes("text/markdown")) {
          if (rawUrl === "/") { req.url = "/llms.txt"; return next(); }
          if (rawUrl === "/commissions") { req.url = "/llms/commissions.md"; return next(); }
          if (rawUrl === "/portfolio") { req.url = "/llms/portfolio.md"; return next(); }
          if (rawUrl === "/terms") { req.url = "/llms/terms.md"; return next(); }
        }
        if (rawUrl === "/commissions" || rawUrl === "/portfolio" || rawUrl === "/terms" || rawUrl === "/admin" || rawUrl === "/admin/preview") {
          req.url = `${rawUrl}/index.html`;
        }
        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), "dist");
      const baseIndexPath = path.join(distDir, "index.html");
      if (!fs.existsSync(baseIndexPath)) return;

      let baseHtml = fs.readFileSync(baseIndexPath, "utf8");

      const cssMatch = baseHtml.match(/<link rel="stylesheet" crossorigin href="\/(assets\/[^"]+\.css)">/u);
      if (cssMatch) {
        const cssFilePath = path.join(distDir, cssMatch[1]);
        if (fs.existsSync(cssFilePath)) {
          const cssText = fs.readFileSync(cssFilePath, "utf8");
          baseHtml = baseHtml.replace(cssMatch[0], `<style data-inlined-vite="true">${cssText}</style>`);
        }
      }

      const assetsDir = path.join(distDir, "assets");
      const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
      const findChunk = (prefix) => {
        if (!prefix) return "";
        const found = assetFiles.find((f) => f.startsWith(prefix) && f.endsWith(".js"));
        return found ? `/assets/${found}` : "";
      };

      for (const [routePath, meta] of Object.entries(ROUTE_SEO)) {
        const canonical = `${origin}${routePath === "/" ? "/" : routePath}`;
        const ogImage = resolveBuildImage(meta.ogImageKey);
        const preloadTags = (meta.lcpPreloads || [])
          .map((item) => {
            const href = resolveBuildImage(item.key);
            if (item.srcSetKeys && item.sizes) {
              const srcSetStr = item.srcSetKeys
                .map((v) => `${resolveBuildImage(v.key)} ${v.width}w`)
                .join(", ");
              return `<link rel="preload" as="image" href="${escapeHtmlAttr(href)}" imagesrcset="${escapeHtmlAttr(srcSetStr)}" imagesizes="${escapeHtmlAttr(item.sizes)}" fetchpriority="high" />`;
            }
            return `<link rel="preload" as="image" href="${escapeHtmlAttr(href)}" fetchpriority="high" />`;
          })
          .join("\n    ");

        const chunkPath = findChunk(meta.chunkMatch);
        const sharedChunkPath = findChunk("shared-");
        const modulePreloadTag = [chunkPath, sharedChunkPath]
          .filter(Boolean)
          .map((p) => `<link rel="modulepreload" crossorigin href="${escapeHtmlAttr(p)}" />`)
          .join("\n    ");
        const apiPreconnectTag = apiBase
          ? `<link rel="preconnect" href="${escapeHtmlAttr(apiBase)}" />\n    <link rel="api" type="application/json" href="${escapeHtmlAttr(`${apiBase}/api/content`)}" />`
          : mediaBase
            ? `<link rel="preconnect" href="${escapeHtmlAttr(mediaBase)}" />`
            : "";

        const ldScript = routePath.startsWith("/admin")
          ? ""
          : `<script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(
              buildStructuredData(routePath, origin, resolveBuildImage)
            )}</script>`;

        const ssrShell = buildRouteBodyShell(routePath, resolveBuildImage);

        let routeHtml = baseHtml
          .replace(/<title>[\s\S]*?<\/title>/u, `<title>${escapeHtmlAttr(meta.title)}</title>`)
          .replace(
            /<meta\s+name="description"[^>]*>/u,
            `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
          )
          .replace(/<meta\s+name="robots"[^>]*>/u, `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`)
          .replace(/<meta\s+property="og:title"[^>]*>/u, `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`)
          .replace(
            /<meta\s+property="og:description"[^>]*>/u,
            `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`
          )
          .replace(/<meta\s+property="og:image"[^>]*>/u, `<meta property="og:image" content="${escapeHtmlAttr(ogImage)}" />`)
          .replace(/<meta\s+name="twitter:title"[^>]*>/u, `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`)
          .replace(
            /<meta\s+name="twitter:description"[^>]*>/u,
            `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`
          )
          .replace(/<meta\s+name="twitter:image"[^>]*>/u, `<meta name="twitter:image" content="${escapeHtmlAttr(ogImage)}" />`)
          .replace(
            '<meta name="theme-color" content="#5c1a23" />',
            `<meta name="theme-color" content="#5c1a23" />\n    <link rel="canonical" href="${escapeHtmlAttr(canonical)}" />\n    <meta property="og:url" content="${escapeHtmlAttr(canonical)}" />\n    ${apiPreconnectTag}\n    ${modulePreloadTag}\n    ${preloadTags}`
          )
          .replace("</head>", `    ${ldScript}\n  </head>`)
          .replace('<div id="root"></div>', `<div id="root">${ssrShell}</div>`);

        const targetPath =
          routePath === "/"
            ? baseIndexPath
            : path.join(distDir, routePath.replace(/^\/+/u, ""), "index.html");
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        fs.writeFileSync(targetPath, routeHtml, "utf8");
      }

      const replaceOriginTokens = (fileRel) => {
        const full = path.join(distDir, fileRel);
        if (!fs.existsSync(full)) return;
        const text = fs.readFileSync(full, "utf8").replaceAll(DEFAULT_SITE_ORIGIN, origin);
        fs.writeFileSync(full, text, "utf8");
      };
      replaceOriginTokens("robots.txt");
      replaceOriginTokens("sitemap.xml");
      replaceOriginTokens("llms.txt");
      replaceOriginTokens("llms-full.txt");
      replaceOriginTokens(path.join("llms", "commissions.md"));
      replaceOriginTokens(path.join("llms", "portfolio.md"));
      replaceOriginTokens(path.join("llms", "terms.md"));
      replaceOriginTokens(path.join(".well-known", "agent-card.json"));
      replaceOriginTokens(path.join(".well-known", "agent.json"));
      replaceOriginTokens(path.join(".well-known", "api-catalog"));
      replaceOriginTokens(path.join(".well-known", "openapi.json"));
      replaceOriginTokens(path.join(".well-known", "mcp", "server-card.json"));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const rawSiteOrigin =
    env.VITE_SITE_URL ||
    process.env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    DEFAULT_SITE_ORIGIN;

  return {
    plugins: [
      react(),
      tailwindcss(),
      seoAndPerfBuildPlugin(env.VITE_MEDIA_URL, env.VITE_CMS_API_URL, rawSiteOrigin),
    ],
  };
});
