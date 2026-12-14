import type { ListBuildingsResponse } from "@46/api-client";
import { Table } from "@46/ui/table";
import { TableHeader } from "@46/ui/table-header";
import { TableBody } from "@46/ui/table-body";
import { TableHead } from "@46/ui/table-head";
import { TableRow } from "@46/ui/table-row";
import { TableCell } from "@46/ui/table-cell";
import { buildingMessages as labels } from "@/i18n/messages/back-office/building.th";
import { catalogDates } from "../property-catalog-presentation";
const headings = [
  labels.rowNumber,
  labels.building,
  labels.englishName,
  labels.project,
  labels.creator,
  labels.createdAt,
  labels.updatedAt,
];
export function BuildingTable({
  items,
  rowOffset,
}: {
  items: ListBuildingsResponse["items"];
  rowOffset: number;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <Table scrollLabel={labels.heading} aria-label={labels.heading} className="min-w-240">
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
              <TableCell className="max-w-64 px-4 py-3 whitespace-normal wrap-anywhere">
                <span className="block font-medium">{item.nameTh}</span>
                <span className="block text-sm text-muted-foreground">{item.buildingCode}</span>
              </TableCell>
              <TableCell className="max-w-64 px-4 whitespace-normal wrap-anywhere">
                {item.nameEn}
              </TableCell>
              <TableCell className="max-w-64 px-4 whitespace-normal wrap-anywhere">
                {item.project ? (
                  <>
                    <span>{item.project.nameTh}</span>
                    <span className="block text-sm text-muted-foreground">
                      {item.project.projectCode}
                    </span>
                    {item.project.archived && (
                      <span className="block text-sm text-muted-foreground">
                        {labels.archivedProject}
                      </span>
                    )}
                  </>
                ) : (
                  labels.standalone
                )}
              </TableCell>
              <TableCell className="max-w-48 px-4 whitespace-normal wrap-anywhere">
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
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
