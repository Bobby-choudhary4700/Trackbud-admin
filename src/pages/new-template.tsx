import { Suspense } from "react";
import { AdminLoading } from "@/components/admin-loading";
import { AdminHeader } from "@/components/admin-ui";
import { NewTemplateForm } from "@/components/new-template-form";
import type { AdminTemplates } from "@/lib/api/types";
import { useApi } from "@/lib/api/query";

export function NewTemplatePage() {
  return (
    <div className="flex flex-col gap-6">
      <AdminHeader
        title="New design"
        back={{ href: "/templates", label: "Designs" }}
      />
      <p className="max-w-3xl text-sm text-muted-foreground">
        A design is one HTML page with a manifest that lists its editable
        fields. Check it to see any problems and a preview, then create it. It
        starts hidden: upload its images and fonts, then make it visible.
      </p>
      <Suspense fallback={<AdminLoading label="Loading…" />}>
        <Form />
      </Suspense>
    </div>
  );
}

function Form() {
  const data = useApi<AdminTemplates>("/admin/templates");
  return <NewTemplateForm categories={data.categories} />;
}
