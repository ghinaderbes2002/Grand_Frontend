"use client";

import { useState, ViewTransition } from "react";

import { PointerField } from "@/components/motion/pointer-field";
import { RemoteImage } from "@/components/ui/remote-image";

/**
 * The product page's photographs: one large image that zooms toward the
 * pointer, with thumbnails and arrows to step through the rest.
 *
 * The large image carries the same view-transition name as the product's card,
 * so arriving from a grid morphs the card's photograph into this one. All the
 * images are stacked and cross-faded rather than swapped, so switching never
 * waits on a network request after the first load.
 */
export function ProductGallery({
  images,
  name,
  transitionName,
  prevLabel,
  nextLabel,
}: {
  images: { id: string; url: string }[];
  /** The product's name — the large image's alt text. */
  name: string;
  transitionName: string;
  prevLabel: string;
  nextLabel: string;
}) {
  const [active, setActive] = useState(0);
  const count = images.length;
  const go = (index: number) => setActive(((index % count) + count) % count);

  return (
    <div className="flex flex-col gap-4">
      <PointerField className="zoom-host bg-surface group relative aspect-square w-full cursor-zoom-in overflow-hidden">
        <ViewTransition name={transitionName} share="product-morph">
          <div className="absolute inset-0">
            {count === 0 ? (
              <div className="mesh mesh-soft text-accent absolute inset-0" aria-hidden="true" />
            ) : (
              images.map((image, index) => (
                <div
                  key={image.id}
                  aria-hidden={index !== active}
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    index === active ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className="zoom-lens absolute inset-0">
                    <RemoteImage
                      src={image.url}
                      alt={index === active ? name : ""}
                      sizes="(min-width: 768px) 36rem, 90vw"
                      // The largest image above the fold; worth loading eagerly.
                      priority={index === 0}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </ViewTransition>

        {count > 1 ? (
          <>
            <div className="pointer-events-none absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between opacity-0 transition duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
              <GalleryButton label={prevLabel} onClick={() => go(active - 1)}>
                <ChevronIcon className="size-5 rotate-180 rtl:rotate-0" />
              </GalleryButton>
              <GalleryButton label={nextLabel} onClick={() => go(active + 1)}>
                <ChevronIcon className="size-5 rtl:rotate-180" />
              </GalleryButton>
            </div>
            <span className="bg-navy/80 absolute bottom-4 inset-e-4 rounded-full px-3 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-md">
              {active + 1} / {count}
            </span>
          </>
        ) : null}
      </PointerField>

      {count > 1 ? (
        <ul className="grid grid-cols-5 gap-2.5">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => go(index)}
                aria-label={`${name} — ${index + 1}`}
                aria-current={index === active || undefined}
                className={`relative block aspect-square w-full overflow-hidden border-2 transition duration-300 ${
                  index === active
                    ? "border-brand"
                    : "border-transparent opacity-60 hover:opacity-100"
                }`}
              >
                <RemoteImage src={image.url} alt="" sizes="6rem" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function GalleryButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="bg-card/90 text-foreground shadow-raised pointer-events-auto flex size-11 items-center justify-center rounded-full backdrop-blur-md transition hover:scale-110 active:scale-95"
    >
      {children}
    </button>
  );
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
