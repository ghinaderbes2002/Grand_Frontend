"use client";

import { useRef, useState, ViewTransition } from "react";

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
 *
 * Clicking the photograph opens it whole, over the full screen.
 */
export function ProductGallery({
  images,
  name,
  transitionName,
  prevLabel,
  nextLabel,
  zoomLabel,
  closeLabel,
}: {
  images: { id: string; url: string }[];
  /** The product's name — the large image's alt text. */
  name: string;
  transitionName: string;
  prevLabel: string;
  nextLabel: string;
  zoomLabel: string;
  closeLabel: string;
}) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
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

        {/* Covers the photograph; the arrows below come later, so sit above. */}
        {count > 0 ? (
          <button
            type="button"
            aria-label={zoomLabel}
            onClick={() => {
              setOpen(true);
              dialog.current?.showModal();
            }}
            className="absolute inset-0 cursor-zoom-in focus-visible:-outline-offset-4"
          />
        ) : null}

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

      {/* A native modal: focus trap, Escape and the top layer come with it. */}
      <dialog
        ref={dialog}
        aria-label={name}
        onClose={() => setOpen(false)}
        // Anywhere but a control closes it, the photograph included.
        onClick={(event) => {
          if (!(event.target as Element).closest("button")) dialog.current?.close();
        }}
        onKeyDown={(event) => {
          if (count < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
          const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
          go(active + ((event.key === "ArrowRight") !== rtl ? 1 : -1));
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none cursor-zoom-out bg-white p-0 backdrop:bg-black/80"
      >
        {/* Mounted only while open, so the large file is fetched on demand. */}
        {open && images[active] ? (
          <div className="absolute inset-4 sm:inset-12">
            <RemoteImage
              src={images[active].url}
              alt={name}
              sizes="100vw"
              className="object-contain!"
            />
          </div>
        ) : null}

        <div className="absolute inset-e-4 top-4">
          <GalleryButton label={closeLabel} onClick={() => dialog.current?.close()}>
            <span aria-hidden="true">✕</span>
          </GalleryButton>
        </div>

        {count > 1 ? (
          <div className="absolute inset-x-4 bottom-4 flex justify-center gap-4">
            <GalleryButton label={prevLabel} onClick={() => go(active - 1)}>
              <ChevronIcon className="size-5 rotate-180 rtl:rotate-0" />
            </GalleryButton>
            <GalleryButton label={nextLabel} onClick={() => go(active + 1)}>
              <ChevronIcon className="size-5 rtl:rotate-180" />
            </GalleryButton>
          </div>
        ) : null}
      </dialog>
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
