import { Check, Copy, ExternalLink } from "lucide-react";
import { useRouter } from "@/lib/router";
import { useState } from "react";
import { FormAlert } from "@/components/form-alert";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { AdminInvitation } from "@/lib/api/types";
import { apiFetch } from "@/lib/api/client";
import { userMessage } from "@/lib/api/errors";

const NOTE_MIN = 3;
const NOTE_MAX = 500;

type Target = Pick<
  AdminInvitation,
  "id" | "slug" | "title" | "url" | "status" | "published" | "owner"
>;

/**
 * Open, Copy link, and Take offline / Put back online for one invitation
 * link. `size="sm"` is the compact row version for the list.
 */
export function InvitationLinkActions({
  invitation,
  size = "default",
}: {
  invitation: Target;
  size?: "sm" | "default";
}) {
  const offline = invitation.status === "disabled";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {invitation.status === "live" && (
        <a
          href={invitation.url}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline", size })}
          aria-label={`Open ${invitation.slug} in a new tab`}
        >
          <ExternalLink aria-hidden /> Open
        </a>
      )}
      <CopyLinkButton url={invitation.url} size={size} />
      {offline ? (
        <EnableAction invitation={invitation} size={size} />
      ) : (
        <DisableAction invitation={invitation} size={size} />
      )}
    </div>
  );
}

function CopyLinkButton({
  url,
  size,
}: {
  url: string;
  size: "sm" | "default";
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked; the link is shown on the page to select by hand.
    }
  }
  return (
    <Button type="button" variant="outline" size={size} onClick={copy}>
      {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

function DisableAction({
  invitation,
  size,
}: {
  invitation: Target;
  size: "sm" | "default";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = note.trim();
  const valid = trimmed.length >= NOTE_MIN && trimmed.length <= NOTE_MAX;
  const ownerDeleted = invitation.owner.status === "deleted";

  async function disable() {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/admin/invitations/${invitation.id}/disable`, {
        method: "POST",
        body: { note: trimmed },
      });
      setOpen(false);
      setNote("");
      router.refresh();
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
          setNote("");
          setError(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="destructive" size={size} />}>
        Take offline
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            Take {invitation.slug} offline?
          </DialogTitle>
          <DialogDescription>
            {invitation.published
              ? "Guests who open the link see a page saying it isn't available. "
              : "It isn't published, so guests can't see it now; this stops it being published. "}
            {invitation.owner.name} can still edit it, but can&apos;t publish it
            or change its link until you put it back online.
            {ownerDeleted ? "" : " We email them your note below."} Nothing is
            deleted.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`disable-note-${invitation.id}`}>
            Note for the owner (they see this)
          </Label>
          <Textarea
            id={`disable-note-${invitation.id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={NOTE_MAX}
            rows={3}
            placeholder="For example: it shows photos of a guest who asked to be removed"
          />
          <p className="text-xs text-muted-foreground">
            {trimmed.length}/{NOTE_MAX}
          </p>
        </div>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </DialogClose>
          <Button
            variant="destructive"
            onClick={disable}
            disabled={!valid || busy}
          >
            {busy && <Spinner />}
            Take offline
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EnableAction({
  invitation,
  size,
}: {
  invitation: Target;
  size: "sm" | "default";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suspended = invitation.owner.status === "suspended";

  async function enable() {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/admin/invitations/${invitation.id}/enable`, {
        method: "POST",
      });
      setOpen(false);
      router.refresh();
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
      <DialogTrigger render={<Button variant="outline" size={size} />}>
        Put back online
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            Put {invitation.slug} back online?
          </DialogTitle>
          <DialogDescription>
            {invitation.published
              ? "Guests can open the link again straight away. "
              : "It's a draft, so guests still can't see it; the owner can publish it again. "}
            {invitation.owner.status === "deleted"
              ? ""
              : `We email ${invitation.owner.name} that it's back.`}
          </DialogDescription>
        </DialogHeader>
        {suspended && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            The owner&apos;s account is suspended. The link goes back online
            anyway; reactivating the account isn&apos;t needed for that.
          </p>
        )}
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </DialogClose>
          <Button onClick={enable} disabled={busy}>
            {busy && <Spinner />}
            Put back online
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
