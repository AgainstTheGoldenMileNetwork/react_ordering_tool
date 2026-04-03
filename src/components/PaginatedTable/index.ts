/**
 * PaginatedTable Component
 *
 * A production-ready, reusable table component with client-side
 * pagination and stable sorting. Optimized for performance and
 * accessibility.
 *
 * @example
 * ```tsx
 * import { PaginatedTable } from './components/PaginatedTable';
 * import type { Column } from './components/PaginatedTable';
 *
 * interface User {
 *   id: number;
 *   name: string;
 *   email: string;
 * }
 *
 * const columns: Column<User>[] = [
 *   { key: 'name', header: 'Name' },
 *   { key: 'email', header: 'Email' },
 * ];
 *
 * <PaginatedTable data={users} columns={columns} />
 * ```
 */

export { PaginatedTable } from './PaginatedTable';
export { usePagination } from './hooks/usePagination';
export { useSorting } from './hooks/useSorting';
export type {
  Column,
  SortConfig,
  SortDirection,
  PaginatedTableProps,
  PaginationState,
  SortingState,
  ComparatorFn,
} from './types';
