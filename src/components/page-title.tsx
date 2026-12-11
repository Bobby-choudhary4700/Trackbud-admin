import { SITE_NAME } from "@/lib/config";

/** Sets the tab title ("Orders · Admin · Wedding Card"). React 19 hoists <title> into <head>. */
export function PageTitle({ title }: { title: string }) {
  return <title>{`${title} · Admin · ${SITE_NAME}`}</title>;
}
