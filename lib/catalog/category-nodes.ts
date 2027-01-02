import "server-only";

import type { Category, Uuid } from "@/lib/api/types";
import { branchPhotos } from "@/lib/catalog/branch-photos";
import type { Locale } from "@/lib/i18n/config";

export type CategoryNode = {
  id: Uuid;
  name: string;
  /** The category's products in the shop. */
  href: string;
  imageUrl: string | null;
  children: CategoryNode[];
};

/**
 * The active subtree under `parentId`, ready for the accordion. The first two
 * levels get a product photograph when they hold one.
 */
export async function categoryNodes(
  categories: Category[],
  parentId: Uuid | null,
  locale: Locale,
  limit = Infinity,
): Promise<CategoryNode[]> {
  const childrenOf = (id: Uuid | null) =>
    categories.filter((category) => category.parentId === id && category.isActive);

  const top = childrenOf(parentId).slice(0, limit);
  const second = top.flatMap((category) => childrenOf(category.id));
  const [topPhotos, secondPhotos] = await Promise.all([
    branchPhotos(categories, top.map((category) => category.id), 1),
    branchPhotos(categories, second.map((category) => category.id), 1),
  ]);
  const photos = new Map([...topPhotos, ...secondPhotos]);

  const build = (category: Category): CategoryNode => ({
    id: category.id,
    name: category.name,
    href: `/${locale}/shop?categoryId=${category.id}`,
    imageUrl: photos.get(category.id)?.[0] ?? category.imageUrl ?? null,
    children: childrenOf(category.id).map(build),
  });
  return top.map(build);
}
