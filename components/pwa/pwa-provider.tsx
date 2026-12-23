"use client";

import { useEffect, useState } from "react";

import { useI18n } from "@/lib/i18n/context";

/**
 * Registers the service worker and reports on it.
 *
 * Two small toasts, both rendered only when there is something to say:
 * - an update is waiting — a new deploy has a new worker; the visitor chooses
 *   when to switch, so a page is never swapped out from under them;
 * - the connection dropped (or came back), so pages served from the cache are
 *   not mistaken for live ones.
 *
 * Production only: in development a caching worker would serve stale bundles
 * over hot reload. Any worker left over from a production run on the same
 * origin is unregistered there for the same reason.
 */
export function PwaProvider() {
  const { dict } = useI18n();
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [network, setNetwork] = useState<"online" | "offline" | "back">("online");

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => registrations.forEach((r) => r.unregister()))
        .catch(() => {});
      return;
    }

    let cancelled = false;
    let timer = 0;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .then((registration) => {
        if (cancelled) return;

        // A worker already waiting from an earlier visit.
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaiting(registration.waiting);
        }

        registration.addEventListener("updatefound", () => {
          const incoming = registration.installing;
          incoming?.addEventListener("statechange", () => {
            // "installed" with a controller present means it is an update,
            // not the very first install.
            if (incoming.state === "installed" && navigator.serviceWorker.controller) {
              setWaiting(incoming);
            }
          });
        });

        // Long-lived tabs (an installed app left open) check for a new
        // deploy every hour.
        timer = window.setInterval(() => registration.update().catch(() => {}), 60 * 60 * 1000);
      })
      .catch(() => {
        // No worker is not an error the visitor needs to see; the site works
        // exactly as it would without one.
      });

    // When the new worker takes over, load the page it now serves.
    let reloading = false;
    const onControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  useEffect(() => {
    let timer = 0;
    const onOffline = () => {
      window.clearTimeout(timer);
      setNetwork("offline");
    };
    const onOnline = () => {
      setNetwork("back");
      timer = window.setTimeout(() => setNetwork("online"), 3500);
    };

    // Opened with no connection (a page served from the cache): say so once
    // the page has painted.
    if (!navigator.onLine) timer = window.setTimeout(onOffline, 0);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-20 z-50 flex flex-col items-center gap-2 px-4"
    >
      {network !== "online" ? (
        <div
          className={`animate-drop pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium text-white shadow-raised backdrop-blur-xl ${
            network === "offline" ? "bg-navy/95" : "bg-success/95"
          }`}
        >
          <span
            aria-hidden="true"
            className={`size-2 rounded-full ${network === "offline" ? "bg-warning" : "bg-white"}`}
          />
          {network === "offline" ? dict.pwa.offline : dict.pwa.backOnline}
        </div>
      ) : null}

      {waiting ? (
        <div className="animate-drop bg-card border-border shadow-raised pointer-events-auto flex items-center gap-3 rounded-full border py-2 ps-5 pe-2 text-sm">
          <span>{dict.pwa.updateReady}</span>
          <button
            type="button"
            onClick={() => waiting.postMessage("SKIP_WAITING")}
            className="bg-brand text-brand-foreground hover:bg-brand-strong rounded-full px-4 py-2 font-medium transition active:scale-95"
          >
            {dict.pwa.updateAction}
          </button>
        </div>
      ) : null}
    </div>
  );
}
