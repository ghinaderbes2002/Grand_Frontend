import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryAccordion } from "@/components/shop/category-accordion";
import { PageBanner } from "@/components/shop/page-shell";
import { listCategories } from "@/lib/api/catalog";
import { categoryNodes } from "@/lib/catalog/category-nodes";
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

  const flat = await listCategories().catch(() => []);
  const roots = await categoryNodes(flat, null, lang);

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
          <CategoryAccordion nodes={roots} searchable />
        )}
      </div>
    </>
  );
}
