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
 * Deletes a design nobody has bought (a mistake or a test). The API refuses
 * designs with orders; those can only be hidden.
 */
export function DeleteTemplateButton({
  templateId,
  name,
}: {
  templateId: string;
  name: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await apiFetch(`/admin/templates/${templateId}`, { method: "DELETE" });
      setOpen(false);
      router.push("/templates");
    } catch (err) {
      setError(userMessage(err));
    } finally {
      // Reset even on success: this page may be kept alive after we leave it.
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
        Delete design
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            Delete {name}?
          </DialogTitle>
          <DialogDescription>
            The design, its page and all its uploaded files are deleted, and it
            leaves the catalog. This can&apos;t be undone.
          </DialogDescription>
        </DialogHeader>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" disabled={busy} />}>
            Cancel
          </DialogClose>
          <Button variant="destructive" onClick={remove} disabled={busy}>
            {busy ? (
              <>
                <Spinner /> Deleting…
              </>
            ) : (
              "Delete design"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
