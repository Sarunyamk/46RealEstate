"use client";

import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { NativeSelect } from "@46/ui/native-select";
import { NativeSelectOption } from "@46/ui/native-select-option";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import {
  attributeDataTypes,
  emptyAttributeOption,
  type AttributeDefinitionFormValues,
} from "./attribute-definition-form.schema";
import { AttributeInputField } from "./attribute-input-field";
import { AttributeCheckboxField } from "./attribute-checkbox-field";

export function AttributeGeneralFields({ editing = false }: { editing?: boolean }) {
  const { control, getValues, setValue } = useFormContext<AttributeDefinitionFormValues>();
  const isPublic = useWatch({ control, name: "isPublic" });
  return (
    <>
      <section className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">{labels.information}</h2>
        <AttributeInputField
          name="key"
          label={labels.key}
          hint={editing ? labels.immutable : labels.keyHint}
          required
          readOnly={editing}
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AttributeInputField name="labelTh" label={labels.labelTh} required />
          <AttributeInputField name="labelEn" label={labels.labelEn} required />
        </div>
        {editing ? (
          <Field aria-labelledby="attribute-dataType-label">
            <p id="attribute-dataType-label" className="text-sm font-medium">
              {labels.dataType}
            </p>
            <p
              id="attribute-dataType-readonly"
              className="rounded-lg border border-border bg-muted p-3"
            >
              {labels.dataTypes[getValues("dataType")]}
            </p>
            <p className="text-sm text-muted-foreground">{labels.immutable}</p>
          </Field>
        ) : (
          <Controller
            name="dataType"
            control={control}
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="attribute-dataType">{labels.dataType}</FieldLabel>
                <NativeSelect
                  {...field}
                  id="attribute-dataType"
                  className="w-full"
                  onChange={(event) => {
                    field.onChange(event);
                    if (event.target.value.endsWith("SELECT") && getValues("options").length === 0)
                      setValue("options", [emptyAttributeOption()], { shouldDirty: true });
                  }}
                >
                  {attributeDataTypes.map((type) => (
                    <NativeSelectOption key={type} value={type}>
                      {labels.dataTypes[type]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <p className="text-sm text-muted-foreground">{labels.typeHint}</p>
              </Field>
            )}
          />
        )}
        <AttributeCheckboxField name="isRequired" label={labels.required} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AttributeInputField name="helpTh" label={labels.helpTh} multiline />
          <AttributeInputField name="helpEn" label={labels.helpEn} multiline />
        </div>
      </section>
      <section className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 className="text-xl font-semibold">{labels.settings}</h2>
        <AttributeCheckboxField
          name="isPublic"
          label={labels.public}
          onValueChange={(checked) => {
            if (!checked)
              for (const name of ["isFilterable", "isSearchable", "isComparable"] as const)
                setValue(name, false);
          }}
        />
        <p className="text-sm text-muted-foreground">{labels.visibilityHint}</p>
        {isPublic && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(["isFilterable", "isSearchable", "isComparable"] as const).map((name, index) => (
              <AttributeCheckboxField
                key={name}
                name={name}
                label={[labels.filterable, labels.searchable, labels.comparable][index]!}
              />
            ))}
          </div>
        )}
        <AttributeInputField name="sortOrder" label={labels.sortOrder} type="number" />
      </section>
    </>
  );
}
