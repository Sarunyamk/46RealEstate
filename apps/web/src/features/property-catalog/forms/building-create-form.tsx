"use client";
import { useEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@46/ui/button";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { signInPath } from "@/features/identity/back-office-routes";
import { buildingMessages as labels } from "@/i18n/messages/back-office/building.th";
import { buildingsPath, buildingListPath } from "../building-routes";
import { buildingFormSchema, buildingCreateRequest } from "./building-form.schema";
import { CatalogContextNameField } from "./catalog-context-name-field";
import { BuildingProjectPicker } from "./building-project-picker";
import type { CatalogReferencePage } from "./catalog-reference.schema";
export function BuildingCreateForm({ projects }: { projects: CatalogReferencePage }) {
  const router = useRouter(),
    notice = useRef<HTMLParagraphElement>(null);
  const [pickerBusy, setPickerBusy] = useState(false);
  const { pending, error, submit, clearError } = useAuthAction((status) => {
    if (status === 401) router.replace(signInPath);
    if (status === 403) return "forbidden";
    if (status === 404 || status === 409) return "staleProject";
  });
  const form = useForm({
    resolver: zodResolver(buildingFormSchema),
    defaultValues: { nameTh: "", nameEn: "", projectId: "" },
  });
  useEffect(() => {
    if (error) notice.current?.focus();
  }, [error]);
  return (
    <FormProvider {...form}>
      <form
        action="/api/buildings"
        method="post"
        noValidate
        aria-busy={pending}
        className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        onSubmit={form.handleSubmit((values) =>
          pickerBusy
            ? undefined
            : submit(
                "/api/buildings",
                buildingListPath({ created: true }),
                {
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(buildingCreateRequest(values)),
                },
                201,
              ),
        )}
      >
        <p className="rounded-lg border border-border bg-muted p-3 text-sm">{labels.codeHint}</p>
        <fieldset disabled={pending} className="grid gap-5">
          {(["nameTh", "nameEn"] as const).map((name) => (
            <CatalogContextNameField
              key={name}
              name={name}
              label={labels[name]}
              idPrefix="building"
            />
          ))}
          <BuildingProjectPicker
            initial={projects}
            onBusyChange={setPickerBusy}
            onReload={clearError}
          />
        </fieldset>
        {error && (
          <p
            ref={notice}
            role="alert"
            tabIndex={-1}
            className="text-sm text-destructive focus-visible:outline-2 focus-visible:outline-ring"
          >
            {error === "unavailable" ? labels.saveUnconfirmed : labels[error]}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || pickerBusy}>
            {pending ? labels.pending : labels.submit}
          </Button>
          {pending ? (
            <span className="text-sm text-muted-foreground">{labels.back}</span>
          ) : (
            <Link
              href={buildingsPath}
              prefetch={false}
              className="inline-flex min-h-11 items-center text-sm underline"
            >
              {labels.back}
            </Link>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
