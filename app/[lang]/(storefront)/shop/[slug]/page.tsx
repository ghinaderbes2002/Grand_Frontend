import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductRail } from "@/components/motion/product-rail";
import { AddToCartForm } from "@/components/shop/add-to-cart-form";
import { ProductCard, productImageTransition } from "@/components/shop/product-card";
import { ProductGallery } from "@/components/shop/product-gallery";
import { Button, buttonClass } from "@/components/ui/button";
import { listBrands, listCategories } from "@/lib/api/catalog";
import { ApiError } from "@/lib/api/errors";
import { listMedia } from "@/lib/api/media";
import { getProductBySlug, listProducts } from "@/lib/api/products";
import { getSessionOrNull } from "@/lib/auth/session";
import { isModelName } from "@/lib/shop/model-name";
import { formatAmount } from "@/lib/format";
import { ORDERING_ENABLED } from "@/lib/shop/ordering";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/**
 * Product pages are the storefront's search-engine surface, so they carry their
 * own title, description and share image. The reads here are `cache`d, so this
 * shares its fetches with the page body rather than doubling them.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[lang]/shop/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};

  const product = await getProductBySlug(slug).catch(() => null);
  if (!product) return {};

  const media = await listMedia("product", product.id).catch(() => []);
  const description = product.description?.slice(0, 160);

  return {
    title: product.name,
    description,
    alternates: { canonical: `/${lang}/shop/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      locale: lang,
      images: media[0] ? [{ url: media[0].url, alt: product.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/[lang]/shop/[slug]">) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);

  // Public endpoint: 404s for anything not PUBLISHED.
  const product = await getProductBySlug(slug).catch((error: unknown) => {
    if (error instanceof ApiError && error.isNotFound) notFound();
    throw error;
  });

  const [media, session, categories, brands, siblings] = await Promise.all([
    listMedia("product", product.id).catch(() => []),
    getSessionOrNull(),
    listCategories().catch(() => []),
    listBrands().catch(() => []),
    // More from the same category, for the rail under the details. Purely a
    // suggestion: a failing read leaves the rail out, not the page.
    listProducts({ categoryId: product.categoryId, limit: RELATED_LIMIT + 1 }).catch(() => ({
      items: [],
      nextCursor: null,
    })),
  ]);

  const related = siblings.items.filter((item) => item.id !== product.id).slice(0, RELATED_LIMIT);
  const relatedImages = new Map(
    await Promise.all(
      related.map(
        async (item) =>
          [item.id, (await listMedia("product", item.id).catch(() => []))[0] ?? null] as const,
      ),
    ),
  );
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const categoryName = categoryNames.get(product.categoryId);
  const brandName =
    product.brand?.name ?? brands.find((brand) => brand.id === product.brandId)?.name;
  const specs = product.attributeValues.filter((value) => value.attribute?.name && value.value);

  const variants = product.variants ?? [];
  const sellable = variants.filter((variant) => variant.status === "ACTIVE");

  return (
    <div className="relative isolate">
      {/* A navy band across the top of the page, so the product opens on the
          brand's field like every other storefront page. The gallery rises out
          of it; the details start below it, so their text never sits on navy. */}
      <div aria-hidden="true" className="bg-footer pointer-events-none absolute inset-x-0 top-0 -z-10 h-48 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center rtl:-scale-x-100"
          style={{ backgroundImage: "url(/hero-backdrop.svg)" }}
        />
      </div>

      <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-8 px-5 pt-8 pb-8 sm:px-8">
        {/* Breadcrumbs: where this product sits in the catalog. */}
        <nav aria-label={dict.shop.productDetails} className="-my-3 flex flex-wrap items-center gap-x-2 text-sm text-white/70">
          <Link href={`/${lang}`} className="inline-flex min-h-11 items-center transition hover:text-white">
            {dict.nav.home}
          </Link>
          <span aria-hidden="true" className="opacity-50">‹</span>
          <Link href={`/${lang}/shop`} className="inline-flex min-h-11 items-center transition hover:text-white">
            {dict.shop.title}
          </Link>
          {categoryName ? (
            <>
              <span aria-hidden="true" className="opacity-50">‹</span>
              <Link
                href={`/${lang}/shop?categoryId=${product.categoryId}`}
                className="inline-flex min-h-11 items-center transition hover:text-white"
              >
                {categoryName}
              </Link>
            </>
          ) : null}
        </nav>

        <div className="grid gap-10 md:grid-cols-[1.35fr_1fr] lg:gap-16">
          <div className="md:sticky md:top-24 md:self-start">
            <div className="shadow-raised bg-white p-3">
              <ProductGallery
                images={media.map((item) => ({ id: item.id, url: item.url }))}
                name={product.name}
                transitionName={productImageTransition(product.id)}
                prevLabel={dict.common.previous}
                nextLabel={dict.common.next}
                zoomLabel={dict.common.zoomImage}
                closeLabel={dict.common.close}
              />
            </div>
          </div>

          <div className="flex flex-col gap-6 md:pt-32">
            <div className="flex flex-col gap-4">
              <h1 className={`text-display text-balance ${isModelName(product.name) ? "uppercase" : ""}`}>
                <bdi>
                  {/* A model code breaks between its words only: "FY-5300AT-Plus"
                      split at a hyphen reads as two products. Ping has no
                      non-breaking hyphen glyph, so each word is held instead. */}
                  {product.name.split(" ").map((word, index) => (
                    <span key={index} className="whitespace-nowrap">
                      {index > 0 ? " " : ""}
                      {word}
                    </span>
                  ))}
                </bdi>
              </h1>

              {/* Price and stock when the catalog records them; otherwise one
                  plain line saying how the price is had, not "unavailable". */}
              {product.displayPrice ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-accent-strong text-3xl font-bold">
                    {product.displayPrice.min === product.displayPrice.max
                      ? formatAmount(product.displayPrice.min, lang)
                      : `${formatAmount(product.displayPrice.min, lang)} – ${formatAmount(product.displayPrice.max, lang)}`}
                  </p>
                  <span
                    className={`text-sm font-medium ${product.inStock ? "text-success" : "text-danger"}`}
                  >
                    {product.inStock ? dict.shop.inStock : dict.shop.outOfStock}
                  </span>
                </div>
              ) : (
                <p className="text-muted text-lg">{dict.shop.priceOnRequest}</p>
              )}

              {/* What the visitor would check first on a machine's plate. */}
              {categoryName || brandName ? (
                <dl className="border-border grid grid-cols-2 border-y py-4 text-sm">
                  {categoryName ? (
                    <div className="flex flex-col gap-1">
                      <dt className="text-muted">{dict.admin.products.category}</dt>
                      <dd className="font-bold">{categoryName}</dd>
                    </div>
                  ) : null}
                  {brandName ? (
                    <div className="flex flex-col gap-1">
                      <dt className="text-muted">{dict.shop.brand}</dt>
                      <dd className="font-bold">
                        <bdi>{brandName}</bdi>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}

              {product.description ? (
                <p className="text-muted text-lede whitespace-pre-line">
                  {product.description}
                </p>
              ) : null}
            </div>

            {/* The specification, when the API embeds the attribute names. */}
            {specs.length > 0 ? (
              <dl className="border-border bg-card divide-border grid divide-y overflow-hidden rounded-2xl border">
                {specs.map((spec) => (
                  <div
                    key={spec.attributeId}
                    className="hover:bg-surface flex items-center justify-between gap-4 px-5 py-3 text-sm transition"
                  >
                    <dt className="text-muted">{spec.attribute?.name}</dt>
                    <dd className="font-medium">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {/* With ordering suspended this is the page's one way forward, so it
                is the primary action: the message opens with the product named. */}
            <a
              href={askHref(`${dict.shop.askAbout}: ${product.name}`, dict.footer.phone)}
              className={buttonClass({
                variant: ORDERING_ENABLED ? "ghost" : "brand",
                size: "lg",
                className: "sm:self-start",
              })}
            >
              {product.displayPrice ? dict.shop.askAbout : dict.shop.requestQuote}
            </a>

          {/* Ordering is suspended, so the page stops at the specification —
              no buy controls, and no notice about an account either, since
              having one would not help. */}
          {!ORDERING_ENABLED ? null : !session ? (
            /* The cart lives on the server keyed to an account, so there is no
               guest cart to fall back on — say so instead of showing a form
               that would only bounce them to the login. */
            <div className="border-border bg-card flex flex-col items-start gap-3 rounded-2xl border p-5">
              <p className="font-medium">{dict.shop.loginToBuy}</p>
              <p className="text-muted text-sm">{dict.shop.loginToBuyHint}</p>
              <Link
                href={`/${lang}/login?next=${encodeURIComponent(`/${lang}/shop/${slug}`)}`}
              >
                <Button>{dict.nav.login}</Button>
              </Link>
            </div>
          ) : sellable.length === 0 ? (
            <p className="text-muted text-sm">{dict.shop.unavailable}</p>
          ) : (
            <div className="flex flex-col gap-4">
              {sellable.length > 1 ? (
                <p className="text-muted text-sm">{dict.shop.chooseVariant}</p>
              ) : null}

              {sellable.map((variant) => (
                <div
                  key={variant.id}
                  className="border-border bg-card flex flex-col gap-3 rounded-2xl border p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    {variant.attributeValues.length > 0 ? (
                      <span className="text-sm font-medium">
                        {variant.attributeValues.map((value) => value.value).join(" · ")}
                      </span>
                    ) : null}
                    <span className="text-muted font-mono text-xs">{variant.sku}</span>
                  </div>

                  <AddToCartForm
                    variantId={variant.id}
                    sellingUnit={product.sellingUnit}
                    minOrderQuantity={product.minOrderQuantity}
                    // Per-variant availability, so a shopper is told before
                    // checkout instead of hitting a 409 at the end.
                    disabled={variant.inStock === false}
                  />
                </div>
              ))}
            </div>
          )}
          </div>
        </div>

        {/* --- more from this category --- */}
        {related.length > 0 ? (
          <section className="mt-16 flex flex-col gap-8">
            <h2 className="text-display">{dict.shop.related}</h2>

            <div>
              <ProductRail
                label={dict.shop.related}
                prevLabel={dict.common.previous}
                nextLabel={dict.common.next}
              >
                {related.map((item) => (
                  <li key={item.id}>
                    <ProductCard
                      product={item}
                      image={relatedImages.get(item.id) ?? null}
                      locale={lang}
                      categoryName={categoryNames.get(item.categoryId)}
                    />
                  </li>
                ))}
              </ProductRail>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

/** How many products the "more from this category" rail shows. */
const RELATED_LIMIT = 8;

/**
 * WhatsApp with the message already written when the store has a number there,
 * the phone line otherwise.
 */
function askHref(message: string, phone: string) {
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_URL;
  if (!whatsapp) return `tel:${phone.replace(/\s+/g, "")}`;
  return `${whatsapp}${whatsapp.includes("?") ? "&" : "?"}text=${encodeURIComponent(message)}`;
}
