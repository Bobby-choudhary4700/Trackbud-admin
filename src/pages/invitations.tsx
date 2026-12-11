import { Link } from "@/components/link";
import { Suspense } from "react";
import { Form } from "react-router";
import { AdminLoading } from "@/components/admin-loading";
import {
  AdminHeader,
  FilterPills,
  InvitationStatusBadge,
  Pagination,
  SearchForm,
  TableShell,
} from "@/components/admin-ui";
import { formatDate } from "@/lib/format";
import { InvitationLinkActions } from "@/components/invitation-link-actions";
import { buttonVariants } from "@/components/ui/button";
import {
  INVITATION_FILTERS,
  type AdminInvitationList,
  type InvitationFilter,
} from "@/lib/api/types";
import { useApi } from "@/lib/api/query";
import { useQueryParams } from "@/lib/router";
import { cn } from "@/lib/utils";

export function InvitationsPage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeader title="Invitation links" />
      <Suspense fallback={<AdminLoading label="Loading links…" />}>
        <Invitations />
      </Suspense>
    </div>
  );
}

const first = (v: string | undefined) => v;

/** Same shape the API accepts for design slugs; anything else is ignored. */
const DESIGN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function Invitations() {
  const raw = useQueryParams();
  const status: InvitationFilter =
    INVITATION_FILTERS.find((f) => f.value === first(raw.status))?.value ??
    "all";
  const q = first(raw.q)?.trim() ?? "";
  const rawDesign = first(raw.template) ?? "";
  const template = DESIGN.test(rawDesign) ? rawDesign : "";
  const page = Math.max(1, Number(first(raw.page)) || 1);

  // The filters without the page: shared by the links and the forms.
  const filters = new URLSearchParams();
  if (status !== "all") filters.set("status", status);
  if (template) filters.set("template", template);
  if (q) filters.set("q", q);

  const params = new URLSearchParams(filters);
  params.set("page", String(page));
  const result = useApi<AdminInvitationList>(`/admin/invitations?${params}`);

  const href = (next: Record<string, string | number>) => {
    const p = new URLSearchParams(filters);
    for (const [k, v] of Object.entries(next)) p.set(k, String(v));
    if (p.get("page") === "1") p.delete("page");
    if (p.get("status") === "all") p.delete("status");
    const s = p.toString();
    return `/invitations${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <FilterPills
        label="Filter links"
        items={INVITATION_FILTERS.map((f) => ({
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
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchForm
          action="/invitations"
          defaultValue={q}
          placeholder="Link, title, or owner's email or name"
          hidden={Object.fromEntries([...filters].filter(([k]) => k !== "q"))}
        />
        {/* A GET form: the filter is in the URL, so the result is linkable. */}
        <Form action="/invitations" className="flex items-center gap-2 text-sm">
          {[...filters]
            .filter(([k]) => k !== "template")
            .map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
          <label htmlFor="design-filter" className="text-muted-foreground">
            Design
          </label>
          <select
            id="design-filter"
            name="template"
            key={template}
            defaultValue={template}
            className="h-9 rounded-lg border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">All designs</option>
            {result.designs.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className={buttonVariants({ variant: "outline" })}
          >
            Apply
          </button>
        </Form>
      </div>

      {result.items.length === 0 ? (
        <p className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
          No links match.
        </p>
      ) : (
        <TableShell>
          <thead>
            <tr>
              <th scope="col">Link</th>
              <th scope="col">Design</th>
              <th scope="col">Owner</th>
              <th scope="col">Status</th>
              <th scope="col">Published</th>
              <th scope="col">Last edited</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((i) => (
              <tr key={i.id}>
                <td className="min-w-48">
                  <Link
                    href={`/invitations/${i.id}`}
                    className="block font-medium text-primary hover:underline"
                  >
                    {i.slug}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {i.title}
                  </span>
                </td>
                <td className="whitespace-nowrap">{i.template.name}</td>
                <td>
                  <Link
                    href={`/users/${i.owner.id}`}
                    className="hover:underline"
                  >
                    {i.owner.name}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {i.owner.status === "suspended"
                      ? "Account suspended"
                      : i.owner.status === "deleted"
                        ? "Account deleted"
                        : i.owner.email}
                  </span>
                </td>
                <td>
                  <InvitationStatusBadge status={i.status} />
                </td>
                <td className="whitespace-nowrap">
                  {i.publishedAt ? formatDate(i.publishedAt) : "—"}
                </td>
                <td className="whitespace-nowrap">{formatDate(i.updatedAt)}</td>
                <td>
                  <InvitationLinkActions invitation={i} size="sm" />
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
