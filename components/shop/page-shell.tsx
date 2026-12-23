import Link from "next/link";

import { ArcField } from "@/components/brand/arc-field";

/**
 * The shared width and rhythm for shop-facing pages.
 *
 * The dashboard has its own shell; this one keeps the storefront pages from
 * each inventing their own max-width and padding, which is what they were
 * doing before.
 */
export function PageShell({
  children,
  width = "wide",
}: {
  children: React.ReactNode;
  /** `wide` for listings, `narrow` for a single column of content. */
  width?: "wide" | "narrow";
}) {
  const max = width === "wide" ? "max-w-6xl" : "max-w-3xl";

  return (
    <div className={`mx-auto flex w-full ${max} flex-1 flex-col gap-8 px-4 py-8`}>
      {children}
    </div>
  );
}

/**
 * The banner a storefront section opens with — the shop, the categories index.
 *
 * Grand's navy with the logo's crescents tone on tone. Short on purpose: these
 * pages open dozens of times a session, and what the visitor came for is
 * underneath.
 *
 * Built from `--footer`, the one token that is dark in *both* themes, so the
 * white copy never depends on which theme is active.
 */
export function PageBanner({
  eyebrow,
  title,
  subtitle,
  back,
  action,
}: {
  /** Usually the store's name: it says which publication this page is from. */
  eyebrow: string;
  title: string;
  subtitle?: string;
  /** A way up one level, shown above the eyebrow — the drill-down pages. */
  back?: { href: string; label: string };
  /** A call to action under the subtitle. */
  action?: React.ReactNode;
}) {
  return (
    <section className="bg-footer relative isolate w-full overflow-hidden text-white">
      <ArcField className="absolute top-1/2 -end-24 -z-10 hidden w-[36rem] -translate-y-1/2 text-white/25 md:block" />

      <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-4 px-5 py-12 text-start sm:px-8 sm:py-16">
        <span className="text-sm text-white/70">
          {back ? (
            <Link
              href={back.href}
              className="-my-3 inline-flex min-h-11 items-center underline-offset-4 hover:text-white hover:underline"
            >
              {/* `‹` mirrors with the writing direction; `←` does not. */}
              <span aria-hidden="true">‹ </span>
              {back.label}
            </Link>
          ) : (
            eyebrow
          )}
        </span>

        {/* Fixed to white: this text is over a dark field in both themes, so it
            cannot follow `--foreground`. */}
        <h1 className="print-in text-display text-balance">{title}</h1>
        {subtitle ? <p className="text-lede max-w-xl text-white/75">{subtitle}</p> : null}
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </section>
  );
}

export function ShopPageHeader({
  title,
  subtitle,
  action,
  back,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        {back ? (
          <Link
            href={back.href}
            className="text-muted hover:text-foreground mb-1 text-sm"
          >
            {/* `‹` mirrors with the writing direction; `←` does not. */}
            <span aria-hidden="true">‹ </span>
            {back.label}
          </Link>
        ) : null}
        <h1 className="animate-fade-in text-title [animation-delay:100ms]">{title}</h1>
        {subtitle ? (
          <p className="animate-fade-in text-muted text-sm [animation-delay:200ms]">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </header>
  );
}

/** A bordered panel — the storefront's one container style. */
export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`border-border bg-card shadow-card rounded-2xl border p-5 ${className}`}
    >
      {children}
    </div>
  );
}
