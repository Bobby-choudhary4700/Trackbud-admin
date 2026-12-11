import { useQueryClient } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useState } from "react";
import { AdminHeader } from "@/components/admin-ui";
import { FormAlert } from "@/components/form-alert";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api/client";
import { ApiError, userMessage } from "@/lib/api/errors";
import { SESSION_KEY } from "@/lib/api/query";
import { useAdmin } from "@/lib/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8; // the API's passwordSchema
const MAX_PASSWORD = 128;

type Errors<F extends string> = Partial<Record<F, string>>;
type Status = { tone: "success" | "error"; text: ReactNode } | null;

/**
 * Puts an API error on the field it belongs to (the `details` of
 * VALIDATION_ERROR, WRONG_PASSWORD, SAME_EMAIL…, or `byCode` for errors
 * without details). Returns the field errors, and a message for above the
 * form when no field matched.
 */
function apiErrors<F extends string>(
  err: unknown,
  fields: readonly F[],
  byCode: Partial<Record<string, F>> = {},
): { fields: Errors<F>; message: string | null } {
  if (!(err instanceof ApiError)) {
    return { fields: {}, message: userMessage(err) };
  }
  const found: Errors<F> = {};
  for (const issue of err.detailIssues) {
    const field = fields.find((f) => f === issue.path);
    if (field && !found[field]) found[field] = issue.message;
  }
  const codeField = byCode[err.code];
  if (Object.keys(found).length === 0 && codeField) {
    found[codeField] = err.message;
  }
  return {
    fields: found,
    message: Object.keys(found).length > 0 ? null : err.message,
  };
}

function checkNewPassword(value: string): string | undefined {
  if (value.length < MIN_PASSWORD)
    return `Password must be at least ${MIN_PASSWORD} characters`;
  if (value.length > MAX_PASSWORD)
    return `Password must be at most ${MAX_PASSWORD} characters`;
  return undefined;
}

/**
 * The signed-in admin's own account: email and password. Uses the same API
 * endpoints as the website's dashboard (`/users/me/*`). Customers' accounts
 * are managed on their pages under Customers.
 */
export function AccountPage() {
  const admin = useAdmin();
  return (
    <>
      <AdminHeader title="My account" />
      <p className="-mt-4 text-sm text-muted-foreground">
        Signed in as <strong className="text-foreground">{admin.name}</strong> (
        {admin.email}).
      </p>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          id="email-heading"
          title="Email"
          description={
            <>
              Currently{" "}
              <strong className="text-foreground">{admin.email}</strong>. We
              send a link to the new address; your email changes when you open
              it.
            </>
          }
        >
          <ChangeEmailForm hasPassword={admin.hasPassword} />
        </Section>
        <Section
          id="password-heading"
          title={admin.hasPassword ? "Password" : "Set a password"}
          description={
            admin.hasPassword
              ? "Changing it signs you out on every other device, and we email you a notice."
              : "Your account was made with Google. Set a password to sign in to the admin with your email."
          }
        >
          <ChangePasswordForm hasPassword={admin.hasPassword} />
        </Section>
      </div>
    </>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="rounded-2xl border bg-card p-6">
      <h2 id={id} className="font-heading text-2xl font-semibold">
        {title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function ChangeEmailForm({ hasPassword }: { hasPassword: boolean }) {
  const [errors, setErrors] = useState<Errors<"newEmail" | "password">>({});
  const [status, setStatus] = useState<Status>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const newEmail = String(form.get("newEmail") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const found = {
      newEmail: EMAIL.test(newEmail)
        ? undefined
        : "Enter a valid email address",
      password:
        hasPassword && !password ? "Enter your current password" : undefined,
    };
    setErrors(found);
    setStatus(null);
    if (found.newEmail || found.password) return;

    setPending(true);
    try {
      await apiFetch("/users/me/email", {
        method: "POST",
        body: { newEmail, ...(hasPassword && { password }) },
      });
      formElement.reset();
      setStatus({
        tone: "success",
        text: (
          <>
            We sent a link to <strong>{newEmail}</strong>. Your email changes
            when you open it (within 24 hours). Until then, keep signing in with
            your current one.
          </>
        ),
      });
    } catch (err) {
      const shown = apiErrors(err, ["newEmail", "password"] as const, {
        EMAIL_TAKEN: "newEmail",
      });
      setErrors(shown.fields);
      if (shown.message) setStatus({ tone: "error", text: shown.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
      <FieldGroup>
        <Field data-invalid={!!errors.newEmail}>
          <FieldLabel htmlFor="new-email">New email</FieldLabel>
          <Input
            id="new-email"
            name="newEmail"
            type="email"
            autoComplete="email"
            aria-invalid={!!errors.newEmail}
            aria-describedby={errors.newEmail ? "new-email-error" : undefined}
          />
          {errors.newEmail && (
            <FieldError id="new-email-error">{errors.newEmail}</FieldError>
          )}
        </Field>
        {hasPassword && (
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="email-password">Current password</FieldLabel>
            <PasswordInput
              id="email-password"
              name="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={
                errors.password ? "email-password-error" : undefined
              }
            />
            {errors.password && (
              <FieldError id="email-password-error">
                {errors.password}
              </FieldError>
            )}
          </Field>
        )}
        <div>
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? "Sending…" : "Send confirmation link"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<
    Errors<"currentPassword" | "newPassword" | "confirmPassword">
  >({});
  const [status, setStatus] = useState<Status>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const currentPassword = String(form.get("currentPassword") ?? "");
    const newPassword = String(form.get("newPassword") ?? "");
    const confirmPassword = String(form.get("confirmPassword") ?? "");
    const found = {
      currentPassword:
        hasPassword && !currentPassword
          ? "Enter your current password"
          : undefined,
      newPassword: checkNewPassword(newPassword),
      confirmPassword:
        confirmPassword === newPassword ? undefined : "Passwords don't match",
    };
    setErrors(found);
    setStatus(null);
    if (found.currentPassword || found.newPassword || found.confirmPassword)
      return;

    setPending(true);
    try {
      await apiFetch("/users/me/password", {
        method: "POST",
        body: { newPassword, ...(hasPassword && { currentPassword }) },
      });
      formElement.reset();
      setStatus({
        tone: "success",
        text: hasPassword
          ? "Password changed. You've been signed out on your other devices."
          : "Password set. You can now sign in with your email and password.",
      });
      // "Has a password" changes after setting a first one.
      void queryClient.invalidateQueries({ queryKey: SESSION_KEY });
    } catch (err) {
      const shown = apiErrors(err, ["currentPassword", "newPassword"] as const);
      setErrors(shown.fields);
      if (shown.message) setStatus({ tone: "error", text: shown.message });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {status && <FormAlert tone={status.tone}>{status.text}</FormAlert>}
      <FieldGroup>
        {hasPassword && (
          <Field data-invalid={!!errors.currentPassword}>
            <FieldLabel htmlFor="current-password">Current password</FieldLabel>
            <PasswordInput
              id="current-password"
              name="currentPassword"
              autoComplete="current-password"
              aria-invalid={!!errors.currentPassword}
              aria-describedby={
                errors.currentPassword ? "current-password-error" : undefined
              }
            />
            {errors.currentPassword && (
              <FieldError id="current-password-error">
                {errors.currentPassword}
              </FieldError>
            )}
          </Field>
        )}
        <Field data-invalid={!!errors.newPassword}>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <PasswordInput
            id="new-password"
            name="newPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.newPassword}
            aria-describedby={
              errors.newPassword ? "new-password-error" : "new-password-hint"
            }
          />
          {errors.newPassword ? (
            <FieldError id="new-password-error">
              {errors.newPassword}
            </FieldError>
          ) : (
            <FieldDescription id="new-password-hint">
              At least {MIN_PASSWORD} characters.
            </FieldDescription>
          )}
        </Field>
        <Field data-invalid={!!errors.confirmPassword}>
          <FieldLabel htmlFor="confirm-password">
            Confirm new password
          </FieldLabel>
          <PasswordInput
            id="confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={
              errors.confirmPassword ? "confirm-password-error" : undefined
            }
          />
          {errors.confirmPassword && (
            <FieldError id="confirm-password-error">
              {errors.confirmPassword}
            </FieldError>
          )}
        </Field>
        <div>
          <Button type="submit" disabled={pending}>
            {pending
              ? "Saving…"
              : hasPassword
                ? "Change password"
                : "Set password"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
