import { propertyAttributeMessages as labels } from "@/i18n/messages/back-office/property-attributes.th";
import type { PropertyAttributeViewItem } from "../schemas/property-attribute-view.schema";
import { formatPropertyAttributeValue } from "../property-attribute-presentation";
import { catalogDates } from "../property-catalog-presentation";

export function PropertyAttributeCard({ item }: { item: PropertyAttributeViewItem }) {
  const version = item.definitionVersion;
  return (
    <article className="grid min-w-0 content-start gap-4 rounded-xl border border-border bg-card p-5 sm:p-6">
      <header className="grid gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold wrap-anywhere">{version.labelTh}</h2>
          {item.deprecated ? (
            <span className="rounded-md bg-muted px-2 py-1 text-sm text-muted-foreground">
              {labels.deprecated}
            </span>
          ) : (
            version.isRequired && (
              <span className="rounded-md bg-muted px-2 py-1 text-sm text-muted-foreground">
                {labels.required}
              </span>
            )
          )}
        </div>
        {version.helpTh && (
          <p className="text-sm whitespace-pre-wrap text-muted-foreground wrap-anywhere">
            {version.helpTh}
          </p>
        )}
      </header>
      <dl className="grid gap-2">
        <dt className="sr-only">{version.labelTh}</dt>
        <dd className="rounded-lg bg-muted/50 p-4 text-base leading-relaxed whitespace-pre-wrap wrap-anywhere">
          <span>{formatPropertyAttributeValue(item)}</span>
          {item.currentValue && version.unitTh && (
            <span className="ml-2 text-sm text-muted-foreground">{version.unitTh}</span>
          )}
        </dd>
      </dl>
      <p className="text-sm text-muted-foreground">
        {item.currentValue ? labels.savedVersion : labels.currentVersion} {version.version}
      </p>
      {item.deprecated && <p className="text-sm text-muted-foreground">{labels.deprecatedHint}</p>}
      {item.newerVersion && (
        <div className="grid gap-1 rounded-lg border border-border p-3 text-sm">
          <p className="font-medium">
            {labels.newerVersion} {item.newerVersion.version}
          </p>
          <p className="text-muted-foreground">{labels.newerHint}</p>
        </div>
      )}
      {item.currentValue && (
        <dl className="grid gap-2 border-t border-border pt-4 text-sm">
          <div>
            <dt className="text-muted-foreground">{labels.creator}</dt>
            <dd className="wrap-anywhere">{item.currentValue.createdByName}</dd>
          </div>
          {[
            { label: labels.createdAt, date: item.currentValue.createdAt },
            { label: labels.updatedAt, date: item.currentValue.updatedAt },
          ].map((row) => (
            <div key={row.label}>
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd>
                <time dateTime={row.date}>{catalogDates.format(new Date(row.date))}</time>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
