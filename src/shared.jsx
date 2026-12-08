import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  EnvelopeSimple,
  List,
  TwitchLogo,
  DiscordLogo,
  TwitterLogo,
  YoutubeLogo,
  Coffee,
  X,
} from "@phosphor-icons/react";
import { consts } from "./Consts.js";
import { useSiteContent } from "./ContentContext.jsx";

const LazyCommunityReviews = lazy(() =>
  import("./sections/BelowFold.jsx").then((m) => ({ default: m.CommunityReviews }))
);
const LazyImageLightbox = lazy(() =>
  import("./sections/BelowFold.jsx").then((m) => ({ default: m.ImageLightbox }))
);
const LazyMyWork = lazy(() =>
  import("./sections/BelowFold.jsx").then((m) => ({ default: m.MyWork }))
);
const LazyContactCTA = lazy(() =>
  import("./sections/BelowFold.jsx").then((m) => ({ default: m.ContactCTA }))
);

// Pixiv has no Phosphor icon; a bold "P" monogram matches the brand mark closely enough.
function PixivMark({ size = 24, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center font-bold leading-none ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.72 }}
    >
      P
    </span>
  );
}

// Official VGen brand mark extracted from https://vgen.co/img/logo-dark.svg (monochrome currentColor to match SocialLinks).
function VgenMark({ size = 24, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="3.55 1.23 36 36"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M22.725 10.108a8.205 8.205 0 0 1 11.589.607l.388.431.005.005c1.761 1.903 2.844 4.188 2.793 5.87v.005c-.01.41-.126.826-.358 1.203l-.028.045-.067.107-.249.386a50 50 0 0 1-4.099 5.427c-1.295 1.482-2.846 3.042-4.521 4.25-1.632 1.175-3.657 2.217-5.848 2.217-2.166 0-4.25-1.022-5.962-2.172-1.77-1.186-3.46-2.725-4.897-4.197a58 58 0 0 1-3.58-4.054 57 57 0 0 1-1.33-1.719l-.078-.105-.03-.042c-.213-.336-.35-.575-.423-1.036a2.39 2.39 0 0 1 .82-2.21c.646-.55 1.49-.65 2.05-.51.72.16 1.14.53 1.45.948l.001.001.001.002.015.02.061.083.25.334a53 53 0 0 0 4.23 4.931c1.32 1.351 2.749 2.635 4.136 3.565 1.442.968 2.55 1.357 3.286 1.357.544 0 1.262-.216 2.135-.721l.609-.352-.532-.46a5 5 0 0 1-.482-.472l-1.942-2.156a8.205 8.205 0 0 1 .607-11.588m9.107 7.416a45 45 0 0 1-2.75 3.51l-.025.028-.35.4-3.01-2.97-.01-.01a3.402 3.402 0 1 1 5.057-4.553l.388.431c.377.418.699.882.858 1.4a2.33 2.33 0 0 1-.11 1.678l-.02.046z"
      />
    </svg>
  );
}

const SOCIAL_ICONS = {
  twitch: TwitchLogo,
  discord: DiscordLogo,
  twitter: TwitterLogo,
  youtube: YoutubeLogo,
  kofi: Coffee,
  vgen: VgenMark,
  pixiv: PixivMark,
  email: EnvelopeSimple,
};

export function SocialLinks({ size = 24, className = "" }) {
  const { sections } = useSiteContent();
  return (
    <div className={`grid grid-cols-4 place-items-center sm:flex sm:flex-wrap sm:items-center gap-x-1 gap-y-0.5 sm:gap-1 text-[#efe8e9] ${className}`}>
      {sections.site.socials.map(({ name, href, iconKey }) => {
        const Icon = SOCIAL_ICONS[iconKey];
        if (!Icon) return null;
        const isMail = href.startsWith("mailto:");
        return (
          <a
            key={name}
            href={href}
            target={isMail ? undefined : "_blank"}
            rel={isMail ? undefined : "noopener noreferrer"}
            aria-label={name}
            className="inline-flex items-center justify-center min-w-11 min-h-11 rounded-md opacity-90 hover:opacity-100 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <Icon size={size} weight="fill" />
          </a>
        );
      })}
    </div>
  );
}

export function ButtonPrimary({ label, dark, href = "#contact", onClick, sizeClass = "h-11 px-6 w-50 text-[18px]", className = "" }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`inline-flex items-center justify-center max-w-full shrink-0 rounded-[5px] font-raleway font-semibold text-center leading-none cursor-pointer no-underline transition-opacity hover:opacity-95 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 ${sizeClass} ${
        dark
          ? "bg-[#5c1a23] text-white focus-visible:outline-[#5c1a23]"
          : "bg-[#efe8e9] text-[#5c1a23] focus-visible:outline-[#7dd3fc]"
      } ${className}`}
    >
      {label}
    </a>
  );
}

export function GroupedTabs({ items, active, onChange, className = "" }) {
  return (
    <div className={`flex items-stretch w-full max-w-108 ${className}`}>
      {items.map((item, i) => {
        const isActive = i === active;
        const rounded =
          i === 0
            ? "rounded-l-[4px]"
            : i === items.length - 1
              ? "rounded-r-[4px]"
              : "";
        return (
          <button
            key={item}
            type="button"
            onClick={() => onChange(i)}
            className={`flex-1 min-w-0 min-h-11 px-2 sm:px-2.5 py-1.5 flex items-center justify-center cursor-pointer font-raleway text-[13px] sm:text-[14px] leading-[1.3] text-center transition-colors ${
              i > 0 ? "-ml-px" : ""
            } ${rounded} ${
              isActive
                ? "bg-[#5c1a23] border border-[#5c1a23] border-solid text-white z-1"
                : "bg-[#efe8e9] border border-[#5c1a23] border-solid text-[#5c1a23]"
            }`}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}

export function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const desktopLinkClass = ({ isActive }) =>
    `relative no-underline py-1 rounded-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7dd3fc] ${
      isActive
        ? "text-[#9be0ff] font-semibold drop-shadow-[0_0_8px_rgba(125,211,252,0.45)] after:content-[''] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-[#7dd3fc] after:shadow-[0_0_8px_rgba(125,211,252,0.85)]"
        : "text-[#efe8e9] hover:text-[#bfeaff]"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `no-underline min-h-11 flex items-center rounded-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] ${
      isActive
        ? "text-[#9be0ff] font-semibold pl-2.5 border-l-2 border-[#7dd3fc] drop-shadow-[0_0_8px_rgba(125,211,252,0.4)]"
        : "text-[#efe8e9] pl-3 hover:text-[#bfeaff]"
    }`;

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-[#efe8e9] focus:px-4 focus:py-2.5 focus:font-raleway focus:font-semibold focus:text-[#5c1a23] focus:shadow-lg focus:outline-2 focus:outline-[#7dd3fc]"
      >
        Skip to content
      </a>
      <nav className="sticky top-0 w-full h-15 md:h-19 bg-[#5c1a23]/95 backdrop-blur-sm border-b border-solid border-[rgba(255,255,255,0.8)] z-30">
        <div className="relative w-full max-w-360 2xl:max-w-420 mx-auto h-full px-4 md:px-6 xl:px-10 flex items-center justify-end md:justify-between">
          {/* Single responsive logo shared across mobile and desktop to prevent hidden offscreen downloads */}
          <Link
            to="/"
            aria-label="Mia Paprika home"
            className="absolute left-4 md:left-1/2 md:-translate-x-1/2 top-1.5 lg:top-2 z-20 flex items-center justify-center cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <img
              alt="Mia Paprika"
              width={700}
              height={411}
              className="h-16 sm:h-17.5 md:h-20 lg:h-24 xl:h-27.5 w-auto object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] md:drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
              src={consts.media("figma/main-logo.webp")}
              srcSet={consts.srcSet("figma/main-logo.webp")}
              sizes="(max-width: 767px) 120px, 190px"
            />
          </Link>

          {/* Desktop & Tablet left links */}
          <div className="hidden md:flex font-raleway gap-4 lg:gap-5.5 xl:gap-7.5 items-center text-[#efe8e9] text-[14px] lg:text-[16px] xl:text-[18px] whitespace-nowrap">
            <NavLink to="/" end className={desktopLinkClass}>
              Home
            </NavLink>
            <NavLink to="/commissions" className={desktopLinkClass}>
              Commissions
            </NavLink>
            <NavLink to="/portfolio" className={desktopLinkClass}>
              Portfolio
            </NavLink>
            <NavLink to="/terms" className={(state) => `${desktopLinkClass(state)} lg:hidden`}>
              Terms
            </NavLink>
          </div>

          {/* Tablet & Desktop right actions */}
          <div className="hidden md:flex gap-5 xl:gap-8 items-center">
            <NavLink
              to="/terms"
              className={(state) =>
                `hidden lg:flex font-raleway text-[16px] xl:text-[18px] whitespace-nowrap ${desktopLinkClass(state)}`
              }
            >
              Terms &amp; conditions
            </NavLink>
            <ButtonPrimary label="Contact" sizeClass="h-11 px-5 w-39 lg:w-43 xl:w-50 text-[16px] xl:text-[18px]" />
          </div>

          {/* Mobile right controls: quick Contact + menu toggle */}
          <div className="flex md:hidden items-center gap-2">
            <ButtonPrimary label="Contact" sizeClass="h-11 px-3.5 w-auto text-[14px]" />
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center justify-center size-11 rounded-[5px] border border-[rgba(239,232,233,0.4)] bg-transparent text-[#efe8e9] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
            >
              {menuOpen ? <X size={22} /> : <List size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown menu */}
        {menuOpen && (
          <div className="md:hidden absolute top-full inset-x-0 z-10 bg-[#5c1a23] border-b border-[rgba(255,255,255,0.4)] shadow-lg px-6 pt-6 pb-4.5 flex flex-col gap-1.5 font-raleway text-[17px]">
            <NavLink to="/" end onClick={() => setMenuOpen(false)} className={mobileLinkClass}>
              Home
            </NavLink>
            <NavLink to="/commissions" onClick={() => setMenuOpen(false)} className={mobileLinkClass}>
              Commissions
            </NavLink>
            <NavLink to="/portfolio" onClick={() => setMenuOpen(false)} className={mobileLinkClass}>
              Portfolio
            </NavLink>
            <NavLink to="/terms" onClick={() => setMenuOpen(false)} className={mobileLinkClass}>
              Terms &amp; conditions
            </NavLink>
          </div>
        )}
      </nav>
    </>
  );
}

export function TitleBand({ as: Tag = "h2", children }) {
  return (
    <div className="bg-[#f2f2f2] py-8 w-full">
      <Tag className="font-cormorant font-normal leading-[1.2] text-[#20090c] text-[32px] md:text-[42px] text-center m-0">
        {children}
      </Tag>
    </div>
  );
}

export function SectionDots({ sections, snap = true }) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");
  const sectionIds = sections.map((s) => s.id);
  const sectionKey = sectionIds.join("|");

  useEffect(() => {
    if (!snap) return undefined;
    document.documentElement.classList.add("deck-snap");
    return () => document.documentElement.classList.remove("deck-snap");
  }, [snap]);

  useEffect(() => {
    if (typeof window === "undefined" || window.innerWidth < 768 || !("IntersectionObserver" in window)) {
      return undefined;
    }
    const ids = sectionKey ? sectionKey.split("|") : [];
    const observedEls = new Map();
    const visibleIds = new Set();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target?.id;
          if (!id) continue;
          if (entry.isIntersecting) visibleIds.add(id);
          else visibleIds.delete(id);
        }
        const activeMatch = [...ids].reverse().find((id) => visibleIds.has(id));
        if (activeMatch) setActiveId(activeMatch);
      },
      { rootMargin: "-30% 0px -40% 0px" }
    );

    const syncTargets = () => {
      for (const id of ids) {
        const currentEl = document.getElementById(id);
        const prevEl = observedEls.get(id);
        if (prevEl && prevEl !== currentEl) {
          observer.unobserve(prevEl);
          visibleIds.delete(id);
          observedEls.delete(id);
        }
        if (currentEl && currentEl !== prevEl) {
          observer.observe(currentEl);
          observedEls.set(id, currentEl);
        }
      }
    };

    syncTargets();

    // DeferredSection swaps placeholder nodes for lazy components on idle/scroll;
    // keep IntersectionObserver attached whenever a section DOM node is replaced.
    let rafId = 0;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncTargets();
      });
    };
    const rootNode = document.getElementById("main-content") || document.body;
    const mutObserver =
      rootNode && typeof MutationObserver !== "undefined" ? new MutationObserver(scheduleSync) : null;
    mutObserver?.observe(rootNode, { childList: true, subtree: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      mutObserver?.disconnect();
      observer.disconnect();
    };
  }, [sectionKey]);

  return (
    <nav
      aria-label="Section navigation"
      className="fixed right-2.5 lg:right-5 top-1/2 -translate-y-1/2 z-20 hidden md:flex flex-col items-center gap-3 rounded-full bg-[#20090c]/60 backdrop-blur-sm border border-[#efe8e9]/20 px-2 py-3.5 shadow-[0_4px_16px_rgba(0,0,0,0.28)]"
    >
      {sections.map(({ id, label }) => {
        const isActive = activeId === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={`Jump to ${label}`}
            aria-current={isActive ? "true" : undefined}
            onClick={() => {
              window.dispatchEvent(new CustomEvent("miapaprika:mount-section"));
              setActiveId(id);
              document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
            }}
            className="group relative flex items-center justify-center size-4 bg-transparent border-0 p-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute right-7 whitespace-nowrap rounded-sm bg-[#20090c]/90 border border-[#efe8e9]/15 px-2.5 py-1 font-raleway text-[12px] leading-none shadow-sm opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-[opacity,transform] ${
                isActive ? "text-[#9be0ff] font-semibold" : "text-[#efe8e9]"
              }`}
            >
              {label}
            </span>
            <span
              className={
                isActive
                  ? "block size-2.5 rotate-45 rounded-xs bg-[#7dd3fc] shadow-[0_0_10px_rgba(125,211,252,0.95)] ring-2 ring-[#9be0ff]/45 transition-[background-color,transform,box-shadow] duration-300"
                  : "block size-1.75 rounded-full bg-[#efe8e9]/55 group-hover:bg-[#bfeaff] group-hover:scale-125 transition-[background-color,transform] duration-200"
              }
            />
          </button>
        );
      })}
    </nav>
  );
}

function DeferredSection({ id, minHeightClass, forceMount = false, idleMountMs = 2000, children }) {
  const [mounted, setMounted] = useState(forceMount);
  const hostRef = useRef(null);

  useEffect(() => {
    if (forceMount && !mounted) setMounted(true);
  }, [forceMount, mounted]);

  useEffect(() => {
    if (mounted) return undefined;

    if (typeof window !== "undefined" && window.location.hash === `#${id}`) {
      setMounted(true);
      return undefined;
    }

    const onAnchorIntent = (e) => {
      const link = e.target instanceof Element ? e.target.closest(`a[href$="#${id}"]`) : null;
      if (link) setMounted(true);
    };
    const onForceMount = (e) => {
      if (!e?.detail?.id || e.detail.id === id) setMounted(true);
    };
    const onHash = () => {
      if (window.location.hash === `#${id}`) setMounted(true);
    };
    document.addEventListener("click", onAnchorIntent, true);
    window.addEventListener("hashchange", onHash);
    window.addEventListener("miapaprika:mount-section", onForceMount);

    // Automatically hydrate below-the-fold DOM on idle so headless browser agents can inspect and fill forms without scrolling first
    let idleTimer = 0;
    if (idleMountMs > 0) {
      idleTimer = window.setTimeout(() => setMounted(true), idleMountMs);
    }

    const el = hostRef.current;
    let observer = null;
    if (el && "IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setMounted(true);
            observer?.disconnect();
          }
        },
        { rootMargin: "250px 0px" }
      );
      observer.observe(el);
    } else {
      setMounted(true);
    }

    return () => {
      observer?.disconnect();
      if (idleTimer) clearTimeout(idleTimer);
      document.removeEventListener("click", onAnchorIntent, true);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("miapaprika:mount-section", onForceMount);
    };
  }, [id, mounted, idleMountMs]);

  const fallback = <section id={id} ref={hostRef} className={minHeightClass} />;
  if (!mounted) return fallback;
  return <Suspense fallback={fallback}>{children}</Suspense>;
}

export function CommunityReviews(props) {
  return (
    <DeferredSection id={props.id || "reviews"} minHeightClass="hidden">
      <LazyCommunityReviews {...props} />
    </DeferredSection>
  );
}

export function ImageLightbox(props) {
  return (
    <Suspense fallback={null}>
      <LazyImageLightbox {...props} />
    </Suspense>
  );
}

export function MyWork(props) {
  return (
    <DeferredSection id={props.id || "work"} minHeightClass="min-h-[calc(100dvh-60px)] bg-[#262626]">
      <LazyMyWork {...props} />
    </DeferredSection>
  );
}

export function ContactCTA(props) {
  return (
    <DeferredSection
      id="contact"
      minHeightClass="min-h-[calc(100dvh-60px)] bg-[#0d0d0d]"
      forceMount={Boolean(props.prefill)}
    >
      <LazyContactCTA {...props} />
    </DeferredSection>
  );
}

export function Footer() {
  const { sections } = useSiteContent();
  return (
    <footer className="relative w-full bg-[#45141a] max-md:snap-end">
      <div className="relative w-full max-w-360 2xl:max-w-420 mx-auto px-5 md:px-10 py-5 md:py-6 flex flex-col items-center gap-3 md:gap-3.5">
        <div className="flex items-center justify-center">
          <SocialLinks size={22} className="justify-center" />
        </div>
        <div className="flex flex-wrap justify-center font-raleway gap-x-4 gap-y-1 items-center leading-[1.4] text-[#efe8e9]/90 text-[12px] text-center">
          <p className="shrink-0 m-0">{sections.site.footerCopy || "© 2026 Mia Paprika"}</p>
          <Link to="/terms" className="shrink-0 inline-flex items-center min-h-11 py-2.5 px-2 no-underline text-[#efe8e9]/90 hover:text-[#efe8e9] rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] transition-colors">Terms and conditions</Link>
        </div>
      </div>
    </footer>
  );
}
