import { Link } from "@/components/link";
import { Suspense } from "react";
import { ActivityList } from "@/components/activity-list";
import { AdminLoading } from "@/components/admin-loading";
import { AdminHeader, FilterPills, Pagination } from "@/components/admin-ui";
import type { AdminAction, AdminTargetType, Paginated } from "@/lib/api/types";
import { useApi } from "@/lib/api/query";
import { useQueryParams } from "@/lib/router";

export function ActivityPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeader title="Activity" />
      <p className="-mt-3 max-w-2xl text-sm text-muted-foreground">
        Every change an admin makes: refunds, account actions, links taken
        offline, exports and design edits, newest first.
      </p>
      <Suspense fallback={<AdminLoading label="Loading activity…" />}>
        <Activity />
      </Suspense>
    </div>
  );
}

const TARGET_FILTERS: { value: AdminTargetType | "all"; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "USER", label: "Customers" },
  { value: "ORDER", label: "Orders" },
  { value: "INVITATION", label: "Links" },
  { value: "TEMPLATE", label: "Designs" },
  { value: "USER_LIST", label: "Exports" },
];

/** Same shape the API accepts for ids; anything else is ignored. */
const ID = /^[a-z0-9]{10,40}$/;

const first = (v: string | undefined) => v;

function Activity() {
  const raw = useQueryParams();
  const targetType =
    TARGET_FILTERS.find((f) => f.value === first(raw.targetType))?.value ??
    "all";
  const admin = first(raw.admin);
  const adminId = admin && ID.test(admin) ? admin : null;
  const target = first(raw.targetId);
  const targetId =
    targetType !== "all" && target && ID.test(target) ? target : null;
  const page = Math.max(1, Number(first(raw.page)) || 1);

  const filters = new URLSearchParams();
  if (adminId) filters.set("admin", adminId);
  if (targetType !== "all") filters.set("targetType", targetType);
  if (targetId) filters.set("targetId", targetId);

  const params = new URLSearchParams(filters);
  params.set("page", String(page));
  const result = useApi<Paginated<AdminAction>>(`/admin/activity?${params}`);

  const href = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(filters);
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    if (p.get("page") === "1") p.delete("page");
    const s = p.toString();
    return `/activity${s ? `?${s}` : ""}`;
  };

  // Names for the "only showing…" line come from the entries themselves.
  const adminName = adminId
    ? (result.items.find((a) => a.admin.id === adminId)?.admin.name ??
      "this admin")
    : null;
  const targetLabel = targetId
    ? (result.items.find((a) => a.target.id === targetId)?.target.label ??
      "one item")
    : null;

  return (
    <>
      <FilterPills
        label="Filter activity"
        items={TARGET_FILTERS.map((f) => ({
          key: f.value,
          href: href({
            targetType: f.value === "all" ? null : f.value,
            targetId: null,
            page: null,
          }),
          label: f.label,
          current: f.value === targetType && !targetId,
        }))}
      />

      {(adminName || targetLabel) && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span>
            Only showing
            {targetLabel && <> changes to {targetLabel}</>}
            {adminName && <> by {adminName}</>}
          </span>
          <Link href="/activity" className="text-primary hover:underline">
            Show everything
          </Link>
        </p>
      )}

      {result.items.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          Nothing logged yet.
        </p>
      ) : (
        <ActivityList items={result.items} />
      )}
      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        total={result.total}
        href={(p) => href({ page: String(p) })}
      />
    </>
  );
}
