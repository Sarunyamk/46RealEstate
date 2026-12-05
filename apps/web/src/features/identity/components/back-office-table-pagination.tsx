"use client";

import { TablePagination } from "@46/ui/table-pagination";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { backOfficeLocale } from "@/i18n/locales";
import { backOfficeMessages, formatBackOfficePageSummary } from "@/i18n/messages/back-office/th";
import { backOfficeTablePath } from "../back-office-routes";
import { backOfficePageSizes } from "../back-office-table.constants";

const pageNumber = new Intl.NumberFormat(backOfficeLocale);

export function BackOfficeTablePagination({
  navigationLabel,
  path,
  page,
  pageSize,
  totalPages,
}: {
  navigationLabel: string;
  path: string;
  page: number;
  pageSize: number;
  totalPages: number;
}) {
  const labels = backOfficeMessages.pagination;
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function renderPageLink(targetPage: number) {
    return (
      <Link prefetch={false} href={backOfficeTablePath(path, { page: targetPage, pageSize })} />
    );
  }

  return (
    <TablePagination
      labels={{
        navigation: navigationLabel,
        rowsPerPage: labels.rowsPerPage,
        previous: labels.previous,
        next: labels.next,
      }}
      pageSize={pageSize}
      numberedPages={{
        current: page,
        total: totalPages,
        renderLink: renderPageLink,
        formatPage: (targetPage) => pageNumber.format(targetPage),
        labelPage: (targetPage) => `${labels.pageLink} ${pageNumber.format(targetPage)}`,
      }}
      pageSummary={
        totalPages > 0
          ? formatBackOfficePageSummary(pageNumber.format(page), pageNumber.format(totalPages))
          : undefined
      }
      pageSizes={backOfficePageSizes}
      pending={pending}
      previous={page > 1 ? renderPageLink(page - 1) : undefined}
      next={page < totalPages ? renderPageLink(page + 1) : undefined}
      onPageSizeChange={(selectedSize) => {
        startTransition(() => router.push(backOfficeTablePath(path, { pageSize: selectedSize })));
      }}
    />
  );
}
