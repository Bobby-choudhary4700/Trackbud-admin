import "@fontsource-variable/geist/wght.css";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "./index.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { AdminLoading } from "@/components/admin-loading";
import { PageErrorBoundary } from "@/components/error-boundary";
import { createQueryClient } from "@/lib/api/query";
import { router } from "./routes";

const queryClient = createQueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <PageErrorBoundary>
        <Suspense
          fallback={
            <div className="grid min-h-svh place-items-center">
              <AdminLoading label="Loading…" />
            </div>
          }
        >
          <RouterProvider router={router} />
        </Suspense>
      </PageErrorBoundary>
    </QueryClientProvider>
  </StrictMode>,
);
