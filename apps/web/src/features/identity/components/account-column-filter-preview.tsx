import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { Input } from "@46/ui/input";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";

export function AccountColumnFilterPreview({ labels }: { labels: BackOfficeMessages["accounts"] }) {
  const { columnFilterPreview } = labels;
  const fields = [
    { id: "account", label: columnFilterPreview.account, type: "search" },
    { id: "role", label: labels.role, options: Object.entries(labels.roles) },
    { id: "status", label: labels.statusLabel, options: Object.entries(labels.status) },
    { id: "created", label: labels.createdAt, type: "date" },
    { id: "updated", label: labels.updatedAt, type: "date" },
  ] as const;

  return (
    <details className="group rounded-xl border border-border bg-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        {columnFilterPreview.heading}
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rotate-45 border-e border-b group-open:rotate-225"
        />
      </summary>
      <div className="border-t border-border p-4">
        <p className="mb-4 text-sm text-muted-foreground">{columnFilterPreview.description}</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
          {fields.map((field) => {
            const id = `account-filter-preview-${field.id}`;
            return (
              <Field key={field.id} className="min-w-0 gap-2">
                <FieldLabel htmlFor={id}>{field.label}</FieldLabel>
                {"options" in field ? (
                  <NativeSelect id={id} className="w-full min-w-0" defaultValue="">
                    <NativeSelectOption value="">{labels.all}</NativeSelectOption>
                    {field.options.map(([value, label]) => (
                      <NativeSelectOption key={value} value={value}>
                        {label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                ) : (
                  <Input id={id} type={field.type} className="h-11" />
                )}
              </Field>
            );
          })}
        </div>
      </div>
    </details>
  );
}
