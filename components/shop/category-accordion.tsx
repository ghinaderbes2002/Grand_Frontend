"use client";

import Link from "next/link";
import { useState } from "react";

import { RemoteImage } from "@/components/ui/remote-image";
import type { CategoryNode } from "@/lib/catalog/category-nodes";
import { useI18n } from "@/lib/i18n/context";

/** Tile colours for categories with no photographed product. */
const TILES = ["bg-navy", "bg-red", "bg-footer"];

/**
 * Categories as cards that open in place onto their subcategories, at any
 * depth. Built on `<details>`, so it works before JavaScript and every link is
 * in the page for a crawler. The optional search narrows the tree by name and
 * opens the branches that hold a match.
 */
export function CategoryAccordion({
  nodes,
  searchable = false,
}: {
  nodes: CategoryNode[];
  searchable?: boolean;
}) {
  const { dict } = useI18n();
  const [query, setQuery] = useState("");
  const needle = fold(query.trim());
  const shown = needle ? filterNodes(nodes, needle) : nodes;

  return (
    <div className="flex flex-col gap-6">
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

      {shown.length === 0 ? (
        <p role="status" className="text-muted text-center text-sm">
          {dict.categoriesPage.noResults}
        </p>
      ) : (
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {shown.map((node, index) => (
            <li
              key={node.id}
              className="border-border bg-card overflow-hidden rounded-3xl border"
            >
              <Branch node={node} tile={TILES[index % TILES.length]} open={needle !== ""} top />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Branch({
  node,
  tile,
  open,
  top = false,
}: {
  node: CategoryNode;
  tile: string;
  /** Force open, while a search is showing its matches. */
  open: boolean;
  top?: boolean;
}) {
  const { locale, dict } = useI18n();
  const count = node.children.length;
  const form = new Intl.PluralRules(locale).select(count);
  const forms: Partial<Record<Intl.LDMLPluralRule, string>> = dict.categoriesPage.count;
  const meta = count
    ? (forms[form] ?? dict.categoriesPage.count.other).replace("{n}", String(count))
    : dict.categoriesPage.viewProducts;

  const row = (
    <>
      <span
        aria-hidden="true"
        className={`relative grid shrink-0 place-items-center overflow-hidden rounded-2xl font-bold text-white ${
          top ? "size-16 text-2xl" : "size-12 text-lg"
        } ${node.imageUrl ? "border-border border bg-white" : tile}`}
      >
        {node.imageUrl ? (
          <RemoteImage src={node.imageUrl} alt="" sizes="4rem" />
        ) : (
          node.name.replace(/^ال/, "").charAt(0).toUpperCase()
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`font-bold ${top ? "text-xl" : "text-lg"}`}>
          <bdi>{node.name}</bdi>
        </span>
        <span className="text-muted text-sm">{meta}</span>
      </span>
    </>
  );
  const padding = top ? "p-4 sm:p-5" : "px-4 py-3 sm:px-5";

  if (count === 0) {
    return (
      <Link href={node.href} className={`hover:bg-surface flex items-center gap-4 transition ${padding}`}>
        {row}
        <Chevron className="rtl:rotate-180" />
      </Link>
    );
  }

  return (
    <details open={open || undefined} className="group/branch">
      <summary
        className={`hover:bg-surface flex cursor-pointer list-none items-center gap-4 transition [&::-webkit-details-marker]:hidden ${padding}`}
      >
        {row}
        <Chevron className="rotate-90 transition-transform duration-300 in-[[open]>summary]:-rotate-90" />
      </summary>

      <ul className="border-border divide-border animate-fade-in divide-y border-t ps-3 sm:ps-4">
        {node.children.map((child, index) => (
          <li key={child.id}>
            <Branch node={child} tile={TILES[index % TILES.length]} open={open} />
          </li>
        ))}
        <li className="flex flex-wrap gap-x-6 px-4 sm:px-5">
          <Link
            href={node.href}
            className="text-brand-text inline-flex min-h-12 items-center font-medium hover:underline"
          >
            {dict.home.allProducts}
          </Link>
          <Link
            href={`/${locale}/categories/${node.id}`}
            className="text-muted inline-flex min-h-12 items-center hover:underline"
          >
            {dict.categoriesPage.sectionPage}
          </Link>
        </li>
      </ul>
    </details>
  );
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
