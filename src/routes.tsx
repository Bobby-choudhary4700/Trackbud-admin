import type { ComponentType } from "react";
import { createBrowserRouter } from "react-router";
import { AdminShell } from "@/components/admin-shell";
import { LoginPage } from "@/pages/login";
import { NotFound } from "@/pages/not-found";

/** Loads a page's code only when it's first opened (one chunk per page). */
function page<M>(load: () => Promise<M>, pick: (module: M) => ComponentType) {
  return async () => ({ Component: pick(await load()) });
}

/**
 * Every page of the admin app. Paths are the old /admin/* paths of the
 * website without the prefix (the website redirects old links here). Pages
 * load their own data (TanStack Query, suspending), so routes have no loaders.
 */
export const router = createBrowserRouter([
  { path: "/login", Component: LoginPage },
  {
    Component: AdminShell,
    children: [
      {
        index: true,
        lazy: page(
          () => import("@/pages/overview"),
          (m) => m.OverviewPage,
        ),
      },
      {
        path: "orders",
        lazy: page(
          () => import("@/pages/orders"),
          (m) => m.OrdersPage,
        ),
      },
      {
        path: "orders/:id",
        lazy: page(
          () => import("@/pages/order"),
          (m) => m.OrderPage,
        ),
      },
      {
        path: "users",
        lazy: page(
          () => import("@/pages/users"),
          (m) => m.UsersPage,
        ),
      },
      {
        path: "users/:id",
        lazy: page(
          () => import("@/pages/user"),
          (m) => m.UserPage,
        ),
      },
      {
        path: "templates",
        lazy: page(
          () => import("@/pages/templates"),
          (m) => m.TemplatesPage,
        ),
      },
      {
        path: "templates/new",
        lazy: page(
          () => import("@/pages/new-template"),
          (m) => m.NewTemplatePage,
        ),
      },
      {
        path: "templates/:id",
        lazy: page(
          () => import("@/pages/template"),
          (m) => m.TemplatePage,
        ),
      },
      {
        path: "invitations",
        lazy: page(
          () => import("@/pages/invitations"),
          (m) => m.InvitationsPage,
        ),
      },
      {
        path: "invitations/:id",
        lazy: page(
          () => import("@/pages/invitation"),
          (m) => m.InvitationPage,
        ),
      },
      {
        path: "activity",
        lazy: page(
          () => import("@/pages/activity"),
          (m) => m.ActivityPage,
        ),
      },
      {
        path: "account",
        lazy: page(
          () => import("@/pages/account"),
          (m) => m.AccountPage,
        ),
      },
      { path: "*", Component: NotFound },
    ],
  },
]);
