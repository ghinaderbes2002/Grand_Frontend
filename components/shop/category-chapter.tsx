import Link from "next/link";

import { RemoteImage } from "@/components/ui/remote-image";

/**
 * A category as a chapter of the printed catalog: its name, what it contains,
 * and — only when it holds photographed products — a strip of them.
 *
 * It replaced a large picture per category. The live catalog has no category
 * images, so that picture was the same navy placeholder five times over; the
 * contents are what a visitor actually came to scan.
 */
export function CategoryChapter({
  name,
  href,
  linkLabel,
  contents,
  photos,
}: {
  name: string;
  href: string;
  linkLabel: string;
  /** The categories one level down, each a link of its own. */
  contents: Array<{ id: string; name: string; href: string }>;
  photos: string[];
}) {
  return (
    <section className="border-foreground grid gap-x-16 gap-y-6 border-t-2 pt-6 lg:grid-cols-[1fr_1.7fr]">
      <div className="flex flex-col items-start gap-4">
        <h2 className="text-display text-balance">
          <Link href={href} className="hover:text-brand-text transition-colors">
            {name}
          </Link>
        </h2>
        <Link
          href={href}
          className="decoration-brand inline-flex min-h-11 items-center font-medium underline decoration-2 underline-offset-8 transition-[text-underline-offset] hover:underline-offset-4"
        >
          {linkLabel}
        </Link>
      </div>

      <div className="flex flex-col gap-8">
        {photos.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((url) => (
              <li key={url} className="relative aspect-square overflow-hidden bg-white">
                {/* Decorative: the products are named on their own pages. */}
                <RemoteImage src={url} alt="" sizes="(min-width: 640px) 12rem, 45vw" />
              </li>
            ))}
          </ul>
        ) : null}

        {contents.length > 0 ? (
          <ul className="flex flex-wrap gap-x-2 gap-y-1 text-lg leading-loose lg:text-xl">
            {contents.map((item, index) => (
              <li key={item.id} className="flex items-center gap-2">
                <Link
                  href={item.href}
                  className="decoration-brand inline-block min-w-11 py-1 text-center underline-offset-4 hover:underline"
                >
                  {item.name}
                </Link>
                {index < contents.length - 1 ? (
                  <span aria-hidden="true" className="text-muted">
                    ·
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
