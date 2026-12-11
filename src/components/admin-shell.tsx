import { LogOut, UserRound } from "lucide-react";
import { Suspense, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { AdminLoading } from "@/components/admin-loading";
import { AdminNav } from "@/components/admin-nav";
import { PageErrorBoundary } from "@/components/error-boundary";
import { Link } from "@/components/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SITE_NAME, SITE_URL } from "@/lib/config";
import { loginUrl } from "@/lib/router";
import { cn } from "@/lib/utils";
import { AdminProvider, signOut, useSession } from "@/lib/session";
import { LoginPage } from "@/pages/login";

/**
 * Every page behind sign-in. Signed-out visitors go to /login?next=…; a
 * signed-in account without the ADMIN role sees the sign-in page with an
 * explanation. The API checks the role again on every request.
 */
export function AdminShell() {
  const user = useSession();
  const location = useLocation();

  if (!user) {
    return (
      <Navigate to={loginUrl(location.pathname + location.search)} replace />
    );
  }
  if (user.role !== "ADMIN") return <LoginPage />;

  return (
    <AdminProvider value={user}>
      <div className="flex min-h-svh flex-col">
        <Header name={user.name} email={user.email} />
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6">
          <AdminNav />
          <PageErrorBoundary key={location.pathname}>
            <Suspense fallback={<AdminLoading label="Loading…" />}>
              <Outlet />
            </Suspense>
          </PageErrorBoundary>
        </main>
      </div>
    </AdminProvider>
  );
}

function Header({ name, email }: { name: string; email: string }) {
  const [pending, setPending] = useState(false);
  const { pathname } = useLocation();
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-baseline gap-2">
          <span className="font-heading text-2xl font-semibold text-primary">
            {SITE_NAME}
          </span>
          <span className="text-xs font-medium tracking-wide text-gold uppercase">
            Admin
          </span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-3">
          <a
            href={SITE_URL.toString()}
            className="text-sm text-muted-foreground hover:text-foreground max-sm:hidden"
          >
            Open the website
          </a>
          <Link
            href="/account"
            title={email}
            aria-current={pathname === "/account" ? "page" : undefined}
            className={cn(
              buttonVariants({ variant: "ghost" }),
              "max-w-56 text-muted-foreground aria-[current=page]:text-foreground",
            )}
          >
            <UserRound aria-hidden />
            <span className="sr-only">My account: </span>
            <span className="truncate max-md:hidden">{name}</span>
          </Link>
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setPending(true);
              void signOut();
            }}
          >
            {pending ? <Spinner /> : <LogOut aria-hidden />}
            {pending ? "Signing out…" : "Sign out"}
          </Button>
        </div>
      </div>
    </header>
  );
}
