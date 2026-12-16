import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
import { propertyAttributeAdoptionMessages as labels } from "@/i18n/messages/back-office/property-attribute-adoption.th";
import { formatPropertyAttributeValue } from "../property-attribute-presentation";
import { PropertyAttributeRuleHints } from "./property-attribute-rule-hints";

export function PropertyAttributeVersionReview({
  item,
  removed,
}: {
  item: PropertyAttributeEditorItem;
  removed: string[];
}) {
  if (!item.newerVersion) return null;
  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { heading: labels.saved, definition: item.definitionVersion },
          { heading: labels.target, definition: item.newerVersion },
        ].map(({ heading, definition }) => (
          <section
            key={heading}
            aria-label={heading}
            className="grid min-w-0 content-start gap-2 rounded-lg border border-border bg-muted/30 p-4"
          >
            <h3 className="text-sm font-medium">
              {heading} · {labels.version} {definition.version}
            </h3>
            <p className="font-semibold wrap-anywhere">{definition.labelTh}</p>
            {definition.helpTh && (
              <p className="text-sm whitespace-pre-wrap text-muted-foreground wrap-anywhere">
                {definition.helpTh}
              </p>
            )}
            <PropertyAttributeRuleHints definition={definition} />
          </section>
        ))}
      </div>
      <div className="grid gap-1 rounded-lg border border-border p-4">
        <p className="text-sm text-muted-foreground">{labels.storedValue}</p>
        <p className="whitespace-pre-wrap wrap-anywhere">{formatPropertyAttributeValue(item)}</p>
      </div>
      {!!removed.length && (
        <div className="grid gap-1 rounded-lg border border-border p-4 text-sm">
          <p className="font-medium">
            {labels.removed}: {removed.join(" · ")}
          </p>
          <p className="text-muted-foreground">{labels.removedHint}</p>
        </div>
      )}
    </div>
  );
}
