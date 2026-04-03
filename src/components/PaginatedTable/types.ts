/**
 * PaginatedTable Type Definitions
 *
 * These types define the contract for the PaginatedTable component,
 * ensuring type safety and clear API documentation.
 */

import type { ReactNode } from 'react';

/**
 * Sort direction enum for column sorting.
 * 'none' represents the original unsorted state.
 */
export type SortDirection = 'ascending' | 'descending' | 'none';

/**
 * Configuration for the current sort state.
 * @property key - The column key being sorted (null if no sort applied)
 * @property direction - The current sort direction
 */
export interface SortConfig<T> {
  key: keyof T | null;
  direction: SortDirection;
}

/**
 * Column definition for the table.
 * @template T - The type of data rows
 * @property key - Unique identifier matching a property in the data
 * @property header - Display text for the column header
 * @property sortable - Whether this column supports sorting (default: true)
 * @property render - Optional custom render function for cell content
 * @property width - Optional CSS width for the column
 * @property align - Text alignment for the column (default: 'left')
 */
export interface Column<T> {
  key: keyof T;
  header: string;
  sortable?: boolean;
  render?: (value: T[keyof T], row: T, rowIndex: number) => ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

/**
 * Props for the PaginatedTable component.
 * @template T - The type of data rows (must have an id field for stable keys)
 */
export interface PaginatedTableProps<T extends { id: string | number }> {
  /** Array of data rows to display */
  data: T[];

  /** Column definitions */
  columns: Column<T>[];

  /** Available page size options (default: [10, 25, 50]) */
  pageSizeOptions?: number[];

  /** Initial page size (default: 10) */
  defaultPageSize?: number;

  /** Initial sort configuration */
  defaultSort?: SortConfig<T>;

  /** Content to display when data array is empty */
  emptyState?: ReactNode;

  /** Loading state indicator */
  isLoading?: boolean;

  /** Error message to display */
  error?: string | null;

  /** Callback when sort changes */
  onSortChange?: (sortConfig: SortConfig<T>) => void;

  /** Callback when page changes */
  onPageChange?: (page: number) => void;

  /** Callback when page size changes */
  onPageSizeChange?: (pageSize: number) => void;

  /** Optional CSS class name for custom styling */
  className?: string;

  /** Accessible label for the table */
  ariaLabel?: string;

  /** Caption for the table (visible or screen-reader only) */
  caption?: string;

  /** Whether to visually hide the caption (still accessible) */
  hiddenCaption?: boolean;
}

/**
 * State returned by the usePagination hook.
 */
export interface PaginationState {
  currentPage: number;
  pageSize: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  goToNextPage: () => void;
  goToPreviousPage: () => void;
  canGoNext: boolean;
  canGoPrevious: boolean;
}

/**
 * State returned by the useSorting hook.
 */
export interface SortingState<T> {
  sortConfig: SortConfig<T>;
  sortedData: T[];
  requestSort: (key: keyof T) => void;
  clearSort: () => void;
}

/**
 * Comparator function type for custom sorting.
 */
export type ComparatorFn<T> = (a: T, b: T, key: keyof T) => number;
