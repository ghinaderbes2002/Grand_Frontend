import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryChapter } from "@/components/shop/category-chapter";
import { PageBanner } from "@/components/shop/page-shell";
import { getCategoryTree, listCategories } from "@/lib/api/catalog";
import { branchPhotos } from "@/lib/catalog/branch-photos";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/categories">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};

  const dict = getDictionary(lang);
  return {
    title: dict.categoriesPage.title,
    description: dict.categoriesPage.subtitle,
    alternates: { canonical: `/${lang}/categories` },
  };
}

export default async function CategoriesPage({ params }: PageProps<"/[lang]/categories">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);

  // The tree carries the parent/child shape; the flat listing carries
  // `imageUrl`. The rows need both.
  const [tree, flat] = await Promise.all([
    getCategoryTree().catch(() => []),
    listCategories().catch(() => []),
  ]);

  const byId = new Map(flat.map((category) => [category.id, category]));
  const roots = tree.filter((node) => node.isActive);

  const photos = await branchPhotos(
    flat,
    roots.map((item) => item.id),
  );

  /** A category's link: deeper into the tree when it has children, else its products. */
  const hrefFor = (item: { id: string; children: Array<{ isActive: boolean }> }) =>
    item.children.some((child) => child.isActive)
      ? `/${lang}/categories/${item.id}`
      : `/${lang}/shop?categoryId=${item.id}`;

  return (
    <>
      {/* The same banner the products page opens with, so the two sections the
          header points at feel like one site. */}
      <PageBanner
        eyebrow={dict.common.appName}
        title={dict.categoriesPage.title}
        subtitle={dict.categoriesPage.subtitle}
      />

      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
        {roots.length === 0 ? (
          <p className="text-muted text-center text-sm">{dict.categoriesPage.empty}</p>
        ) : (
          <div className="flex flex-col gap-16 lg:gap-20">
            {roots.map((node) =>
              byId.has(node.id) ? (
                <CategoryChapter
                  key={node.id}
                  name={node.name}
                  href={hrefFor(node)}
                  linkLabel={dict.categoriesPage.viewProducts}
                  photos={photos.get(node.id) ?? []}
                  contents={node.children
                    .filter((item) => item.isActive)
                    .map((item) => ({ id: item.id, name: item.name, href: hrefFor(item) }))}
                />
              ) : null,
            )}
          </div>
        )}
      </div>
    </>
  );
}
