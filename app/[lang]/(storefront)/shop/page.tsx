import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AttributeFilterFields } from "@/components/shop/attribute-filter-fields";
import { PageBanner } from "@/components/shop/page-shell";
import { ProductCard } from "@/components/shop/product-card";
import { AutoFilterForm } from "@/components/admin/auto-filter-form";
import { buttonClass } from "@/components/ui/button";
import { controlClass } from "@/components/ui/control";
import {
  listAttributes,
  listBrands,
  listCategories,
  listCategoryAttributes,
} from "@/lib/api/catalog";
import { listMedia } from "@/lib/api/media";
import { listProducts } from "@/lib/api/products";
import { descendantIds, pathToRoot } from "@/lib/catalog/category-tree";
import type { Attribute, Category, CategoryAttribute, Product } from "@/lib/api/types";
import {
  ATTR_QUERY_PREFIX,
  filterableAttributes,
  readAttributeParams,
  type FilterableAttribute,
} from "@/lib/shop/attribute-filters";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** Reads one search param as a string, ignoring repeated values. */
function one(value: string | string[] | undefined) {
  return typeof value === "string" && value !== "" ? value : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/shop">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const dict = getDictionary(lang);
  return {
    title: dict.shop.title,
    description: dict.shop.subtitle,
    // Filtered listings are near-duplicates of each other; only the bare shop
    // URL is worth indexing.
    alternates: { canonical: `/${lang}/shop` },
  };
}

export default async function ShopPage({
  params,
  searchParams,
}: PageProps<"/[lang]/shop">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);
  const query = await searchParams;

  const attributes = readAttributeParams(query);
  const filters = {
    q: one(query.q),
    categoryId: one(query.categoryId),
    brandId: one(query.brandId),
    minPrice: one(query.minPrice) ? Number(one(query.minPrice)) : undefined,
    maxPrice: one(query.maxPrice) ? Number(one(query.maxPrice)) : undefined,
    attributes,
    cursor: one(query.cursor),
    limit: 24,
  };

  // With nothing chosen, the listing is the whole catalog, laid out in
  // chapters by category. A chapter cut across pages would be meaningless, so
  // that view reads one page of up to 100.
  const browsing =
    !filters.q &&
    !filters.categoryId &&
    !filters.brandId &&
    !filters.cursor &&
    filters.minPrice === undefined &&
    filters.maxPrice === undefined &&
    Object.keys(attributes).length === 0;
  if (browsing) filters.limit = 100;

  const [categories, brands] = await Promise.all([listCategories(), listBrands()]);

  // A category's products include those of every category below it. The API
  // filters on the exact category only, so a top-level pick like "textile
  // printing" came back empty while its subcategories held the products. When
  // the pick has subcategories, each one is listed and the results merged;
  // cursor paging does not span several listings, so that view shows up to
  // 100 per category in one page. (`includeDescendants` on `GET /products` is
  // on the list of asks for the backend — it would replace this.)
  const scope = filters.categoryId
    ? [filters.categoryId, ...descendantIds(categories, filters.categoryId)]
    : [];
  const page =
    scope.length > 1
      ? await listAcrossCategories(filters, scope)
      : await listProducts(filters);

  // Chapters: products grouped by their own category, in catalog order — the
  // top-level category's place first, then the category's own place.
  const order = new Map(categories.map((category, index) => [category.id, index]));
  const chapters = browsing ? groupByCategory(page.items, categories, order) : [];

  // One media call per product: the listing response carries no images and the
  // media endpoint takes a single entity. They run in parallel and the page
  // caps at 24 products, but embedding a thumbnail in the list response would
  // remove this entirely — it is on the list of asks for the backend.
  const images = new Map(
    await Promise.all(
      page.items.map(
        async (product) =>
          [
            product.id,
            (await listMedia("product", product.id).catch(() => []))[0] ?? null,
          ] as const,
      ),
    ),
  );

  // Attribute filters only exist relative to a category, so they appear once
  // one is chosen. Failing to load them narrows the form rather than breaking
  // the page.
  let attributeFilters: FilterableAttribute[] = [];
  if (filters.categoryId) {
    const [links, definitions] = await Promise.all([
      listCategoryAttributes(filters.categoryId),
      listAttributes(),
    ]).catch((): [CategoryAttribute[], Attribute[]] => [[], []]);

    attributeFilters = filterableAttributes(links, definitions, attributes);
  }

  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));
  const rootCategories = categories.filter((c) => c.parentId === null && c.isActive);

  // The pick seen from the top: the chain from its top-level category down to
  // it. The first row lights the top level; below it, every category on the
  // chain that has children gets a row of its own, lit on the next step down —
  // so a three-level tree reads as three rows, drilled one at a time.
  const chain = filters.categoryId ? pathToRoot(categories, filters.categoryId) : [];
  const activeRoot = chain[0];
  const subRows = chain
    .map((parentId, depth) => ({
      parentId,
      active: chain[depth + 1],
      children: categories.filter((c) => c.parentId === parentId && c.isActive),
    }))
    .filter((row) => row.children.length > 0);
  const activeBrands = brands.filter((brand) => brand.isActive);

  // Carry the active filters into the next-page link alongside the cursor.
  const nextParams = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (key === "cursor" || key === "limit" || key === "attributes") continue;
    if (value === undefined) continue;
    nextParams.set(key, String(value));
  }
  for (const [key, value] of Object.entries(attributes)) {
    nextParams.set(`${ATTR_QUERY_PREFIX}${key}`, value);
  }
  if (page.nextCursor) nextParams.set("cursor", page.nextCursor);

  // The same set minus the cursor: "back to the first page" of this filter.
  const baseParams = new URLSearchParams(nextParams);
  baseParams.delete("cursor");

  const hasAdvanced =
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    Object.keys(attributes).length > 0;

  /** One facet swapped, everything else kept, and the cursor always dropped. */
  const facetHref = (facet: "categoryId" | "brandId", value?: string) => {
    const next = new URLSearchParams();
    if (filters.q) next.set("q", filters.q);
    if (filters.minPrice !== undefined) next.set("minPrice", String(filters.minPrice));
    if (filters.maxPrice !== undefined) next.set("maxPrice", String(filters.maxPrice));

    const other = facet === "categoryId" ? "brandId" : "categoryId";
    const kept = facet === "categoryId" ? filters.brandId : filters.categoryId;
    if (kept) next.set(other, kept);

    // Attribute filters belong to a category, so changing the category drops
    // them; they would filter on keys the new category does not have.
    if (facet !== "categoryId") {
      for (const [key, attrValue] of Object.entries(attributes)) {
        next.set(`${ATTR_QUERY_PREFIX}${key}`, attrValue);
      }
    }

    if (value) next.set(facet, value);
    const search = next.toString();
    return search ? `/${lang}/shop?${search}` : `/${lang}/shop`;
  };

  return (
    <>
      {/* A banner, not a bare heading: this is the page the header points at,
          so it opens the same way the home page does. */}
      <PageBanner
        eyebrow={dict.common.appName}
        title={dict.shop.title}
        subtitle={dict.shop.subtitle}
      />

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8">
        {/*
          A GET form that applies itself as the visitor types or picks: filters
          live in the URL, so results are shareable, and without JavaScript it
          is still a plain form that submits on Enter.

          Search and price stay in the form; category and brand became links
          instead — a pill row reads faster than a select, and every pill is a
          real URL a visitor can bookmark or share.
        */}
        <AutoFilterForm className="flex flex-col gap-4" showSpinner={false}>
          {/* The facets chosen by pill have to ride along, or submitting the
              search would silently clear them. */}
          {filters.categoryId ? (
            <input type="hidden" name="categoryId" value={filters.categoryId} />
          ) : null}
          {filters.brandId ? (
            <input type="hidden" name="brandId" value={filters.brandId} />
          ) : null}

          <div className="border-border bg-card shadow-card focus-within:border-accent focus-within:ring-accent/15 flex flex-wrap items-center gap-2 rounded-full border p-2 transition duration-300 focus-within:ring-4 focus-within:shadow-raised">
            <span className="flex min-w-48 flex-1 items-center gap-2 px-3">
              <SearchIcon className="text-muted size-4 shrink-0" />
              <label htmlFor="shop-q" className="sr-only">
                {dict.shop.search}
              </label>
              <input
                id="shop-q"
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder={dict.shop.searchPlaceholder}
                autoComplete="off"
                // `!`: the global focus outline would otherwise draw a box
                // inside the pill; the pill itself shows the focus.
                className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none!"
              />
            </span>
          </div>

          <details
            className="border-border rounded-2xl border px-4"
            open={hasAdvanced}
          >
            <summary className="text-muted hover:text-foreground cursor-pointer py-3 text-sm transition">
              {dict.shop.filters}
            </summary>

            <div className="grid gap-3 pb-4 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-sm">
                {dict.shop.minPrice}
                <input
                  name="minPrice"
                  type="number"
                  min={0}
                  defaultValue={filters.minPrice}
                  className={controlClass()}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                {dict.shop.maxPrice}
                <input
                  name="maxPrice"
                  type="number"
                  min={0}
                  defaultValue={filters.maxPrice}
                  className={controlClass()}
                />
              </label>

              {/* Attribute filters sit in the same GET form, so they arrive as
                  `attr_<key>` params exactly as the products endpoint expects. */}
              {filters.categoryId ? (
                <AttributeFilterFields filters={attributeFilters} locale={lang} />
              ) : (
                <p className="text-muted self-end pb-2 text-xs">
                  {dict.shop.pickCategoryFirst}
                </p>
              )}
            </div>
          </details>
        </AutoFilterForm>

        <FacetRow
          label={dict.admin.products.category}
          allLabel={dict.shop.allCategories}
          allHref={facetHref("categoryId")}
          active={activeRoot}
          items={rootCategories.map((category) => ({
            id: category.id,
            name: category.name,
            href: facetHref("categoryId", category.id),
          }))}
        />

        {/* Once a top-level category is picked, its subcategories narrow it
            further; "all" goes back to the whole category. */}
        {subRows.map((row) => (
          <FacetRow
            key={row.parentId}
            label={`${dict.shop.subcategories} — ${categoryNames.get(row.parentId) ?? ""}`}
            allLabel={dict.shop.allInCategory}
            allHref={facetHref("categoryId", row.parentId)}
            active={row.active}
            tone="sub"
            items={row.children.map((category) => ({
              id: category.id,
              name: category.name,
              href: facetHref("categoryId", category.id),
            }))}
          />
        ))}

        <FacetRow
          label={dict.admin.products.brand}
          allLabel={dict.shop.allBrands}
          allHref={facetHref("brandId")}
          active={filters.brandId}
          items={activeBrands.map((brand) => ({
            id: brand.id,
            name: brand.name,
            href: facetHref("brandId", brand.id),
          }))}
        />

        {page.items.length === 0 ? (
          <div className="border-border animate-fade-in flex flex-col items-center gap-4 rounded-3xl border border-dashed p-14">
            <span className="bg-surface text-muted flex size-16 items-center justify-center rounded-full">
              <SearchIcon className="size-7" />
            </span>
            <p className="text-muted text-sm">{dict.shop.noResults}</p>
          </div>
        ) : chapters.length > 1 ? (
          <div className="mt-6 flex flex-col gap-16">
            {chapters.map((chapter) => (
              <section key={chapter.id} className="flex flex-col gap-6">
                <div className="border-foreground flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t-2 pt-4">
                  <h2 className="text-2xl font-bold lg:text-3xl">
                    <Link
                      href={facetHref("categoryId", chapter.id)}
                      className="hover:text-brand-text inline-flex min-h-11 items-center transition-colors"
                    >
                      {chapter.name}
                    </Link>
                  </h2>
                  <span className="text-muted text-sm">
                    {chapter.parent ? `${chapter.parent} · ` : ""}
                    {chapter.items.length}
                  </span>
                </div>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-5 lg:gap-x-8">
                  {chapter.items.map((product) => (
                    <li key={product.id}>
                      <ProductCard
                        product={product}
                        image={images.get(product.id) ?? null}
                        locale={lang}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-12">
            {page.items.map((product) => (
              <li key={product.id}>
                <ProductCard
                  product={product}
                  image={images.get(product.id) ?? null}
                  locale={lang}
                  categoryName={categoryNames.get(product.categoryId)}
                />
              </li>
            ))}
          </ul>
        )}

        {/* Cursor paging only moves forward, so this replaces the list rather
            than appending to it — hence "next page", and a way back to the
            start for anyone several pages deep. */}
        {page.nextCursor || filters.cursor ? (
          <div className="flex items-center justify-center gap-2">
            {filters.cursor ? (
              <Link href={`/${lang}/shop?${baseParams.toString()}`} className={buttonClass({ variant: "ghost" })}>
                {dict.shop.firstPage}
              </Link>
            ) : null}
            {page.nextCursor ? (
              <Link href={`/${lang}/shop?${nextParams.toString()}`} className={buttonClass({ variant: "ghost" })}>
                {dict.shop.loadMore}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}

/**
 * Lists several categories and merges them into one page, with no product
 * twice. A listing that fails is left out rather than failing the
 * page.
 */
async function listAcrossCategories(
  filters: Parameters<typeof listProducts>[0] & object,
  categoryIds: string[],
) {
  const pages = await Promise.all(
    categoryIds.map((categoryId) =>
      listProducts({ ...filters, categoryId, cursor: undefined, limit: 100 }).catch(() => ({
        items: [],
        nextCursor: null,
      })),
    ),
  );

  // The category's own products first, then each subcategory's in tree order.
  const byId = new Map(pages.flatMap((page) => page.items).map((product) => [product.id, product]));
  return { items: [...byId.values()], nextCursor: null };
}

/** Products grouped by category, chapters in catalog order. */
function groupByCategory(
  items: Product[],
  categories: Category[],
  order: Map<string, number>,
) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const groups = new Map<string, Product[]>();
  for (const product of items) {
    groups.set(product.categoryId, [...(groups.get(product.categoryId) ?? []), product]);
  }
  const rank = (id: string) => {
    const root = pathToRoot(categories, id)[0] ?? id;
    return (order.get(root) ?? 0) * 10_000 + (order.get(id) ?? 0);
  };
  return [...groups]
    .sort(([a], [b]) => rank(a) - rank(b))
    .map(([id, products]) => {
      const category = byId.get(id);
      return {
        id,
        name: category?.name ?? "",
        parent: category?.parentId ? byId.get(category.parentId)?.name : undefined,
        items: products,
      };
    });
}

/** A scrollable row of facet pills, with "all" as the resting state. */
function FacetRow({
  label,
  allLabel,
  allHref,
  active,
  items,
  tone = "main",
}: {
  label: string;
  allLabel: string;
  allHref: string;
  active?: string;
  items: Array<{ id: string; name: string; href: string }>;
  /** `sub` is the subcategory row: smaller, and lit in red so the two levels read apart. */
  tone?: "main" | "sub";
}) {
  if (items.length === 0) return null;

  const activeClass =
    tone === "sub"
      ? "border-brand bg-brand text-brand-foreground"
      : "border-accent bg-accent text-accent-foreground";
  const pill = (isActive: boolean) =>
    `inline-flex shrink-0 rounded-full border transition duration-300 active:scale-95 ${
      tone === "sub" ? "min-h-11 items-center px-4 text-xs font-medium" : "min-h-11 items-center px-4 text-sm"
    } ${
      isActive
        ? activeClass
        : "border-border bg-card hover:border-accent hover:text-accent-strong"
    }`;

  return (
    <nav aria-label={label} className="-mx-1 flex gap-2 overflow-x-auto px-1 pt-1 pb-2">
      <Link href={allHref} className={pill(!active)} aria-current={!active || undefined}>
        {allLabel}
      </Link>
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={pill(active === item.id)}
          aria-current={active === item.id || undefined}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
