"use client";

import { TablePagination } from "@46/ui/table-pagination";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { BackOfficeMessages } from "@/i18n/messages/back-office/th";
import { accountPageSizes } from "../account-list.constants";
import type { AccountStatus } from "../account-list-query";
import { accountListPath } from "../back-office-routes";

export function AccountListPagination({
  labels,
  status,
  page,
  pageSize,
  hasNextPage,
}: {
  labels: BackOfficeMessages["accounts"];
  status: AccountStatus | undefined;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <TablePagination
      labels={{
        navigation: labels.pagination,
        rowsPerPage: labels.rowsPerPage,
        previous: labels.previous,
        next: labels.next,
      }}
      pageSize={pageSize}
      pageSizes={accountPageSizes}
      pending={pending}
      previous={
        page > 1 ? (
          <Link prefetch={false} href={accountListPath({ status, page: page - 1, pageSize })} />
        ) : undefined
      }
      next={
        hasNextPage ? (
          <Link prefetch={false} href={accountListPath({ status, page: page + 1, pageSize })} />
        ) : undefined
      }
      onPageSizeChange={(selectedSize) => {
        startTransition(() => router.push(accountListPath({ status, pageSize: selectedSize })));
      }}
    />
  );
}
