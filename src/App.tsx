/**
 * Demo Application for PaginatedTable Component
 *
 * This demo showcases the features of the PaginatedTable component:
 * - Sortable columns with visual indicators
 * - Pagination with smart page retention
 * - Loading, error, and empty states
 * - Custom cell rendering
 * - Accessibility features
 */

import { useState, useCallback } from 'react';
import { PaginatedTable } from './components/PaginatedTable';
import type { Column, SortConfig } from './components/PaginatedTable';
import './App.css';

// Sample data type
interface Employee {
  id: number;
  name: string;
  email: string;
  department: string;
  role: string;
  salary: number;
  startDate: string;
  status: 'active' | 'inactive' | 'pending';
}

// Generate sample data
function generateSampleData(count: number): Employee[] {
  const departments = ['Engineering', 'Marketing', 'Sales', 'HR', 'Finance', 'Operations'];
  const roles = ['Manager', 'Senior', 'Junior', 'Lead', 'Director', 'Intern'];
  const statuses: Employee['status'][] = ['active', 'inactive', 'pending'];
  const firstNames = ['Alice', 'Bob', 'Charlie', 'Diana', 'Eve', 'Frank', 'Grace', 'Henry', 'Ivy', 'Jack'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];

  return Array.from({ length: count }, (_, index) => {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const department = departments[Math.floor(Math.random() * departments.length)];
    const role = roles[Math.floor(Math.random() * roles.length)];

    return {
      id: index + 1,
      name: `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}${index}@example.com`,
      department,
      role,
      salary: Math.floor(50000 + Math.random() * 100000),
      startDate: new Date(
        2018 + Math.floor(Math.random() * 6),
        Math.floor(Math.random() * 12),
        1 + Math.floor(Math.random() * 28)
      ).toISOString().split('T')[0],
      status: statuses[Math.floor(Math.random() * statuses.length)],
    };
  });
}

// Column definitions
const columns: Column<Employee>[] = [
  {
    key: 'id',
    header: 'ID',
    width: '60px',
    align: 'center',
  },
  {
    key: 'name',
    header: 'Name',
    width: '180px',
  },
  {
    key: 'email',
    header: 'Email',
    width: '260px',
    render: (value) => (
      <a href={`mailto:${value}`} className="email-link">
        {String(value)}
      </a>
    ),
  },
  {
    key: 'department',
    header: 'Department',
    width: '130px',
  },
  {
    key: 'role',
    header: 'Role',
    width: '100px',
  },
  {
    key: 'salary',
    header: 'Salary',
    width: '110px',
    align: 'right',
    render: (value) => {
      const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      });
      return formatter.format(Number(value));
    },
  },
  {
    key: 'startDate',
    header: 'Start Date',
    width: '120px',
    render: (value) => {
      const date = new Date(String(value));
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    },
  },
  {
    key: 'status',
    header: 'Status',
    width: '100px',
    align: 'center',
    render: (value) => {
      const statusClasses: Record<string, string> = {
        active: 'status-badge status-badge--active',
        inactive: 'status-badge status-badge--inactive',
        pending: 'status-badge status-badge--pending',
      };
      return (
        <span className={statusClasses[String(value)] || 'status-badge'}>
          {String(value).charAt(0).toUpperCase() + String(value).slice(1)}
        </span>
      );
    },
  },
];

// Demo states enum
type DemoState = 'normal' | 'loading' | 'error' | 'empty';

function App() {
  const [sampleData] = useState(() => generateSampleData(87));
  const [demoState, setDemoState] = useState<DemoState>('normal');

  // Callbacks for demonstration
  const handleSortChange = useCallback((sortConfig: SortConfig<Employee>) => {
    console.log('Sort changed:', sortConfig);
  }, []);

  const handlePageChange = useCallback((page: number) => {
    console.log('Page changed:', page);
  }, []);

  const handlePageSizeChange = useCallback((pageSize: number) => {
    console.log('Page size changed:', pageSize);
  }, []);


  // Determine data based on demo state
  const getData = () => {
    switch (demoState) {
      case 'empty':
        return [];
      default:
        return sampleData;
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">PaginatedTable Demo</h1>
        <p className="app-subtitle">
          A production-ready React table component with sorting and pagination
        </p>
      </header>

      <main className="app-main">
        {/* Demo controls */}
        <section className="demo-controls">
          <h2 className="demo-controls__title">Demo States</h2>
          <div className="demo-controls__buttons">
            <button
              type="button"
              className={`demo-btn ${demoState === 'normal' ? 'demo-btn--active' : ''}`}
              onClick={() => setDemoState('normal')}
            >
              Normal ({sampleData.length} rows)
            </button>
            <button
              type="button"
              className={`demo-btn ${demoState === 'loading' ? 'demo-btn--active' : ''}`}
              onClick={() => setDemoState('loading')}
            >
              Loading
            </button>
            <button
              type="button"
              className={`demo-btn ${demoState === 'error' ? 'demo-btn--active' : ''}`}
              onClick={() => setDemoState('error')}
            >
              Error
            </button>
            <button
              type="button"
              className={`demo-btn ${demoState === 'empty' ? 'demo-btn--active' : ''}`}
              onClick={() => setDemoState('empty')}
            >
              Empty
            </button>
          </div>
        </section>

        {/* <section classname="search-bar">
          <SearchComponent
        </section> */}

        {/* Table component */}
        <section className="table-section">
          <PaginatedTable
            data={getData()}
            columns={columns}
            pageSizeOptions={[10, 25, 50]}
            defaultPageSize={10}
            isLoading={demoState === 'loading'}
            error={demoState === 'error' ? 'Failed to load employee data. Please try again later.' : null}
            onSortChange={handleSortChange}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            ariaLabel="Employee directory table"
            caption="Company Employee Directory"
            hiddenCaption
            emptyState={
              <div className="custom-empty">
                <span className="custom-empty__icon">👥</span>
                <p className="custom-empty__text">No employees found</p>
                <p className="custom-empty__subtext">Try adjusting your filters</p>
              </div>
            }
          />
        </section>

        {/* Feature highlights */}
        <section className="features">
          <h2 className="features__title">Features</h2>
          <ul className="features__list">
            <li>
              <strong>Sortable columns:</strong> Click column headers to sort.
              Cycles through ascending → descending → none.
            </li>
            <li>
              <strong>Stable sorting:</strong> Records with equal values maintain
              their relative order.
            </li>
            <li>
              <strong>Smart pagination:</strong> When changing page size, stays on
              the closest valid page instead of jumping to page 1.
            </li>
            <li>
              <strong>Accessibility:</strong> ARIA attributes, keyboard navigation,
              focus management, and screen reader support.
            </li>
            <li>
              <strong>Performance:</strong> Memoized components, stable callbacks,
              and optimized re-renders.
            </li>
            <li>
              <strong>Responsive:</strong> Adapts gracefully to different screen sizes.
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}

export default App;
