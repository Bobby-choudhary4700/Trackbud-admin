import { inviteUrl } from "@/lib/invite-url";
import { Link } from "@/components/link";
import { Suspense } from "react";
import { ActivityList } from "@/components/activity-list";
import { AdminLoading } from "@/components/admin-loading";
import {
  AdminHeader,
  Details,
  OrderStatusBadge,
  TableShell,
  UserBadges,
} from "@/components/admin-ui";
import { formatDate, formatDateTime, money } from "@/lib/format";
import { DeleteAccountButton } from "@/components/delete-account-button";
import { UserActions } from "@/components/user-actions";
import { FormAlert } from "@/components/form-alert";
import { Badge } from "@/components/ui/badge";
import { useParams } from "react-router";
import type { AdminUserDetail } from "@/lib/api/types";
import { useApiOrNull } from "@/lib/api/query";
import { useAdmin } from "@/lib/session";
import { NotFound } from "@/pages/not-found";

export function UserPage() {
  return (
    <Suspense fallback={<AdminLoading label="Loading the customer…" />}>
      <User />
    </Suspense>
  );
}

function User() {
  const { id = "" } = useParams();
  const admin = useAdmin();
  const user = useApiOrNull<AdminUserDetail>(`/admin/users/${id}`);
  if (!user) return <NotFound what="customer" />;
  const deleted = user.deletedAt !== null;

  return (
    <div className="flex flex-col gap-8">
      <AdminHeader
        title={user.name}
        back={{ href: "/users", label: "Customers" }}
      >
        <UserBadges user={user} />
      </AdminHeader>

      {user.suspension && (
        <FormAlert tone="error">
          Suspended {formatDateTime(user.suspension.at)}
          {user.suspension.by && ` by ${user.suspension.by.name}`}. They
          can&apos;t sign in until the account is reactivated.
          {user.suspension.reason && (
            <span className="mt-1 block">
              Reason given: {user.suspension.reason}
            </span>
          )}
        </FormAlert>
      )}

      <Details
        rows={[
          [
            "Email",
            deleted ? (
              <span key="e" className="text-muted-foreground">
                Removed
              </span>
            ) : (
              user.email
            ),
          ],
          ["Phone", user.phone],
          ["Email confirmed", user.emailVerified ? "Yes" : "No"],
          [
            "Signs in with",
            user.signInMethods.length
              ? user.signInMethods
                  .map((m) => (m === "google" ? "Google" : "Password"))
                  .join(", ")
              : "—",
          ],
          ["Joined", formatDate(user.createdAt)],
          ["Last seen", user.lastSeenAt ? formatDate(user.lastSeenAt) : null],
          [
            "Spent",
            `${money(user.spentInPaise)} · ${user.paidOrders} paid order${user.paidOrders === 1 ? "" : "s"}`,
          ],
          ["Deleted", user.deletedAt ? formatDateTime(user.deletedAt) : null],
          ["User ID", <code key="id">{user.id}</code>],
        ]}
      />

      {!deleted && user.id !== admin.id && (
        <section
          aria-labelledby="actions-heading"
          className="flex flex-col gap-3"
        >
          <h2
            id="actions-heading"
            className="font-heading text-2xl font-semibold"
          >
            Manage account
          </h2>
          <UserActions key={user.id} user={user} />
        </section>
      )}

      {!deleted && (
        <section
          aria-labelledby="devices-heading"
          className="flex flex-col gap-3"
        >
          <h2
            id="devices-heading"
            className="font-heading text-2xl font-semibold"
          >
            Signed-in devices
          </h2>
          {user.devices.length === 0 ? (
            <p className="text-muted-foreground">Not signed in anywhere.</p>
          ) : (
            <TableShell>
              <thead>
                <tr>
                  <th scope="col">Device</th>
                  <th scope="col">Network</th>
                  <th scope="col">Signed in</th>
                  <th scope="col">Last active</th>
                </tr>
              </thead>
              <tbody>
                {user.devices.map((d) => (
                  <tr key={d.id}>
                    <td>{d.device}</td>
                    <td className="font-mono text-xs">{d.ip ?? "—"}</td>
                    <td className="whitespace-nowrap">
                      {formatDateTime(d.createdAt)}
                    </td>
                    <td className="whitespace-nowrap">
                      {formatDateTime(d.lastUsedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </section>
      )}

      <section aria-labelledby="orders-heading" className="flex flex-col gap-3">
        <h2 id="orders-heading" className="font-heading text-2xl font-semibold">
          Orders
        </h2>
        {user.orders.length === 0 ? (
          <p className="text-muted-foreground">No orders.</p>
        ) : (
          <TableShell>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Design</th>
                <th scope="col" className="text-right">
                  Amount
                </th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {user.orders.map((o) => (
                <tr key={o.id}>
                  <td className="whitespace-nowrap">
                    <Link
                      href={`/orders/${o.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {formatDateTime(o.paidAt ?? o.createdAt)}
                    </Link>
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
      </section>

      <section
        aria-labelledby="invitations-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="invitations-heading"
          className="font-heading text-2xl font-semibold"
        >
          Invitations
        </h2>
        {user.invitationList.length === 0 ? (
          <p className="text-muted-foreground">No invitations.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {user.invitationList.map((i) => (
              <li
                key={i.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-4 text-sm"
              >
                <span>
                  <Link
                    href={`/invitations/${i.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {i.title}
                  </Link>{" "}
                  <span className="text-muted-foreground">
                    · edited {formatDate(i.updatedAt)}
                  </span>
                </span>
                {i.disabledAt ? (
                  <span className="flex items-center gap-2">
                    <span className="text-muted-foreground">{i.slug}</span>
                    <Badge variant="destructive">Offline</Badge>
                  </span>
                ) : i.status === "PUBLISHED" ? (
                  <a
                    aria-label={`${i.slug} (live, opens in a new tab)`}
                    href={inviteUrl(i.slug)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary hover:underline"
                  >
                    {i.slug}
                  </a>
                ) : (
                  <Badge variant="outline">Draft</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="activity-heading"
        className="flex flex-col gap-3"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="activity-heading"
            className="font-heading text-2xl font-semibold"
          >
            Admin activity
          </h2>
          {user.activity.length > 0 && (
            <Link
              href={`/activity?targetType=USER&targetId=${user.id}`}
              className="text-sm text-primary hover:underline"
            >
              See all
            </Link>
          )}
        </div>
        {user.activity.length === 0 ? (
          <p className="text-muted-foreground">
            No admin has changed this account.
          </p>
        ) : (
          <ActivityList items={user.activity} />
        )}
      </section>

      {!deleted && user.role !== "ADMIN" && user.id !== admin.id && (
        <section
          aria-labelledby="delete-heading"
          className="flex flex-col gap-3 rounded-xl border border-destructive/30 p-5"
        >
          <h2
            id="delete-heading"
            className="font-heading text-2xl font-semibold"
          >
            Delete account
          </h2>
          <p className="text-sm text-muted-foreground">
            Use this when the customer asks for their data to be deleted (the
            Privacy Policy promises it within 30 days).
          </p>
          <div>
            <DeleteAccountButton userId={user.id} email={user.email} />
          </div>
        </section>
      )}
    </div>
  );
}
