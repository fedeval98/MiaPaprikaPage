import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle, CloudArrowUp, Eye, WarningCircle } from "@phosphor-icons/react";
import { useSiteContent } from "./ContentContext";
import { hydrateFullSections } from "./defaults/allDefaults.js";
import Home from "./Home.jsx";
import Commissions from "./Commissions.jsx";
import Portfolio from "./Portfolio.jsx";
import Terms from "./Terms.jsx";
import {
  CMS_TABS,
  TOKEN_STORAGE_KEY,
  getStoredItem,
  loadStoredDraftState,
  publishSectionsBatch,
  resolveCmsApiBase,
  saveStoredDraftState,
} from "./cmsClient";

const PREVIEW_PAGES = [
  { id: "home", path: "/", label: "Inicio" },
  { id: "commissions", path: "/commissions", label: "Comisiones" },
  { id: "portfolio", path: "/portfolio", label: "Portfolio" },
  { id: "terms", path: "/terms", label: "Términos" },
];

const PATH_TO_PAGE = {
  "/": "home",
  "/commissions": "commissions",
  "/portfolio": "portfolio",
  "/terms": "terms",
};

export default function AdminPreview() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { liveSections, applyLocalSections, refreshContent, setPreviewSections } = useSiteContent();

  const [stored] = useState(() => loadStoredDraftState());
  const [dirtyTabs, setDirtyTabs] = useState(() => stored?.dirtyTabs || {});
  const [previewDraft, setPreviewDraft] = useState(() => stored?.draft || hydrateFullSections(liveSections));
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState(null);

  const pageParam = searchParams.get("page");
  const activePage = PREVIEW_PAGES.some((p) => p.id === pageParam) ? pageParam : "home";
  const dirtyIds = useMemo(
    () => CMS_TABS.map((t) => t.id).filter((id) => Boolean(dirtyTabs[id])),
    [dirtyTabs]
  );
  const hasUnsaved = dirtyIds.length > 0;

  const apiBase = resolveCmsApiBase();
  const token = getStoredItem(TOKEN_STORAGE_KEY);
  const canPublishCloud = Boolean(apiBase && token);

  useEffect(() => {
    if (apiBase && !token) {
      navigate("/admin", { replace: true });
    }
  }, [apiBase, token, navigate]);

  useEffect(() => {
    if (apiBase && !token) return undefined;
    setPreviewSections(previewDraft);
    return () => setPreviewSections(null);
  }, [apiBase, token, previewDraft, setPreviewSections]);

  const switchPage = (pageId, hash = "") => {
    setSearchParams({ page: pageId }, { replace: true });
    if (hash) {
      requestAnimationFrame(() => {
        document.getElementById(hash.replace(/^#/u, ""))?.scrollIntoView({ behavior: "smooth" });
      });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleStageClickCapture = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = e.target instanceof Element ? e.target.closest("a[href]") : null;
    if (!target) return;
    const href = target.getAttribute("href") || "";
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || target.getAttribute("target") === "_blank") {
      return;
    }
    try {
      const parsed = new URL(href, window.location.origin);
      if (parsed.origin === window.location.origin && PATH_TO_PAGE[parsed.pathname]) {
        e.preventDefault();
        e.stopPropagation();
        switchPage(PATH_TO_PAGE[parsed.pathname], parsed.hash);
      }
    } catch {
      // Ignore non-standard links
    }
  };

  const handlePublish = async () => {
    if (!canPublishCloud || !hasUnsaved) return;
    setPublishing(true);
    setNotice(null);
    try {
      const res = await publishSectionsBatch(apiBase, token, previewDraft, dirtyIds);
      setPreviewDraft(res.nextDraft);
      setDirtyTabs({});
      applyLocalSections(res.nextDraft);
      saveStoredDraftState({
        draft: res.nextDraft,
        dirtyTabs: {},
        activeTab: stored?.activeTab || "home",
      });
      await refreshContent();
      setNotice({
        type: "success",
        text: `Cambios publicados en la web (${res.autoHeroDate}).`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "No se pudieron publicar los cambios.",
      });
    } finally {
      setPublishing(false);
    }
  };

  const returnTab = stored?.activeTab || (activePage === "commissions" || activePage === "portfolio" || activePage === "terms" ? activePage : "home");

  return (
    <div className="relative min-h-dvh">
      <div onClickCapture={handleStageClickCapture} className="pb-28 md:pb-20">
        {activePage === "home" && <Home />}
        {activePage === "commissions" && <Commissions />}
        {activePage === "portfolio" && <Portfolio />}
        {activePage === "terms" && <Terms />}
      </div>

      <aside
        aria-label="Controles de vista previa"
        className="fixed inset-x-2.5 bottom-2.5 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-max max-w-[calc(100vw-20px)] z-50 rounded-2xl bg-[#20090c]/95 backdrop-blur-md border border-[#7dd3fc]/40 shadow-[0_14px_40px_rgba(0,0,0,0.45)] px-2.5 py-2 md:px-3 md:py-2 text-[#efe8e9]"
      >
        <div className="flex flex-wrap items-center justify-center gap-1.5 md:gap-2">
          <button
            type="button"
            onClick={() => navigate(`/admin?tab=${returnTab}`)}
            className="inline-flex items-center gap-1 min-h-10 px-2.5 md:px-3 rounded-xl bg-white/10 hover:bg-white/20 text-[#efe8e9] font-raleway font-semibold text-[12px] md:text-[12.5px] border-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
          >
            <ArrowLeft size={14} /> Volver al editor
          </button>

          <div className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#7dd3fc]/15 border border-[#7dd3fc]/35 font-raleway text-[11.5px] text-[#bfeaff]">
            <Eye size={14} />
            <span>{hasUnsaved ? `Vista previa (${dirtyIds.length} sin publicar)` : "Vista previa al día"}</span>
          </div>

          <nav aria-label="Páginas en vista previa" className="order-3 md:order-0 w-full md:w-auto flex flex-wrap items-center justify-center gap-1">
            {PREVIEW_PAGES.map((p) => {
              const current = activePage === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => switchPage(p.id)}
                  className={`min-h-9 md:min-h-10 px-2.5 rounded-lg font-raleway font-semibold text-[11.5px] md:text-[12px] cursor-pointer transition-colors border-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] ${
                    current ? "bg-[#efe8e9] text-[#5c1a23]" : "bg-transparent text-[#efe8e9]/85 hover:bg-white/10"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </nav>

          {canPublishCloud && hasUnsaved ? (
            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="inline-flex items-center gap-1 min-h-10 px-3 rounded-xl bg-[#5c1a23] hover:bg-[#75222e] border border-[#f4d08a]/40 text-[#efe8e9] font-raleway font-semibold text-[12px] md:text-[12.5px] cursor-pointer transition-colors disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc]"
            >
              <CloudArrowUp size={15} />
              <span>{publishing ? "Publicando..." : "Publicar cambios"}</span>
            </button>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center min-h-10 px-2.5 rounded-xl border border-[#efe8e9]/20 hover:bg-white/10 text-[#efe8e9]/90 font-raleway font-semibold text-[12px] no-underline transition-colors"
            >
              Salir al sitio real
            </Link>
          )}
        </div>

        {notice && (
          <p
            role="status"
            className="mt-2 pt-2 border-t border-white/15 flex items-center justify-center gap-1.5 font-raleway text-[12px] text-[#efe8e9] m-0"
          >
            {notice.type === "error" ? (
              <WarningCircle size={15} color="#fca5a5" />
            ) : (
              <CheckCircle size={15} color="#86efac" />
            )}
            <span>{notice.text}</span>
          </p>
        )}
      </aside>
    </div>
  );
}
