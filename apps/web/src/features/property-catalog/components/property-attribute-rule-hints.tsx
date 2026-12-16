import type { PropertyAttributeEditorVersion } from "../schemas/property-attribute-editor.schema";
import { propertyAttributeFormMessages as labels } from "@/i18n/messages/back-office/property-attribute-form.th";
import { propertyAttributeAdoptionMessages as adoptionLabels } from "@/i18n/messages/back-office/property-attribute-adoption.th";

export function PropertyAttributeRuleHints({
  definition,
}: {
  definition: PropertyAttributeEditorVersion;
}) {
  const rules = definition.validation;
  const terms = [
    [labels.minimum, rules.min],
    [labels.maximum, rules.max],
    [adoptionLabels.minLength, rules.minLength],
    [adoptionLabels.maxLength, rules.maxLength],
    [adoptionLabels.minSelected, rules.minSelected],
    [adoptionLabels.maxSelected, rules.maxSelected],
    [labels.unit, definition.unitTh],
  ].filter((term) => term[1] !== undefined);
  if (!terms.length && !rules.integer) return null;
  return (
    <div className="grid gap-1 text-sm text-muted-foreground">
      {terms.map(([label, value]) => (
        <p key={label}>
          {label}: {value}
        </p>
      ))}
      {rules.integer && <p>{labels.integer}</p>}
    </div>
  );
}
