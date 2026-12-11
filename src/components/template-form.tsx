import { useQueryClient } from "@tanstack/react-query";
import { useActionState } from "react";
import { FormAlert } from "@/components/form-alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { AdminTemplate } from "@/lib/api/types";
import { saveTemplate, type SaveTemplateState } from "@/lib/save-template";

const initial: SaveTemplateState = { status: "idle" };

/** Catalog fields of one design. Saves through the API (see saveTemplate). */
export function TemplateForm({
  template,
  categories,
}: {
  template: AdminTemplate;
  categories: { slug: string; label: string }[];
}) {
  const queryClient = useQueryClient();
  const [state, action, pending] = useActionState(
    async (prev: SaveTemplateState, formData: FormData) => {
      const next = await saveTemplate(template.id, prev, formData);
      // Re-read the design (and the designs list) before the action ends:
      // React then resets the form to the saved values, not the old ones.
      if (next.status === "saved") {
        await queryClient.invalidateQueries({ queryKey: ["api"] });
      }
      return next;
    },
    initial,
  );
  const err = (name: string) => state.fieldErrors?.[name];
  const describe = (name: string, hint?: boolean) =>
    [hint && `${name}-hint`, err(name) && `${name}-error`]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      {state.status === "error" && state.message && (
        <FormAlert tone="error">{state.message}</FormAlert>
      )}
      {state.status === "saved" && (
        <FormAlert tone="success">{state.message}</FormAlert>
      )}

      <FieldGroup>
        <Field data-invalid={!!err("name")}>
          <FieldLabel htmlFor="name">Name</FieldLabel>
          <Input
            id="name"
            name="name"
            defaultValue={template.name}
            maxLength={80}
            required
            aria-invalid={!!err("name")}
            aria-describedby={describe("name")}
          />
          <FieldErrorText name="name" message={err("name")} />
        </Field>

        <Field data-invalid={!!err("description")}>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea
            id="description"
            name="description"
            defaultValue={template.description}
            rows={4}
            maxLength={600}
            required
            aria-invalid={!!err("description")}
            aria-describedby={describe("description")}
          />
          <FieldErrorText name="description" message={err("description")} />
        </Field>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={!!err("price")}>
            <FieldLabel htmlFor="price">Price (₹)</FieldLabel>
            <Input
              id="price"
              name="price"
              inputMode="decimal"
              defaultValue={(template.priceInPaise / 100).toString()}
              required
              aria-invalid={!!err("price")}
              aria-describedby={describe("price", true)}
            />
            <FieldDescription id="price-hint">
              Including taxes. Applies to checkouts started after saving.
            </FieldDescription>
            <FieldErrorText name="price" message={err("price")} />
          </Field>

          <Field data-invalid={!!err("category")}>
            <FieldLabel htmlFor="category">Category</FieldLabel>
            <select
              id="category"
              name="category"
              defaultValue={template.category}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-invalid={!!err("category")}
              aria-describedby={describe("category")}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
            <FieldErrorText name="category" message={err("category")} />
          </Field>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Field data-invalid={!!err("tags")}>
            <FieldLabel htmlFor="tags">Tags</FieldLabel>
            <Input
              id="tags"
              name="tags"
              defaultValue={template.tags.join(", ")}
              aria-invalid={!!err("tags")}
              aria-describedby={describe("tags", true)}
            />
            <FieldDescription id="tags-hint">
              Comma-separated. Used by catalog search.
            </FieldDescription>
            <FieldErrorText name="tags" message={err("tags")} />
          </Field>

          <Field data-invalid={!!err("sortOrder")}>
            <FieldLabel htmlFor="sortOrder">Sort order</FieldLabel>
            <Input
              id="sortOrder"
              name="sortOrder"
              type="number"
              step={1}
              defaultValue={template.sortOrder}
              aria-invalid={!!err("sortOrder")}
              aria-describedby={describe("sortOrder", true)}
            />
            <FieldDescription id="sortOrder-hint">
              Lower numbers appear first in the catalog.
            </FieldDescription>
            <FieldErrorText name="sortOrder" message={err("sortOrder")} />
          </Field>
        </div>

        <Field orientation="horizontal">
          <Checkbox
            id="isActive"
            name="isActive"
            value="on"
            defaultChecked={template.isActive}
            aria-describedby="isActive-hint"
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor="isActive">For sale</FieldLabel>
            <FieldDescription id="isActive-hint">
              Hidden designs leave the catalog and can&apos;t be bought.
              Invitations already made with them keep working.
            </FieldDescription>
          </div>
        </Field>

        <Field data-invalid={!!err("seoTitle")}>
          <FieldLabel htmlFor="seoTitle">Search title (optional)</FieldLabel>
          <Input
            id="seoTitle"
            name="seoTitle"
            defaultValue={template.seoTitle ?? ""}
            maxLength={70}
            aria-invalid={!!err("seoTitle")}
            aria-describedby={describe("seoTitle", true)}
          />
          <FieldDescription id="seoTitle-hint">
            Up to 70 characters. Leave empty to use the name.
          </FieldDescription>
          <FieldErrorText name="seoTitle" message={err("seoTitle")} />
        </Field>

        <Field data-invalid={!!err("seoDescription")}>
          <FieldLabel htmlFor="seoDescription">
            Search description (optional)
          </FieldLabel>
          <Textarea
            id="seoDescription"
            name="seoDescription"
            defaultValue={template.seoDescription ?? ""}
            rows={2}
            maxLength={160}
            aria-invalid={!!err("seoDescription")}
            aria-describedby={describe("seoDescription", true)}
          />
          <FieldDescription id="seoDescription-hint">
            Up to 160 characters. Leave empty to use the description.
          </FieldDescription>
          <FieldErrorText
            name="seoDescription"
            message={err("seoDescription")}
          />
        </Field>
      </FieldGroup>

      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? (
            <>
              <Spinner /> Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}

function FieldErrorText({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return <FieldError id={`${name}-error`}>{message}</FieldError>;
}
