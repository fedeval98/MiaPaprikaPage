import { lazy, Suspense, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ScrollToTop from "./ScrollToTop.jsx";
import Seo from "./Seo.jsx";
import { SiteContentProvider, useSiteContent } from "./ContentContext.jsx";

const Home = lazy(() => import("./Home.jsx"));
const Commissions = lazy(() => import("./Commissions.jsx"));
const Portfolio = lazy(() => import("./Portfolio.jsx"));
const Terms = lazy(() => import("./Terms.jsx"));
const Admin = lazy(() => import("./Admin.jsx"));
const AdminPreview = lazy(() => import("./AdminPreview.jsx"));

function AgenticToolsBridge() {
  const { sections } = useSiteContent();
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;

  useEffect(() => {
    let cancelled = false;
    let cleanup = null;

    const mount = () => {
      import("./agentTools.js")
        .then(({ registerAgenticTools }) => {
          if (!cancelled) {
            cleanup = registerAgenticTools(() => sectionsRef.current);
          }
        })
        .catch(() => {});
    };

    const timerId =
      typeof window !== "undefined" && "requestIdleCallback" in window
        ? window.requestIdleCallback(mount, { timeout: 1500 })
        : setTimeout(mount, 250);

    return () => {
      cancelled = true;
      if (typeof window !== "undefined" && "cancelIdleCallback" in window && typeof timerId === "number") {
        window.cancelIdleCallback(timerId);
      } else {
        clearTimeout(timerId);
      }
      if (cleanup) cleanup();
    };
  }, []);

  return null;
}

export default function App({ initialPath = "", InitialPage = null }) {
  useEffect(() => {
    const preventContextMenu = (e) => e.preventDefault();
    const preventDrag = (e) => {
      if (e.target instanceof Element && e.target.closest("img, video, a")) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", preventContextMenu);
    document.addEventListener("dragstart", preventDrag);
    return () => {
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("dragstart", preventDrag);
    };
  }, []);

  const renderPage = (routePath, LazyPage) =>
    InitialPage && initialPath === routePath ? <InitialPage /> : <LazyPage />;

  return (
    <SiteContentProvider>
      <AgenticToolsBridge />
      <BrowserRouter>
        <Seo />
        <ScrollToTop />
        <Suspense fallback={<div className="min-h-screen bg-[#20090c]" />}>
          <Routes>
            <Route path="/" element={renderPage("/", Home)} />
            <Route path="/commissions" element={renderPage("/commissions", Commissions)} />
            <Route path="/portfolio" element={renderPage("/portfolio", Portfolio)} />
            <Route path="/terms" element={renderPage("/terms", Terms)} />
            <Route path="/admin" element={renderPage("/admin", Admin)} />
            <Route path="/admin/preview" element={renderPage("/admin/preview", AdminPreview)} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </SiteContentProvider>
  );
}
