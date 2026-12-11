import { Spinner } from "@/components/ui/spinner";

export function AdminLoading({ label }: { label: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-muted-foreground">
      <Spinner /> {label}
    </p>
  );
}
