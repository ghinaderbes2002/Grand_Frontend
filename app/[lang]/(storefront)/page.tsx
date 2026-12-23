import Link from "next/link";
import { notFound } from "next/navigation";

import { CategoryIndex } from "@/components/shop/category-index";
import { branchPhotos } from "@/lib/catalog/branch-photos";
import { ClosingCall } from "@/components/shop/closing-call";
import { ProductCard } from "@/components/shop/product-card";
import { ReachMap } from "@/components/shop/reach-map";
import { StoreHero } from "@/components/shop/store-hero";
import { StoreSearch } from "@/components/shop/store-search";
import { listCategories } from "@/lib/api/catalog";
import { listMedia } from "@/lib/api/media";
import { listProducts } from "@/lib/api/products";
import type { Product } from "@/lib/api/types";
import { formatAmount } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";

/** One large tile, four beside it, and a full row of four below. */
const FEATURED_LIMIT = 9;

/** How many products the hero's press prints in turn. */
const PRESS_LIMIT = 5;

/** How many categories the index lists before the rest wait on their own page. */
const CATEGORY_LIMIT = 8;

/**
 * The three promises in the row under the hero, as `[id, titleKey, bodyKey]`.
 * The copy lives in the dictionary; only the order is decided here.
 */
const HERO_FEATURES = [
  ["catalog", "catalogTitle", "catalogBody"],
  ["pricing", "pricingTitle", "pricingBody"],
  ["tracking", "trackingTitle", "trackingBody"],
] as const;

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);

  // The catalog is decorative on this page: an empty or failing API leaves the
  // hero and the copy standing rather than taking the landing page down.
  const [page, categories] = await Promise.all([
    listProducts({ limit: FEATURED_LIMIT }).catch(() => ({
      items: [],
      nextCursor: null,
    })),
    listCategories().catch(() => []),
  ]);

  // The flat listing, not the tree: only `Category` carries `imageUrl`, and the
  // index below shows one per category.
  const rootCategories = categories.filter(
    (category) => category.parentId === null && category.isActive,
  );

  // One media call per product — the listing carries no images; a thumbnail
  // on the list response would remove this, and it is on the asks for the
  // backend. Categories are shown by the photographs of what they hold.
  const [productImages, categoryPhotos] = await Promise.all([
    Promise.all(
      page.items.map(
        async (product) =>
          [
            product.id,
            (await listMedia("product", product.id).catch(() => []))[0] ?? null,
          ] as const,
      ),
    ).then((entries) => new Map(entries)),
    branchPhotos(
      categories,
      rootCategories.slice(0, CATEGORY_LIMIT).map((category) => category.id),
      1,
    ),
  ]);

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const { stats, reach, cta } = dict.home;

  // The press only takes products that have a photograph.
  const press = page.items
    .filter((product) => productImages.get(product.id))
    .slice(0, PRESS_LIMIT)
    .map((product) => ({
      id: product.id,
      name: product.name,
      href: `/${lang}/shop/${product.slug}`,
      image: productImages.get(product.id)!.url,
      caption: priceLabel(product, lang, dict) ?? categoryNames.get(product.categoryId),
    }));

  const index = rootCategories.slice(0, CATEGORY_LIMIT).map((category) => {
    const children = categories.filter(
      (child) => child.parentId === category.id && child.isActive,
    );
    return {
      id: category.id,
      name: category.name,
      href: `/${lang}/shop?categoryId=${category.id}`,
      imageUrl: categoryPhotos.get(category.id)?.[0] ?? category.imageUrl,
      contents: children.map((child) => child.name),
      meta: children.length > 0 ? `${children.length} ${dict.categoriesPage.productCount}` : undefined,
    };
  });

  // WhatsApp when the store has one configured, the phone line otherwise — the
  // same two channels the footer offers.
  const contactHref =
    process.env.NEXT_PUBLIC_WHATSAPP_URL ?? `tel:${dict.footer.phone.replace(/\s+/g, "")}`;

  // The large tile only makes sense with enough products to sit beside it.
  // Past it, only whole rows of four: one leftover card reads as a mistake.
  const hasLead = page.items.length >= 5;
  const featured = hasLead
    ? page.items.slice(0, page.items.length >= FEATURED_LIMIT ? FEATURED_LIMIT : 5)
    : page.items;

  return (
    <>
      <StoreHero
        title={{
          lead: dict.home.titleLead,
          accent: dict.home.titleAccent,
          tail: dict.home.titleTail,
        }}
        description={dict.home.subtitle}
        primaryCta={{ href: `/${lang}/shop`, label: dict.home.browse }}
        secondaryCta={{ href: `/${lang}/categories`, label: dict.nav.categories }}
        features={HERO_FEATURES.map(([id, title, body]) => ({
          id,
          title: dict.home.features[title],
          body: dict.home.features[body],
        }))}
        stats={[
          { id: "years", value: stats.yearsValue, label: stats.yearsLabel },
          { id: "branches", value: stats.branchesValue, label: stats.branchesLabel },
          { id: "trade", value: stats.tradeValue, label: stats.tradeLabel },
        ]}
        press={press}
        pressLabels={{
          group: dict.home.featuredTitle,
          view: dict.home.viewDetails,
          pause: dict.common.pause,
          play: dict.common.play,
        }}
      />

      {/* --- categories: the catalog's index --- */}
      {index.length > 0 ? (
        <section
          id="categories"
          className="mx-auto flex w-full max-w-7xl scroll-mt-24 flex-col gap-10 px-5 pt-24 sm:px-8 lg:pt-32"
        >
          <SectionHeading
            title={dict.home.categories}
            href={`/${lang}/categories`}
            link={dict.shop.allCategories}
          />
          <CategoryIndex items={index} />
        </section>
      ) : null}

      {/* --- featured products --- */}
      <section
        id="featured"
        className="mx-auto flex w-full max-w-7xl scroll-mt-24 flex-col gap-10 px-5 py-24 sm:px-8 lg:py-32"
      >
        <SectionHeading
          title={dict.home.featuredTitle}
          href={`/${lang}/shop`}
          link={dict.home.allProducts}
        />

        {/* Directly above the products: whoever knows what they want types it
            here, everyone else keeps scrolling. */}
        <StoreSearch
          action={`/${lang}/shop`}
          label={dict.home.searchLabel}
          placeholder={dict.home.searchPlaceholder}
          submit={dict.home.searchSubmit}
        />

        {page.items.length === 0 ? (
          <p className="text-muted text-sm">{dict.home.catalogEmpty}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-12">
            {featured.map((product, position) => {
              const lead = hasLead && position === 0;
              return (
                <li key={product.id} className={lead ? "col-span-2 lg:row-span-2" : undefined}>
                  <ProductCard
                    product={product}
                    image={productImages.get(product.id) ?? null}
                    locale={lang}
                    categoryName={categoryNames.get(product.categoryId)}
                    lead={lead}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* --- reach: the brand book's "where to find Grand" --- */}
      <section className="bg-brand text-brand-foreground">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-28">
          <div className="flex flex-col items-start gap-5">
            <h2 className="text-display">{reach.title}</h2>
            <p className="text-lede max-w-md">{reach.body}</p>
          </div>
          <ReachMap cities={reach.cities} />
        </div>
      </section>

      <ClosingCall
        title={cta.title}
        body={cta.body}
        contact={{ href: contactHref, label: cta.secondary }}
        shop={{ href: `/${lang}/shop`, label: cta.primary }}
      />
    </>
  );
}

/** A product's price as one line of text, for the hero's press. */
function priceLabel(product: Product, locale: Locale, dict: Dictionary) {
  const price = product.displayPrice;
  if (!price) return undefined;
  if (price.min === price.max) return formatAmount(price.min, locale);
  return `${dict.shop.from} ${formatAmount(price.min, locale)}`;
}

/** A section's title, with the way to the full list at the far end. */
function SectionHeading({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
      <h2 className="text-display">{title}</h2>
      <Link
        href={href}
        className="decoration-brand inline-flex min-h-11 items-center font-medium underline decoration-2 underline-offset-8 transition-[text-underline-offset] hover:underline-offset-4"
      >
        {link}
      </Link>
    </div>
  );
}
