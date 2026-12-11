import { Check, Copy, Trash2, Upload } from "lucide-react";
import { useRouter } from "@/lib/router";
import { useRef, useState } from "react";
import { FormAlert } from "@/components/form-alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { TemplateAsset } from "@/lib/api/types";
import { apiFetch } from "@/lib/api/client";
import { toApiError, userMessage } from "@/lib/api/errors";

const THUMBNAIL = /^thumbnail\.(webp|png|jpe?g|avif)$/i;

/** The file itself is the request body; the API checks the type by name. */
async function putAsset(templateId: string, name: string, file: File) {
  const send = () =>
    fetch(
      `/api/v1/admin/templates/${templateId}/assets/${encodeURIComponent(name)}`,
      {
        method: "PUT",
        credentials: "same-origin",
        headers: {
          "content-type": "application/octet-stream",
          accept: "application/json",
        },
        body: file,
      },
    );
  let res = await send();
  if (res.status === 401) {
    const refreshed = await fetch("/api/v1/auth/refresh", {
      method: "POST",
      credentials: "same-origin",
    });
    if (refreshed.ok) res = await send();
  }
  if (!res.ok) throw await toApiError(res);
}

/** "My Flower.PNG" → "My-Flower.PNG": names can't contain spaces. */
const assetName = (file: File) => file.name.trim().replace(/\s+/g, "-");

/**
 * A design's files: upload (several at once; the same name replaces a file),
 * copy the snippet that references one, delete. `thumbnail.*` is the catalog
 * picture.
 */
export function TemplateAssets({
  templateId,
  assets,
  missing,
}: {
  templateId: string;
  assets: TemplateAsset[];
  missing: string[];
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files];
    if (fileRef.current) fileRef.current.value = "";
    const failed: string[] = [];
    for (const file of list) {
      const name = assetName(file);
      setBusy(`Uploading ${name}…`);
      try {
        await putAsset(templateId, name, file);
      } catch (err) {
        failed.push(`${name}: ${userMessage(err)}`);
      }
    }
    setErrors(failed);
    setBusy(null);
    router.refresh();
  }

  async function remove(name: string) {
    setConfirming(null);
    setBusy(`Deleting ${name}…`);
    try {
      await apiFetch(
        `/admin/templates/${templateId}/assets/${encodeURIComponent(name)}`,
        { method: "DELETE" },
      );
      setErrors([]);
    } catch (err) {
      setErrors([`${name}: ${userMessage(err)}`]);
    } finally {
      setBusy(null);
      router.refresh();
    }
  }

  async function copy(name: string) {
    await navigator.clipboard.writeText(`{{ '${name}' | asset_url }}`);
    setCopied(name);
    setTimeout(() => setCopied((c) => (c === name ? null : c)), 1500);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => upload(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => fileRef.current?.click()}
          disabled={busy !== null}
        >
          {busy ? <Spinner /> : <Upload aria-hidden />}
          Upload files…
        </Button>
        <span role="status" className="text-sm text-muted-foreground">
          {busy ??
            "Images, fonts, audio, video, CSS and JS. Uploading a name that exists replaces it."}
        </span>
      </div>

      {errors.length > 0 && (
        <FormAlert tone="error">
          <ul className="list-disc pl-4">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </FormAlert>
      )}

      {missing.length > 0 && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
          The page uses files that aren&apos;t uploaded yet:{" "}
          <span className="font-mono">{missing.join(", ")}</span>
        </p>
      )}

      {assets.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No files yet. Upload <span className="font-mono">thumbnail.webp</span>{" "}
          (4:5, about 800×1000) for the catalog picture.
        </p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {assets.map((a) => (
            <li key={a.name} className="flex items-center gap-3 p-3">
              <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted text-[10px] text-muted-foreground uppercase">
                {a.mimeType.startsWith("image/") ? (
                  // Admin-only list of the design's own files; no optimisation needed.
                  <img
                    src={a.url}
                    alt=""
                    className="size-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  a.name.split(".").pop()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm">
                  {a.name}{" "}
                  {THUMBNAIL.test(a.name) && (
                    <Badge variant="secondary" className="ml-1 font-sans">
                      Catalog picture
                    </Badge>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {a.mimeType} · {(a.sizeBytes / 1024).toFixed(0)} KB
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => copy(a.name)}
                aria-label={`Copy the snippet for ${a.name}`}
              >
                {copied === a.name ? (
                  <Check aria-hidden />
                ) : (
                  <Copy aria-hidden />
                )}
                <span className="hidden sm:inline">
                  {copied === a.name ? "Copied" : "Snippet"}
                </span>
              </Button>
              {confirming === a.name ? (
                <div className="flex items-center gap-2">
                  <span className="hidden text-xs text-muted-foreground md:inline">
                    Live invitations using it lose it at once.
                  </span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => remove(a.name)}
                    disabled={busy !== null}
                  >
                    Delete
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirming(null)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirming(a.name)}
                  disabled={busy !== null}
                  aria-label={`Delete ${a.name}`}
                >
                  <Trash2 aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
