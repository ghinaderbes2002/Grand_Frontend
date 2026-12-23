/**
 * Whether a product name is a Latin model code ("FY-5300AT-Plus",
 * "uv 9060 i3200") rather than an Arabic name.
 *
 * Most of the live catalog is named by model, as the machines' own plates are.
 * Those names are set in capitals and isolated with `<bdi>`, so in an Arabic
 * page they read as a model plate rather than as lower-case English, and their
 * digits and hyphens cannot be reordered by the surrounding right-to-left text.
 */
export function isModelName(name: string) {
  return /^[\x20-\x7E]+$/.test(name.trim());
}

