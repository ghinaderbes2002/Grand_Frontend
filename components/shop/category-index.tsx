"use client";

import Link from "next/link";
import { useState } from "react";

import { ArcField } from "@/components/brand/arc-field";
import { RemoteImage } from "@/components/ui/remote-image";

export type CategoryEntry = {
  id: string;
  name: string;
  href: string;
  imageUrl?: string | null;
  /** e.g. how many subcategories it holds. */
  meta?: string;
  /** The names one level down: the plate when there is no photograph. */
  contents?: string[];
};

/**
 * The categories as the index page of a catalog: names set large, and one
 * plate beside them that reprints as the pointer or focus moves down the list.
 *
 * On a phone there is no hover and no room for the plate, so each row carries
 * its own thumbnail instead.
 */
export function CategoryIndex({ items }: { items: CategoryEntry[] }) {
  // Open on a category that has a photograph, when any does: a machine is a
  // stronger first look than a list of names.
  const first = Math.max(0, items.findIndex((item) => item.imageUrl));
  const [plate, setPlate] = useState({ active: first, previous: first });
  const show = (index: number) =>
    setPlate((now) =>
      index === now.active ? now : { active: index, previous: now.active },
    );

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div className="hidden lg:block">
        <div className="bg-navy sticky top-28 aspect-5/4 overflow-hidden">
          {/* Every plate is mounted, so its photograph has loaded before it is
              asked for; the last one stays under the new one while it prints. */}
          {items.map((item, index) => (
            <div
              key={item.id}
              className={`bg-navy absolute inset-0 ${
                index === plate.active
                  ? "plate-in z-2"
                  : index === plate.previous
                    ? "z-1"
                    : "z-0"
              }`}
            >
              <Plate item={item} sizes="38rem" />
            </div>
          ))}
        </div>
      </div>

      <ul className="category-index border-border border-t">
        {items.map((item, index) => (
          <li key={item.id} className="border-border border-b">
            <Link
              href={item.href}
              onPointerEnter={() => show(index)}
              onFocus={() => show(index)}
              className="group flex items-center gap-4 py-3 lg:py-5"
            >
              <span className="bg-navy relative size-16 shrink-0 overflow-hidden lg:hidden">
                <Plate item={item} sizes="4rem" small />
              </span>
              <span className="category-name min-w-0 flex-1 text-2xl leading-snug font-bold lg:text-4xl lg:leading-snug">
                {item.name}
              </span>
              {item.meta ? (
                <span className="text-muted hidden text-sm sm:block">{item.meta}</span>
              ) : null}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="text-muted group-hover:text-brand-text size-5 shrink-0 rtl:-scale-x-100"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The plate: a product photograph from the category when there is one; else
 * the category's own contents set as type, so no two plates are alike. Only
 * the phone's small thumbnail falls back to the brand's arcs.
 */
function Plate({ item, sizes, small = false }: { item: CategoryEntry; sizes: string; small?: boolean }) {
  if (item.imageUrl) {
    return (
      <span className="absolute inset-0 bg-white">
        <RemoteImage src={item.imageUrl} alt="" sizes={sizes} />
      </span>
    );
  }
  if (small || !item.contents?.length) {
    return <ArcField split className="absolute inset-[12%] size-[76%] text-white/50" />;
  }
  return (
    <span className="absolute inset-0 flex flex-col justify-end gap-1 p-8 text-white">
      {item.contents.slice(0, 7).map((name) => (
        <span key={name} className="text-2xl leading-snug font-bold xl:text-3xl xl:leading-snug">
          {name}
        </span>
      ))}
    </span>
  );
}
