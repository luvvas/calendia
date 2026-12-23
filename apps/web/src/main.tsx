import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./app";
import { ErrorBoundary } from "./components/error-boundary";
import { applyLocale, i18n } from "./i18n";
import { initialLocale } from "./i18n/locale";
import { isSdkLoadFailure, startMonitoringWhenIdle } from "./lib/monitoring";
import { applyTheme, loadCachedTheme } from "./lib/theme";

applyTheme(loadCachedTheme());

startMonitoringWhenIdle();

const LAST_RELOAD_KEY = "psy:chunk-reload-at";
window.addEventListener("vite:preloadError", (event) => {
  if (isSdkLoadFailure(event.payload)) return;
  try {
    const last = Number(sessionStorage.getItem(LAST_RELOAD_KEY) ?? 0);
    if (Date.now() - last < 60_000) return;
    sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()));
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
});

function renderApp() {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ErrorBoundary fallback={() => <p>{i18n.t("errors.crash")}</p>}>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
}

void applyLocale(initialLocale()).finally(renderApp);
