"use client";

import { TablePagination } from "@46/ui/table-pagination";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { backOfficeLocale } from "@/i18n/locales";
import { formatAccountPageSummary, type BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountPageSizes } from "../account-list.constants";
import type { AccountStatus } from "../account-list-query";
import { accountListPath } from "../back-office-routes";

const pageNumber = new Intl.NumberFormat(backOfficeLocale);

export function AccountListPagination({
  labels,
  status,
  page,
  pageSize,
  totalPages,
  hasNextPage,
}: {
  labels: BackOfficeMessages["accounts"];
  status: AccountStatus | undefined;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function renderPageLink(targetPage: number) {
    return <Link prefetch={false} href={accountListPath({ status, page: targetPage, pageSize })} />;
  }

  return (
    <TablePagination
      labels={{
        navigation: labels.pagination,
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
          ? formatAccountPageSummary(pageNumber.format(page), pageNumber.format(totalPages))
          : undefined
      }
      pageSizes={accountPageSizes}
      pending={pending}
      previous={page > 1 ? renderPageLink(page - 1) : undefined}
      next={hasNextPage ? renderPageLink(page + 1) : undefined}
      onPageSizeChange={(selectedSize) => {
        startTransition(() => router.push(accountListPath({ status, pageSize: selectedSize })));
      }}
    />
  );
}
