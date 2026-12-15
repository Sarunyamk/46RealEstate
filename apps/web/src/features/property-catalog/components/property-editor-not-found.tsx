import Link from "next/link";
import { BackOfficeWorkspace } from "@/features/identity/components/back-office-workspace";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { propertyCatalogPath } from "../property-catalog-routes";
export function PropertyEditorNotFound() {
  return (
    <BackOfficeWorkspace active="properties">
      <section className="grid max-w-2xl gap-4">
        <h1 className="text-3xl font-semibold">{labels.missing}</h1>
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
