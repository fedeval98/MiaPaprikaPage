import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";

const ROUTE_LOADERS = {
  "/": () => import("./Home.jsx"),
  "/commissions": () => import("./Commissions.jsx"),
  "/portfolio": () => import("./Portfolio.jsx"),
  "/terms": () => import("./Terms.jsx"),
  "/admin": () => import("./Admin.jsx"),
  "/admin/preview": () => import("./AdminPreview.jsx"),
};

const path = window.location.pathname.replace(/\/+$/u, "") || "/";
const loader = ROUTE_LOADERS[path];

(loader ? loader().then((m) => m.default).catch(() => null) : Promise.resolve(null)).then((InitialPage) => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <App initialPath={path} InitialPage={InitialPage} />
    </StrictMode>
  );
});
