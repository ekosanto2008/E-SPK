"use client";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/utils";

interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export default function TablePagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const getPageNumbers = (): (number | "ellipsis-start" | "ellipsis-end")[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    if (safePage <= 4) {
      return [1, 2, 3, 4, 5, "ellipsis-end", totalPages];
    }

    if (safePage >= totalPages - 3) {
      return [
        1,
        "ellipsis-start",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }

    return [
      1,
      "ellipsis-start",
      safePage - 1,
      safePage,
      safePage + 1,
      "ellipsis-end",
      totalPages,
    ];
  };

  const pages = getPageNumbers();

  if (totalItems === 0) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
        <span>
          Menampilkan{" "}
          <strong className="font-semibold text-gray-800 dark:text-gray-200">
            {startItem}-{endItem}
          </strong>{" "}
          dari{" "}
          <strong className="font-semibold text-gray-800 dark:text-gray-200">
            {totalItems}
          </strong>{" "}
          data
        </span>

        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>Tampilkan:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Jumlah data per halaman"
              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span>baris</span>
          </div>
        )}
      </div>

      {/* Mobile Pagination (< sm) */}
      <div className="flex w-full items-center justify-between sm:hidden">
        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
          Halaman {safePage} / {totalPages}
        </span>

        <div className="flex items-center gap-1.5">
          <PaginationPrevious
            href="#"
            size="icon"
            variant="outline"
            disabled={safePage <= 1}
            onClick={(e) => {
              e.preventDefault();
              if (safePage > 1) onPageChange(safePage - 1);
            }}
          />
          <PaginationNext
            href="#"
            size="icon"
            variant="outline"
            disabled={safePage >= totalPages}
            onClick={(e) => {
              e.preventDefault();
              if (safePage < totalPages) onPageChange(safePage + 1);
            }}
          />
        </div>
      </div>

      {/* Desktop Pagination (>= sm) */}
      <div className="hidden sm:flex sm:items-center sm:justify-end">
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent className="gap-1">
            <PaginationItem>
              <PaginationPrevious
                href="#"
                size="icon"
                variant="outline"
                disabled={safePage <= 1}
                onClick={(e) => {
                  e.preventDefault();
                  if (safePage > 1) onPageChange(safePage - 1);
                }}
              />
            </PaginationItem>

            {pages.map((item) => {
              if (item === "ellipsis-start" || item === "ellipsis-end") {
                return (
                  <PaginationItem key={item}>
                    <PaginationEllipsis />
                  </PaginationItem>
                );
              }

              return (
                <PaginationItem key={item}>
                  <PaginationLink
                    href="#"
                    size="icon"
                    variant="outline"
                    isActive={safePage === item}
                    onClick={(e) => {
                      e.preventDefault();
                      onPageChange(item);
                    }}
                  >
                    {item}
                  </PaginationLink>
                </PaginationItem>
              );
            })}

            <PaginationItem>
              <PaginationNext
                href="#"
                size="icon"
                variant="outline"
                disabled={safePage >= totalPages}
                onClick={(e) => {
                  e.preventDefault();
                  if (safePage < totalPages) onPageChange(safePage + 1);
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
}
