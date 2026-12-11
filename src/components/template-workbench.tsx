import { CircleAlert, CircleCheck, FileUp, TriangleAlert } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import { FormAlert } from "@/components/form-alert";
import { SandboxedPage } from "@/components/sandboxed-page";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { TemplateCheckResult } from "@/lib/api/types";
import { apiFetch } from "@/lib/api/client";
import { userMessage } from "@/lib/api/errors";

/** The API refuses pages over 600 kB; check before sending. */
const MAX_HTML_BYTES = 600_000;

export interface WorkbenchState {
  html: string;
  /** The result for exactly this `html`, or null if it changed since. */
  check: TemplateCheckResult | null;
}

/**
 * Edit, check and preview a design's page. Nothing is saved here: the
 * `actions` render prop gets the current source and its check result and
 * decides what can be saved.
 */
export function TemplateWorkbench({
  templateId,
  initialHtml,
  onChecked,
  actions,
}: {
  /** Set for an existing design: the preview uses its uploaded assets. */
  templateId?: string;
  initialHtml: string;
  onChecked?: (result: TemplateCheckResult) => void;
  actions: (state: WorkbenchState) => ReactNode;
}) {
  const sourceId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [html, setHtml] = useState(initialHtml);
  const [checked, setChecked] = useState<{
    html: string;
    result: TemplateCheckResult;
  } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = checked?.html === html ? checked.result : null;
  const tooLarge = new Blob([html]).size > MAX_HTML_BYTES;

  async function run() {
    setBusy(true);
    setError(null);
    const source = html;
    try {
      const result = await apiFetch<TemplateCheckResult>(
        "/admin/templates/check",
        { method: "POST", body: { html: source, templateId } },
      );
      setChecked({ html: source, result });
      onChecked?.(result);
      if (result.ok) {
        const page = await apiFetch<{ html: string }>(
          "/admin/templates/preview",
          { method: "POST", body: { html: source, templateId } },
        );
        setPreview(page.html);
      }
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function openFile(file: File | undefined) {
    if (!file) return;
    setHtml(await file.text());
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={sourceId} className="text-sm font-medium">
            Page source (HTML)
          </label>
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".html,.htm,text/html"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => openFile(e.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              <FileUp aria-hidden /> Open file…
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={run}
              disabled={busy || !html.trim() || tooLarge}
            >
              {busy ? <Spinner /> : <CircleCheck aria-hidden />}
              Check and preview
            </Button>
          </div>
        </div>
        <textarea
          id={sourceId}
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          wrap="off"
          placeholder="Paste the design's HTML here, or open a file. See the backend's templates/README.md for the format."
          className="h-[28rem] w-full resize-y rounded-lg border bg-muted/30 p-3 font-mono text-xs leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <p className="text-xs text-muted-foreground">
          {(new Blob([html]).size / 1000).toFixed(1)} kB of 600 kB
          {tooLarge && " — too large. Move images and fonts into assets."}
        </p>

        {error && <FormAlert tone="error">{error}</FormAlert>}
        {check && <CheckReport result={check} />}
        {checked && !check && (
          <p className="text-sm text-muted-foreground">
            The source changed since the last check. Check it again before
            saving.
          </p>
        )}
        {actions({ html, check })}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Preview with the sample content</p>
        <div className="h-[44rem] overflow-hidden rounded-[1.75rem] border-8 border-foreground/90 bg-background">
          {preview ? (
            <SandboxedPage
              html={preview}
              title="Preview of the design"
              className="size-full"
            />
          ) : (
            <div className="grid size-full place-items-center p-8 text-center text-sm text-muted-foreground">
              Check the page to see it here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CheckReport({ result }: { result: TemplateCheckResult }) {
  if (!result.ok) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm"
      >
        <p className="flex items-center gap-2 font-medium text-destructive">
          <CircleAlert aria-hidden className="size-4" />
          {result.problems.length === 1
            ? "1 problem to fix"
            : `${result.problems.length} problems to fix`}
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {result.problems.map((p) => (
            <li key={p} className="break-words">
              {p}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const fields = result.manifest?.sections.flatMap((s) => s.fields) ?? [];
  return (
    <div className="flex flex-col gap-3">
      <div
        role="status"
        className="rounded-lg border border-emerald-600/30 bg-emerald-600/5 p-4 text-sm"
      >
        <p className="flex items-center gap-2 font-medium">
          <CircleCheck aria-hidden className="size-4 text-emerald-700" />
          The page is valid: {fields.length} fields in{" "}
          {result.manifest?.sections.length ?? 0} sections
          {result.assetNames.length > 0 &&
            `, ${result.assetNames.length} assets`}
          .
        </p>
        <details className="mt-2">
          <summary className="cursor-pointer text-muted-foreground">
            Fields the editor will show
          </summary>
          <ul className="mt-2 space-y-2">
            {result.manifest?.sections.map((s) => (
              <li key={s.label}>
                <span className="font-medium">{s.label}</span>
                <span className="block text-muted-foreground">
                  {s.fields
                    .map(
                      (f) => `${f.label}${f.required ? " *" : ""} (${f.type})`,
                    )
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </details>
      </div>
      {result.warnings.length > 0 && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlert aria-hidden className="size-4 text-amber-600" />
            Warnings
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
