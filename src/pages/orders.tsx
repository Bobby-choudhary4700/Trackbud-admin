import { Link } from "@/components/link";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin-loading";
import {
  AdminHeader,
  FilterPills,
  OrderStatusBadge,
  Pagination,
  SearchForm,
  TableShell,
} from "@/components/admin-ui";
import { formatDateTime, money } from "@/lib/format";
import {
  ORDER_FILTERS,
  type AdminOrder,
  type Paginated,
} from "@/lib/api/types";
import { useApi } from "@/lib/api/query";
import { useQueryParams } from "@/lib/router";

export function OrdersPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeader title="Orders" />
      <Suspense fallback={<AdminLoading label="Loading orders…" />}>
        <Orders />
      </Suspense>
    </div>
  );
}

const first = (v: string | undefined) => v;

function Orders() {
  const raw = useQueryParams();
  const status =
    ORDER_FILTERS.find((f) => f.value === first(raw.status))?.value ??
    "completed";
  const q = first(raw.q)?.trim() ?? "";
  const page = Math.max(1, Number(first(raw.page)) || 1);

  const params = new URLSearchParams({ status, page: String(page) });
  if (q) params.set("q", q);
  const result = useApi<Paginated<AdminOrder>>(`/admin/orders?${params}`);

  const href = (next: Record<string, string | number>) => {
    const p = new URLSearchParams({ status, ...(q && { q }) });
    for (const [k, v] of Object.entries(next)) p.set(k, String(v));
    if (p.get("page") === "1") p.delete("page");
    if (p.get("status") === "completed") p.delete("status");
    const s = p.toString();
    return `/orders${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <FilterPills
          label="Filter by status"
          items={ORDER_FILTERS.map((f) => ({
            key: f.value,
            href: href({ status: f.value, page: 1 }),
            label: f.label,
            current: f.value === status,
          }))}
        />
        <SearchForm
          action="/orders"
          defaultValue={q}
          placeholder="Email, name, order or payment ID"
          hidden={status === "completed" ? {} : { status }}
        />
      </div>

      {result.items.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          No orders match.
        </p>
      ) : (
        <TableShell>
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Customer</th>
              <th scope="col">Design</th>
              <th scope="col" className="text-right">
                Amount
              </th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((o) => (
              <tr key={o.id}>
                <td className="whitespace-nowrap">
                  <Link
                    href={`/orders/${o.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {formatDateTime(o.paidAt ?? o.createdAt)}
                  </Link>
                </td>
                <td>
                  <span className="block">{o.user.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {o.user.email}
                  </span>
                </td>
                <td>{o.template.name}</td>
                <td className="text-right tabular-nums">
                  {money(o.amountInPaise)}
                </td>
                <td>
                  <OrderStatusBadge status={o.status} />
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
