import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";

export function AttributeDefinitionDetails({
  item,
}: {
  item: ListAttributeDefinitionsResponse["items"][number];
}) {
  const flags = [
    [labels.required, item.isRequired],
    [labels.multiline, item.multiline],
    [labels.filterable, item.isFilterable],
    [labels.searchable, item.isSearchable],
    [labels.comparable, item.isComparable],
  ] as const;
  const validation = Object.keys(labels.validationLabels)
    .map((key) => [key, item.validation[key]] as const)
    .filter(
      ([key, value]) =>
        Object.hasOwn(labels.validationLabels, key) &&
        ["string", "number", "boolean"].includes(typeof value),
    );
  return (
    <div className="grid w-68 max-w-full gap-4 rounded-lg border border-border bg-muted/40 p-4 text-sm whitespace-normal wrap-anywhere sm:w-76">
      <dl className="grid gap-2">
        {flags.map(([label, enabled]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd>{enabled ? labels.yes : labels.no}</dd>
          </div>
        ))}
        {item.helpTh && (
          <div>
            <dt className="text-muted-foreground">{labels.helpTh}</dt>
            <dd>{item.helpTh}</dd>
          </div>
        )}
        {item.helpEn && (
          <div>
            <dt className="text-muted-foreground">{labels.helpEn}</dt>
            <dd>{item.helpEn}</dd>
          </div>
        )}
        {item.unitTh && (
          <div>
            <dt className="text-muted-foreground">{labels.unit}</dt>
            <dd>
              {item.unitTh} / {item.unitEn}
            </dd>
          </div>
        )}
      </dl>
      {item.options.length > 0 && (
        <section>
          <h2 className="font-semibold">{labels.options}</h2>
          <ul className="mt-2 grid gap-2">
            {item.options.map((option) => (
              <li key={option.key}>
                {option.labelTh}
                <span className="block text-muted-foreground">{option.labelEn}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="font-semibold">{labels.validation}</h2>
        {validation.length ? (
          <dl className="mt-2 grid gap-2">
            {validation.map(([key, value]) => (
              <div key={key}>
                <dt className="text-muted-foreground">
                  {labels.validationLabels[key as keyof typeof labels.validationLabels]}
                </dt>
                <dd>
                  {typeof value === "boolean" ? (value ? labels.yes : labels.no) : String(value)}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-1 text-muted-foreground">{labels.noValidation}</p>
        )}
      </section>
    </div>
  );
}
