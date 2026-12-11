import Link from "next/link";
import { redirect } from "next/navigation";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { signInPath } from "@/features/identity/back-office-routes";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { readPropertyTypes } from "@/server/api/property-types";
import { createPropertyTypePath } from "../property-type-routes";
import { AttributeDefinitionForm } from "../forms/attribute-definition-form";
import {
  propertyTypeChoicePageSchema,
  PROPERTY_TYPE_PICKER_PAGE_SIZE,
} from "../forms/property-type-choice.schema";

export async function AttributeDefinitionCreateScreen() {
  const result = await readPropertyTypes({ page: 1, pageSize: PROPERTY_TYPE_PICKER_PAGE_SIZE });
  if (result.status === "signed-out") redirect(signInPath);
  const parsed =
    result.status === "ok" ? propertyTypeChoicePageSchema.safeParse(result.data) : undefined;
  const data = parsed?.success ? parsed.data : undefined;
  return (
    <BackOfficeWorkspace active="attributes">
      <section className="grid min-w-0 max-w-4xl gap-6">
        <header>
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl">{labels.create}</h1>
          <p className="mt-2 text-muted-foreground">{labels.description}</p>
        </header>
        {!data ? (
          <p role="alert" className="rounded-lg border border-border bg-card p-5">
            {result.status === "forbidden" ? labels.forbidden : labels.unavailable}
          </p>
        ) : data.items.length ? (
          <AttributeDefinitionForm types={data} />
        ) : (
          <div className="grid gap-3 rounded-lg border border-border bg-card p-5">
            <p>{labels.noTypes}</p>
            <Link href={createPropertyTypePath} prefetch={false} className="underline">
              {labels.addType}
            </Link>
          </div>
        )}
      </section>
    </BackOfficeWorkspace>
  );
}
