import Link from "next/link";
import { ViewTransition } from "react";

import { RemoteImage } from "@/components/ui/remote-image";
import type { Media, Product } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isModelName } from "@/lib/shop/model-name";

/** The shared-element name a product's image carries on every page. */
export function productImageTransition(productId: string) {
  return `product-${productId}`;
}

/**
 * A product in a grid or a rail: the photograph, then what it is and what it
 * costs. No frame around it — the photograph is the card.
 *
 * Unpriced products show no price line at all: the live catalog prices on
 * request, and "unavailable" on every tile read as a closed shop.
 *
 * On hover or focus, crop marks close in on the photograph, the way a print is
 * marked for trimming. Opening it morphs the photograph into the product
 * page's gallery (a named view transition on both pages).
 */
export function ProductCard({
  product,
  image,
  locale,
  /** A quiet line above the name. Omitted when the name is not to hand. */
  categoryName,
  /** The large tile that opens the home page's grid. */
  lead = false,
}: {
  product: Product;
  image: Media | null;
  locale: Locale;
  categoryName?: string;
  lead?: boolean;
}) {
  const dict = getDictionary(locale);
  const price = product.displayPrice;

  return (
    <Link
      href={`/${locale}/shop/${product.slug}`}
      className="group flex h-full flex-col gap-3 outline-offset-8"
    >
      <div
        className={`crop-marks relative aspect-square ${lead ? "lg:aspect-auto lg:min-h-0 lg:flex-1" : ""}`}
      >
        {/* Decorative: the product name sits right below it, so an alt would
            only repeat what a screen reader already reads out. */}
        <ViewTransition name={productImageTransition(product.id)} share="product-morph">
          <div className="print-reveal bg-surface absolute inset-0 overflow-hidden">
            {image ? (
              <RemoteImage
                src={image.url}
                alt=""
                sizes={
                  lead
                    ? "(min-width: 1024px) 40rem, 100vw"
                    : "(min-width: 1024px) 20rem, (min-width: 640px) 33vw, 50vw"
                }
              />
            ) : (
              <div className="mesh mesh-soft text-accent absolute inset-0" aria-hidden="true" />
            )}
          </div>
        </ViewTransition>
      </div>

      <span className="flex flex-col gap-1">
        {categoryName ? <span className="text-muted text-xs">{categoryName}</span> : null}
        <span
          className={`decoration-brand line-clamp-2 leading-snug decoration-2 underline-offset-4 group-hover:underline ${
            isModelName(product.name) ? "font-bold uppercase" : "font-medium"
          } ${lead ? "text-lg lg:text-2xl" : "text-sm sm:text-base"}`}
        >
          <bdi>{product.name}</bdi>
        </span>
        {/* Price and stock only when the catalog records them. An unpriced
            product is not unavailable — its price is simply asked for — so the
            card says nothing rather than "unavailable" twice on every tile. */}
        {price ? (
          <span className={`text-accent-strong font-bold ${lead ? "text-lg lg:text-xl" : ""}`}>
            {price.min === price.max ? null : (
              <span className="text-muted text-xs font-normal">{dict.shop.from} </span>
            )}
            {formatAmount(price.min, locale)}
          </span>
        ) : null}
        {price && !product.inStock ? (
          <span className="text-danger text-xs font-medium">{dict.shop.outOfStock}</span>
        ) : null}
      </span>
    </Link>
  );
}
