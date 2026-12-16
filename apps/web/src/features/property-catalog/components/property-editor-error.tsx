"use client";
import Link from "next/link";
import { useTransition } from "react";
import { Button } from "@46/ui/button";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { propertyCatalogPath } from "../property-catalog-routes";
export function PropertyEditorError({
  retry,
  heading = labels.edit,
}: {
  retry: () => void;
  heading?: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <BackOfficeWorkspace active="properties">
      <section className="grid max-w-2xl gap-4" aria-busy={pending}>
        <h1 className="text-3xl font-semibold">{heading}</h1>
        <p role="alert">{labels.unavailable}</p>
        <Button variant="outline" disabled={pending} onClick={() => startTransition(() => retry())}>
          {pending ? labels.loadingEditor : labels.retry}
        </Button>
        <Link
          href={propertyCatalogPath}
          prefetch={false}
          className="inline-flex min-h-11 items-center underline"
        >
          {labels.back}
        </Link>
      </section>
    </BackOfficeWorkspace>
  );
}
