"use client";

import { Fragment, useId, type ReactElement } from "react";
import { FieldLabel } from "../shadcn/field-label";
import { NativeSelect } from "../shadcn/native-select";
import { NativeSelectOption } from "../shadcn/native-select-option";
import { Pagination } from "../shadcn/pagination";
import { PaginationContent } from "../shadcn/pagination-content";
import { PaginationItem } from "../shadcn/pagination-item";
import { PaginationLink } from "../shadcn/pagination-link";

export interface TablePaginationProps {
  labels: {
    navigation: string;
    rowsPerPage: string;
    previous: string;
    next: string;
  };
  pageSize: number;
  pageSummary?: string | undefined;
  numberedPages?: {
    current: number;
    total: number;
    renderLink: (page: number) => ReactElement;
    formatPage: (page: number) => string;
    labelPage: (page: number) => string;
  };
  pageSizes: readonly number[];
  onPageSizeChange: (pageSize: number) => void;
  previous?: ReactElement | undefined;
  next?: ReactElement | undefined;
  pending?: boolean;
}

function getVisiblePages(current: number, total: number): number[] {
  if (total <= 5) return Array.from({ length: total }, (_, index) => index + 1);

  const start = Math.max(2, Math.min(current - 1, total - 3));
  return [1, start, start + 1, start + 2, total];
}

export function TablePagination({
  labels,
  pageSize,
  pageSummary,
  numberedPages,
  pageSizes,
  onPageSizeChange,
  previous,
  next,
  pending,
}: TablePaginationProps) {
  const selectId = useId();
  const pages = numberedPages ? getVisiblePages(numberedPages.current, numberedPages.total) : [];

  function renderDirection(label: string, target: ReactElement | undefined, iconClass: string) {
    return (
      <PaginationItem>
        <PaginationLink
          aria-label={label}
          className={pages.length ? "h-11 min-w-9 px-1.5 sm:px-2.5" : undefined}
          disabled={!target || pending}
          render={pending ? undefined : target}
        >
          <span aria-hidden="true" className={`size-1.5 rotate-45 ${iconClass}`} />
          <span className={pages.length ? "hidden sm:inline" : undefined}>{label}</span>
        </PaginationLink>
      </PaginationItem>
    );
  }

  return (
    <Pagination
      aria-label={labels.navigation}
      aria-busy={pending}
      className="flex-wrap items-start justify-center gap-x-4 gap-y-2"
    >
      <div className="flex items-center gap-2">
        <FieldLabel htmlFor={selectId} className="whitespace-nowrap">
          {labels.rowsPerPage}
        </FieldLabel>
        <NativeSelect
          id={selectId}
          value={pageSize}
          disabled={pending}
          onChange={(event) => {
            const size = Number(event.currentTarget.value);
            if (size !== pageSize && pageSizes.includes(size)) onPageSizeChange(size);
          }}
        >
          {pageSizes.map((size) => (
            <NativeSelectOption key={size} value={size}>
              {size}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="grid min-w-0 justify-items-center gap-1">
        <PaginationContent className="flex-wrap justify-center">
          {renderDirection(labels.previous, previous, "border-s border-b")}
          {numberedPages &&
            pages.map((page, pageIndex) => (
              <Fragment key={page}>
                {page - (pages[pageIndex - 1] ?? page) > 1 && (
                  <PaginationItem aria-hidden="true" className="text-muted-foreground">
                    …
                  </PaginationItem>
                )}
                <PaginationItem>
                  <PaginationLink
                    aria-label={numberedPages.labelPage(page)}
                    aria-current={page === numberedPages.current ? "page" : undefined}
                    className="h-11 min-w-9 px-1.5 tabular-nums aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground aria-[current=page]:hover:bg-primary"
                    disabled={pending}
                    render={pending ? undefined : numberedPages.renderLink(page)}
                  >
                    {numberedPages.formatPage(page)}
                  </PaginationLink>
                </PaginationItem>
              </Fragment>
            ))}
          {renderDirection(labels.next, next, "order-last border-e border-t")}
        </PaginationContent>
        {pageSummary && (
          <p
            data-slot="pagination-summary"
            aria-live="polite"
            className="text-center text-sm tabular-nums text-muted-foreground"
          >
            {pageSummary}
          </p>
        )}
      </div>
    </Pagination>
  );
}
