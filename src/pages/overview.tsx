import { Link } from "@/components/link";
import { Suspense } from "react";
import { AdminLoading } from "@/components/admin-loading";
import { AdminHeader, StatTile, TableShell } from "@/components/admin-ui";
import { money } from "@/lib/format";
import { SalesChart } from "@/components/sales-chart";
import type { AdminStats } from "@/lib/api/types";
import { useApi } from "@/lib/api/query";

export function OverviewPage() {
  return (
    <Suspense fallback={<AdminLoading label="Loading the overview…" />}>
      <Overview />
    </Suspense>
  );
}

function Overview() {
  const stats = useApi<AdminStats>("/admin/stats");
  const { revenue, customers, invitations } = stats;
  const last30 = stats.last30Days.reduce(
    (acc, d) => ({
      orders: acc.orders + d.orders,
      gross: acc.gross + d.grossInPaise,
    }),
    { orders: 0, gross: 0 },
  );

  return (
    <div className="flex flex-col gap-8">
      <AdminHeader title="Overview" />

      <section
        aria-labelledby="revenue-heading"
        className="flex flex-col gap-4"
      >
        <h2 id="revenue-heading" className="sr-only">
          Revenue
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile
            label="Net revenue"
            value={money(revenue.netInPaise)}
            detail={`${revenue.paidOrders} paid order${revenue.paidOrders === 1 ? "" : "s"}, all time`}
          />
          <StatTile
            label="Last 30 days"
            value={money(last30.gross)}
            detail={`${last30.orders} order${last30.orders === 1 ? "" : "s"}, before refunds`}
          />
          <StatTile
            label="Refunded"
            value={money(revenue.refundedInPaise)}
            detail={`${revenue.refundedOrders} order${revenue.refundedOrders === 1 ? "" : "s"}, all time`}
          />
        </div>
      </section>

      <SalesChart days={stats.last30Days} />

      <section
        aria-labelledby="customers-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="customers-heading"
          className="font-heading text-2xl font-semibold"
        >
          Customers
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="All customers"
            value={customers.total.toLocaleString("en-IN")}
            detail={`${customers.newLast30Days} joined in the last 30 days`}
            href="/users"
          />
          <StatTile
            label="Active"
            value={customers.activeLast30Days.toLocaleString("en-IN")}
            detail="Used the site in the last 30 days"
          />
          <StatTile
            label="New this month"
            value={customers.newThisMonth.toLocaleString("en-IN")}
            detail="Since the 1st, India time"
          />
          <StatTile
            label="Suspended"
            value={customers.suspended.toLocaleString("en-IN")}
            detail="Can't sign in until reactivated"
            href="/users?status=suspended"
          />
        </div>
      </section>

      <section aria-labelledby="links-heading" className="flex flex-col gap-3">
        <h2 id="links-heading" className="font-heading text-2xl font-semibold">
          Invitation links
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="All links"
            value={invitations.total.toLocaleString("en-IN")}
            detail="Drafts and offline links included"
            href="/invitations"
          />
          <StatTile
            label="Live"
            value={invitations.live.toLocaleString("en-IN")}
            detail="Guests can open them"
            href="/invitations?status=live"
          />
          <StatTile
            label="Drafts"
            value={invitations.drafts.toLocaleString("en-IN")}
            detail="Not published yet"
            href="/invitations?status=draft"
          />
          <StatTile
            label="Offline"
            value={invitations.disabled.toLocaleString("en-IN")}
            detail="Taken offline by the site team"
            href="/invitations?status=disabled"
          />
        </div>
      </section>

      <section
        aria-labelledby="designs-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="designs-heading"
          className="font-heading text-2xl font-semibold"
        >
          Sales by design
        </h2>
        {stats.byTemplate.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-muted-foreground">
            No sales yet.
          </p>
        ) : (
          <TableShell>
            <thead>
              <tr>
                <th scope="col">Design</th>
                <th scope="col" className="text-right">
                  Paid orders
                </th>
                <th scope="col" className="text-right">
                  Net revenue
                </th>
              </tr>
            </thead>
            <tbody>
              {stats.byTemplate.map((t) => (
                <tr key={t.templateId}>
                  <td>
                    <Link
                      href={`/templates/${t.templateId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {t.name}
                    </Link>
                  </td>
                  <td className="text-right tabular-nums">{t.paidOrders}</td>
                  <td className="text-right tabular-nums">
                    {money(t.netInPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </section>
    </div>
  );
}
