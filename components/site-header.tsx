import Link from "next/link";

import { LogoutButton } from "@/components/auth/logout-button";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { SiteMenu } from "@/components/site-menu";
import { SiteNav } from "@/components/site-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { listCategories } from "@/lib/api/catalog";
import { PERMISSIONS, canAny } from "@/lib/auth/permissions";
import { getSessionOrNull } from "@/lib/auth/session";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/** How many categories the nav panel shows before it stops being a shortcut. */
const NAV_CATEGORIES = 6;

/** Any one of these means the account has something to do in the admin area. */
const ADMIN_PERMISSIONS = [
  PERMISSIONS.categoriesCreate,
  PERMISSIONS.categoriesUpdate,
  PERMISSIONS.categoriesDelete,
  PERMISSIONS.attributesCreate,
  PERMISSIONS.attributesUpdate,
  PERMISSIONS.attributesDelete,
  PERMISSIONS.productsCreate,
  PERMISSIONS.productsUpdate,
  PERMISSIONS.productsDelete,
];

export async function SiteHeader({
  locale,
  dict,
}: {
  locale: Locale;
  dict: Dictionary;
}) {
  // Chrome degrades to the logged-out state if the API is down, rather than
  // taking every page with it. The categories feed the nav panel and are
  // cached by tag, so this is one shared request, not one per page view.
  const [session, categories] = await Promise.all([
    getSessionOrNull(),
    listCategories().catch(() => []),
  ]);
  const isAdmin = session !== null && canAny(session, ADMIN_PERMISSIONS);

  // Top level only, and capped: the panel is a shortcut into the catalog, not
  // a second copy of the categories page.
  const categoryChildren = categories
    .filter((category) => category.parentId === null && category.isActive)
    .slice(0, NAV_CATEGORIES)
    .map((category) => ({
      id: category.id,
      href: `/${locale}/shop?categoryId=${category.id}`,
      label: category.name,
      imageUrl: category.imageUrl,
    }));

  const navItems = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/about`, label: dict.nav.about },
    { href: `/${locale}/shop`, label: dict.shop.title },
    {
      href: `/${locale}/categories`,
      label: dict.nav.categories,
      children: categoryChildren,
      allLabel: dict.shop.allCategories,
    },
    { href: `/${locale}/faq`, label: dict.nav.faq },
  ];

  return (
    <>
    {/* The brand strip: navy, one line, gone on a phone. It scrolls away with
        the page; only the bar below it is sticky. */}
    <div className="bg-navy hidden text-white sm:block">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-2 text-xs sm:px-8">
        <span className="flex items-center gap-2 text-white/90">
          <span aria-hidden="true" className="bg-brand size-1.5 rounded-full" />
          {dict.home.badge}
        </span>
        <a
          href={`tel:${dict.footer.phone.replace(/\s+/g, "")}`}
          className="text-white/90 transition hover:text-white"
        >
          <span dir="ltr">{dict.footer.phone}</span>
        </a>
      </div>
    </div>

    {/* Near-opaque: at /80 the red band showed through as a muddy maroon
        whenever it scrolled under the bar. */}
    <header className="header-elevate vt-header border-border bg-background/90 sticky top-0 z-30 border-b backdrop-blur-xl backdrop-saturate-150">
      {/* How far down the page the visitor is — a red hairline along the
          header's foot, driven by the scroll itself (no script). */}
      <span aria-hidden="true" className="scroll-progress bg-brand absolute inset-x-0 -bottom-px h-0.5" />
      <div className="mx-auto flex w-full max-w-7xl items-center gap-3 px-5 py-2.5 max-[359px]:gap-2 sm:px-8">
        <Link href={`/${locale}`} className="flex min-h-11 shrink-0 items-center transition duration-500 hover:scale-[1.03] hover:opacity-90">
          <Logo title={dict.common.appName} className="h-11 w-auto max-[359px]:h-10 sm:h-12" />
        </Link>

        {/* The main nav, centred. Every entry is a route that exists — no
            "About"/"Contact" placeholders pointing nowhere. */}
        <SiteNav
          label={dict.nav.home}
          className="hidden flex-1 items-center justify-center gap-1 lg:flex"
          items={navItems}
        />

        <div className="flex-1 lg:hidden" />

        <ThemeToggle />
        <LocaleSwitcher />

        {session ? (
          <>
            {isAdmin ? (
              <NavLink href={`/${locale}/admin`} hideOnMobile>
                {dict.nav.admin}
              </NavLink>
            ) : null}

            {/* "My orders" and the cart are parked for now — reachable from
                the account page, off the header. Restore them by putting the
                links back here; nothing else depends on their absence. */}
            <Link
              href={`/${locale}/account`}
              aria-label={dict.nav.account}
              title={dict.nav.account}
              className="border-border hover:bg-surface flex size-11 items-center justify-center rounded-full border transition"
            >
              <AccountIcon className="size-4.5" />
            </Link>

            {/* Last in the DOM, so it lands at the far end of the bar — the
                left in Arabic, the right in English. An icon, matching the
                account button beside it. */}
            <LogoutButton
              label={dict.nav.logout}
              className="border-border text-muted hover:border-danger/50 hover:text-danger flex size-11 items-center justify-center rounded-full border transition"
            >
              <LogoutIcon className="size-4.5" />
            </LogoutButton>
          </>
        ) : (
          <>
            {/* Both fold away on a phone: a link plus a filled button beside
                the language switch overflowed the bar. They reappear at the
                foot of the menu. */}
            <NavLink href={`/${locale}/login`} hideOnMobile>
              {dict.nav.login}
            </NavLink>
            <Link
              href={`/${locale}/register`}
              className={buttonClass({ variant: "brand", size: "sm", className: "max-lg:hidden" })}
            >
              {dict.nav.register}
            </Link>
          </>
        )}

        {/* Last, so it sits at the thumb end of the bar. Carries the admin link
            too, which is the other thing that folds away below `md`. */}
        <SiteMenu
          items={
            isAdmin
              ? [...navItems, { href: `/${locale}/admin`, label: dict.nav.admin }]
              : navItems
          }
        >
          {session ? null : (
            <div className="border-border flex flex-col gap-2 border-t pt-4">
              <Link
                href={`/${locale}/login`}
                className={buttonClass({ variant: "ghost", className: "w-full" })}
              >
                {dict.nav.login}
              </Link>
              <Link
                href={`/${locale}/register`}
                className={buttonClass({ variant: "brand", className: "w-full" })}
              >
                {dict.nav.register}
              </Link>
            </div>
          )}
        </SiteMenu>
      </div>
    </header>
    </>
  );
}

function NavLink({
  href,
  children,
  /** Secondary links fold away on narrow screens rather than wrapping. */
  hideOnMobile = false,
}: {
  href: string;
  children: React.ReactNode;
  hideOnMobile?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`text-muted hover:text-foreground text-sm whitespace-nowrap transition ${
        hideOnMobile ? "hidden lg:inline" : ""
      }`}
    >
      {children}
    </Link>
  );
}

/** A person outline, matching the stroked house style of the other icons. */
function AccountIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </svg>
  );
}

/** An arrow leaving a doorway. Mirrored in RTL so it still points "out". */
function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`${className} rtl:-scale-x-100`}
    >
      <path d="M15 17l5-5-5-5M20 12H9" />
      <path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6" />
    </svg>
  );
}
