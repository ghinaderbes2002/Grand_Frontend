"use client";

import { useEffect, useState } from "react";

import { useI18n } from "@/lib/i18n/context";

/** Chromium's install event. Not in the DOM typings: it is not a standard. */
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Where a dismissal is remembered, and for how long. */
const DISMISS_KEY = "pwa-install-dismissed-at";
const DISMISS_FOR_MS = 14 * 24 * 60 * 60 * 1000;

/** How long a visitor browses before being asked. Never on arrival. */
const DELAY_MS = 12_000;

/**
 * A card offering to install the store as an app.
 *
 * Chromium browsers fire `beforeinstallprompt` once the site qualifies; the
 * card holds on to that event and replays it from its own button. iOS Safari
 * has no such event and can only install by hand, so there the card explains
 * the two taps instead. Either way it waits until the visitor has been
 * browsing for a while, never shows inside the installed app, and stays away
 * for two weeks after "not now".
 */
export function InstallPrompt() {
  const { dict } = useI18n();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || recentlyDismissed()) return;

    let timer = 0;
    const showLater = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setVisible(true), DELAY_MS);
    };

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
      showLater();
    };
    const onInstalled = () => {
      setVisible(false);
      setDeferred(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // iPhone and iPad Safari (iPadOS reports itself as a Mac with touch).
    const ua = navigator.userAgent;
    const isIos =
      /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setIos(true);
        setVisible(true);
      }, DELAY_MS);
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible || (!deferred && !ios)) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Storage blocked: the card simply comes back next visit.
    }
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => null);
    setDeferred(null);
    setVisible(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="pwa-install-title"
      className="animate-drop bg-card border-border shadow-raised fixed start-4 end-4 bottom-20 z-50 flex max-w-sm flex-col gap-4 overflow-hidden rounded-3xl border p-5 sm:end-auto md:bottom-4"
    >
      <span aria-hidden="true" className="brand-rule absolute inset-x-0 top-0 h-1" />

      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed 56px
            static icon; the optimizer would add a request and nothing else. */}
        <img
          src="/icons/icon-192.png"
          alt=""
          width={56}
          height={56}
          className="size-14 shrink-0 rounded-2xl shadow-raised"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <p id="pwa-install-title" className="font-semibold">
            {dict.pwa.installTitle}
          </p>
          <p className="text-muted text-sm leading-relaxed">
            {ios && !deferred ? dict.pwa.iosHint : dict.pwa.installBody}
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label={dict.common.close}
          className="text-muted hover:text-foreground hover:bg-surface -mt-1 -me-1 flex size-8 shrink-0 items-center justify-center rounded-full transition"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      {deferred ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={install}
            className="bg-brand text-brand-foreground hover:bg-brand-strong flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-medium transition active:scale-[0.98]"
          >
            <DownloadIcon />
            {dict.pwa.install}
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="border-border hover:bg-surface h-11 rounded-full border px-5 text-sm transition"
          >
            {dict.pwa.notNow}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && Date.now() - at < DISMISS_FOR_MS;
  } catch {
    return false;
  }
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </svg>
  );
}
