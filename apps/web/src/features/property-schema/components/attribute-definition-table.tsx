import type { ListAttributeDefinitionsResponse } from "@46/api-client";
import { Table } from "@46/ui/table";
import { TableHeader } from "@46/ui/table-header";
import { TableHead } from "@46/ui/table-head";
import { TableBody } from "@46/ui/table-body";
import { TableRow } from "@46/ui/table-row";
import { attributeDefinitionMessages as labels } from "@/i18n/messages/back-office/attribute-definition.th";
import { AttributeDefinitionRow } from "./attribute-definition-row";

export function AttributeDefinitionTable({
  items,
  rowOffset,
}: {
  items: ListAttributeDefinitionsResponse["items"];
  rowOffset: number;
}) {
  const headings = [
    labels.rowNumber,
    labels.field,
    labels.dataType,
    labels.version,
    labels.applicability,
    labels.visibility,
    labels.createdAt,
    labels.updatedAt,
    labels.details,
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <Table scrollLabel={labels.heading} aria-label={labels.heading} className="min-w-240">
        <TableHeader className="bg-muted">
          <TableRow>
            {headings.map((heading, index) => (
              <TableHead
                key={heading}
                scope="col"
                className={
                  index === headings.length - 1
                    ? "sticky end-0 border-s border-border bg-muted px-2"
                    : "px-4"
                }
              >
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => (
            <AttributeDefinitionRow key={item.id} item={item} rowNumber={rowOffset + index + 1} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
