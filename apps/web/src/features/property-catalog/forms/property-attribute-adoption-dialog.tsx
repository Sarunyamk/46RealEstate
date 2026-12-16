"use client";
import { useState } from "react";
import { useForm, useFormContext } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertDialog } from "@46/ui/alert-dialog";
import { AlertDialogTrigger } from "@46/ui/alert-dialog-trigger";
import { AlertDialogContent } from "@46/ui/alert-dialog-content";
import { AlertDialogTitle } from "@46/ui/alert-dialog-title";
import { AlertDialogDescription } from "@46/ui/alert-dialog-description";
import { AlertDialogCancel } from "@46/ui/alert-dialog-cancel";
import { Button } from "@46/ui/button";
import { Field } from "@46/ui/field";
import { FieldLabel } from "@46/ui/field-label";
import { FieldError } from "@46/ui/field-error";
import { propertyAttributeAdoptionMessages as labels } from "@/i18n/messages/back-office/property-attribute-adoption.th";
import type { PropertyAttributeEditorItem } from "../schemas/property-attribute-editor.schema";
import {
  propertyAttributeFormSchema,
  type PropertyAttributeFormValues,
} from "./property-attribute-form.schema";
import {
  attributeAdoptionTarget,
  attributeAdoptionDraft,
  removedAttributeChoices,
} from "./property-attribute-adoption";
import { PropertyAttributeInput } from "./property-attribute-input";
import { PropertyAttributeVersionReview } from "../components/property-attribute-version-review";

export function PropertyAttributeAdoptionDialog({
  item,
  index,
  busy,
}: {
  item: PropertyAttributeEditorItem;
  index: number;
  busy: boolean;
}) {
  const parent = useFormContext<PropertyAttributeFormValues>(),
    target = attributeAdoptionTarget(item);
  const [open, setOpen] = useState(false),
    [removed, setRemoved] = useState<string[]>([]);
  // Review has independent state; Cancel never writes into the page draft.
  const review = useForm<PropertyAttributeFormValues>({
    resolver: zodResolver(propertyAttributeFormSchema(target ? [target] : [])),
    defaultValues: { entries: [] },
  });
  const error = review.formState.errors.entries?.[0]?.value,
    id = `attribute-adoption-value-${index}`;
  if (!target) return null;
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (next) {
          const draft = parent.getValues(`entries.${index}`);
          review.reset(attributeAdoptionDraft(item, draft));
          setRemoved(removedAttributeChoices(item, draft));
        }
        setOpen(next);
      }}
    >
      <AlertDialogTrigger disabled={busy} render={<Button type="button" variant="outline" />}>
        {labels.review}
      </AlertDialogTrigger>
      <AlertDialogContent className="back-office-surface max-w-2xl" aria-busy={busy}>
        <AlertDialogTitle className="text-lg font-semibold">{labels.title}</AlertDialogTitle>
        <AlertDialogDescription className="text-base leading-relaxed">
          {labels.description}
        </AlertDialogDescription>
        <PropertyAttributeVersionReview item={item} removed={removed} />
        <form
          data-property-attribute-editor-form=""
          id={`attribute-adoption-form-${index}`}
          noValidate
          className="grid min-w-0 gap-4"
          onSubmit={(event) => {
            event.stopPropagation();
            void review.handleSubmit((values) => {
              if (busy) return;
              parent.setValue(
                `entries.${index}`,
                { intent: "adopt", value: values.entries[0]!.value },
                { shouldDirty: true, shouldValidate: true },
              );
              parent.clearErrors(`entries.${index}`);
              setOpen(false);
            })(event);
          }}
        >
          <Field data-invalid={!!error}>
            <FieldLabel
              id={id + "-label"}
              htmlFor={target.definitionVersion.dataType === "MULTI_SELECT" ? undefined : id}
            >
              {labels.proposedValue}
            </FieldLabel>
            <PropertyAttributeInput
              form={review}
              item={target}
              index={0}
              id={id}
              disabled={busy}
              invalid={!!error}
            />
            {error && <FieldError id={id + "-error"} errors={[error]} />}
          </Field>
          <p className="text-sm text-muted-foreground">{labels.notSaved}</p>
          <div className="flex flex-wrap justify-end gap-3">
            <AlertDialogCancel disabled={busy}>{labels.cancel}</AlertDialogCancel>
            <Button type="submit" disabled={busy}>
              {labels.stage}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
