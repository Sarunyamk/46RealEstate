"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@46/ui/button";
import { Skeleton } from "@46/ui/skeleton";
import { signInPath } from "@/features/identity/back-office-routes";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { PropertyEditorMetadata } from "../components/property-editor-metadata";
import { PropertyEditorSnapshot } from "../components/property-editor-snapshot";
import { propertyEditorSchema, type PropertyEditorData } from "./property-editor.schema";
export function PropertyEditRecovery({
  propertyId,
  version,
  busy,
  onResolve,
}: {
  propertyId: string;
  version: number;
  busy: boolean;
  onResolve: (record: PropertyEditorData) => void;
}) {
  const router = useRouter(),
    inFlight = useRef(false),
    notice = useRef<HTMLParagraphElement>(null);
  const [pending, startTransition] = useTransition();
  const [latest, setLatest] = useState<PropertyEditorData>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (error || latest) notice.current?.focus();
  }, [error, latest]);
  function load() {
    if (inFlight.current || busy) return;
    inFlight.current = true;
    setLatest(undefined);
    setError("");
    startTransition(async () => {
      try {
        const response = await fetch(`/api/properties/${encodeURIComponent(propertyId)}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 401) {
          router.replace(signInPath);
          return;
        }
        if (!response.ok) {
          setError(
            response.status === 403
              ? labels.forbidden
              : response.status === 404
                ? labels.missing
                : labels.unavailable,
          );
          return;
        }
        const parsed = propertyEditorSchema.safeParse(await response.json());
        if (!parsed.success) {
          setError(labels.unavailable);
          return;
        }
        setLatest(parsed.data);
      } catch {
        setError(labels.unavailable);
      } finally {
        inFlight.current = false;
      }
    });
  }
  const sameVersion = latest?.version === version;
  return (
    <section
      className="grid gap-4 rounded-lg border border-border bg-muted/30 p-4"
      aria-busy={pending}
      aria-label={labels.loadLatest}
    >
      <p className="text-sm">{labels.recoveryHint}</p>
      <Button type="button" variant="outline" disabled={pending || busy} onClick={load}>
        {pending ? labels.loadingEditor : labels.loadLatest}
      </Button>
      {pending && <Skeleton className="h-20 w-full" />}
      {(error || latest) && (
        <p
          ref={notice}
          role={error ? "alert" : "status"}
          tabIndex={-1}
          className="text-sm focus-visible:outline-2 focus-visible:outline-ring"
        >
          {error || labels.latest}
        </p>
      )}
      {latest && (
        <>
          <PropertyEditorMetadata record={latest} />
          <PropertyEditorSnapshot record={latest} />
          <p className="text-sm text-muted-foreground">
            {sameVersion ? labels.resumeSameVersionHint : labels.useLatestHint}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={pending || busy}
            onClick={() => onResolve(latest)}
          >
            {sameVersion ? labels.resumeSameVersion : labels.useLatest}
          </Button>
        </>
      )}
    </section>
  );
}
