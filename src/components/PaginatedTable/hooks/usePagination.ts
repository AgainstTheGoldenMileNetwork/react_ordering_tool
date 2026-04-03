/**
 * usePagination Hook
 *
 * Manages pagination state with smart page retention when page size changes.
 * When the user changes page size, this hook calculates the closest valid page
 * that keeps the user viewing similar content, rather than jumping to page 1.
 */

import { useState, useMemo, useCallback } from 'react';
import type { PaginationState } from '../types';

interface UsePaginationOptions {
  totalItems: number;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

/**
 * Hook for managing pagination state with smart page retention.
 *
 * @param options - Configuration options
 * @returns PaginationState object with all pagination controls
 *
 * @example
 * ```tsx
 * const pagination = usePagination({
 *   totalItems: 100,
 *   initialPageSize: 10,
 * });
 *
 * // Use pagination.startIndex and pagination.endIndex to slice data
 * const pageData = data.slice(pagination.startIndex, pagination.endIndex);
 * ```
 */
export function usePagination({
  totalItems,
  initialPageSize = 10,
  pageSizeOptions = [10, 25, 50],
  onPageChange,
  onPageSizeChange,
}: UsePaginationOptions): PaginationState {
  // Validate and normalize initial page size
  const validInitialPageSize = pageSizeOptions.includes(initialPageSize)
    ? initialPageSize
    : pageSizeOptions[0] ?? 10;

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(validInitialPageSize);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(totalItems / pageSize)),
    [totalItems, pageSize]
  );

  // Calculate start and end indices for slicing data
  const startIndex = useMemo(
    () => (currentPage - 1) * pageSize,
    [currentPage, pageSize]
  );

  const endIndex = useMemo(
    () => Math.min(startIndex + pageSize, totalItems),
    [startIndex, pageSize, totalItems]
  );

  const canGoPrevious = currentPage > 1;
  const canGoNext = currentPage < totalPages;

  /**
   * Set the current page with bounds checking.
   */
  const setPage = useCallback(
    (page: number) => {
      const validPage = Math.max(1, Math.min(page, totalPages));
      if (validPage !== currentPage) {
        setCurrentPage(validPage);
        onPageChange?.(validPage);
      }
    },
    [totalPages, currentPage, onPageChange]
  );

  /**
   * Change page size with smart page retention.
   *
   * Algorithm: When changing page size, we want to keep the user viewing
   * approximately the same content. We do this by calculating which page
   * in the new page size would contain the first item of the current page.
   *
   * Example: User is on page 3 with page size 10 (items 21-30).
   * If they switch to page size 25, the closest page is page 1 (items 1-25),
   * but we want page 1 since item 21 would be on page 1 with size 25.
   */
  const setPageSize = useCallback(
    (newSize: number) => {
      if (!pageSizeOptions.includes(newSize)) {
        console.warn(
          `Invalid page size: ${newSize}. Valid options: ${pageSizeOptions.join(', ')}`
        );
        return;
      }

      if (newSize === pageSize) return;

      const firstItemIndex = (currentPage - 1) * pageSize;
      const newPage = Math.floor(firstItemIndex / newSize) + 1;
      const newTotalPages = Math.max(1, Math.ceil(totalItems / newSize));
      const validNewPage = Math.min(newPage, newTotalPages);

      setPageSizeState(newSize);
      setCurrentPage(validNewPage);

      onPageSizeChange?.(newSize);
      if (validNewPage !== currentPage) {
        onPageChange?.(validNewPage);
      }
    },
    [
      currentPage,
      pageSize,
      totalItems,
      pageSizeOptions,
      onPageSizeChange,
      onPageChange,
    ]
  );

  const goToNextPage = useCallback(() => {
    if (canGoNext) {
      setPage(currentPage + 1);
    }
  }, [canGoNext, currentPage, setPage]);

  const goToPreviousPage = useCallback(() => {
    if (canGoPrevious) {
      setPage(currentPage - 1);
    }
  }, [canGoPrevious, currentPage, setPage]);

  return {
    currentPage,
    pageSize,
    totalPages,
    startIndex,
    endIndex,
    setPage,
    setPageSize,
    goToNextPage,
    goToPreviousPage,
    canGoNext,
    canGoPrevious,
  };
}
