import Link from "next/link";
import { notFound } from "next/navigation";

import { CategoryChapter } from "@/components/shop/category-chapter";
import { PageBanner } from "@/components/shop/page-shell";
import { buttonClass } from "@/components/ui/button";
import { getCategoryTree, listCategories } from "@/lib/api/catalog";
import { branchPhotos } from "@/lib/catalog/branch-photos";
import type { CategoryTreeNode } from "@/lib/api/types";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** Depth-first search for a node, so any level can be linked to directly. */
function findNode(nodes: CategoryTreeNode[], id: string): CategoryTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const hit = findNode(node.children, id);
    if (hit) return hit;
  }
  return null;
}

export default async function CategoryPage({
  params,
}: PageProps<"/[lang]/categories/[id]">) {
  const { lang, id } = await params;
  if (!isLocale(lang)) notFound();

  const dict = getDictionary(lang);

  const [tree, flat] = await Promise.all([
    getCategoryTree().catch(() => []),
    listCategories().catch(() => []),
  ]);

  // The tree is the only endpoint that exposes the hierarchy, so the lookup
  // happens here rather than through `GET /categories/:id`.
  const node = findNode(tree, id);
  if (!node || !node.isActive) notFound();

  const byId = new Map(flat.map((category) => [category.id, category]));
  const children = node.children.filter((child) => child.isActive);

  const photos = await branchPhotos(
    flat,
    children.map((item) => item.id),
  );

  /** A category's link: deeper into the tree when it has children, else its products. */
  const hrefFor = (item: { id: string; children: Array<{ isActive: boolean }> }) =>
    item.children.some((child) => child.isActive)
      ? `/${lang}/categories/${item.id}`
      : `/${lang}/shop?categoryId=${item.id}`;

  return (
    <>
      {/* The same banner as the index it drills down from, with the way back
          up and the products of this whole branch one click away. */}
      <PageBanner
        eyebrow={dict.common.appName}
        title={node.name}
        subtitle={children.length > 0 ? dict.categoriesPage.subcategories : undefined}
        back={{
          href: `/${lang}/categories`,
          label: dict.categoriesPage.backToCategories,
        }}
        action={
          <Link
            href={`/${lang}/shop?categoryId=${node.id}`}
            className={buttonClass({ variant: "brand", size: "lg" })}
          >
            {dict.categoriesPage.viewProducts}
          </Link>
        }
      />

      <div className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8">
        {/* A leaf has nothing to drill into, so the products link above is the
            whole page — say so rather than showing an empty grid. */}
        {children.length === 0 ? (
          <p className="text-muted text-center text-sm">{dict.categoriesPage.empty}</p>
        ) : (
          <div className="flex flex-col gap-16 lg:gap-20">
            {children.map((child) =>
              byId.has(child.id) ? (
                <CategoryChapter
                  key={child.id}
                  name={child.name}
                  href={hrefFor(child)}
                  linkLabel={dict.categoriesPage.viewProducts}
                  photos={photos.get(child.id) ?? []}
                  contents={child.children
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
