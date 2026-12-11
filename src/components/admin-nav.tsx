import { useLocation } from "react-router";
import { type TabLink, TabNavLinks } from "@/components/tab-nav";

const LINKS: readonly TabLink[] = [
  { href: "/", label: "Overview", shortLabel: "Home", exact: true },
  { href: "/orders", label: "Orders" },
  { href: "/users", label: "Customers", shortLabel: "Users" },
  { href: "/templates", label: "Designs" },
  { href: "/invitations", label: "Links" },
  { href: "/activity", label: "Activity", shortLabel: "Log" },
];

/** The admin tabs, with the current section highlighted. */
export function AdminNav() {
  const { pathname } = useLocation();
  return <TabNavLinks label="Admin" links={LINKS} pathname={pathname} />;
}
