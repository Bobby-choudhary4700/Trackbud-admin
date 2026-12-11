import type { ComponentProps } from "react";
import { Link as RouterLink } from "react-router";

/**
 * A link to a page of this app (client-side navigation). Takes `href` like a
 * plain <a>. For other sites (the website, invitations) use a plain <a>.
 */
export function Link({
  href,
  ...props
}: Omit<ComponentProps<typeof RouterLink>, "to"> & { href: string }) {
  return <RouterLink to={href} {...props} />;
}
