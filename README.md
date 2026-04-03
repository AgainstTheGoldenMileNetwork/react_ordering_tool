# PaginatedTable Component

A production-ready, reusable React table component with client-side pagination and stable sorting. Built with TypeScript, optimized for performance, and accessible by default.

## Setup Instructions

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

The development server will start at `http://localhost:5173`.

## Usage

```tsx
import { PaginatedTable } from './components/PaginatedTable';
import type { Column } from './components/PaginatedTable';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

const columns: Column<User>[] = [
  { key: 'name', header: 'Name' },
  { key: 'email', header: 'Email' },
  { key: 'role', header: 'Role', sortable: false },
];

function App() {
  const users: User[] = [/* ... */];

  return (
    <PaginatedTable
      data={users}
      columns={columns}
      defaultPageSize={25}
      pageSizeOptions={[10, 25, 50]}
      ariaLabel="User directory"
    />
  );
}
```

## Features

- **Sortable columns** - Click headers to cycle through ascending/descending/none
- **Stable sorting** - Equal values maintain their relative order
- **Smart pagination** - Page size changes keep you on the closest valid page
- **Accessibility** - ARIA attributes, keyboard navigation, screen reader support
- **Performance optimized** - Memoized components, stable callbacks
- **Configurable** - Customizable columns, page sizes, empty states, and more

---

## Architecture Write-up

### Component Architecture

The `PaginatedTable` component follows a modular architecture with clear separation of concerns:

```
src/components/PaginatedTable/
├── index.ts              # Barrel export
├── types.ts              # TypeScript type definitions
├── PaginatedTable.tsx    # Main component
├── PaginatedTable.css    # Styles
└── hooks/
    ├── usePagination.ts  # Pagination state management
    └── useSorting.ts     # Sorting state management
```

#### Design Decisions

1. **Custom Hooks for Logic Separation**: Pagination and sorting logic are extracted into dedicated hooks (`usePagination`, `useSorting`). This:
   - Makes the logic reusable independently
   - Simplifies testing
   - Keeps the main component focused on rendering
   - Allows each operation to be independent -> less rerenders

2. **Controlled vs Uncontrolled**: The component operates in "uncontrolled" mode by default (manages its own state) but provides callbacks (`onSortChange`, `onPageChange`, `onPageSizeChange`) for parent components that need to sync or persist state.

3. **Generic Type Parameter**: The component uses `<T extends { id: string | number }>` to ensure type safety while requiring an `id` field for stable React keys.

4. **Memoized Sub-components**: Internal components (`SortIndicator`, `PaginationControls`, `LoadingSkeleton`, `EmptyState`, `ErrorState`) are wrapped with `React.memo()` to prevent unnecessary re-renders.

### State Management

State is managed locally within the component using React hooks:

```typescript
// usePagination hook manages:
- currentPage: number
- pageSize: number
- Computed: totalPages, startIndex, endIndex, canGoNext, canGoPrevious

// useSorting hook manages:
- sortConfig: { key: keyof T | null, direction: 'ascending' | 'descending' | 'none' }
- Computed: sortedData (memoized sorted array)
```

The data flow is unidirectional:
1. Raw data comes in via `data` prop
2. `useSorting` produces `sortedData` (memoized)
3. `usePagination` calculates slice indices
4. Component renders the sliced page data

### Stable Sorting Implementation

Stable sorting ensures that when two items have equal sort values, they maintain their original relative order. This is achieved by:

```typescript
// In useSorting.ts
const sortedData = useMemo(() => {
  // Create indexed array to track original positions
  const indexedData = data.map((item, index) => ({ item, originalIndex: index }));

  indexedData.sort((a, b) => {
    const comparison = comparator(a.item, b.item, sortConfig.key);
    const directedComparison = sortConfig.direction === 'descending'
      ? -comparison
      : comparison;

    // Use original index as tiebreaker for stability
    if (directedComparison === 0) {
      return a.originalIndex - b.originalIndex;
    }
    return directedComparison;
  });

  return indexedData.map(({ item }) => item);
}, [data, sortConfig, comparator]);
```

The key insight is using the original array index as a secondary sort key when values are equal.

### Performance Optimizations

1. **Memoized Sorted Data**: The `sortedData` array is computed via `useMemo` with dependencies on `[data, sortConfig, comparator]`. Re-sorting only happens when these change.

2. **Memoized Page Slice**: The `pageData` slice is also memoized:
   ```typescript
   const pageData = useMemo(
     () => sortedData.slice(pagination.startIndex, pagination.endIndex),
     [sortedData, pagination.startIndex, pagination.endIndex]
   );
   ```

3. **Stable Callback References**: All event handlers use `useCallback` to maintain stable references:
   ```typescript
   const handleHeaderClick = useCallback(
     (column: Column<T>) => {
       if (column.sortable !== false) {
         requestSort(column.key);
       }
     },
     [requestSort]
   );
   ```

4. **Memoized Child Components**: All internal components are wrapped with `React.memo()` to skip re-renders when props haven't changed.

5. **Pagination Index Calculations**: Start/end indices are computed once via `useMemo`, not on every render.

### Accessibility Considerations

1. **ARIA Attributes**:
   - `aria-sort` on sortable column headers (ascending/descending/none)
   - `aria-label` on table and navigation regions
   - `aria-current="page"` on active page button
   - `aria-live="polite"` on "Showing X-Y of Z" summary
   - `role="alert"` on error messages

2. **Keyboard Navigation**:
   - Sortable headers are focusable (`tabIndex={0}`)
   - Enter and Space keys trigger sorting
   - All buttons are natively keyboard accessible

3. **Screen Reader Support**:
   - Visually hidden caption option for table context
   - Proper `scope="col"` on header cells
   - Descriptive button labels ("Go to page 3", "Go to previous page")

4. **Focus Management**:
   - Visible focus indicators on all interactive elements
   - Focus rings using box-shadow for consistency

### Smart Page Retention

When the user changes page size, the component keeps them viewing similar content instead of jumping to page 1:

```typescript
const setPageSize = useCallback((newSize: number) => {
  // Calculate the first item index of the current page
  const firstItemIndex = (currentPage - 1) * pageSize;

  // Calculate which page this item would be on with the new page size
  const newPage = Math.floor(firstItemIndex / newSize) + 1;

  // Ensure the new page is valid
  const newTotalPages = Math.max(1, Math.ceil(totalItems / newSize));
  const validNewPage = Math.min(newPage, newTotalPages);

  setPageSizeState(newSize);
  setCurrentPage(validNewPage);
}, [currentPage, pageSize, totalItems]);
```

Example: User is on page 5 with 10 items/page (showing items 41-50). They switch to 25 items/page. Instead of going to page 1, they go to page 2 (items 26-50), which contains their original first visible item.

---

## Assumptions

1. **Data has unique IDs**: All data rows must have an `id` field (string or number) for stable React keys.

2. **Client-side data**: All data is available in memory. This component does not handle server-side pagination or sorting.

3. **Synchronous data**: Data is provided directly via props. For async data loading, the parent component should manage loading state and pass `isLoading` prop.

4. **Column keys match data properties**: The `key` field in column definitions must correspond to actual properties on the data objects.

5. **Modern browsers**: The component uses modern CSS features (CSS custom properties, flexbox, grid). IE11 is not supported.

6. **System font stack**: The component uses the system font stack for consistent native appearance across platforms.

7. **UTF-8 encoding**: Sort indicator characters (arrows) are UTF-8. The page should have proper encoding.

---

## API Reference

### PaginatedTableProps<T>

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `data` | `T[]` | required | Array of data rows |
| `columns` | `Column<T>[]` | required | Column definitions |
| `pageSizeOptions` | `number[]` | `[10, 25, 50]` | Available page sizes |
| `defaultPageSize` | `number` | `10` | Initial page size |
| `defaultSort` | `SortConfig<T>` | `{ key: null, direction: 'none' }` | Initial sort state |
| `emptyState` | `ReactNode` | Default empty message | Custom empty state content |
| `isLoading` | `boolean` | `false` | Show loading skeleton |
| `error` | `string \| null` | `null` | Error message to display |
| `onSortChange` | `(config: SortConfig<T>) => void` | - | Sort change callback |
| `onPageChange` | `(page: number) => void` | - | Page change callback |
| `onPageSizeChange` | `(size: number) => void` | - | Page size change callback |
| `className` | `string` | `''` | Additional CSS class |
| `ariaLabel` | `string` | `'Data table'` | Accessible table label |
| `caption` | `string` | - | Table caption text |
| `hiddenCaption` | `boolean` | `false` | Hide caption visually (still accessible) |

### Column<T>

| Property | Type | Default | Description |
|----------|------|---------|-------------|
| `key` | `keyof T` | required | Property key in data |
| `header` | `string` | required | Column header text |
| `sortable` | `boolean` | `true` | Enable sorting for column |
| `render` | `(value, row, index) => ReactNode` | - | Custom cell renderer |
| `width` | `string` | - | CSS width (e.g., '150px') |
| `align` | `'left' \| 'center' \| 'right'` | `'left'` | Text alignment |

---

## License

MIT
