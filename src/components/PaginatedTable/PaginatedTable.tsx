/**
 * PaginatedTable Component
 *
 * A production-ready, reusable table component with client-side pagination
 * and sorting. Optimized for performance with careful memoization and
 * accessible by default with proper ARIA attributes.
 */

import { useMemo, useCallback, memo } from 'react';
import type { ReactNode } from 'react';
import { usePagination } from './hooks/usePagination';
import { useSorting } from './hooks/useSorting';
import type {
  PaginatedTableProps,
  Column,
  SortDirection,
} from './types';
import './PaginatedTable.css';

/**
 * Sort indicator icon component.
 * Displays the current sort state with appropriate visual feedback.
 */
interface SortIndicatorProps {
  direction: SortDirection;
  isActive: boolean;
}

const SortIndicator = memo(function SortIndicator({
  direction,
  isActive,
}: SortIndicatorProps) {
  if (!isActive || direction === 'none') {
    return (
      <span className="sort-indicator sort-indicator--inactive" aria-hidden="true">
        ⇅
      </span>
    );
  }

  return (
    <span className="sort-indicator sort-indicator--active" aria-hidden="true">
      {direction === 'ascending' ? '↑' : '↓'}
    </span>
  );
});

/**
 * Pagination controls component.
 * Renders page size selector, navigation buttons, and summary text.
 */
interface PaginationControlsProps {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  pageSizeOptions: number[];
  totalItems: number;
  startIndex: number;
  endIndex: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onPrevious: () => void;
  onNext: () => void;
}

const PaginationControls = memo(function PaginationControls({
  currentPage,
  totalPages,
  pageSize,
  pageSizeOptions,
  totalItems,
  startIndex,
  endIndex,
  canGoPrevious,
  canGoNext,
  onPageChange,
  onPageSizeChange,
  onPrevious,
  onNext,
}: PaginationControlsProps) {
  // Generate page number buttons with ellipsis for large page counts
  const pageNumbers = useMemo(() => {
    const pages: (number | 'ellipsis')[] = [];
    const maxVisiblePages = 7;

    if (totalPages <= maxVisiblePages) {
      // Show all pages if total is small
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (currentPage > 3) {
        pages.push('ellipsis');
      }

      // Show pages around current page
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push('ellipsis');
      }

      // Always show last page
      if (totalPages > 1) {
        pages.push(totalPages);
      }
    }

    return pages;
  }, [currentPage, totalPages]);

  const handlePageSizeChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onPageSizeChange(Number(e.target.value));
    },
    [onPageSizeChange]
  );

  // Calculate display values (1-indexed for user display)
  const displayStart = totalItems === 0 ? 0 : startIndex + 1;
  const displayEnd = Math.min(endIndex, totalItems);

  return (
    <div className="pagination-controls" role="navigation" aria-label="Table pagination">
      <div className="pagination-controls__left">
        <label className="pagination-controls__page-size">
          <span className="pagination-controls__label">Rows per page:</span>
          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="pagination-controls__select"
            aria-label="Select number of rows per page"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="pagination-controls__center">
        <span className="pagination-controls__summary" aria-live="polite">
          Showing {displayStart}–{displayEnd} of {totalItems}
        </span>
      </div>

      <div className="pagination-controls__right">
        <button
          type="button"
          className="pagination-controls__button"
          onClick={onPrevious}
          disabled={!canGoPrevious}
          aria-label="Go to previous page"
        >
          ‹ Previous
        </button>

        <div className="pagination-controls__pages" role="group" aria-label="Page navigation">
          {pageNumbers.map((page, index) =>
            page === 'ellipsis' ? (
              <span key={`ellipsis-${index}`} className="pagination-controls__ellipsis">
                …
              </span>
            ) : (
              <button
                key={page}
                type="button"
                className={`pagination-controls__page-button ${
                  page === currentPage ? 'pagination-controls__page-button--active' : ''
                }`}
                onClick={() => onPageChange(page)}
                aria-label={`Go to page ${page}`}
                aria-current={page === currentPage ? 'page' : undefined}
              >
                {page}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          className="pagination-controls__button"
          onClick={onNext}
          disabled={!canGoNext}
          aria-label="Go to next page"
        >
          Next ›
        </button>
      </div>
    </div>
  );
});

/**
 * Loading skeleton component for table rows.
 */
interface LoadingSkeletonProps {
  columnCount: number;
  rowCount?: number;
}

const LoadingSkeleton = memo(function LoadingSkeleton({
  columnCount,
  rowCount = 5,
}: LoadingSkeletonProps) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <tr key={`skeleton-${rowIndex}`} className="table__row table__row--skeleton">
          {Array.from({ length: columnCount }).map((_, colIndex) => (
            <td key={`skeleton-${rowIndex}-${colIndex}`} className="table__cell">
              <div className="skeleton-line" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
});

/**
 * Empty state component.
 */
interface EmptyStateProps {
  columnCount: number;
  children?: ReactNode;
}

const EmptyState = memo(function EmptyState({ columnCount, children }: EmptyStateProps) {
  return (
    <tr className="table__row table__row--empty">
      <td colSpan={columnCount} className="table__cell table__cell--empty">
        <div className="empty-state">
          {children || (
            <>
              <div className="empty-state__icon" aria-hidden="true">
                📭
              </div>
              <p className="empty-state__text">No data available</p>
            </>
          )}
        </div>
      </td>
    </tr>
  );
});

/**
 * Error state component.
 */
interface ErrorStateProps {
  columnCount: number;
  message: string;
}

const ErrorState = memo(function ErrorState({ columnCount, message }: ErrorStateProps) {
  return (
    <tr className="table__row table__row--error">
      <td colSpan={columnCount} className="table__cell table__cell--error">
        <div className="error-state" role="alert">
          <div className="error-state__icon" aria-hidden="true">
            ⚠️
          </div>
          <p className="error-state__text">{message}</p>
        </div>
      </td>
    </tr>
  );
});

/**
 * PaginatedTable Component
 *
 * A flexible, accessible, and performant data table with built-in
 * pagination and sorting capabilities.
 *
 * @template T - The type of data rows (must have an id field)
 *
 * @example
 * ```tsx
 * <PaginatedTable
 *   data={users}
 *   columns={[
 *     { key: 'name', header: 'Name' },
 *     { key: 'email', header: 'Email' },
 *     { key: 'role', header: 'Role', sortable: false },
 *   ]}
 *   defaultPageSize={25}
 *   ariaLabel="User list"
 * />
 * ```
 */
function PaginatedTableInner<T extends { id: string | number }>({
  data,
  columns,
  pageSizeOptions = [10, 25, 50],
  defaultPageSize = 10,
  defaultSort,
  emptyState,
  isLoading = false,
  error = null,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  className = '',
  ariaLabel = 'Data table',
  caption,
  hiddenCaption = false,
}: PaginatedTableProps<T>) {
  // Input validation
  if (!Array.isArray(data)) {
    console.error('PaginatedTable: data prop must be an array');
  }

  if (!Array.isArray(columns) || columns.length === 0) {
    console.error('PaginatedTable: columns prop must be a non-empty array');
  }

  const { sortedData, sortConfig, requestSort } = useSorting({
    data: data || [],
    initialSort: defaultSort,
    onSortChange,
  });

  const pagination = usePagination({
    totalItems: sortedData.length,
    initialPageSize: defaultPageSize,
    pageSizeOptions,
    onPageChange,
    onPageSizeChange,
  });

  const pageData = useMemo(
    () => sortedData.slice(pagination.startIndex, pagination.endIndex),
    [sortedData, pagination.startIndex, pagination.endIndex]
  );

  const handleHeaderClick = useCallback(
    (column: Column<T>) => {
      if (column.sortable !== false) {
        requestSort(column.key);
      }
    },
    [requestSort]
  );

  // Handle keyboard navigation for sortable headers
  const handleHeaderKeyDown = useCallback(
    (e: React.KeyboardEvent, column: Column<T>) => {
      if (column.sortable !== false && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        requestSort(column.key);
      }
    },
    [requestSort]
  );

  // Get aria-sort value for a column
  const getAriaSort = useCallback(
    (columnKey: keyof T): 'ascending' | 'descending' | 'none' | undefined => {
      if (sortConfig.key === columnKey && sortConfig.direction !== 'none') {
        return sortConfig.direction;
      }
      return undefined;
    },
    [sortConfig]
  );

  // Render table cell content
  const renderCell = useCallback(
    (column: Column<T>, row: T, rowIndex: number) => {
      const value = row[column.key];
      if (column.render) {
        return column.render(value, row, rowIndex);
      }
      // Handle different value types for display
      if (value == null) return '—';
      if (typeof value === 'boolean') return value ? 'Yes' : 'No';
      if (value instanceof Date) return value.toLocaleDateString();
      return String(value);
    },
    []
  );

  const safeColumns = columns || [];
  const columnCount = safeColumns.length;

  return (
    <div className={`paginated-table ${className}`.trim()}>
      <div className="table-container">
        <table className="table" aria-label={ariaLabel} role="grid">
          {caption && (
            <caption className={hiddenCaption ? 'sr-only' : 'table__caption'}>
              {caption}
            </caption>
          )}
          <thead className="table__head">
            <tr className="table__row">
              {safeColumns.map((column) => {
                const isSortable = column.sortable !== false;
                const isActive = sortConfig.key === column.key;
                const ariaSort = getAriaSort(column.key);

                return (
                  <th
                    key={String(column.key)}
                    className={`table__header ${
                      isSortable ? 'table__header--sortable' : ''
                    } ${isActive ? 'table__header--active' : ''}`}
                    style={{
                      width: column.width,
                      textAlign: column.align || 'left',
                    }}
                    scope="col"
                    aria-sort={ariaSort}
                    tabIndex={isSortable ? 0 : undefined}
                    role={isSortable ? 'columnheader button' : 'columnheader'}
                    onClick={() => handleHeaderClick(column)}
                    onKeyDown={(e) => handleHeaderKeyDown(e, column)}
                  >
                    <span className="table__header-content">
                      <span className="table__header-text">{column.header}</span>
                      {isSortable && (
                        <SortIndicator
                          direction={isActive ? sortConfig.direction : 'none'}
                          isActive={isActive}
                        />
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="table__body">
            {isLoading ? (
              <LoadingSkeleton columnCount={columnCount} rowCount={pagination.pageSize} />
            ) : error ? (
              <ErrorState columnCount={columnCount} message={error} />
            ) : pageData.length === 0 ? (
              <EmptyState columnCount={columnCount}>{emptyState}</EmptyState>
            ) : (
              pageData.map((row, rowIndex) => (
                <tr
                  key={row.id}
                  className={`table__row ${rowIndex % 2 === 0 ? '' : 'table__row--striped'}`}
                >
                  {safeColumns.map((column) => (
                    <td
                      key={`${row.id}-${String(column.key)}`}
                      className="table__cell"
                      style={{ textAlign: column.align || 'left' }}
                    >
                      {renderCell(column, row, pagination.startIndex + rowIndex)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {!isLoading && !error && (
        <PaginationControls
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          pageSize={pagination.pageSize}
          pageSizeOptions={pageSizeOptions}
          totalItems={sortedData.length}
          startIndex={pagination.startIndex}
          endIndex={pagination.endIndex}
          canGoPrevious={pagination.canGoPrevious}
          canGoNext={pagination.canGoNext}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
          onPrevious={pagination.goToPreviousPage}
          onNext={pagination.goToNextPage}
        />
      )}
    </div>
  );
}

// Export memoized component to prevent unnecessary re-renders
export const PaginatedTable = memo(PaginatedTableInner) as typeof PaginatedTableInner;
