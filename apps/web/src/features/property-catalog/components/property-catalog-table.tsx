import type { ListPropertiesResponse } from "@46/api-client";
import Link from "next/link";
import { Button } from "@46/ui/button";
import { Table } from "@46/ui/table";
import { TableHeader } from "@46/ui/table-header";
import { TableBody } from "@46/ui/table-body";
import { TableHead } from "@46/ui/table-head";
import { TableRow } from "@46/ui/table-row";
import { TableCell } from "@46/ui/table-cell";
import { propertyCatalogMessages as labels } from "@/i18n/messages/back-office/property-catalog.th";
import { catalogDates, formatCatalogArea } from "../property-catalog-presentation";
import { PropertyContextSummary } from "./property-context-summary";
import { editPropertyPath, propertyAttributesPath } from "../property-catalog-routes";
import { propertyAttributeMessages } from "@/i18n/messages/back-office/property-attributes.th";
import { PropertyRoomSummary } from "./property-room-summary";
import { PropertyArchiveDialog } from "./property-archive-dialog";
const headings = [
  labels.rowNumber,
  labels.property,
  labels.type,
  labels.context,
  labels.area,
  labels.roomFacts,
  labels.legacy,
  labels.creator,
  labels.createdAt,
  labels.updatedAt,
  labels.actions,
];
export function PropertyCatalogTable({
  items,
  rowOffset,
}: {
  items: ListPropertiesResponse["items"];
  rowOffset: number;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <Table scrollLabel={labels.heading} aria-label={labels.heading} className="min-w-416">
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
          {items.map((item, index) => (
            <TableRow key={item.id}>
              <TableCell className="px-4 text-center tabular-nums text-muted-foreground">
                {rowOffset + index + 1}
              </TableCell>
              <TableCell className="min-w-56 max-w-72 px-4 py-3 whitespace-normal">
                <span className="block font-medium wrap-anywhere">{item.internalName}</span>
                <span className="block text-sm text-muted-foreground">{item.propertyCode}</span>
              </TableCell>
              <TableCell className="min-w-40 px-4 whitespace-normal">
                <span>{item.propertyType.nameTh}</span>
                {item.propertyType.archived && (
                  <span className="block text-sm text-muted-foreground">{labels.archivedType}</span>
                )}
              </TableCell>
              <TableCell className="min-w-56 max-w-72 px-4 py-3 whitespace-normal">
                <PropertyContextSummary project={item.project} building={item.building} />
              </TableCell>
              <TableCell className="px-4 tabular-nums">
                {formatCatalogArea(item.areaSqm, labels.unknown)}
              </TableCell>
              <TableCell className="min-w-48 max-w-64 px-4 py-3 whitespace-normal">
                <PropertyRoomSummary facts={item} />
              </TableCell>
              <TableCell className="min-w-36 max-w-48 px-4 whitespace-normal wrap-anywhere">
                {item.legacyReference ?? labels.unknown}
              </TableCell>
              <TableCell className="min-w-36 max-w-48 px-4 whitespace-normal wrap-anywhere">
                {item.createdByName}
              </TableCell>
              <TableCell className="px-4">
                <time dateTime={item.createdAt}>
                  {catalogDates.format(new Date(item.createdAt))}
                </time>
              </TableCell>
              <TableCell className="px-4">
                <time dateTime={item.updatedAt}>
                  {catalogDates.format(new Date(item.updatedAt))}
                </time>
              </TableCell>
              <TableCell className="px-4">
                <div className="grid gap-2">
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={editPropertyPath(item.id)} prefetch={false} />}
                    aria-label={`${labels.editAction} ${item.internalName} ${item.propertyCode}`}
                  >
                    {labels.editAction}
                  </Button>
                  <Button
                    variant="outline"
                    nativeButton={false}
                    render={<Link href={propertyAttributesPath(item.id)} prefetch={false} />}
                    aria-label={`${propertyAttributeMessages.action} ${item.internalName} ${item.propertyCode}`}
                  >
                    {propertyAttributeMessages.action}
                  </Button>
                  <PropertyArchiveDialog
                    propertyId={item.id}
                    name={item.internalName}
                    propertyCode={item.propertyCode}
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
