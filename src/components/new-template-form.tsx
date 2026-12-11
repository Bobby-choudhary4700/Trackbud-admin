import { useRouter } from "@/lib/router";
import { startTransition, useState } from "react";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { TemplateCheckResult } from "@/lib/api/types";
import { apiFetch } from "@/lib/api/client";
import { ApiError, userMessage } from "@/lib/api/errors";
import { slugify } from "@/lib/slugify";
import { TemplateWorkbench } from "./template-workbench";

interface Catalog {
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string;
  price: string;
}

const empty: Catalog = {
  slug: "",
  name: "",
  description: "",
  category: "",
  tags: "",
  price: "",
};

/**
 * Adds a design: paste or open its HTML, check and preview it, fill in the
 * catalog details, create. New designs start hidden, so assets can be
 * uploaded and the design reviewed before customers see it.
 */
export function NewTemplateForm({
  categories,
}: {
  categories: { slug: string; label: string }[];
}) {
  // Pages stay alive in the background after navigating away (Cache
  // Components), so after a create the whole form is remounted empty; coming
  // back to "Add a design" then shows a fresh form, not the last one, busy.
  const [round, setRound] = useState(0);
  return (
    <NewTemplateFormBody
      key={round}
      categories={categories}
      onCreated={() => setRound((r) => r + 1)}
    />
  );
}

function NewTemplateFormBody({
  categories,
  onCreated,
}: {
  categories: { slug: string; label: string }[];
  onCreated: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Catalog>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof Catalog, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Fill blank catalog fields from the page's manifest, if it has them.
  function prefill(result: TemplateCheckResult) {
    const m = result.manifest;
    if (!m) return;
    setForm((f) => ({
      name: f.name || m.name || "",
      slug: f.slug || slugify(m.name ?? ""),
      description: f.description || m.description || "",
      category: f.category || m.category || "",
      tags: f.tags || m.tags.join(", "),
      price:
        f.price ||
        (m.priceInPaise === null ? "" : String(m.priceInPaise / 100)),
    }));
  }

  async function create(html: string) {
    const problems = validate(form);
    setErrors(problems);
    if (Object.keys(problems).length > 0) return;
    setBusy(true);
    setError(null);
    try {
      const created = await apiFetch<{ id: string }>("/admin/templates", {
        method: "POST",
        body: {
          html,
          slug: form.slug.trim(),
          name: form.name.trim(),
          description: form.description.trim(),
          category: form.category,
          tags: form.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          priceInPaise: rupeesToPaise(form.price.trim()),
        },
      });
      // One transition: the form resets as the next page takes over.
      startTransition(() => {
        router.push(`/templates/${created.id}`);
        onCreated();
      });
    } catch (err) {
      if (err instanceof ApiError) {
        const fields = Array.isArray(err.details)
          ? (err.details as { path: string; message: string }[])
          : [];
        setErrors(
          Object.fromEntries(
            fields
              .filter((d) => d.path !== "html")
              .map((d) => [
                d.path === "priceInPaise" ? "price" : d.path.split(".")[0],
                d.message,
              ]),
          ),
        );
      }
      setError(userMessage(err));
      setBusy(false);
    }
  }

  return (
    <TemplateWorkbench
      initialHtml=""
      onChecked={prefill}
      actions={({ html, check }) => (
        <div className="mt-4 flex flex-col gap-6 rounded-xl border p-5">
          <div>
            <h2 className="font-heading text-2xl font-semibold">
              Catalog details
            </h2>
            <p className="text-sm text-muted-foreground">
              Filled in from the page&apos;s manifest when it has them. You can
              change all of these later, except the slug.
            </p>
          </div>
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                id="name"
                label="Name"
                value={form.name}
                error={errors.name}
                onChange={(v) => set("name", v)}
                maxLength={80}
              />
              <TextField
                id="slug"
                label="Slug"
                hint="The catalog address: /templates/<slug>. Lowercase letters, numbers and hyphens."
                value={form.slug}
                error={errors.slug}
                onChange={(v) => set("slug", v.toLowerCase())}
                maxLength={60}
              />
            </div>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                maxLength={600}
                rows={3}
                aria-invalid={!!errors.description}
              />
              {errors.description && (
                <FieldError>{errors.description}</FieldError>
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field data-invalid={!!errors.category}>
                <FieldLabel htmlFor="category">Category</FieldLabel>
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  aria-invalid={!!errors.category}
                  className="h-9 rounded-md border bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">Choose…</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
                {errors.category && <FieldError>{errors.category}</FieldError>}
              </Field>
              <TextField
                id="price"
                label="Price (₹)"
                value={form.price}
                error={errors.price}
                onChange={(v) => set("price", v)}
                inputMode="decimal"
              />
              <TextField
                id="tags"
                label="Tags"
                hint="Comma-separated"
                value={form.tags}
                error={errors.tags}
                onChange={(v) => set("tags", v)}
              />
            </div>
          </FieldGroup>
          {error && <FormAlert tone="error">{error}</FormAlert>}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={() => create(html)}
              disabled={busy || !check?.ok}
            >
              {busy && <Spinner />}
              Create hidden design
            </Button>
            {!check?.ok && (
              <span className="text-sm text-muted-foreground">
                Check the page first.
              </span>
            )}
          </div>
        </div>
      )}
    />
  );
}

function TextField({
  id,
  label,
  hint,
  value,
  error,
  onChange,
  ...rest
}: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
} & Omit<React.ComponentProps<typeof Input>, "id" | "value" | "onChange">) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...rest}
      />
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

function validate(f: Catalog): Record<string, string> {
  const e: Record<string, string> = {};
  if (f.name.trim().length < 2) e.name = "At least 2 characters";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug.trim()) || f.slug.length < 3)
    e.slug = "3–60 lowercase letters, numbers and single hyphens";
  if (f.description.trim().length < 10)
    e.description = "At least 10 characters";
  if (!f.category) e.category = "Choose a category";
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(f.price.trim()))
    e.price = "A price in rupees, like 1499 or 999.50";
  return e;
}

/** Rupees → paise without floating-point surprises ("999.5" → 99950). */
function rupeesToPaise(value: string): number {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
