/**
 * useSorting Hook
 *
 * Provides stable sorting functionality for table data.
 * Uses the original index as a tiebreaker to ensure stable sort behavior
 * (records with equal values maintain their relative order).
 */

import { useState, useMemo, useCallback } from 'react';
import type { SortConfig, SortDirection, SortingState, ComparatorFn } from '../types';

interface UseSortingOptions<T> {
  data: T[];
  initialSort?: SortConfig<T>;
  onSortChange?: (sortConfig: SortConfig<T>) => void;
  comparator?: ComparatorFn<T>;
}

/**
 * Get the next sort direction in the cycle: none -> ascending -> descending -> none
 */
function getNextSortDirection(current: SortDirection): SortDirection {
  switch (current) {
    case 'none':
      return 'ascending';
    case 'ascending':
      return 'descending';
    case 'descending':
      return 'none';
    default:
      return 'ascending';
  }
}

/**
 * Default comparator function that handles common value types.
 * Supports strings, numbers, dates, booleans, and null/undefined values.
 */
function defaultComparator<T>(a: T, b: T, key: keyof T): number {
  const aValue = a[key];
  const bValue = b[key];

  if (aValue == null && bValue == null) return 0;
  if (aValue == null) return 1;
  if (bValue == null) return -1;

  if (typeof aValue === 'string' && typeof bValue === 'string') {
    return aValue.localeCompare(bValue, undefined, {
      sensitivity: 'base',
      numeric: true,
    });
  }

  if (typeof aValue === 'number' && typeof bValue === 'number') {
    return aValue - bValue;
  }

  if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
    return aValue === bValue ? 0 : aValue ? -1 : 1;
  }

  if (aValue instanceof Date && bValue instanceof Date) {
    return aValue.getTime() - bValue.getTime();
  }

  // Fallback: convert to string and compare
  return String(aValue).localeCompare(String(bValue));
}

/**
 * Hook for managing stable sort state.
 *
 * @param options - Configuration options
 * @returns SortingState object with sorted data and sort controls
 *
 * @example
 * ```tsx
 * const { sortedData, sortConfig, requestSort } = useSorting({
 *   data: users,
 *   initialSort: { key: 'name', direction: 'ascending' },
 * });
 * ```
 */
export function useSorting<T extends { id: string | number }>({
  data,
  initialSort = { key: null, direction: 'none' },
  onSortChange,
  comparator = defaultComparator,
}: UseSortingOptions<T>): SortingState<T> {
  const [sortConfig, setSortConfig] = useState<SortConfig<T>>(initialSort);

  const sortedData = useMemo(() => {
    if (sortConfig.key === null || sortConfig.direction === 'none') {
      return data;
    }

    // Create indexed array for stable sorting
    const indexedData = data.map((item, index) => ({ item, originalIndex: index }));

    indexedData.sort((a, b) => {
      const comparison = comparator(a.item, b.item, sortConfig.key!);

      const directedComparison =
        sortConfig.direction === 'descending' ? -comparison : comparison;

      if (directedComparison === 0) {
        return a.originalIndex - b.originalIndex;
      }

      return directedComparison;
    });

    return indexedData.map(({ item }) => item);
  }, [data, sortConfig, comparator]);

  /**
   * Request sort on a specific column.
   * Cycles through: ascending -> descending -> none
   */
  const requestSort = useCallback(
    (key: keyof T) => {
      setSortConfig((prevConfig) => {
        let newDirection: SortDirection;

        if (prevConfig.key === key) {
          newDirection = getNextSortDirection(prevConfig.direction);
        } else {
          newDirection = 'ascending';
        }

        const newConfig: SortConfig<T> = {
          key: newDirection === 'none' ? null : key,
          direction: newDirection,
        };

        onSortChange?.(newConfig);
        return newConfig;
      });
    },
    [onSortChange]
  );

  /**
   * Clear the current sort, returning to original order.
   */
  const clearSort = useCallback(() => {
    const newConfig: SortConfig<T> = { key: null, direction: 'none' };
    setSortConfig(newConfig);
    onSortChange?.(newConfig);
  }, [onSortChange]);

  return {
    sortConfig,
    sortedData,
    requestSort,
    clearSort,
  };
}
