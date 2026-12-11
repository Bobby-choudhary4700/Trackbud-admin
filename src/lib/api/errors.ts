/** Mirrors the backend error format: { error: { code, message, details? } }. */
export interface ApiErrorBody {
  error: { code: string; message: string; details?: unknown };
}

export interface FieldIssue {
  path: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }

  /**
   * Field-level messages from any error that has them: VALIDATION_ERROR, and
   * errors like WRONG_PASSWORD or SAME_EMAIL that point at one field.
   */
  get detailIssues(): FieldIssue[] {
    if (!Array.isArray(this.details)) return [];
    return this.details.filter(
      (d): d is FieldIssue =>
        typeof d === "object" &&
        d !== null &&
        typeof (d as FieldIssue).path === "string" &&
        typeof (d as FieldIssue).message === "string",
    );
  }

  /** Field-level validation issues from a VALIDATION_ERROR response. */
  get fieldIssues(): FieldIssue[] {
    return this.code === "VALIDATION_ERROR" ? this.detailIssues : [];
  }
}

export async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as Partial<ApiErrorBody>;
    if (body.error?.code) {
      return new ApiError(
        res.status,
        body.error.code,
        body.error.message,
        body.error.details,
      );
    }
  } catch {
    // Not JSON: fall through to a generic error.
  }
  return new ApiError(
    res.status,
    res.status >= 500 ? "SERVER_ERROR" : "ERROR",
    res.status >= 500
      ? "Something went wrong on our side. Please try again."
      : "Request failed.",
  );
}

/** A message safe to show to users for any thrown value. */
export function userMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "We couldn't reach the server. Check your connection and try again.";
}
