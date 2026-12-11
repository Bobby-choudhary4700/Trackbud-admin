import { Link } from "@/components/link";
import { cn } from "@/lib/utils";

export interface TabLink {
  href: string;
  label: string;
  /** Shown instead of `label` on phones, so every tab fits at 360 px. */
  shortLabel?: string;
  /** Only the exact path is active (not its sub-pages). */
  exact?: boolean;
}

/**
 * A row of underlined tabs with the current section highlighted. `pathname`
 * is null while the real path isn't known yet (the <Suspense> fallback of a
 * dynamic route); then nothing is highlighted.
 */
export function TabNavLinks({
  label,
  links,
  pathname,
  className,
}: {
  label: string;
  links: readonly TabLink[];
  pathname: string | null;
  className?: string;
}) {
  return (
    <nav aria-label={label} className={cn("-mx-1 overflow-x-auto", className)}>
      <ul className="flex border-b sm:gap-1">
        {links.map((link) => {
          const active =
            pathname !== null &&
            (link.exact
              ? pathname === link.href
              : pathname === link.href || pathname.startsWith(`${link.href}/`));
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px inline-block border-b-2 px-2 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:px-3",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {link.shortLabel ? (
                  <>
                    <span className="sm:hidden">{link.shortLabel}</span>
                    <span className="max-sm:hidden">{link.label}</span>
                  </>
                ) : (
                  link.label
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
