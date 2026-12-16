"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Owned by this paged editor; no generic router/history replacement.
export function useAttributeNavigation(dirty: boolean, pending: boolean) {
  const router = useRouter(),
    bypass = useRef(false),
    action = useRef<(() => void) | null>(null),
    [open, setOpen] = useState(false);
  const ask = useCallback(
    (next: () => void) => {
      if (pending) return;
      if (!dirty) {
        next();
        return;
      }
      action.current = next;
      setOpen(true);
    },
    [dirty, pending],
  );
  const navigate = useCallback((href: string) => ask(() => router.push(href)), [ask, router]);
  const leave = useCallback((href: string) => {
    bypass.current = true;
    window.location.replace(href);
  }, []);
  useEffect(() => {
    if (!dirty && !pending) return;
    function unload(event: BeforeUnloadEvent) {
      if (!bypass.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    function click(event: MouseEvent) {
      if (
        bypass.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link =
        event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (
        !link ||
        link.target === "_blank" ||
        link.hasAttribute("download") ||
        link.href === location.href
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      ask(() => router.push(link.href));
    }
    function submit(event: SubmitEvent) {
      if (
        bypass.current ||
        !(event.target instanceof HTMLFormElement) ||
        event.target.id === "property-attribute-form" ||
        event.target.hasAttribute("data-property-attribute-editor-form")
      )
        return;
      const form = event.target,
        submitter = event.submitter;
      event.preventDefault();
      event.stopPropagation();
      ask(() => {
        bypass.current = true;
        form.requestSubmit(
          submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement
            ? submitter
            : undefined,
        );
      });
    }
    function traverse(event: NavigateEvent) {
      if (bypass.current || event.navigationType !== "traverse" || !event.cancelable) return;
      event.preventDefault();
      ask(() => {
        bypass.current = true;
        void window.navigation.traverseTo(event.destination.key);
      });
    }
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    document.addEventListener("submit", submit, true);
    window.navigation?.addEventListener("navigate", traverse);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
      document.removeEventListener("submit", submit, true);
      window.navigation?.removeEventListener("navigate", traverse);
    };
  }, [dirty, pending, ask, router]);
  return {
    open,
    navigate,
    leave,
    reload: () =>
      ask(() => {
        bypass.current = true;
        window.location.reload();
      }),
    close: () => {
      action.current = null;
      setOpen(false);
    },
    discard: () => {
      const next = action.current;
      action.current = null;
      setOpen(false);
      bypass.current = true;
      next?.();
    },
  };
}
