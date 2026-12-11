import { z } from "zod";
import { apiFetch } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

export interface SaveTemplateState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

const formSchema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(80),
  description: z
    .string()
    .trim()
    .min(10, "At least 10 characters")
    .max(600, "At most 600 characters"),
  category: z.string().min(1),
  tags: z.string().max(400),
  price: z
    .string()
    .trim()
    .regex(/^\d{1,6}(\.\d{1,2})?$/, "A price in rupees, like 1499 or 999.50"),
  sortOrder: z.coerce.number().int().min(-1000).max(1000),
  isActive: z.literal("on").optional(),
  seoTitle: z.string().trim().max(70, "At most 70 characters"),
  seoDescription: z.string().trim().max(160, "At most 160 characters"),
});

/**
 * Saves a design's catalog fields (the form action of TemplateForm). The API
 * then asks the website to drop its cached catalog, so the new name or price
 * shows on the public pages at once.
 */
export async function saveTemplate(
  id: string,
  _prev: SaveTemplateState,
  formData: FormData,
): Promise<SaveTemplateState> {
  const parsed = formSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
      ),
    };
  }
  const f = parsed.data;
  try {
    await apiFetch(`/admin/templates/${id}`, {
      method: "PATCH",
      body: {
        name: f.name,
        description: f.description,
        category: f.category,
        tags: f.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        // Rupees → paise without floating-point surprises ("999.5" → 99950).
        priceInPaise: rupeesToPaise(f.price),
        sortOrder: f.sortOrder,
        isActive: f.isActive === "on",
        seoTitle: f.seoTitle || null,
        seoDescription: f.seoDescription || null,
      },
    });
  } catch (err) {
    if (!(err instanceof ApiError)) {
      return {
        status: "error",
        message: "Couldn't reach the server. Please try again.",
      };
    }
    return {
      status: "error",
      message:
        err.status === 401 || err.status === 403
          ? "Your session has expired or you're no longer an admin. Sign in again."
          : err.message || "Couldn't save the changes.",
      fieldErrors: Object.fromEntries(
        err.detailIssues.map((d) => [
          d.path === "priceInPaise" ? "price" : d.path.split(".")[0],
          d.message,
        ]),
      ),
    };
  }
  return {
    status: "saved",
    message: "Saved. The catalog shows the change now.",
  };
}

export function rupeesToPaise(value: string): number {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}
