"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import type { AttributeDefinitionFormValues } from "./attribute-definition-form.schema";
import { AttributeInputField } from "./attribute-input-field";
import { AttributeCheckboxField } from "./attribute-checkbox-field";
import { AttributeOptionsEditor } from "./attribute-options-editor";

export function AttributeValidationFields() {
  const { control } = useFormContext<AttributeDefinitionFormValues>();
  const type = useWatch({ control, name: "dataType" });
  return (
    <section className="grid grid-cols-1 gap-5 rounded-xl border border-border bg-card p-5 sm:p-6">
      <h2 className="text-xl font-semibold">{labels.validation}</h2>
      {type === "TEXT" && (
        <>
          <AttributeCheckboxField name="multiline" label={labels.multiline} />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <AttributeInputField
              name="validation.minLength"
              label={labels.validationLabels.minLength}
              type="number"
            />
            <AttributeInputField
              name="validation.maxLength"
              label={labels.validationLabels.maxLength}
              type="number"
            />
          </div>
        </>
      )}
      {type === "NUMBER" && (
        <>
          <p className="text-sm text-muted-foreground">{labels.numericHint}</p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <AttributeInputField name="validation.min" label={labels.validationLabels.min} />
            <AttributeInputField name="validation.max" label={labels.validationLabels.max} />
            <AttributeInputField name="unitTh" label={labels.unitTh} />
            <AttributeInputField name="unitEn" label={labels.unitEn} />
          </div>
          <AttributeCheckboxField
            name="validation.integer"
            label={labels.validationLabels.integer}
          />
        </>
      )}
      {type === "DATE" && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AttributeInputField
            name="validation.min"
            label={labels.validationLabels.min}
            type="date"
          />
          <AttributeInputField
            name="validation.max"
            label={labels.validationLabels.max}
            type="date"
          />
        </div>
      )}
      {type.endsWith("SELECT") && <AttributeOptionsEditor />}
      {type === "MULTI_SELECT" && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <AttributeInputField
            name="validation.minSelected"
            label={labels.validationLabels.minSelected}
            type="number"
          />
          <AttributeInputField
            name="validation.maxSelected"
            label={labels.validationLabels.maxSelected}
            type="number"
          />
        </div>
      )}
      {type === "BOOLEAN" && <p className="text-muted-foreground">{labels.noValidation}</p>}
    </section>
  );
}
