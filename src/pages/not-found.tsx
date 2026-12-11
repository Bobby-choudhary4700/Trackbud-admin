import { Link } from "@/components/link";
import { PageTitle } from "@/components/page-title";

/** An unknown address, or an order/customer/link/design that doesn't exist. */
export function NotFound({ what = "page" }: { what?: string }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <PageTitle title="Not found" />
      <h1 className="font-heading text-4xl font-semibold text-primary">
        Not found
      </h1>
      <p className="text-muted-foreground">
        This {what} doesn&apos;t exist, or it has been deleted. The link may be
        mistyped.
      </p>
      <Link href="/" className="text-primary hover:underline">
        Back to the overview
      </Link>
    </div>
  );
}
