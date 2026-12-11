import { useRouter } from "@/lib/router";
import { useState } from "react";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api/client";
import { ApiError, userMessage } from "@/lib/api/errors";
import { TemplateWorkbench } from "./template-workbench";

/**
 * Replaces a design's page. The API refuses a version that would break
 * customers' invitations and lists them; that list is shown here.
 */
export function ReplaceHtmlPanel({
  templateId,
  html: savedHtml,
  invitations,
}: {
  templateId: string;
  html: string;
  invitations: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<
    | { tone: "success"; message: string }
    | {
        tone: "error";
        message: string;
        broken: { path: string; message: string }[];
      }
    | null
  >(null);

  async function save(html: string) {
    setBusy(true);
    setResult(null);
    try {
      await apiFetch(`/admin/templates/${templateId}/html`, {
        method: "PUT",
        body: { html },
      });
      setResult({
        tone: "success",
        message:
          invitations > 0
            ? `Saved. All ${invitations} invitations using this design show the new version now.`
            : "Saved.",
      });
      router.refresh();
    } catch (err) {
      const broken =
        err instanceof ApiError &&
        err.code === "TEMPLATE_INCOMPATIBLE" &&
        Array.isArray(err.details)
          ? (err.details as { path: string; message: string }[])
          : [];
      setResult({ tone: "error", message: userMessage(err), broken });
    } finally {
      setBusy(false);
    }
  }

  return (
    <TemplateWorkbench
      templateId={templateId}
      initialHtml={savedHtml}
      actions={({ html, check }) => (
        <div className="flex flex-col gap-3">
          {result && (
            <FormAlert tone={result.tone}>
              {result.message}
              {result.tone === "error" && result.broken.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-xs">
                  {result.broken.map((b) => (
                    <li key={b.path}>
                      <span className="font-mono">{b.path}</span>: {b.message}
                    </li>
                  ))}
                </ul>
              )}
            </FormAlert>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => save(html)}
              disabled={busy || !check?.ok || html === savedHtml}
            >
              {busy && <Spinner />}
              Save this version
            </Button>
            <span className="text-sm text-muted-foreground">
              {html === savedHtml
                ? "No changes."
                : !check?.ok
                  ? "Check the page before saving."
                  : invitations > 0
                    ? `Goes live at once for ${invitations} invitation${invitations === 1 ? "" : "s"}.`
                    : "Ready to save."}
            </span>
          </div>
        </div>
      )}
    />
  );
}
