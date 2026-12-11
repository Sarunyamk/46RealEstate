import type { ListPropertyTypesResponse } from "@46/api-client";
import { Table } from "@46/ui/table";
import { TableHeader } from "@46/ui/table-header";
import { TableHead } from "@46/ui/table-head";
import { TableBody } from "@46/ui/table-body";
import { TableRow } from "@46/ui/table-row";
import { TableCell } from "@46/ui/table-cell";
import { propertySchemaMessages as labels } from "@/i18n/messages/back-office/property-schema.th";
import { PropertyTypeEditDialog } from "./property-type-edit-dialog";
import { PropertyTypeArchiveDialog } from "./property-type-archive-dialog";

const dates = new Intl.DateTimeFormat("th", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

export function PropertyTypeTable({
  items,
  rowOffset,
}: {
  items: ListPropertyTypesResponse["items"];
  rowOffset: number;
}) {
  const headings = [
    labels.rowNumber,
    labels.nameTh,
    labels.nameEn,
    labels.key,
    labels.group,
    labels.createdAt,
    labels.updatedAt,
    labels.actions,
  ];
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <Table scrollLabel={labels.heading} aria-label={labels.heading} className="min-w-220">
        <TableHeader className="bg-muted">
          <TableRow>
            {headings.map((heading) => (
              <TableHead key={heading} scope="col" className="px-4">
                {heading}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((type, index) => (
            <TableRow key={type.id}>
              <TableCell className="px-4 py-4 tabular-nums text-muted-foreground">
                {rowOffset + index + 1}
              </TableCell>
              <TableCell className="max-w-56 px-4 whitespace-normal font-medium wrap-anywhere">
                {type.nameTh}
              </TableCell>
              <TableCell className="max-w-56 px-4 whitespace-normal wrap-anywhere">
                {type.nameEn}
              </TableCell>
              <TableCell className="px-4">{type.key}</TableCell>
              <TableCell className="px-4">{labels.groups[type.group]}</TableCell>
              {[type.createdAt, type.updatedAt].map((time, timeIndex) => (
                <TableCell key={timeIndex} className="px-4">
                  <time dateTime={time}>{dates.format(new Date(time))}</time>
                </TableCell>
              ))}
              <TableCell className="sticky end-0 border-s border-border bg-card px-4 lg:static lg:border-s-0">
                <div className="grid justify-items-start gap-2">
                  <PropertyTypeEditDialog type={type} />
                  <PropertyTypeArchiveDialog typeId={type.id} name={type.nameTh} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
