import { type FormEvent, type ReactNode, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { FormAlert } from "@/components/form-alert";
import { PageTitle } from "@/components/page-title";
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
import { SITE_NAME } from "@/lib/config";
import { siteUrl } from "@/lib/invite-url";
import { safeNextPath } from "@/lib/router";
import { useSession } from "@/lib/session";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-in with email and password. Admins are ordinary accounts with the
 * ADMIN role; Google sign-in isn't offered here, so an admin who signed up
 * with Google sets a password on the website first.
 */
export function LoginPage() {
  const [params] = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const user = useSession();
  const [error, setError] = useState<ReactNode>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [pending, setPending] = useState(false);

  // Already signed in as an admin: straight in.
  if (user?.role === "ADMIN") return <Navigate to={next} replace />;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const errors = {
      email: EMAIL.test(email) ? undefined : "Enter your email address",
      password: password ? undefined : "Enter your password",
    };
    setFieldErrors(errors);
    setError(null);
    if (errors.email || errors.password) return;

    setPending(true);
    try {
      await apiFetch("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      // A full page load, so nothing from a previous session survives.
      window.location.assign(next);
    } catch (err) {
      setPending(false);
      setError(
        err instanceof ApiError && err.code === "ACCOUNT_SUSPENDED"
          ? "This account has been suspended, so it can't sign in."
          : userMessage(err),
      );
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-8 px-4 py-12">
      <PageTitle title="Sign in" />
      <div className="flex flex-col gap-2 text-center">
        <p className="text-sm font-medium tracking-wide text-gold uppercase">
          {SITE_NAME}
        </p>
        <h1 className="font-heading text-4xl font-semibold text-primary">
          Admin sign-in
        </h1>
      </div>

      {user && (
        <FormAlert tone="error">
          {user.email} isn&apos;t an admin account. Sign in with an admin
          account instead.
        </FormAlert>
      )}
      {error && <FormAlert tone="error">{error}</FormAlert>}

      <form onSubmit={onSubmit} noValidate>
        <FieldGroup>
          <Field data-invalid={!!fieldErrors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid={!!fieldErrors.email}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
            />
            {fieldErrors.email && (
              <FieldError id="email-error">{fieldErrors.email}</FieldError>
            )}
          </Field>

          <Field data-invalid={!!fieldErrors.password}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              aria-invalid={!!fieldErrors.password}
              aria-describedby={
                fieldErrors.password ? "password-error" : "password-hint"
              }
            />
            {fieldErrors.password ? (
              <FieldError id="password-error">
                {fieldErrors.password}
              </FieldError>
            ) : (
              <FieldDescription id="password-hint">
                Forgot it, or signed up with Google?{" "}
                <a
                  href={siteUrl("/forgot-password")}
                  className="underline underline-offset-4 hover:text-foreground"
                >
                  Set a new password on the website
                </a>
                .
              </FieldDescription>
            )}
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </FieldGroup>
      </form>
    </main>
  );
}
