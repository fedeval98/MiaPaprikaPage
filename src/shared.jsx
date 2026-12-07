import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  CaretDown,
  CaretLeft,
  CaretRight,
  CloudArrowUp,
  EnvelopeSimple,
  List,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Minus,
  Plus,
  Star,
  TwitchLogo,
  DiscordLogo,
  TwitterLogo,
  YoutubeLogo,
  Coffee,
  X,
} from "@phosphor-icons/react";
import { consts } from "./Consts.js";
import { useSiteContent, resolveSiteMedia } from "./ContentContext.jsx";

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
          {/* Mobile: logo left, overhanging bar without shifting row center */}
          <Link to="/" aria-label="Mia Paprika home" className="md:hidden absolute left-4 top-1.5 z-20 flex items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]">
            <img
              alt="Mia Paprika"
              width={700}
              height={411}
              className="h-16 sm:h-17.5 w-auto object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
              src={consts.media("figma/main-logo.webp")}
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

          {/* Tablet & Desktop centered logo overhanging sticky bar */}
          <Link
            to="/"
            aria-label="Mia Paprika home"
            className="hidden md:flex absolute left-1/2 -translate-x-1/2 top-1.5 lg:top-2 z-20 items-center justify-center cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <img
              alt="Mia Paprika"
              width={700}
              height={411}
              className="h-20 lg:h-24 xl:h-27.5 w-auto object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
              src={consts.media("figma/main-logo.webp")}
            />
          </Link>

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

function ReviewCard({ file, imageUrl, name, source, stars, text, className = "" }) {
  const avatarSrc = imageUrl ? resolveSiteMedia(imageUrl, "clients") : resolveSiteMedia(file, "clients");
  return (
    <article className={`flex flex-col items-center text-center md:items-start md:text-left gap-2.5 bg-white/90 backdrop-blur-xs border border-[#5c1a23]/12 rounded-2xl p-5 sm:p-6 xl:p-7 w-full lg:min-h-108 xl:min-h-118 shadow-[0_10px_30px_rgba(32,9,12,0.06)] hover:shadow-[0_14px_36px_rgba(92,26,35,0.12)] transition-shadow ${className}`}>
      <div className="w-full flex items-center justify-center rounded-xl bg-radial from-[#f3eaec] to-transparent py-2 mb-1 sm:mb-2">
        <img
          alt={`${name} character art`}
          width={260}
          height={280}
          loading="lazy"
          className="h-44 sm:h-52 xl:h-58 w-auto max-w-full object-contain"
          src={avatarSrc}
        />
      </div>
      <h3 className="font-cormorant font-bold leading-[1.15] text-[#20090c] text-[25px] sm:text-[28px] m-0">{name}</h3>
      <div className="flex items-center justify-center md:justify-start gap-2.5 flex-wrap">
        <div className="flex gap-0.75" aria-hidden="true">
          {Array.from({ length: stars }, (_, i) => (
            <Star key={`star-${i + 1}`} size={18} weight="fill" color="#5c1a23" />
          ))}
        </div>
        <span className="inline-flex items-center rounded-full bg-[#5c1a23]/8 border border-[#5c1a23]/15 px-2.5 py-0.5 font-raleway font-bold text-[#5c1a23] text-[12px]">
          {source}
        </span>
      </div>
      <span className="sr-only">{`${stars} out of 5 stars`}</span>
      <p className="font-raleway leading-[1.5] text-[#262626] text-[14.5px] sm:text-[15.5px] w-full m-0 whitespace-pre-line">{text}</p>
    </article>
  );
}

export function SectionDots({ sections, snap = true }) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    if (!snap) return;
    document.documentElement.classList.add("deck-snap");
    return () => document.documentElement.classList.remove("deck-snap");
  }, [snap]);

  useEffect(() => {
    let rafId = 0;
    const updateActive = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const marker = window.scrollY + window.innerHeight * 0.45;
        let current = sections[0]?.id ?? "";
        for (const { id } of sections) {
          const el = document.getElementById(id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (top <= marker) current = id;
        }
        setActiveId(current);
      });
    };

    updateActive();
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, [sections]);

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
            onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" })}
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

export function CommunityReviews({ id = "reviews" }) {
  const { sections } = useSiteContent();
  const reviewsCfg = sections.home.reviews;
  const PER_PAGE = 3;
  const reviews = reviewsCfg.items || [];
  const [page, setPage] = useState(0);
  if (reviews.length === 0) return null;
  const pages = Math.ceil(reviews.length / PER_PAGE);
  const visible = reviews.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
  const navBtn =
    "absolute top-1/2 -translate-y-1/2 z-10 flex items-center justify-center size-10 sm:size-12 rounded-full border border-solid border-[#5c1a23] bg-white text-[#5c1a23] cursor-pointer hover:bg-[#5c1a23] hover:text-white transition-colors";

  return (
    <section
      id={id}
      className="relative w-full overflow-x-hidden max-md:snap-start min-h-[calc(100dvh-60px)] md:min-h-[min(calc(100dvh-76px),900px)] flex flex-col justify-center py-6 md:py-10"
      style={{
        backgroundImage: `url("${consts.media("figma/terms-body-bg.webp")}")`,
        backgroundSize: "max(100%, 1024px) auto",
        backgroundRepeat: "repeat-y",
        backgroundPosition: "top center",
      }}
    >
      <header className="flex flex-col items-center text-center gap-1.5 px-4 mb-5 md:mb-8">
        <p className="font-raleway uppercase tracking-[0.2em] text-[#5c1a23]/80 text-[10.5px] sm:text-[11px] m-0">
          {reviewsCfg.eyebrow || "Community Testimonials"}
        </p>
        <h2 className="font-cormorant font-normal leading-[1.1] text-[#20090c] text-[32px] md:text-[42px] m-0">
          {reviewsCfg.title || "Words from Mia's Community"}
        </h2>
        <div aria-hidden="true" className="flex items-center gap-3 w-36 mt-0.5">
          <span className="h-px flex-1 bg-[#5c1a23]/40" />
          <span className="size-1.5 rotate-45 bg-[#5c1a23]/75 shrink-0" />
          <span className="h-px flex-1 bg-[#5c1a23]/40" />
        </div>
      </header>
      <div className={`relative w-full max-w-360 mx-auto ${pages > 1 ? "px-0 md:px-16 lg:px-20" : "px-0 md:px-8 lg:px-18"}`}>
        {pages > 1 && (
          <>
            <button type="button" aria-label="Previous reviews" onClick={() => setPage((p) => (p - 1 + pages) % pages)} className={`${navBtn} hidden md:flex left-2 lg:left-4`}>
              <CaretLeft size={24} />
            </button>
            <button type="button" aria-label="Next reviews" onClick={() => setPage((p) => (p + 1) % pages)} className={`${navBtn} hidden md:flex right-2 lg:right-4`}>
              <CaretRight size={24} />
            </button>
          </>
        )}
        <div className="flex max-md:overflow-x-auto max-md:snap-x max-md:snap-mandatory gap-4 px-6 scrollbar-none [&::-webkit-scrollbar]:hidden md:overflow-visible md:px-0 md:grid md:grid-cols-2 lg:grid-cols-3 items-stretch md:gap-6">
          {visible.map((r, idx) => (
            <ReviewCard
              key={r.file || `${r.name || "review"}-${idx}`}
              {...r}
              className={`max-md:w-[82vw] max-md:shrink-0 max-md:snap-center ${visible.length === 3 && idx === 2 ? "md:col-span-2 md:max-w-[calc(50%-12px)] md:mx-auto lg:col-span-1 lg:max-w-none" : ""}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// Tall layout slots rotate through portrait art, wide slots through landscape art,
// so every illustration lands in a frame that fits its shape.
export function ImageLightbox({ items, index, onClose, onNav }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [activePreset, setActivePreset] = useState("full");
  const [dragging, setDragging] = useState(false);
  const [naturalSize, setNaturalSize] = useState({ w: 0, h: 0 });
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const stageRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);
  const didDragRef = useRef(false);
  const item = items[index];
  const canNav = items.length > 1;
  const isVertical = naturalSize.h > naturalSize.w;

  useEffect(() => {
    previousFocusRef.current = document.activeElement;
    closeBtnRef.current?.focus();
    return () => {
      if (previousFocusRef.current instanceof HTMLElement) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  const clampPan = (nextPan, nextZoom) => {
    const imgEl = imgRef.current;
    const stageEl = stageRef.current;
    if (!imgEl || !stageEl || nextZoom <= 1) return { x: 0, y: 0 };
    const baseW = imgEl.clientWidth || 1;
    const baseH = imgEl.clientHeight || 1;
    const stageW = stageEl.clientWidth || 1;
    const stageH = stageEl.clientHeight || 1;
    const maxX = Math.max(0, (baseW * nextZoom - stageW) / 2 + 80);
    const maxY = Math.max(0, (baseH * nextZoom - stageH) / 2 + 110);
    return {
      x: Math.max(-maxX, Math.min(maxX, nextPan.x)),
      y: Math.max(-maxY, Math.min(maxY, nextPan.y)),
    };
  };

  const applyPreset = (preset) => {
    setActivePreset(preset);
    if (preset === "full") {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const baseH = imgRef.current?.clientHeight || 600;
    if (preset === "halfbody") {
      const nextZoom = 2;
      setZoom(nextZoom);
      setPan(clampPan({ x: 0, y: baseH * 0.22 * nextZoom }, nextZoom));
      return;
    }
    if (preset === "portrait") {
      const nextZoom = 3.5;
      setZoom(nextZoom);
      setPan(clampPan({ x: 0, y: baseH * 0.34 * nextZoom }, nextZoom));
      return;
    }
    const nextZoom = preset === "zoom2" ? 2 : 3.2;
    setZoom(nextZoom);
    setPan({ x: 0, y: 0 });
  };

  const setBoundedZoom = (nextZoom, nextPan = pan) => {
    const clampedZoom = Math.max(1, Math.min(5, Number(nextZoom.toFixed(2))));
    setActivePreset(clampedZoom <= 1.02 ? "full" : "custom");
    setZoom(clampedZoom);
    setPan(clampedZoom <= 1.02 ? { x: 0, y: 0 } : clampPan(nextPan, clampedZoom));
  };

  useEffect(() => {
    const stepSlide = (delta) => {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setActivePreset("full");
      onNav((index + delta + items.length) % items.length);
    };
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (canNav && e.key === "ArrowLeft") stepSlide(-1);
      if (canNav && e.key === "ArrowRight") stepSlide(1);
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setZoom((z) => {
          const next = Math.min(5, Number((z + 0.5).toFixed(2)));
          setActivePreset(next <= 1.02 ? "full" : "custom");
          return next;
        });
      }
      if (e.key === "-") {
        e.preventDefault();
        setZoom((z) => {
          const next = Math.max(1, Number((z - 0.5).toFixed(2)));
          if (next <= 1.02) {
            setPan({ x: 0, y: 0 });
            setActivePreset("full");
          } else {
            setActivePreset("custom");
          }
          return next;
        });
      }
      if (e.key === "0") {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setActivePreset("full");
      }
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, items.length, canNav, onClose, onNav]);

  if (!item) return null;

  const step = (delta) => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActivePreset("full");
    onNav((index + delta + items.length) % items.length);
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    setBoundedZoom(zoom + delta);
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    didDragRef.current = false;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
    if (zoom > 1) {
      setDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) didDragRef.current = true;
    if (zoom <= 1) return;
    setPan(clampPan({ x: d.origX + dx, y: d.origY + dy }, zoom));
  };

  const handlePointerUp = (e) => {
    const wasClick = !didDragRef.current;
    dragRef.current = null;
    setDragging(false);
    if (wasClick && e.button === 0) {
      if (zoom <= 1.05) {
        const rect = imgRef.current?.getBoundingClientRect();
        if (rect) {
          const offsetX = e.clientX - (rect.left + rect.width / 2);
          const offsetY = e.clientY - (rect.top + rect.height / 2);
          const nextZoom = 2.6;
          setBoundedZoom(nextZoom, { x: -offsetX * (nextZoom - 1), y: -offsetY * (nextZoom - 1) });
        } else {
          setBoundedZoom(2.6);
        }
      } else if (e.detail === 2) {
        applyPreset("full");
      }
    }
  };

  const presetOptions = isVertical
    ? [
        { key: "full", label: "Full" },
        { key: "halfbody", label: "Halfbody" },
        { key: "portrait", label: "Portrait" },
      ]
    : [
        { key: "full", label: "Fit" },
        { key: "zoom2", label: "2×" },
        { key: "zoom3", label: "3.2×" },
      ];

  return (
    <dialog
      open
      aria-label={item.alt || "Image preview"}
      className="fixed inset-0 z-50 m-0 size-full max-w-none max-h-none border-0 bg-[rgba(13,13,13,0.94)] overscroll-contain flex flex-col items-center justify-center p-0 overflow-hidden"
    >
      <button
        ref={closeBtnRef}
        type="button"
        onClick={onClose}
        aria-label="Close lightbox"
        className="fixed top-4 right-4 z-30 w-11 h-11 rounded-full bg-[rgba(62,28,31,0.88)] border border-[#65353a] text-[#fffdfd] flex items-center justify-center hover:bg-[#5c262b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] cursor-pointer shadow-lg"
      >
        <X size={22} weight="bold" />
      </button>

      {canNav && (
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous image"
          className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[rgba(62,28,31,0.88)] border border-[#65353a] text-[#fffdfd] flex items-center justify-center hover:bg-[#5c262b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] cursor-pointer shadow-lg"
        >
          <CaretLeft size={22} weight="bold" />
        </button>
      )}

      {/* Full-viewport interactive pan/zoom stage so tall models are never clipped inside a narrow portrait strip */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
          setDragging(false);
        }}
        className={`relative z-10 w-full h-full flex items-center justify-center overflow-hidden select-none touch-none ${
          zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
      >
        <img
          ref={imgRef}
          src={item.src}
          alt={item.alt}
          draggable={false}
          onLoad={(e) => {
            setNaturalSize({
              w: e.currentTarget.naturalWidth || 0,
              h: e.currentTarget.naturalHeight || 0,
            });
          }}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
          className={`max-w-[92vw] max-h-[76dvh] sm:max-h-[80dvh] w-auto h-auto object-contain select-none will-change-transform ${
            dragging ? "" : "transition-transform duration-200 ease-out"
          }`}
        />
      </div>

      {/* Bottom caption + framing preset & zoom bar */}
      <div className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[94vw] pointer-events-none">
        {item.caption && (
          <p className="m-0 px-3 py-0.5 rounded-full bg-[#160608]/80 border border-white/10 font-cormorant italic font-bold leading-[1.2] text-[#efe8e9] text-[18px] sm:text-[22px] text-center shadow-sm">
            {item.caption}
          </p>
        )}

        <div
          role="toolbar"
          aria-label="Image zoom and framing controls"
          className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-full bg-[#240a0e]/92 border border-[#efe8e9]/20 backdrop-blur-md px-2.5 sm:px-3 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
        >
          <div className="inline-flex items-center gap-1" role="group" aria-label="View framing">
            {presetOptions.map((opt) => {
              const selected = activePreset === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => applyPreset(opt.key)}
                  className={`min-h-9 sm:min-h-8 px-2.5 sm:px-3 py-1 rounded-full font-raleway font-semibold text-[11.5px] sm:text-[12px] border-0 cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[#7dd3fc] ${
                    selected
                      ? "bg-[#7dd3fc] text-[#20090c]"
                      : "bg-white/10 text-[#efe8e9] hover:bg-white/20"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span aria-hidden="true" className="h-4 w-px bg-[#efe8e9]/20" />

          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              aria-label="Zoom out"
              disabled={zoom <= 1}
              onClick={() => setBoundedZoom(zoom - 0.5)}
              className="size-9 sm:size-8 rounded-full inline-flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed text-[#efe8e9] border-0 cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[#7dd3fc]"
            >
              <MagnifyingGlassMinus size={15} weight="bold" aria-hidden="true" className="hidden sm:block" />
              <Minus size={14} weight="bold" aria-hidden="true" className="sm:hidden" />
            </button>
            <span className="min-w-11 text-center font-raleway font-semibold text-[12px] text-[#9be0ff]" aria-live="polite">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              disabled={zoom >= 5}
              onClick={() => setBoundedZoom(zoom + 0.5)}
              className="size-9 sm:size-8 rounded-full inline-flex items-center justify-center bg-white/10 hover:bg-white/20 disabled:opacity-35 disabled:cursor-not-allowed text-[#efe8e9] border-0 cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[#7dd3fc]"
            >
              <MagnifyingGlassPlus size={15} weight="bold" aria-hidden="true" className="hidden sm:block" />
              <Plus size={14} weight="bold" aria-hidden="true" className="sm:hidden" />
            </button>
          </div>
        </div>
      </div>

      {canNav && (
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next image"
          className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[rgba(62,28,31,0.88)] border border-[#65353a] text-[#fffdfd] flex items-center justify-center hover:bg-[#5c262b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] cursor-pointer shadow-lg"
        >
          <CaretRight size={22} weight="bold" />
        </button>
      )}
    </dialog>
  );
}

const { dimensions: WORK_DIMENSIONS, anim: WORK_ANIM } = consts.myWork();
const workAlt = (f) => String(f || "").split("/").pop().replace(/\.[^.]+$/u, "").replaceAll("-", " ").replace(/\b\w/gu, (c) => c.toUpperCase());
const resolveWorkArt = (item) => resolveSiteMedia(item, "my-work");

function animateWorkColumns(gridEl, keyframes, reverse, activeAnimsRef) {
  if (!gridEl) return Promise.resolve();
  const items = [...gridEl.children];
  const lefts = [...new Set(items.map((el) => el.offsetLeft))].sort((a, b) => a - b);
  if (reverse) lefts.reverse();
  items.forEach((el) => {
    el.style.zIndex = String(lefts.length - lefts.indexOf(el.offsetLeft));
  });
  const anims = items.map((el) =>
    el.firstElementChild.animate(keyframes, {
      duration: WORK_ANIM.duration,
      delay: lefts.indexOf(el.offsetLeft) * WORK_ANIM.stagger,
      easing: "ease-in-out",
      fill: "both",
    })
  );
  activeAnimsRef.current = anims;
  return Promise.all(anims.map((a) => a.finished.catch(() => {})));
}

export function MyWork({ id = "work" }) {
  const { sections } = useSiteContent();
  const myWorkCfg = sections.home.myWork;
  const workPortraits = myWorkCfg.portraits;
  const workLandscapes = myWorkCfg.landscapes;
  const workAll = [...workPortraits, ...workLandscapes];
  const workLightboxItems = workAll.map((item) => ({ src: resolveWorkArt(item), alt: workAlt(item) }));
  const mobileWorkSlides = [];
  const maxPairs = Math.max(workPortraits.length, Math.ceil(workLandscapes.length / 2));
  for (let idx = 0; idx < maxPairs; idx += 1) {
    if (workPortraits[idx]) mobileWorkSlides.push([workPortraits[idx]]);
    const lsPair = workLandscapes.slice(idx * 2, idx * 2 + 2);
    if (lsPair.length > 0) mobileWorkSlides.push(lsPair);
  }

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mobileSlide, setMobileSlide] = useState(0);
  const trackRef = useRef(null);
  const desktopWrapRef = useRef(null);
  const desktopGridRef = useRef(null);
  const pendingEnterRef = useRef(null);
  const activeAnimsRef = useRef([]);
  const mountedRef = useRef(true);
  const goDesktopRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      activeAnimsRef.current.forEach((a) => a.cancel());
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (!desktopWrapRef.current?.contains(document.activeElement)) return;
      if (e.key === "ArrowRight") goDesktopRef.current?.(1);
      if (e.key === "ArrowLeft") goDesktopRef.current?.(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useLayoutEffect(() => {
    const pending = pendingEnterRef.current;
    if (!pending) return;
    pendingEnterRef.current = null;
    const gridEl = desktopGridRef.current;
    if (!gridEl) {
      setBusy(false);
      return;
    }
    const { shift, reverse } = pending;
    animateWorkColumns(
      gridEl,
      [
        { transform: `translateX(${-shift}px)`, opacity: 0 },
        { transform: "translateX(0)", opacity: 1 },
      ],
      reverse,
      activeAnimsRef
    ).then(() => {
      if (!mountedRef.current) return;
      activeAnimsRef.current.forEach((a) => a.cancel());
      activeAnimsRef.current = [];
      [...gridEl.children].forEach((el) => {
        el.style.zIndex = "";
      });
      setBusy(false);
    });
  }, [step]);

  const goDesktop = async (dir) => {
    if (busy) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !desktopGridRef.current) {
      setStep((s) => s + dir);
      return;
    }
    setBusy(true);
    const shift = -dir * WORK_ANIM.distance;
    const reverse = dir < 0;
    await animateWorkColumns(
      desktopGridRef.current,
      [
        { transform: "translateX(0)", opacity: 1 },
        { transform: `translateX(${shift}px)`, opacity: 0 },
      ],
      reverse,
      activeAnimsRef
    );
    if (!mountedRef.current) return;
    pendingEnterRef.current = { shift, reverse };
    setStep((s) => s + dir);
  };

  const at = (pool, offset) => (pool.length ? pool[(((step * 2 + offset) % pool.length) + pool.length) % pool.length] : "");
  const [lightboxIdx, setLightboxIdx] = useState(null);
  goDesktopRef.current = goDesktop;

  const slots = [
    { id: "portrait-left", file: at(workPortraits, 0), desktopClass: "md:aspect-[3/4] lg:aspect-auto lg:col-span-1 lg:row-span-2", imgPos: "object-top" },
    { id: "portrait-right", file: at(workPortraits, 1), desktopClass: "md:aspect-[3/4] lg:aspect-auto lg:col-span-1 lg:row-span-2", imgPos: "object-top" },
    { id: "landscape-top", file: at(workLandscapes, 0), desktopClass: "md:aspect-[16/10] lg:aspect-auto lg:col-span-1 lg:row-span-1", imgPos: "object-[50%_25%]" },
    { id: "landscape-bottom", file: at(workLandscapes, 1), desktopClass: "md:aspect-[16/10] lg:aspect-auto lg:col-span-1 lg:row-span-1", imgPos: "object-center" },
  ];
  const navBtn =
    "absolute top-1/2 -translate-y-1/2 z-10 flex items-center justify-center size-11 sm:size-12 rounded-full border border-[#efe8e9]/25 bg-[rgba(32,9,12,0.8)] text-[#efe8e9] cursor-pointer hover:bg-[#5c1a23] disabled:opacity-40 disabled:cursor-default transition-colors shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]";

  const scrollMobileTo = (index) => {
    if (!mobileWorkSlides.length) return;
    const wrapped = ((index % mobileWorkSlides.length) + mobileWorkSlides.length) % mobileWorkSlides.length;
    setMobileSlide(wrapped);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: wrapped * el.clientWidth, behavior: "smooth" });
    }
  };

  return (
    <section id={id} className="relative w-full overflow-hidden max-md:snap-start max-md:h-[calc(100dvh-60px)] max-md:flex max-md:flex-col md:min-h-[calc(100dvh-76px)] md:flex md:flex-col md:justify-center">
      <div aria-hidden className="absolute inset-0 pointer-events-none">
        <div className="absolute bg-[#262626] inset-0" />
        <img alt="" width={1024} height={1024} loading="lazy" className="absolute max-w-none object-cover opacity-10 size-full" src={consts.media("figma/posts-blog-left.webp")} />
      </div>
      <div className="relative w-full max-w-305 xl:max-w-345 2xl:max-w-390 mx-auto px-2 sm:px-4 md:px-14 lg:px-18 xl:px-22 py-4 md:py-6 lg:py-7 max-md:flex-1 max-md:flex max-md:flex-col max-md:min-h-0">
        <header className="flex flex-col items-center text-center gap-1 mb-3 md:mb-5 shrink-0">
          <p className="font-raleway uppercase tracking-[0.2em] text-[#efe8e9]/70 text-[10.5px] sm:text-[11px] m-0">
            {myWorkCfg.eyebrow}
          </p>
          <h2 className="font-cormorant font-normal leading-[1.1] text-[#efe8e9] text-[32px] md:text-[38px] lg:text-[44px] m-0">
            {myWorkCfg.title}
          </h2>
          <div aria-hidden="true" className="flex items-center gap-3 w-32 mt-0.5">
            <span className="h-px flex-1 bg-[#efe8e9]/35" />
            <span className="size-1.5 rotate-45 bg-[#efe8e9]/75 shrink-0" />
            <span className="h-px flex-1 bg-[#efe8e9]/35" />
          </div>
        </header>

        {/* Mobile: 1 portrait or 2 landscapes per swipeable view */}
        <div className="relative flex-1 min-h-0 flex flex-col gap-3 md:hidden">
          <div className="relative flex-1 min-h-0">
            <div
              ref={trackRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.clientWidth > 0) {
                  setMobileSlide(Math.round(el.scrollLeft / el.clientWidth));
                }
              }}
              className="flex h-full w-full overflow-x-auto snap-x snap-mandatory scrollbar-none [&::-webkit-scrollbar]:hidden"
            >
              {mobileWorkSlides.map((group) => (
                <div
                  key={group.join("-")}
                  className="w-full h-full shrink-0 snap-center flex flex-col items-center justify-center gap-4 px-1"
                >
                  {group.map((file) => (
                    <button
                      key={file}
                      type="button"
                      onClick={() => setLightboxIdx(workAll.indexOf(file))}
                      aria-label={`Open ${workAlt(file)} in full view`}
                      className={`flex items-center justify-center border-0 bg-transparent p-0 cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] ${
                        group.length > 1 ? "max-h-[calc(50%-8px)]" : "max-h-full"
                      }`}
                    >
                      <img
                        alt={workAlt(file)}
                        width={WORK_DIMENSIONS[file]?.[0] || 1200}
                        height={WORK_DIMENSIONS[file]?.[1] || 1200}
                        loading="lazy"
                        className="max-w-full max-h-full w-auto h-auto object-contain rounded-md"
                        src={resolveWorkArt(file)}
                      />
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <button type="button" aria-label="Previous artworks" onClick={() => scrollMobileTo(mobileSlide - 1)} className={`${navBtn} left-2`}>
              <CaretLeft size={24} />
            </button>
            <button type="button" aria-label="Next artworks" onClick={() => scrollMobileTo(mobileSlide + 1)} className={`${navBtn} right-2`}>
              <CaretRight size={24} />
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-0 shrink-0">
            {mobileWorkSlides.map((group, idx) => (
              <button
                key={group.join("-")}
                type="button"
                aria-label={`View artworks slide ${idx + 1}`}
                aria-current={mobileSlide === idx ? "true" : undefined}
                onClick={() => scrollMobileTo(idx)}
                className="flex items-center justify-center min-w-11 h-11 px-1 border-0 bg-transparent cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#7dd3fc]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-2 rounded-full transition-[width,background-color] ${
                    mobileSlide === idx ? "w-5 bg-[#efe8e9]" : "w-2 bg-[#efe8e9]/40"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Tablet (2x2 proportional) & desktop (3-col bento) with column-staggered transition */}
        <div ref={desktopWrapRef} className="relative hidden md:block">
          <div
            ref={desktopGridRef}
            className="relative grid overflow-hidden md:grid-cols-2 md:gap-4 lg:grid-cols-[1fr_1fr_1.2fr] lg:grid-rows-2 lg:gap-4 xl:gap-5 lg:h-[min(calc(100dvh-215px),560px)]"
          >
            {slots.map(({ id: slotId, file, desktopClass, imgPos }) => (
              <div key={slotId} className={`relative ${desktopClass}`}>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(workAll.indexOf(file))}
                  aria-label={`Open ${workAlt(file)} in full view`}
                  className="group absolute inset-0 size-full border border-[#efe8e9]/15 bg-[#15080a] p-0 overflow-hidden rounded-xl shadow-[0_14px_34px_rgba(0,0,0,0.45)] cursor-zoom-in focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-[#7dd3fc]"
                >
                  <img
                    alt={workAlt(file)}
                    width={WORK_DIMENSIONS[file]?.[0] || 1200}
                    height={WORK_DIMENSIONS[file]?.[1] || 1200}
                    loading="lazy"
                    className={`size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${imgPos}`}
                    src={resolveWorkArt(file)}
                  />
                </button>
              </div>
            ))}
          </div>
          <button type="button" aria-label="Previous artworks" disabled={busy} onClick={() => goDesktop(-1)} className={`${navBtn} left-3.5 lg:left-5`}>
            <CaretLeft size={24} />
          </button>
          <button type="button" aria-label="Next artworks" disabled={busy} onClick={() => goDesktop(1)} className={`${navBtn} right-3.5 lg:right-5`}>
            <CaretRight size={24} />
          </button>
        </div>
      </div>
      {lightboxIdx !== null && (
        <ImageLightbox
          items={workLightboxItems}
          index={lightboxIdx}
          onClose={() => setLightboxIdx(null)}
          onNav={setLightboxIdx}
        />
      )}
    </section>
  );
}

const FIELD_BOX =
  "bg-[#efe8e9] border border-[#9d9d9d] border-solid rounded-md font-raleway leading-normal text-[#0d0d0d] text-[14px] focus:border-[#5c1a23] focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23] w-full";

function FieldLabel({ label, required }) {
  return (
    <span className="font-raleway leading-[1.2] text-[#262626] text-[12px] whitespace-nowrap">
      {label}
      {required && <span className="text-[#5c1a23]">*</span>}
    </span>
  );
}

function FormField({ label, required, placeholder, name, type = "text", autoComplete, spellCheck, value, onChange }) {
  return (
    <label className="flex w-full md:flex-1 md:min-w-0 flex-col gap-1 items-start">
      <FieldLabel label={label} required={required} />
      <input
        type={type}
        name={name}
        required={required}
        autoComplete={autoComplete}
        spellCheck={spellCheck}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`${FIELD_BOX} h-11 p-2.5 placeholder:text-[#595959]`}
      />
    </label>
  );
}

function CommissionTypeField({ value, onChange, options }) {
  return (
    <label className="flex w-full md:flex-1 md:min-w-0 flex-col gap-1 items-start">
      <FieldLabel label="Commission type" required />
      <div className="relative w-full">
        <select
          name="commissionType"
          required
          value={value}
          onChange={onChange}
          className={`${FIELD_BOX} h-11 px-2.5 pr-8 appearance-none cursor-pointer invalid:text-[#595959]`}
        >
          <option value="" disabled className="bg-[#efe8e9] text-[#595959]">
            Select a type
          </option>
          {(options || consts.commissionTypes()).map((t) => (
            <option key={t} value={t} className="bg-[#efe8e9] text-[#0d0d0d]">
              {t}
            </option>
          ))}
        </select>
        <CaretDown size={16} color="#5c1a23" className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </label>
  );
}

const ACCEPTED_FILES = ".jpg,.jpeg,.png,.pdf,.psd,.ai,.doc,.docx,.ppt,.pptx";
const MAX_DIRECT_ATTACHMENT_BYTES = 10 * 1024 * 1024;

function FileUpload({ files, setFiles }) {
  const inputRef = useRef(null);
  const addFiles = (list) => setFiles((prev) => [...prev, ...Array.from(list)]);
  const removeFile = (targetFile) => setFiles((prev) => prev.filter((f) => f !== targetFile));
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const overLimit = totalBytes > MAX_DIRECT_ATTACHMENT_BYTES;

  return (
    <div className="flex flex-col gap-2 w-full items-center">
      <label htmlFor="contact-references" className="sr-only">
        Upload reference files
      </label>
      <input
        id="contact-references"
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_FILES}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative w-131 max-w-full min-h-50.5 px-4 py-5 bg-[#f4f4f4] border border-[#ccb8bb] border-dashed rounded-sm flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-colors hover:bg-[#efe8e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]"
        onDragOver={(e) => {
          e.preventDefault();
          e.currentTarget.classList.add("bg-[#efe8e9]");
        }}
        onDragLeave={(e) => e.currentTarget.classList.remove("bg-[#efe8e9]")}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove("bg-[#efe8e9]");
          if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
        }}
      >
        <CloudArrowUp size={56} color="#5c1a23" weight="light" aria-hidden="true" />
        <p className="font-raleway text-[16px] text-center m-0">
          <span className="text-[#0d0d0d]">Drag &amp; drop files or </span>
          <span className="text-[#5c1a23] underline">Browse</span>
        </p>
        <p className="font-raleway leading-[1.2] text-[#595959] text-[12px] text-center m-0">
          Supported formats: JPEG, PNG, PDF, PSD, AI, Word, PPT (up to 10 MB total)
        </p>
      </button>
      {files.length > 0 && (
        <ul className="w-131 max-w-full list-none m-0 p-0 flex flex-col gap-1">
          {files.map((file) => (
            <li
              key={`${file.name}-${file.size}-${file.lastModified}`}
              className="flex items-center justify-between gap-2 bg-[#efe8e9] border border-[#9d9d9d] border-solid rounded-md px-2 py-1"
            >
              <span className="font-raleway text-[#0d0d0d] text-[13px] truncate">
                {file.name}{" "}
                <span className="text-[#595959]">({(file.size / 1024).toFixed(0)} KB)</span>
              </span>
              <button
                type="button"
                onClick={() => removeFile(file)}
                aria-label={`Remove ${file.name}`}
                className="shrink-0 inline-flex items-center min-h-11 px-2 cursor-pointer border-0 bg-transparent font-raleway text-[#5c1a23] text-[13px] underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5c1a23] rounded-xs"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      {overLimit && (
        <p role="alert" className="w-131 max-w-full rounded-md bg-[#7a151e]/10 border border-[#7a151e]/30 px-3 py-2 font-raleway text-[#520d14] text-[12px] m-0">
          Selected files exceed 10 MB ({(totalBytes / (1024 * 1024)).toFixed(1)} MB). For large PSD files, please upload to Google Drive and paste the link in Description.
        </p>
      )}
    </div>
  );
}

export function ContactCTA({ prefill = null, onClearPrefill }) {
  const { sections } = useSiteContent();
  const siteCfg = sections.site;
  const contactEmail = siteCfg.contactEmail || consts.contactEmail();
  const contactSection = siteCfg.contactSection || {};
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [commissionType, setCommissionType] = useState("");
  const [budget, setBudget] = useState("");
  const [description, setDescription] = useState("");
  const [honey, setHoney] = useState("");
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [submission, setSubmission] = useState(null);
  const [copied, setCopied] = useState(false);
  const [bgReady, setBgReady] = useState(false);
  const sectionRef = useRef(null);
  const lastAutoTextRef = useRef("");

  useEffect(() => {
    if (!prefill) return;
    setCommissionType(prefill.commissionType ?? "");
    setBudget(prefill.budget ?? "");
    if (prefill.descriptionText) {
      const prevAuto = lastAutoTextRef.current;
      lastAutoTextRef.current = prefill.descriptionText;
      setDescription((prev) => {
        const remainder = prevAuto && prev.startsWith(prevAuto) ? prev.slice(prevAuto.length) : prev;
        return `${prefill.descriptionText}${remainder}`;
      });
    }
    setSendError("");
    setSubmission(null);
    setCopied(false);
  }, [prefill]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || bgReady) return;
    if (!("IntersectionObserver" in window)) {
      setBgReady(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setBgReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [bgReady]);

  const buildSummaryText = () => {
    const clientEmail = email.trim();
    const autoNotice =
      `This email was sent automatically as verification of your commission request. ` +
      `Both your email (${clientEmail}) and Mia Paprika (${contactEmail}) have been placed in copy. ` +
      `You will receive a reply from Mia Paprika soon—feel free to expand on your message by replying to this email.`;

    const baseDetails = [
      `Name: ${name.trim()}`,
      `Email: ${clientEmail}`,
      `Commission Type: ${commissionType}`,
      ...(budget.trim() ? [`Estimated Budget: ${budget.trim()}`] : []),
      ...(prefill?.summary && !description.includes("Selected Package:")
        ? ["", `Selected Package: ${prefill.summary}`, ...(prefill.details ?? []).map((d) => `- ${d}`)]
        : []),
      ...(description.includes("Message Details:") ? ["", description.trim()] : ["", "Message Details:", description.trim()]),
    ];
    const body = [
      autoNotice,
      "",
      ...baseDetails,
      ...(files.length > 0 ? ["", `Reference files (${files.length}): ${files.map((f) => f.name).join(", ")}`] : []),
    ].join("\n");
    const gmailBody = [
      ...baseDetails,
      ...(files.length > 0 ? ["", `Note: Please remember to attach reference files (${files.map((f) => f.name).join(", ")}).`] : []),
    ].join("\n");
    const subjectPart = prefill?.subjectLabel || commissionType;
    const subject = `Commission Request — ${subjectPart} (${name.trim()})`;
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contactEmail)}&cc=${encodeURIComponent(clientEmail)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(gmailBody)}`;
    return {
      autoNotice,
      clientEmail,
      subject,
      body,
      gmailUrl,
    };
  };

  const emailJsConfig = consts.emailJs();

  const sendViaEmailJs = async (fallback) => {
    const referencesNote =
      files.length > 0
        ? `Listed ${files.length} file(s): ${files.map((f) => f.name).join(", ")} (remember to attach or share via Google Drive when replying).`
        : "None attached (share Drive links in Description or reply to this email thread).";

    const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: emailJsConfig.serviceId,
        template_id: emailJsConfig.templateId,
        user_id: emailJsConfig.publicKey,
        template_params: {
          to_email: contactEmail,
          client_name: name.trim(),
          client_email: fallback.clientEmail,
          commission_type: commissionType,
          budget: budget.trim() || "Not specified",
          selected_package: prefill?.summary || `${commissionType} (Custom Request)`,
          description: description.trim(),
          auto_notice: fallback.autoNotice,
          subject: fallback.subject,
          references_note: referencesNote,
        },
      }),
    });
    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(errText || `EmailJS request failed (${response.status})`);
    }
  };

  const sendViaFormSubmit = async (fallback) => {
    const endpoint = consts.contactEndpoint();
    const ccRecipients = endpoint.startsWith("https://formsubmit.co/")
      ? fallback.clientEmail
      : `${fallback.clientEmail}, ${contactEmail}`;

    const formData = new FormData();
    formData.append("notice", fallback.autoNotice);
    formData.append("name", name.trim());
    formData.append("email", fallback.clientEmail);
    formData.append("commissionType", commissionType);
    if (budget.trim()) formData.append("budget", budget.trim());
    if (prefill?.summary) formData.append("selectedPackage", prefill.summary);
    formData.append("description", description.trim());
    formData.append("_subject", fallback.subject);
    formData.append("_cc", ccRecipients);
    formData.append("_replyto", fallback.clientEmail);
    formData.append("_template", "table");
    formData.append("_honey", honey);
    for (const file of files) {
      formData.append("attachment[]", file);
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: formData,
    });
    const result = await response.json().catch(() => ({}));
    const ok = response.ok && result.success !== false && result.success !== "false";
    if (!ok) {
      throw new Error(result.message || `Request failed (${response.status})`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;

    if (!emailJsConfig.configured) {
      const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
      if (totalBytes > MAX_DIRECT_ATTACHMENT_BYTES) {
        setSendError("Attached files exceed the 10 MB limit. Remove large files and share a Drive link in Description instead.");
        return;
      }
    }

    const fallback = buildSummaryText();
    if (honey.trim()) {
      setSubmission({ ...fallback, summary: prefill?.summary ?? commissionType });
      return;
    }

    setSending(true);
    setSendError("");

    try {
      if (emailJsConfig.configured) {
        await sendViaEmailJs(fallback);
      } else {
        await sendViaFormSubmit(fallback);
      }
      setSubmission({
        ...fallback,
        summary: prefill?.summary ?? commissionType,
      });
      setCopied(false);
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      console.error("Contact submission error:", rawMsg || err);
      const needsActivation = /activat|verify|confirm/iu.test(rawMsg);
      const needsGmailScope = /insufficient authentication scopes|gmail_api/iu.test(rawMsg);
      setSendError(
        needsActivation
          ? `Direct auto-send still needs one-time activation in ${contactEmail}'s inbox (check Inbox/Spam for FormSubmit's link). Meanwhile, open Gmail below with your request ready to send.`
          : needsGmailScope
            ? "EmailJS needs Gmail's 'Send email on your behalf' permission. Reconnect the Gmail service in EmailJS and check that box, or use Open in Gmail below."
            : `Could not send automatically right now${rawMsg ? ` (${rawMsg.slice(0, 120)})` : ""}. Open Gmail below with your full commission request pre-filled, or copy the text.`
      );
    } finally {
      setSending(false);
    }
  };

  const copyRequest = async (text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const resetForAnother = () => {
    setSubmission(null);
    setSendError("");
    setCopied(false);
    setDescription(lastAutoTextRef.current || "");
    setFiles([]);
  };

  const fallbackDraft = sendError ? buildSummaryText() : null;
  const statusMessage = sending
    ? "Sending your commission request..."
    : sendError
      ? sendError
      : submission
        ? "Your commission request email has been sent."
        : "";

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="relative w-full bg-[#0d0d0d] bg-size-[1024px_1024px] bg-top-left overflow-x-clip pt-20 pb-12 md:pt-26 md:pb-18 max-md:snap-start max-md:min-h-[calc(100dvh-60px)] max-md:flex max-md:items-center"
      style={bgReady ? { backgroundImage: `url("${consts.media("figma/cta-center.webp")}")` } : undefined}
    >
      <div
        className="absolute bg-size-[1024px_1024px,auto_auto] bg-top-left inset-0"
        style={{
          backgroundImage: bgReady
            ? `url("${consts.media("figma/cta-background.webp")}"), linear-gradient(90deg, rgb(13, 13, 13) 0%, rgb(13, 13, 13) 100%)`
            : "linear-gradient(90deg, rgb(13, 13, 13) 0%, rgb(13, 13, 13) 100%)",
        }}
      />
      <div className="relative w-full max-w-360 mx-auto px-4 md:px-6">
        <div className="relative flex flex-col gap-4 items-center justify-center mx-auto w-full max-w-151">
          <div className="bg-[#efe8e9] border border-[#9d9d9d] border-solid drop-shadow-[0px_20px_10px_rgba(0,0,0,0.04),0px_4px_1.625px_rgba(0,0,0,0.02)] flex flex-col gap-4 items-start px-5 pt-16 pb-10 md:px-10 md:pt-21 md:pb-16 relative rounded-2xl shrink-0 w-full">
            <h2 className="font-cormorant font-normal leading-[1.2] relative shrink-0 text-[#0d0d0d] text-[30px] text-center w-full m-0">
              {contactSection.title || "Contact Me!"}
            </h2>
            <div className="h-0 relative shrink-0 w-full">
              <div className="absolute inset-[-1px_0_0_0]">
                <img alt="" width={300} height={150} className="block max-w-none size-full" src={consts.media("figma/form-line.svg")} />
              </div>
            </div>
            <p role="status" aria-live="polite" className="sr-only m-0">
              {statusMessage}
            </p>
            {submission ? (
              <div className="w-full py-6 flex flex-col items-center text-center gap-4">
                <div>
                  <p className="font-cormorant text-[#0d0d0d] text-[30px] leading-[1.2] m-0">Request Sent!</p>
                  <p className="font-raleway text-[#262626] text-[14px] leading-normal mt-2 mb-0">
                    This email was sent automatically to verify your commission request. Both{" "}
                    <strong className="text-[#5c1a23]">{submission.clientEmail}</strong> and{" "}
                    <strong className="text-[#5c1a23]">{contactEmail}</strong> have been copied.
                    Mia Paprika will reply soon—feel free to reply to that email if you need to expand on your request!
                  </p>
                </div>

                {submission.summary && (
                  <p className="w-full rounded-lg bg-white/80 border border-[#5c1a23]/20 px-3.5 py-2.5 font-raleway text-[12.5px] text-[#20090c] m-0">
                    <strong>Sent Package:</strong> {submission.summary}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
                  <button
                    type="button"
                    onClick={resetForAnother}
                    className="inline-flex items-center justify-center min-h-11 px-5 py-2 rounded-md bg-[#5c1a23] hover:bg-[#45141a] text-[#efe8e9] font-raleway font-semibold text-[14px] border-0 cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]"
                  >
                    Send Another Request
                  </button>
                  <button
                    type="button"
                    onClick={() => copyRequest(submission.body)}
                    className="inline-flex items-center justify-center min-h-11 px-4 py-2 rounded-md border border-[#5c1a23]/35 bg-white hover:bg-[#f4e8ea] text-[#5c1a23] font-raleway font-semibold text-[14px] cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]"
                  >
                    {copied ? "Copied!" : "Copy Summary"}
                  </button>
                </div>
              </div>
            ) : (
              <form className="flex flex-col gap-4 items-center w-full" onSubmit={handleSubmit}>
                <input
                  type="text"
                  name="_honey"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={honey}
                  onChange={(e) => setHoney(e.target.value)}
                  className="hidden"
                />
                {prefill?.summary && (
                  <div className="w-full rounded-lg bg-[#5c1a23]/8 border border-[#5c1a23]/25 px-3.5 py-2.5 flex items-start justify-between gap-3">
                    <div className="font-raleway text-[#20090c] text-[12.5px] leading-snug">
                      <span className="block font-bold uppercase tracking-wider text-[#5c1a23] text-[10.5px] mb-0.5">
                        Selected Option
                      </span>
                      <span>{prefill.summary}</span>
                    </div>
                    {onClearPrefill && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearPrefill();
                          setCommissionType("");
                          setBudget("");
                          setDescription((prev) => {
                            const prevAuto = lastAutoTextRef.current;
                            return prevAuto && prev.startsWith(prevAuto) ? prev.slice(prevAuto.length) : prev;
                          });
                          lastAutoTextRef.current = "";
                        }}
                        aria-label="Clear selected package"
                        className="shrink-0 min-h-11 md:min-h-7 px-2 border-0 bg-transparent font-raleway text-[#5c1a23] text-[12px] underline cursor-pointer rounded-xs focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5c1a23]"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-col md:flex-row gap-4 md:gap-2 items-start w-full">
                  <FormField
                    label="Name"
                    name="name"
                    autoComplete="name"
                    required
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <FormField
                    label="Email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    required
                    placeholder="name@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="flex flex-col md:flex-row gap-4 md:gap-2 items-start w-full">
                  <CommissionTypeField
                    value={commissionType}
                    onChange={(e) => setCommissionType(e.target.value)}
                    options={siteCfg.commissionTypes}
                  />
                  <FormField
                    label="Budget (Optional)"
                    name="budget"
                    autoComplete="off"
                    placeholder="$250"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2 items-start w-full">
                  <label htmlFor="contact-description" className="font-cormorant leading-[1.2] text-[#262626] text-[24px] m-0">
                    Description<span className="font-raleway text-[#5c1a23]">*</span>
                  </label>
                  <p className="font-raleway leading-[1.2] text-[#262626] text-[12px] m-0">
                    {contactSection.descriptionHelp ||
                      "Share a short summary of your project: what do you need, what are you envisioning, what is your deadline and your future plans - are you planning to add anything to your model like extra outfits or expressions?"}
                  </p>
                  <textarea
                    id="contact-description"
                    name="description"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell me about your project…"
                    className={`${FIELD_BOX} h-37 p-2 resize-none placeholder:text-[#595959]`}
                  />
                </div>
                <div className="flex flex-col gap-2 items-center w-full">
                  <p className="font-cormorant leading-[1.2] w-full text-[#262626] text-[24px] m-0">References</p>
                  <p className="font-raleway leading-[1.2] w-full text-[#262626] text-[12px] m-0">
                    {contactSection.referencesHelp ||
                      "If you're requesting rigging or animation, please include your PSD file. For art, If you don't have any references yet, that's totally fine! Just try to describe your idea in as much detail as you can."}
                  </p>
                  <FileUpload files={files} setFiles={setFiles} />
                  {emailJsConfig.configured && files.length > 0 && (
                    <p className="font-raleway text-[#5c1a23] text-[11.5px] leading-snug w-full m-0">
                      Note: Selected filenames will be listed in the email; for large PSD/art files, paste a Google Drive link in Description or attach them when replying to your verification email.
                    </p>
                  )}
                </div>

                {sendError && (
                  <div role="alert" className="w-full rounded-lg bg-[#7a151e]/10 border border-[#7a151e]/30 px-3.5 py-2.5 flex flex-col gap-2">
                    <p className="font-raleway text-[#520d14] text-[12.5px] leading-snug m-0">{sendError}</p>
                    {fallbackDraft && (
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={fallbackDraft.gmailUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center min-h-11 md:min-h-8 px-3.5 py-1 rounded bg-[#5c1a23] hover:bg-[#45141a] text-[#efe8e9] font-raleway font-semibold text-[12px] no-underline transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]"
                        >
                          Open in Gmail
                        </a>
                        <button
                          type="button"
                          onClick={() => copyRequest(fallbackDraft.body)}
                          className="inline-flex items-center justify-center min-h-11 md:min-h-8 px-3 py-1 rounded border border-[#5c1a23]/30 bg-white hover:bg-[#f4e8ea] text-[#5c1a23] font-raleway font-semibold text-[12px] cursor-pointer transition-colors focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23]"
                        >
                          {copied ? "Copied!" : "Copy Request Text"}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <p className="font-raleway text-[#595959] text-[11.5px] leading-snug text-center w-full m-0">
                  Sending automatically emails a verification copy to both your address and{" "}
                  <span className="font-semibold text-[#5c1a23]">{contactEmail}</span>.
                </p>
                <button
                  type="submit"
                  disabled={sending}
                  className="bg-[#5c1a23] flex items-center justify-center min-h-11 py-2.5 px-4 rounded-md w-full cursor-pointer border-0 hover:bg-[#45141a] disabled:opacity-65 disabled:cursor-wait focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c1a23] font-raleway font-semibold leading-6 text-[#efe8e9] text-[16px] whitespace-nowrap transition-colors"
                >
                  {sending ? "Sending Request..." : "Send Commission Request"}
                </button>
              </form>
            )}
          </div>
          <div className="absolute h-26 w-46 -top-13 md:h-36 md:w-63.5 md:-top-18 left-1/2 -translate-x-1/2 pointer-events-none">
            <img alt="" width={600} height={339} loading="lazy" className="absolute inset-0 max-w-none object-cover size-full" src={consts.media("figma/chibi-mia.webp")} />
          </div>
        </div>
      </div>
    </section>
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
