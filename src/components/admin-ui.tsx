import { Link } from "@/components/link";
import type { ReactNode } from "react";
import { Form } from "react-router";
import { PageTitle } from "@/components/page-title";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type {
  AdminInvitationStatus,
  AdminUser,
  OrderStatus,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function AdminHeader({
  title,
  back,
  children,
}: {
  title: string;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <PageTitle title={title} />
      {back && (
        <Link
          href={back.href}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-heading text-4xl font-semibold text-primary">
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  value: string;
  detail?: string;
  /** Makes the whole tile a link (for example to a filtered list). */
  href?: string;
}) {
  const body = (
    <>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-heading text-3xl font-semibold tabular-nums">
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
    </>
  );
  if (href) {
    return (
      <Link
        href={href}
        className="rounded-xl border bg-card p-5 transition-colors hover:border-primary/40 hover:bg-accent/40"
      >
        {body}
      </Link>
    );
  }
  return <div className="rounded-xl border bg-card p-5">{body}</div>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  if (status === "PAID") return <Badge variant="secondary">Paid</Badge>;
  if (status === "REFUNDED") return <Badge variant="outline">Refunded</Badge>;
  return (
    <Badge variant="outline" className="text-muted-foreground">
      Not paid
    </Badge>
  );
}

export function InvitationStatusBadge({
  status,
}: {
  status: AdminInvitationStatus;
}) {
  if (status === "live") return <Badge>Live</Badge>;
  if (status === "disabled")
    return <Badge variant="destructive">Offline</Badge>;
  return <Badge variant="outline">Draft</Badge>;
}

/** Status and role badges for a customer. */
export function UserBadges({
  user,
}: {
  user: Pick<AdminUser, "role" | "status" | "emailVerified">;
}) {
  return (
    <span className="flex flex-wrap gap-1">
      {user.role === "ADMIN" && <Badge>Admin</Badge>}
      {user.status === "suspended" && (
        <Badge variant="destructive">Suspended</Badge>
      )}
      {user.status === "deleted" && <Badge variant="outline">Deleted</Badge>}
      {user.status !== "deleted" && !user.emailVerified && (
        <Badge variant="outline">Email not confirmed</Badge>
      )}
    </span>
  );
}

/** Rounded filter links; the current one is filled. */
export function FilterPills({
  label,
  items,
}: {
  label: string;
  items: { key: string; href: string; label: ReactNode; current: boolean }[];
}) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              href={item.href}
              aria-current={item.current ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm",
                item.current
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** A definition list for detail pages. */
export function Details({
  rows,
}: {
  rows: [label: string, value: ReactNode][];
}) {
  return (
    <dl className="grid gap-x-6 gap-y-3 rounded-xl border bg-card p-5 text-sm sm:grid-cols-[minmax(9rem,auto)_1fr]">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Previous/next links that keep the other query parameters. */
export function Pagination({
  page,
  totalPages,
  total,
  href,
}: {
  page: number;
  totalPages: number;
  total: number;
  href: (page: number) => string;
}) {
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-4 text-sm text-muted-foreground"
    >
      <p>
        {total} result{total === 1 ? "" : "s"}
        {totalPages > 1 && ` · page ${page} of ${totalPages}`}
      </p>
      {totalPages > 1 && (
        <div className="flex gap-2">
          {page > 1 && (
            <Link
              href={href(page - 1)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Previous
            </Link>
          )}
          {page < totalPages && (
            <Link
              href={href(page + 1)}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Next
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}

/** A GET search form: the search is in the URL, so results are linkable. */
export function SearchForm({
  action,
  defaultValue,
  placeholder,
  hidden,
}: {
  action: string;
  defaultValue?: string;
  placeholder: string;
  hidden?: Record<string, string>;
}) {
  return (
    <Form action={action} role="search" className="flex w-full max-w-md gap-2">
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <label htmlFor="admin-search" className="sr-only">
        Search
      </label>
      <input
        id="admin-search"
        name="q"
        // A new search (or "Show everything") resets the box.
        key={defaultValue}
        type="search"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <button
        type="submit"
        className={buttonVariants({ variant: "outline", size: "default" })}
      >
        Search
      </button>
    </Form>
  );
}

export function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-x-auto rounded-xl border bg-card">
      <table className="w-full text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_th]:font-medium [&_th]:whitespace-nowrap [&_thead]:border-b [&_thead]:text-muted-foreground [&_tr]:border-b [&_tr:last-child]:border-0">
        {children}
      </table>
    </div>
  );
}
