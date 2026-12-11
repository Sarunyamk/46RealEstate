"use client";

import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import { Button } from "@46/ui/button";
import { TableRow } from "@46/ui/table-row";
import { TableCell } from "@46/ui/table-cell";
import { useId, useState } from "react";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { formatPropertySchemaDate } from "../property-schema-presentation";
import { AttributeDefinitionDetails } from "./attribute-definition-details";
import { AttributeDefinitionEditDialog } from "./attribute-definition-edit-dialog";
import { AttributeDefinitionDeprecateDialog } from "./attribute-definition-deprecate-dialog";

export function AttributeDefinitionRow({
  item,
  rowNumber,
}: {
  item: ListAttributeDefinitionsResponse["items"][number];
  rowNumber: number;
}) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  return (
    <>
      <TableRow>
        <TableCell className="px-4 py-4 tabular-nums text-muted-foreground">{rowNumber}</TableCell>
        <TableCell className="w-64 min-w-52 max-w-64 px-4 whitespace-normal wrap-anywhere">
          <span className="font-medium">{item.labelTh}</span>
          <span className="mt-1 block text-sm text-muted-foreground">{item.labelEn}</span>
          <span className="mt-1 block text-xs text-muted-foreground">{item.key}</span>
        </TableCell>
        <TableCell className="px-4">{labels.dataTypes[item.dataType]}</TableCell>
        <TableCell className="px-4 tabular-nums">{item.version}</TableCell>
        <TableCell className="px-4">
          {item.propertyTypeIds.length} {labels.typeUnit}
        </TableCell>
        <TableCell className="px-4">
          <span className="rounded-full bg-muted px-3 py-1 text-sm">
            {item.isPublic ? labels.public : labels.internal}
          </span>
        </TableCell>
        {[item.createdAt, item.updatedAt].map((value, index) => (
          <TableCell key={index} className="px-4">
            <time dateTime={value}>{formatPropertySchemaDate(value)}</time>
          </TableCell>
        ))}
        <TableCell className="sticky end-0 border-s border-border bg-card px-2">
          <div className="grid gap-2">
            <Button
              variant="outline"
              className="whitespace-nowrap"
              aria-label={`${open ? labels.hideDetails : labels.details} ${item.labelTh}`}
              aria-expanded={open}
              aria-controls={detailsId}
              onClick={() => setOpen(!open)}
            >
              {open ? labels.hideDetails : labels.details}
            </Button>
            <AttributeDefinitionEditDialog item={item} />
            <AttributeDefinitionDeprecateDialog
              definitionId={item.id}
              name={item.labelTh}
              version={item.version}
            />
          </div>
        </TableCell>
      </TableRow>
      <TableRow hidden={!open}>
        <TableCell colSpan={9} className="p-4">
          <div id={detailsId} role="region" aria-label={`${labels.details} ${item.labelTh}`}>
            <AttributeDefinitionDetails item={item} />
          </div>
        </TableCell>
      </TableRow>
    </>
  );
}
