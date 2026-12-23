import "server-only";

import { listMedia } from "@/lib/api/media";
import { listProducts } from "@/lib/api/products";
import type { Category, Uuid } from "@/lib/api/types";
import { pathToRoot } from "@/lib/catalog/category-tree";

/**
 * Real product photographs for each branch of the category tree.
 *
 * Categories carry no images of their own on the live catalog, so a category
 * is shown by what it actually holds: the photographs of the first few
 * products anywhere beneath it. A branch with no photographed products gets
 * an empty list, and the caller shows its contents as text instead — never a
 * stand-in picture that is the same for every category.
 *
 * One product listing (capped at 100) and at most `perBranch` media reads per
 * branch, in parallel. A failing read narrows the result rather than failing
 * the page.
 */
export async function branchPhotos(
  categories: Category[],
  branchIds: Uuid[],
  perBranch = 4,
): Promise<Map<Uuid, string[]>> {
  const result = new Map<Uuid, string[]>(branchIds.map((id) => [id, []]));
  if (branchIds.length === 0) return result;

  const { items } = await listProducts({ limit: 100 }).catch(() => ({ items: [] }));
  const branches = new Set(branchIds);

  // Which branch each product sits under: the first id on its path from the
  // root that is one of the branches asked about.
  const picked = new Map<Uuid, Uuid[]>();
  for (const product of items) {
    const branch = pathToRoot(categories, product.categoryId).find((id) => branches.has(id));
    if (!branch) continue;
    const list = picked.get(branch) ?? [];
    // Read a couple more than needed: some products have no photograph.
    if (list.length < perBranch + 2) picked.set(branch, [...list, product.id]);
  }

  await Promise.all(
    [...picked].map(async ([branch, productIds]) => {
      const urls = await Promise.all(
        productIds.map(
          async (id) => (await listMedia("product", id).catch(() => []))[0]?.url ?? null,
        ),
      );
      result.set(
        branch,
        urls.filter((url): url is string => url !== null).slice(0, perBranch),
      );
    }),
  );
  return result;
}
