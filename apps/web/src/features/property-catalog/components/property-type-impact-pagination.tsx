"use client";
import { TablePagination } from "@46/ui/table-pagination";
import { backOfficeMessages, formatBackOfficePageSummary } from "@/i18n/messages/back-office/th";
import { backOfficePageSizes } from "@/features/identity/back-office-table.constants";
import { propertyTypeImpactMessages } from "@/i18n/messages/back-office/property-type-impact.th";
import type { PropertyTypeImpact } from "../schemas/property-type-impact.schema";

export function PropertyTypeImpactPagination({
  impact,
  pending,
  onPage,
}: {
  impact: PropertyTypeImpact;
  pending: boolean;
  onPage: (page: number, size: number) => void;
}) {
  const labels = backOfficeMessages.pagination;
  function pageLink(page: number) {
    return <a role="button" onClick={() => onPage(page, impact.pageSize)} />;
  }
  return (
    <TablePagination
      labels={{
        navigation: propertyTypeImpactMessages.pagination,
        rowsPerPage: labels.rowsPerPage,
        previous: labels.previous,
        next: labels.next,
      }}
      pageSize={impact.pageSize}
      pageSizes={backOfficePageSizes}
      pending={pending}
      onPageSizeChange={(size) => onPage(1, size)}
      numberedPages={{
        current: impact.page,
        total: impact.totalPages,
        renderLink: pageLink,
        formatPage: String,
        labelPage: (page) => `${labels.pageLink} ${page}`,
      }}
      pageSummary={formatBackOfficePageSummary(String(impact.page), String(impact.totalPages))}
      previous={impact.page > 1 ? pageLink(impact.page - 1) : undefined}
      next={impact.page < impact.totalPages ? pageLink(impact.page + 1) : undefined}
    />
  );
}
