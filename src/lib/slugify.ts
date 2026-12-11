/**
 * "Royal Marigold!" → "royal-marigold". Lowercase letters, digits and single
 * hyphens, 3 to 60 characters, or "" when too short. Same rule as the
 * website's `slugify` (`@/lib/share`).
 */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return slug.length >= 3 ? slug : "";
}
