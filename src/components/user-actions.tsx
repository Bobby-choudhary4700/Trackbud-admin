import { useRouter } from "@/lib/router";
import { type ReactNode, useState } from "react";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { AdminUser } from "@/lib/api/types";
import { apiFetch } from "@/lib/api/client";
import { userMessage } from "@/lib/api/errors";

type Target = Pick<
  AdminUser,
  | "id"
  | "name"
  | "email"
  | "role"
  | "status"
  | "emailVerified"
  | "liveInvitations"
>;

const REASON_MIN = 3;
const REASON_MAX = 500;

/**
 * What an admin can do to an account (besides deleting it). Every action asks
 * for confirmation and says what will happen; the API logs each one in the
 * activity log. Not shown for the admin's own account or deleted ones.
 */
export function UserActions({ user }: { user: Target }) {
  const router = useRouter();
  const [notice, setNotice] = useState<string | null>(null);
  const suspended = user.status === "suspended";
  const isAdmin = user.role === "ADMIN";
  const base = `/admin/users/${user.id}`;

  function done(message: string) {
    setNotice(message);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {notice && <FormAlert tone="success">{notice}</FormAlert>}
      <div className="flex flex-wrap gap-2">
        {suspended ? (
          <ConfirmAction
            label="Reactivate account"
            title="Reactivate this account?"
            description={
              <>
                {user.name} can sign in again, and we email them that their
                account is active. Links taken offline with the suspension go
                back online; links you took offline separately stay offline.
              </>
            }
            confirmLabel="Reactivate"
            run={async () => {
              await apiFetch(`${base}/reactivate`, { method: "POST" });
              done("Account reactivated. We've emailed them.");
            }}
          />
        ) : (
          !isAdmin && (
            <SuspendAction
              name={user.name}
              liveLinks={user.liveInvitations}
              onSuspend={async (reason, takeLinksOffline) => {
                await apiFetch(`${base}/suspend`, {
                  method: "POST",
                  body: { reason, takeLinksOffline },
                });
                done(
                  takeLinksOffline
                    ? "Account suspended and their links taken offline. We've emailed them the reason."
                    : "Account suspended. We've emailed them the reason.",
                );
              }}
            />
          )
        )}

        <ConfirmAction
          label="Sign out everywhere"
          title="Sign them out on every device?"
          description={
            <>
              Every device {user.name} is signed in on is signed out within 30
              seconds. They can sign in again
              {suspended ? " once the account is reactivated" : ""}. Use this if
              they think someone else has access.
            </>
          }
          confirmLabel="Sign out everywhere"
          run={async () => {
            const { count } = await apiFetch<{ count: number }>(
              `${base}/sign-out-everywhere`,
              { method: "POST" },
            );
            done(
              count === 0
                ? "They weren't signed in anywhere."
                : `Signed out of ${count} device${count === 1 ? "" : "s"}.`,
            );
          }}
        />

        {!suspended && (
          <ConfirmAction
            label="Send password reset"
            title="Email them a password-reset link?"
            description={
              <>
                We send {user.email} a link to choose a new password (valid for
                an hour). You never see their password. Their current password
                keeps working until they use the link.
              </>
            }
            confirmLabel="Send email"
            run={async () => {
              await apiFetch(`${base}/password-reset`, { method: "POST" });
              done("Password-reset email sent.");
            }}
          />
        )}

        {!user.emailVerified && (
          <ConfirmAction
            label="Resend confirmation email"
            title="Resend the email confirmation?"
            description={
              <>
                We send {user.email} a new link to confirm their address.
                Earlier links stop working.
              </>
            }
            confirmLabel="Send email"
            run={async () => {
              await apiFetch(`${base}/resend-verification`, {
                method: "POST",
              });
              done("Confirmation email sent.");
            }}
          />
        )}

        {(isAdmin || !suspended) && (
          <ConfirmAction
            label={isAdmin ? "Remove admin rights" : "Make admin"}
            title={isAdmin ? "Remove admin rights?" : "Make them an admin?"}
            description={
              isAdmin ? (
                <>
                  {user.name} loses access to the admin dashboard at once. Their
                  own invitations and orders aren&apos;t affected.
                </>
              ) : (
                <>
                  {user.name} gets full access to the admin dashboard at once:
                  every customer&apos;s details, refunds, deleting accounts and
                  changing designs. Only do this for people who run the business
                  with you.
                </>
              )
            }
            confirmLabel={isAdmin ? "Remove admin rights" : "Make admin"}
            destructive={!isAdmin}
            run={async () => {
              await apiFetch(`${base}/role`, {
                method: "PATCH",
                body: { role: isAdmin ? "USER" : "ADMIN" },
              });
              done(isAdmin ? "Admin rights removed." : "They're now an admin.");
            }}
          />
        )}
      </div>
      {isAdmin && !suspended && (
        <p className="text-sm text-muted-foreground">
          Admins can&apos;t be suspended or deleted here. Remove their admin
          rights first.
        </p>
      )}
    </div>
  );
}

/** A button that opens a dialog stating the consequences, then runs `run`. */
function ConfirmAction({
  label,
  title,
  description,
  confirmLabel,
  destructive = false,
  run,
}: {
  label: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  run: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await run();
      setOpen(false);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger render={<Button variant="outline" />}>
        {label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </DialogClose>
          <Button
            variant={destructive ? "destructive" : "default"}
            onClick={confirm}
            disabled={busy}
          >
            {busy && <Spinner />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SuspendAction({
  name,
  liveLinks,
  onSuspend,
}: {
  name: string;
  liveLinks: number;
  onSuspend: (reason: string, takeLinksOffline: boolean) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [takeOffline, setTakeOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = reason.trim();
  const valid = trimmed.length >= REASON_MIN && trimmed.length <= REASON_MAX;

  async function suspend() {
    setBusy(true);
    setError(null);
    try {
      await onSuspend(trimmed, takeOffline && liveLinks > 0);
      setOpen(false);
      setReason("");
      setTakeOffline(false);
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        setOpen(next);
        if (!next) {
          setReason("");
          setTakeOffline(false);
          setError(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="destructive" />}>
        Suspend account
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            Suspend {name}?
          </DialogTitle>
          <DialogDescription>
            They&apos;re signed out everywhere within 30 seconds and can&apos;t
            sign in or reset their password until you reactivate the account.
            Their published invitations stay online unless you tick the box
            below, and nothing is deleted. We email them the reason.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor="suspend-reason">Reason (they see this)</Label>
          <Textarea
            id="suspend-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={REASON_MAX}
            rows={3}
            placeholder="For example: payments disputed with the bank"
          />
          <p className="text-xs text-muted-foreground">
            {trimmed.length}/{REASON_MAX}
          </p>
        </div>
        {liveLinks > 0 && (
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={takeOffline}
              onCheckedChange={(checked) => setTakeOffline(checked === true)}
              className="mt-0.5"
            />
            <span>
              Also take their{" "}
              {liveLinks === 1 ? "live link" : `${liveLinks} live links`}{" "}
              offline. Guests then see that the invitation isn&apos;t available,
              until you reactivate the account.
            </span>
          </label>
        )}
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            onClick={suspend}
            disabled={!valid || busy}
          >
            {busy && <Spinner />}
            Suspend account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
