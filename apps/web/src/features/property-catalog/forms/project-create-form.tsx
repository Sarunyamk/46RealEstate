"use client";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@46/ui/button";
import { useAuthAction } from "@/features/identity/hooks/use-auth-action";
import { signInPath } from "@/features/identity/back-office-routes";
import { projectMessages as labels } from "@/i18n/messages/back-office/project.th";
import { projectsPath, projectListPath } from "../project-routes";
import { projectFormSchema, projectCreateRequest } from "./project-form.schema";
import { ProjectNameField } from "./project-name-field";

export function ProjectCreateForm() {
  const router = useRouter(),
    notice = useRef<HTMLParagraphElement>(null);
  const { pending, error, submit } = useAuthAction((status) => {
    if (status === 401) router.replace(signInPath);
    if (status === 403) return "forbidden";
  });
  const form = useForm({
    resolver: zodResolver(projectFormSchema),
    defaultValues: { nameTh: "", nameEn: "" },
  });
  useEffect(() => {
    if (error) notice.current?.focus();
  }, [error]);
  return (
    <FormProvider {...form}>
      <form
        action="/api/projects"
        method="post"
        noValidate
        aria-busy={pending}
        className="grid gap-5 rounded-xl border border-border bg-card p-5 sm:p-6"
        onSubmit={form.handleSubmit((values) =>
          submit(
            "/api/projects",
            projectListPath({ created: true }),
            {
              headers: { "content-type": "application/json" },
              body: JSON.stringify(projectCreateRequest(values)),
            },
            201,
          ),
        )}
      >
        <p className="rounded-lg border border-border bg-muted p-3 text-sm">{labels.codeHint}</p>
        <fieldset disabled={pending} className="grid gap-5">
          {(["nameTh", "nameEn"] as const).map((name) => (
            <ProjectNameField key={name} name={name} label={labels[name]} />
          ))}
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
          <Button type="submit" disabled={pending}>
            {pending ? labels.pending : labels.submit}
          </Button>
          {pending ? (
            <span className="text-sm text-muted-foreground">{labels.back}</span>
          ) : (
            <Link
              className="inline-flex min-h-11 items-center text-sm underline"
              href={projectsPath}
              prefetch={false}
            >
              {labels.back}
            </Link>
          )}
        </div>
      </form>
    </FormProvider>
  );
}
