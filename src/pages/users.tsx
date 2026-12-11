import { Link } from "@/components/link";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin-loading";
import {
  AdminHeader,
  FilterPills,
  Pagination,
  SearchForm,
  TableShell,
  UserBadges,
} from "@/components/admin-ui";
import { formatDate, money } from "@/lib/format";
import { ExportUsersButton } from "@/components/export-users-button";
import {
  USER_FILTERS,
  USER_SORTS,
  type AdminUserList,
  type UserFilter,
  type UserSort,
} from "@/lib/api/types";
import { useApi } from "@/lib/api/query";
import { useQueryParams } from "@/lib/router";
import { cn } from "@/lib/utils";

export function UsersPage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense
        fallback={
          <>
            <AdminHeader title="Customers" />
            <AdminLoading label="Loading customers…" />
          </>
        }
      >
        <Users />
      </Suspense>
    </div>
  );
}

const first = (v: string | undefined) => v;

function Users() {
  const raw = useQueryParams();
  const status: UserFilter =
    USER_FILTERS.find((f) => f.value === first(raw.status))?.value ?? "all";
  const sort: UserSort =
    USER_SORTS.find((s) => s.value === first(raw.sort))?.value ?? "joined";
  const q = first(raw.q)?.trim() ?? "";
  const page = Math.max(1, Number(first(raw.page)) || 1);

  // The filters without the page: shared by the links, search and export.
  const filters = new URLSearchParams();
  if (status !== "all") filters.set("status", status);
  if (sort !== "joined") filters.set("sort", sort);
  if (q) filters.set("q", q);

  const params = new URLSearchParams(filters);
  params.set("page", String(page));
  const result = useApi<AdminUserList>(`/admin/users?${params}`);

  const href = (next: Record<string, string | number>) => {
    const p = new URLSearchParams(filters);
    for (const [k, v] of Object.entries(next)) p.set(k, String(v));
    if (p.get("page") === "1") p.delete("page");
    if (p.get("status") === "all") p.delete("status");
    if (p.get("sort") === "joined") p.delete("sort");
    const s = p.toString();
    return `/users${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <AdminHeader title="Customers">
        <ExportUsersButton query={filters.toString()} />
      </AdminHeader>

      <div className="flex flex-col gap-4">
        <FilterPills
          label="Filter customers"
          items={USER_FILTERS.map((f) => ({
            key: f.value,
            href: href({ status: f.value, page: 1 }),
            current: f.value === status,
            label: (
              <>
                {f.label}{" "}
                <span
                  className={cn(
                    "tabular-nums",
                    f.value !== status && "text-muted-foreground/70",
                  )}
                >
                  {result.counts[f.value]}
                </span>
              </>
            ),
          }))}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchForm
            action="/users"
            defaultValue={q}
            placeholder="Email, name or phone"
            hidden={Object.fromEntries([...filters].filter(([k]) => k !== "q"))}
          />
          <nav
            aria-label="Sort customers"
            className="flex items-center gap-3 text-sm text-muted-foreground"
          >
            <span>Sort:</span>
            {USER_SORTS.map((s) => (
              <Link
                key={s.value}
                href={href({ sort: s.value, page: 1 })}
                aria-current={s.value === sort ? "true" : undefined}
                className={cn(
                  "hover:text-foreground",
                  s.value === sort &&
                    "font-medium text-foreground underline underline-offset-4",
                )}
              >
                {s.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      {result.items.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          No customers match.
        </p>
      ) : (
        <TableShell>
          <thead>
            <tr>
              <th scope="col">Customer</th>
              <th scope="col">Joined</th>
              <th scope="col">Last seen</th>
              <th scope="col" className="text-right">
                Spent
              </th>
              <th scope="col" className="text-right">
                Invitations
              </th>
              <th scope="col">
                <span className="sr-only">Status</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link
                    href={`/users/${u.id}`}
                    className="block font-medium text-primary hover:underline"
                  >
                    {u.name}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {u.email}
                    {u.phone && ` · ${u.phone}`}
                  </span>
                </td>
                <td className="whitespace-nowrap">{formatDate(u.createdAt)}</td>
                <td className="whitespace-nowrap">
                  {u.lastSeenAt ? (
                    formatDate(u.lastSeenAt)
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="text-right whitespace-nowrap tabular-nums">
                  {money(u.spentInPaise)}
                  <span className="block text-xs text-muted-foreground">
                    {u.paidOrders} order{u.paidOrders === 1 ? "" : "s"}
                  </span>
                </td>
                <td className="text-right whitespace-nowrap tabular-nums">
                  {u.invitations}
                  <span className="block text-xs text-muted-foreground">
                    {u.liveInvitations} live
                  </span>
                </td>
                <td>
                  <UserBadges user={u} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        total={result.total}
        href={(p) => href({ page: p })}
      />
    </>
  );
}
