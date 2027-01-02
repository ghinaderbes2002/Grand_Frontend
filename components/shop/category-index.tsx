"use client";

import Link from "next/link";
import { useState } from "react";

import { ArcField } from "@/components/brand/arc-field";
import { RemoteImage } from "@/components/ui/remote-image";
import type { CategoryNode } from "@/lib/catalog/category-nodes";
import { useI18n } from "@/lib/i18n/context";

/**
 * The categories as the index page of a catalog: names set large, and one
 * plate beside them that reprints as the pointer or focus moves down the list.
 *
 * On a phone there is no hover and no room for the plate, so each row carries
 * its own thumbnail instead.
 *
 * A row with subcategories drops them down beneath it. Built on `<details>`, so
 * it works before JavaScript and every link is in the page for a crawler.
 */
export function CategoryIndex({
  nodes,
  searchable = false,
}: {
  nodes: CategoryNode[];
  searchable?: boolean;
}) {
  const { dict } = useI18n();
  const [query, setQuery] = useState("");
  const needle = fold(query.trim());
  const items = needle ? filterNodes(nodes, needle) : nodes;

  // Open on a category that has a photograph, when any does: a machine is a
  // stronger first look than a list of names.
  const first = Math.max(0, items.findIndex((item) => item.imageUrl));
  const [plate, setPlate] = useState({ active: first, previous: first });
  const show = (index: number) =>
    setPlate((now) =>
      index === now.active ? now : { active: index, previous: now.active },
    );

  return (
    <div className="flex flex-col gap-10">
      {searchable ? (
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label={dict.categoriesPage.search}
          placeholder={dict.categoriesPage.search}
          className="border-border bg-card h-14 w-full rounded-full border px-6"
        />
      ) : null}

      {items.length === 0 ? (
        <p role="status" className="text-muted text-center text-sm">
          {dict.categoriesPage.noResults}
        </p>
      ) : null}

    <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div className="hidden lg:block">
        <div className="bg-navy sticky top-28 aspect-5/4 overflow-hidden">
          {/* Every plate is mounted, so its photograph has loaded before it is
              asked for; the last one stays under the new one while it prints. */}
          {items.map((item, index) => (
            <div
              key={item.id}
              className={`bg-navy absolute inset-0 ${
                index === plate.active
                  ? "plate-in z-2"
                  : index === plate.previous
                    ? "z-1"
                    : "z-0"
              }`}
            >
              <Plate item={item} sizes="38rem" />
            </div>
          ))}
        </div>
      </div>

      <ul className="category-index border-border border-t">
        {items.map((item, index) => (
          <li key={item.id} className="border-border border-b">
            <Row node={item} open={needle !== ""} onShow={() => show(index)} />
          </li>
        ))}
      </ul>
    </div>
    </div>
  );
}

/** A category's line in the index: a link, or a drop-down when it has children. */
function Row({ node, open, onShow }: { node: CategoryNode; open: boolean; onShow: () => void }) {
  const { dict } = useI18n();
  const meta = useCount(node.children.length);
  const face = (
    <>
      <span className="bg-navy relative size-16 shrink-0 overflow-hidden lg:hidden">
        <Plate item={node} sizes="4rem" small />
      </span>
      <span className="category-name min-w-0 flex-1 text-2xl leading-snug font-bold lg:text-4xl lg:leading-snug">
        {node.name}
      </span>
    </>
  );
  const className = "group flex items-center gap-4 py-3 lg:py-5";

  if (node.children.length === 0) {
    return (
      <Link href={node.href} onPointerEnter={onShow} onFocus={onShow} className={className}>
        {face}
        <Chevron className="rtl:rotate-180" />
      </Link>
    );
  }

  return (
    <details open={open || undefined}>
      <summary
        onPointerEnter={onShow}
        onFocus={onShow}
        className={`${className} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
      >
        {face}
        <span className="text-muted hidden text-sm sm:block">{meta}</span>
        <Chevron className="rotate-90 transition-transform duration-300 in-[[open]>summary]:-rotate-90" />
      </summary>

      <div className="animate-fade-in pb-4">
        <Children node={node} open={open} allLabel={dict.home.allProducts} />
      </div>
    </details>
  );
}

/** The drop-down list, nesting for as deep as the tree goes. */
function Children({ node, open, allLabel }: { node: CategoryNode; open: boolean; allLabel: string }) {
  const { locale, dict } = useI18n();
  return (
    <ul className="border-brand border-s-2 ps-4">
      {node.children.map((child) => (
        <li key={child.id}>
          {child.children.length === 0 ? (
            <Link href={child.href} className="hover:text-brand-text flex min-h-12 items-center text-lg">
              <bdi>{child.name}</bdi>
            </Link>
          ) : (
            <details open={open || undefined}>
              <summary className="hover:text-brand-text flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-lg [&::-webkit-details-marker]:hidden">
                <bdi>{child.name}</bdi>
                <Chevron className="rotate-90 in-[[open]>summary]:-rotate-90" />
              </summary>
              <Children node={child} open={open} allLabel={allLabel} />
            </details>
          )}
        </li>
      ))}
      <li className="flex flex-wrap gap-x-6">
        <Link href={node.href} className="text-brand-text flex min-h-12 items-center font-medium hover:underline">
          {allLabel}
        </Link>
        <Link href={`/${locale}/categories/${node.id}`} className="text-muted flex min-h-12 items-center hover:underline">
          {dict.categoriesPage.sectionPage}
        </Link>
      </li>
    </ul>
  );
}

/** "4 subcategories", in the plural form the language asks for. */
function useCount(count: number) {
  const { locale, dict } = useI18n();
  const forms: Partial<Record<Intl.LDMLPluralRule, string>> = dict.categoriesPage.count;
  const form = new Intl.PluralRules(locale).select(count);
  return (forms[form] ?? dict.categoriesPage.count.other).replace("{n}", String(count));
}

function Chevron({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`text-muted size-5 shrink-0 ${className}`}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

/** Lower case, with the Arabic alef forms read as one. */
function fold(text: string) {
  return text.toLowerCase().replace(/[أإآ]/g, "ا");
}

/** A matching category keeps its whole subtree; else only its matching descendants. */
function filterNodes(nodes: CategoryNode[], needle: string): CategoryNode[] {
  return nodes.flatMap((node) => {
    if (fold(node.name).includes(needle)) return [node];
    const children = filterNodes(node.children, needle);
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

/**
 * The plate: a product photograph from the category when there is one; else
 * the category's own contents set as type, so no two plates are alike. Only
 * the phone's small thumbnail falls back to the brand's arcs.
 */
function Plate({ item, sizes, small = false }: { item: CategoryNode; sizes: string; small?: boolean }) {
  if (item.imageUrl) {
    return (
      <span className="absolute inset-0 bg-white">
        <RemoteImage src={item.imageUrl} alt="" sizes={sizes} />
      </span>
    );
  }
  if (small || item.children.length === 0) {
    return <ArcField split className="absolute inset-[12%] size-[76%] text-white/50" />;
  }
  return (
    <span className="absolute inset-0 flex flex-col justify-end gap-1 p-8 text-white">
      {item.children.slice(0, 7).map(({ id, name }) => (
        <span key={id} className="text-2xl leading-snug font-bold xl:text-3xl xl:leading-snug">
          {name}
        </span>
      ))}
    </span>
  );
}
