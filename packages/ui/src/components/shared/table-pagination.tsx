"use client";

import { useId, type ReactElement } from "react";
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
  pageSizes: readonly number[];
  onPageSizeChange: (pageSize: number) => void;
  previous?: ReactElement | undefined;
  next?: ReactElement | undefined;
  pending?: boolean;
}

export function TablePagination({
  labels,
  pageSize,
  pageSizes,
  onPageSizeChange,
  previous,
  next,
  pending,
}: TablePaginationProps) {
  const selectId = useId();
  const controls = [
    { label: labels.previous, target: previous, iconClass: "border-s border-b" },
    { label: labels.next, target: next, iconClass: "order-last border-e border-t" },
  ];

  return (
    <Pagination
      aria-label={labels.navigation}
      aria-busy={pending}
      className="flex-wrap justify-center gap-x-4 gap-y-2"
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
      <PaginationContent>
        {controls.map(({ label, target, iconClass }) => (
          <PaginationItem key={label}>
            <PaginationLink
              aria-label={label}
              disabled={!target || pending}
              render={pending ? undefined : target}
            >
              <span aria-hidden="true" className={`size-1.5 rotate-45 ${iconClass}`} />
              {label}
            </PaginationLink>
          </PaginationItem>
        ))}
      </PaginationContent>
    </Pagination>
  );
}
