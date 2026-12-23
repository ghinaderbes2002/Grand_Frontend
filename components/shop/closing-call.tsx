import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

/** The last word on a page: one large line, and the two ways to act on it. */
export function ClosingCall({
  title,
  body,
  contact,
  shop,
}: {
  title: string;
  body: string;
  contact: { href: string; label: string };
  shop: { href: string; label: string };
}) {
  return (
    <section className="mx-auto grid w-full max-w-7xl items-end gap-8 px-5 pt-24 pb-8 sm:px-8 lg:grid-cols-2 lg:gap-16 lg:pt-32">
      <h2 className="text-display text-balance">{title}</h2>
      <div className="flex flex-col items-start gap-6">
        <p className="text-lede text-muted max-w-lg">{body}</p>
        <div className="flex flex-wrap gap-3">
          <a href={contact.href} className={buttonClass({ variant: "brand", size: "lg" })}>
            {contact.label}
          </a>
          <Link href={shop.href} className={buttonClass({ variant: "ghost", size: "lg" })}>
            {shop.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
