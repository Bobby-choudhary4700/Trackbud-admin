import { useEffect, useRef, useState } from "react";
import { PAGE_SANDBOX } from "@/lib/page-sandbox";
import { cn } from "@/lib/utils";

type FrameMessage = { type: "wc:ready" } | { type: "wc:scroll"; y: number };

function asFrameMessage(value: unknown): FrameMessage | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as { type?: unknown; y?: unknown };
  if (v.type === "wc:ready") return { type: "wc:ready" };
  if (v.type === "wc:scroll" && typeof v.y === "number")
    return { type: "wc:scroll", y: v.y };
  return null;
}

/**
 * Shows a rendered design page (an HTML string from the API) in a sandboxed
 * `srcdoc` iframe. Updates load into a second, hidden iframe and swap in once
 * ready at the same scroll position, so typing in the editor doesn't flash
 * or jump. Pages announce "ready" and their scroll position through the
 * preview script the API adds (`wc:ready`, `wc:scroll`).
 */
export function SandboxedPage({
  html,
  title,
  className,
}: {
  html: string;
  title: string;
  className?: string;
}) {
  const frames = useRef<(HTMLIFrameElement | null)[]>([null, null]);
  const scrollY = useRef(0);
  const [docs, setDocs] = useState<[string, string | null]>([html, null]);
  const [active, setActive] = useState<0 | 1>(0);
  const [shown, setShown] = useState(html);

  // A new page: load it into the hidden frame (adjusting state on a prop change).
  if (html !== shown) {
    setShown(html);
    const hidden = active === 0 ? 1 : 0;
    setDocs((prev) => {
      const next: [string, string | null] = [prev[0], prev[1]];
      next[hidden] = html;
      return next;
    });
  }

  useEffect(() => {
    const hidden = active === 0 ? 1 : 0;
    let swap: ReturnType<typeof setTimeout> | undefined;
    function onMessage(event: MessageEvent) {
      const message = asFrameMessage(event.data);
      if (!message) return;
      const from = frames.current.findIndex(
        (f) => f !== null && f.contentWindow === event.source,
      );
      if (from === -1) return;
      if (message.type === "wc:scroll" && from === active) {
        scrollY.current = message.y;
      } else if (message.type === "wc:ready" && from === hidden) {
        frames.current[hidden]?.contentWindow?.postMessage(
          { type: "wc:restore-scroll", y: scrollY.current },
          "*",
        );
        // Give the page a moment to apply the scroll before it's shown.
        swap = setTimeout(() => setActive(hidden), 60);
      }
    }
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      clearTimeout(swap);
    };
  }, [active]);

  return (
    <div className={cn("relative", className)}>
      {docs.map((doc, i) =>
        doc === null ? null : (
          <iframe
            key={i}
            ref={(el) => {
              frames.current[i] = el;
            }}
            srcDoc={doc}
            sandbox={PAGE_SANDBOX}
            title={title}
            aria-hidden={i !== active}
            tabIndex={i === active ? undefined : -1}
            className={cn(
              "absolute inset-0 size-full bg-background",
              i !== active && "invisible",
            )}
          />
        ),
      )}
    </div>
  );
}
