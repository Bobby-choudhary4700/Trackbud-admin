import { Link } from "@/components/link";
import { useSuspenseQueries } from "@tanstack/react-query";
import { Suspense } from "react";
import { useParams } from "react-router";
import { ActivityList } from "@/components/activity-list";
import { AdminLoading } from "@/components/admin-loading";
import {
  AdminHeader,
  Details,
  InvitationStatusBadge,
  OrderStatusBadge,
} from "@/components/admin-ui";
import { formatDate, formatDateTime, money } from "@/lib/format";
import { InvitationLinkActions } from "@/components/invitation-link-actions";
import { FormAlert } from "@/components/form-alert";
import { SandboxedPage } from "@/components/sandboxed-page";
import type { AdminInvitationDetail } from "@/lib/api/types";
import { apiQueryOrNull } from "@/lib/api/query";
import { NotFound } from "@/pages/not-found";

const ID = /^[a-z0-9]{10,40}$/;

export function InvitationPage() {
  return (
    <Suspense fallback={<AdminLoading label="Loading the link…" />}>
      <InvitationById id={useParams().id ?? ""} />
    </Suspense>
  );
}

function InvitationById({ id }: { id: string }) {
  if (!ID.test(id)) return <NotFound what="link" />;
  return <Invitation id={id} />;
}

function Invitation({ id }: { id: string }) {
  // Both reads start together.
  const [{ data: invitation }, { data: preview }] = useSuspenseQueries({
    queries: [
      apiQueryOrNull<AdminInvitationDetail>(`/admin/invitations/${id}`),
      apiQueryOrNull<{ html: string }>(`/admin/invitations/${id}/preview`),
    ],
  });
  if (!invitation) return <NotFound what="link" />;
  const { owner, order, disabled } = invitation;

  return (
    <div className="flex flex-col gap-8">
      <AdminHeader
        title={invitation.slug}
        back={{ href: "/invitations", label: "Invitation links" }}
      >
        <InvitationStatusBadge status={invitation.status} />
      </AdminHeader>

      {disabled && (
        <FormAlert tone="error">
          Taken offline {formatDateTime(disabled.at)}
          {invitation.disabledBy && ` by ${invitation.disabledBy.name}`}
          {disabled.reason === "ACCOUNT_SUSPENDED" &&
            ", when the owner's account was suspended (reactivating the account puts it back)"}
          .
          {disabled.note && (
            <span className="mt-1 block">
              Note to the owner: {disabled.note}
            </span>
          )}
        </FormAlert>
      )}

      <section
        aria-labelledby="actions-heading"
        className="flex flex-col gap-3"
      >
        <h2 id="actions-heading" className="sr-only">
          Actions
        </h2>
        <InvitationLinkActions invitation={invitation} />
      </section>

      <Details
        rows={[
          [
            "Link",
            invitation.status === "live" ? (
              <a
                key="url"
                href={invitation.url}
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline"
              >
                {invitation.url}
              </a>
            ) : (
              <span key="url">
                {invitation.url}{" "}
                <span className="text-muted-foreground">
                  (guests can&apos;t open it now)
                </span>
              </span>
            ),
          ],
          ["Title (only the owner sees it)", invitation.title],
          [
            "Owner",
            <span key="owner">
              <Link
                href={`/users/${owner.id}`}
                className="font-medium text-primary hover:underline"
              >
                {owner.name}
              </Link>
              {owner.status !== "deleted" && ` · ${owner.email}`}
              {owner.status === "suspended" && " · account suspended"}
            </span>,
          ],
          [
            "Design",
            <Link
              key="design"
              href={`/templates/${invitation.template.id}`}
              className="text-primary hover:underline"
            >
              {invitation.template.name}
            </Link>,
          ],
          [
            "Published",
            invitation.publishedAt
              ? `${formatDate(invitation.publishedAt)}${invitation.published ? "" : " (unpublished since)"}`
              : "Never",
          ],
          ["Search engines", invitation.allowIndex ? "Allowed" : "Hidden"],
          ["Last edited", formatDateTime(invitation.updatedAt)],
          ["Created", formatDateTime(invitation.createdAt)],
          [
            "Order",
            <span key="order" className="flex flex-wrap items-center gap-2">
              <Link
                href={`/orders/${order.id}`}
                className="text-primary hover:underline"
              >
                {order.receiptNumber ?? "Order"}
              </Link>
              <span className="tabular-nums">{money(order.amountInPaise)}</span>
              <OrderStatusBadge status={order.status} />
            </span>,
          ],
        ]}
      />

      <section
        aria-labelledby="preview-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="preview-heading"
          className="font-heading text-2xl font-semibold"
        >
          The page
        </h2>
        <p className="text-sm text-muted-foreground">
          As the owner last saved it
          {invitation.status === "live"
            ? "; guests see the same."
            : ". Guests can't open it now."}
        </p>
        <div className="mx-auto h-[44rem] w-full max-w-md overflow-hidden rounded-[1.75rem] border-8 border-foreground/90 bg-background">
          {preview ? (
            <SandboxedPage
              html={preview.html}
              title={`Preview of ${invitation.slug}`}
              className="size-full"
            />
          ) : (
            <div className="grid size-full place-items-center p-8 text-center text-sm text-muted-foreground">
              The preview couldn&apos;t be loaded.
            </div>
          )}
        </div>
      </section>

      <section
        aria-labelledby="activity-heading"
        className="flex flex-col gap-3"
      >
        <h2
          id="activity-heading"
          className="font-heading text-2xl font-semibold"
        >
          Admin activity
        </h2>
        {invitation.activity.length === 0 ? (
          <p className="text-muted-foreground">
            No admin has changed this link.
          </p>
        ) : (
          <ActivityList items={invitation.activity} />
        )}
      </section>
    </div>
  );
}
