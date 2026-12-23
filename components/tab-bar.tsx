"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { stripLocale } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/context";

/**
 * The phone's main navigation, under the thumb.
 *
 * Below `md` the header's nav folds into a menu two taps away; these are the
 * four places people actually go, one tap away — and what makes the installed
 * app feel like one. The menu stays for everything else.
 */
export function TabBar() {
  const { locale, dict } = useI18n();
  const route = stripLocale(usePathname());

  const tabs = [
    {
      path: "/",
      label: dict.nav.home,
      icon: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z",
    },
    {
      path: "/shop",
      label: dict.shop.title,
      icon: "M4 8.5 12 4l8 4.5v7L12 20l-8-4.5zM4 8.5l8 4.5 8-4.5M12 13v7",
    },
    {
      path: "/categories",
      label: dict.nav.categories,
      icon: "M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z",
    },
    {
      path: "/account",
      label: dict.nav.account,
      icon: "M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M4.5 20a7.5 7.5 0 0 1 15 0",
    },
  ];

  return (
    <nav
      aria-label={dict.nav.menu}
      className="border-border bg-card fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {tabs.map((tab) => {
        const active = tab.path === "/" ? route === "/" : route.startsWith(tab.path);
        return (
          <Link
            key={tab.path}
            href={`/${locale}${tab.path === "/" ? "" : tab.path}`}
            aria-current={active ? "page" : undefined}
            // Reversed: the label comes first in the DOM, the icon sits above it.
            className={`flex h-16 flex-col-reverse items-center justify-center gap-1 text-xs transition-colors ${
              active ? "text-brand-text font-bold" : "text-muted"
            }`}
          >
            {tab.label}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={active ? 2.2 : 1.7}
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
              className="size-5.5"
            >
              <path d={tab.icon} />
            </svg>
          </Link>
        );
      })}
    </nav>
  );
}
