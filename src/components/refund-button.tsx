import { useRouter } from "@/lib/router";
import { useState } from "react";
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
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api/client";
import { userMessage } from "@/lib/api/errors";

/**
 * Full refund, with a confirmation that spells out the consequences. The API
 * is idempotent, so a retry after a network error can't refund twice.
 */
export function RefundButton({
  orderId,
  amount,
  customer,
  hasInvitation,
}: {
  orderId: string;
  amount: string;
  customer: string;
  hasInvitation: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refund() {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/admin/orders/${orderId}/refund`, { method: "POST" });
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
        if (!busy) setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant="destructive" />}>
        Refund {amount}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            Refund {amount}?
          </DialogTitle>
          <DialogDescription>
            {customer} gets the full amount back through Razorpay, usually in 5
            to 7 working days.
            {hasInvitation &&
              " Their invitation and its photos are deleted, and its link stops working."}{" "}
            We email them a confirmation. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </DialogClose>
          <Button variant="destructive" onClick={refund} disabled={busy}>
            {busy ? (
              <>
                <Spinner /> Refunding…
              </>
            ) : (
              `Refund ${amount}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
