import { useSuspenseQueries } from "@tanstack/react-query";
import { type ReactNode, Suspense } from "react";
import { useParams } from "react-router";
import { AdminLoading } from "@/components/admin-loading";
import { AdminHeader } from "@/components/admin-ui";
import { DeleteTemplateButton } from "@/components/delete-template-button";
import { ReplaceHtmlPanel } from "@/components/replace-html-panel";
import { TemplateAssets } from "@/components/template-assets";
import { TemplateForm } from "@/components/template-form";
import { Badge } from "@/components/ui/badge";
import type { AdminTemplateDetail, AdminTemplates } from "@/lib/api/types";
import { apiQueryOrNull } from "@/lib/api/query";
import { siteUrl } from "@/lib/invite-url";
import { NotFound } from "@/pages/not-found";

export function TemplatePage() {
  return (
    <Suspense fallback={<AdminLoading label="Loading the design…" />}>
      <Template />
    </Suspense>
  );
}

function Template() {
  const { id = "" } = useParams();
  // Both reads start together.
  const [{ data: template }, { data: list }] = useSuspenseQueries({
    queries: [
      apiQueryOrNull<AdminTemplateDetail>(`/admin/templates/${id}`),
      apiQueryOrNull<AdminTemplates>("/admin/templates"),
    ],
  });
  if (!template || !list) return <NotFound what="design" />;

  return (
    <div className="flex flex-col gap-10">
      <AdminHeader
        title={template.name}
        back={{ href: "/templates", label: "Designs" }}
      >
        <div className="flex items-center gap-3 text-sm">
          {template.isActive ? (
            <Badge variant="secondary">For sale</Badge>
          ) : (
            <Badge variant="outline">Hidden</Badge>
          )}
          {template.isActive && (
            <a
              href={siteUrl(`/templates/${template.slug}`)}
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              View in catalog
            </a>
          )}
        </div>
      </AdminHeader>

      <Section
        title="Catalog"
        description={`${template.paidOrders} paid orders · ${template.invitations} invitations use this design.`}
      >
        <div className="max-w-3xl">
          <TemplateForm template={template} categories={list.categories} />
        </div>
      </Section>

      <Section
        title="Files"
        description="Images, fonts and other files the page uses, referenced by name. thumbnail.webp is the catalog picture."
      >
        <div className="max-w-3xl">
          <TemplateAssets
            templateId={template.id}
            assets={template.assets}
            missing={template.missingAssets}
          />
        </div>
      </Section>

      <Section
        title="Page"
        description="The design's HTML. Changes reach every invitation using it as soon as you save, so a version that would break customers' content is refused."
      >
        <ReplaceHtmlPanel
          templateId={template.id}
          html={template.html}
          invitations={template.invitations}
        />
      </Section>

      {template.paidOrders === 0 && template.invitations === 0 && (
        <Section
          title="Delete"
          description="Only for designs nobody has bought. Designs with orders can be hidden instead (untick “For sale” above)."
        >
          <div>
            <DeleteTemplateButton
              templateId={template.id}
              name={template.name}
            />
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t pt-8">
      <div>
        <h2 className="font-heading text-2xl font-semibold">{title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}
