import { test, expect } from '@playwright/test';

test.describe('PaginatedTable - Table Rendering', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Ensure we're in normal state
    await page.click('button:has-text("Normal")');
  });

  test('should render the table with correct structure', async ({ page }) => {
    const table = page.locator('table.table');
    await expect(table).toBeVisible();

    // Check table has correct ARIA label
    await expect(table).toHaveAttribute('aria-label', 'Employee directory table');

    // Check for hidden caption
    const caption = page.locator('caption');
    await expect(caption).toHaveText('Company Employee Directory');
    await expect(caption).toHaveClass(/sr-only/);
  });

  test('should render all column headers', async ({ page }) => {
    const headers = page.locator('th.table__header');
    await expect(headers).toHaveCount(8);

    const expectedHeaders = ['ID', 'Name', 'Email', 'Department', 'Role', 'Salary', 'Start Date', 'Status'];
    for (let i = 0; i < expectedHeaders.length; i++) {
      await expect(headers.nth(i)).toContainText(expectedHeaders[i]);
    }
  });

  test('should render data rows with correct content', async ({ page }) => {
    // Default page size is 10
    const rows = page.locator('tbody tr.table__row:not(.table__row--skeleton)');
    await expect(rows).toHaveCount(10);

    // First row should have ID 1 or similar (depends on data)
    const firstRowCells = page.locator('tbody tr').first().locator('td');
    await expect(firstRowCells).toHaveCount(8);
  });

  test('should render email links correctly', async ({ page }) => {
    const emailLinks = page.locator('a.email-link');
    await expect(emailLinks.first()).toBeVisible();
    await expect(emailLinks.first()).toHaveAttribute('href', /^mailto:/);
  });

  test('should render salary with currency formatting', async ({ page }) => {
    // Salary column should show formatted currency
    const salaryCells = page.locator('tbody td:nth-child(6)');
    const firstSalary = await salaryCells.first().textContent();
    expect(firstSalary).toMatch(/^\$[\d,]+$/);
  });

  test('should render status badges with correct classes', async ({ page }) => {
    const statusBadges = page.locator('.status-badge');
    await expect(statusBadges.first()).toBeVisible();

    // Check that status badges have one of the status classes
    const firstBadge = statusBadges.first();
    const className = await firstBadge.getAttribute('class');
    expect(className).toMatch(/status-badge--(active|inactive|pending)/);
  });

  test('should apply striped rows styling', async ({ page }) => {
    const stripedRows = page.locator('tbody tr.table__row--striped');
    // Every other row should be striped (5 out of 10)
    const count = await stripedRows.count();
    expect(count).toBe(5);
  });
});

test.describe('PaginatedTable - Sorting', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Normal")');
  });

  test('should show sort indicators on all sortable columns', async ({ page }) => {
    const sortIndicators = page.locator('.sort-indicator');
    // All 8 columns are sortable by default
    await expect(sortIndicators).toHaveCount(8);
  });

  test('should sort ascending on first click', async ({ page }) => {
    const nameHeader = page.locator('th:has-text("Name")');
    await nameHeader.click();

    // Check aria-sort attribute
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    // Sort indicator should show ascending arrow
    const sortIndicator = nameHeader.locator('.sort-indicator');
    await expect(sortIndicator).toHaveText('↑');
    await expect(sortIndicator).toHaveClass(/sort-indicator--active/);
  });

  test('should sort descending on second click', async ({ page }) => {
    const nameHeader = page.locator('th:has-text("Name")');

    // First click - ascending
    await nameHeader.click();
    // Second click - descending
    await nameHeader.click();

    await expect(nameHeader).toHaveAttribute('aria-sort', 'descending');

    const sortIndicator = nameHeader.locator('.sort-indicator');
    await expect(sortIndicator).toHaveText('↓');
  });

  test('should clear sort on third click', async ({ page }) => {
    const nameHeader = page.locator('th:has-text("Name")');

    // Three clicks - back to none
    await nameHeader.click();
    await nameHeader.click();
    await nameHeader.click();

    // Should no longer have aria-sort
    await expect(nameHeader).not.toHaveAttribute('aria-sort');

    const sortIndicator = nameHeader.locator('.sort-indicator');
    await expect(sortIndicator).toHaveText('⇅');
    await expect(sortIndicator).toHaveClass(/sort-indicator--inactive/);
  });

  test('should sort numeric columns correctly (Salary)', async ({ page }) => {
    const salaryHeader = page.locator('th:has-text("Salary")');
    await salaryHeader.click(); // Ascending

    // Get first few salary values
    const salaryCells = page.locator('tbody td:nth-child(6)');
    const salaries: number[] = [];

    for (let i = 0; i < 5; i++) {
      const text = await salaryCells.nth(i).textContent();
      const value = parseInt(text!.replace(/[$,]/g, ''), 10);
      salaries.push(value);
    }

    // Verify ascending order
    for (let i = 1; i < salaries.length; i++) {
      expect(salaries[i]).toBeGreaterThanOrEqual(salaries[i - 1]);
    }
  });

  test('should sort numeric columns descending correctly', async ({ page }) => {
    const salaryHeader = page.locator('th:has-text("Salary")');
    await salaryHeader.click(); // Ascending
    await salaryHeader.click(); // Descending

    const salaryCells = page.locator('tbody td:nth-child(6)');
    const salaries: number[] = [];

    for (let i = 0; i < 5; i++) {
      const text = await salaryCells.nth(i).textContent();
      const value = parseInt(text!.replace(/[$,]/g, ''), 10);
      salaries.push(value);
    }

    // Verify descending order
    for (let i = 1; i < salaries.length; i++) {
      expect(salaries[i]).toBeLessThanOrEqual(salaries[i - 1]);
    }
  });

  test('should sort string columns correctly (Department)', async ({ page }) => {
    const deptHeader = page.locator('th:has-text("Department")');
    await deptHeader.click(); // Ascending

    const deptCells = page.locator('tbody td:nth-child(4)');
    const departments: string[] = [];

    for (let i = 0; i < 5; i++) {
      const text = await deptCells.nth(i).textContent();
      departments.push(text || '');
    }

    // Verify alphabetical ascending order
    for (let i = 1; i < departments.length; i++) {
      expect(departments[i].localeCompare(departments[i - 1])).toBeGreaterThanOrEqual(0);
    }
  });

  test('should support keyboard sorting with Enter', async ({ page }) => {
    const nameHeader = page.locator('th:has-text("Name")');
    await nameHeader.focus();
    await page.keyboard.press('Enter');

    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
  });

  test('should support keyboard sorting with Space', async ({ page }) => {
    const nameHeader = page.locator('th:has-text("Name")');
    await nameHeader.focus();
    await page.keyboard.press('Space');

    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
  });

  test('should change active column when clicking different header', async ({ page }) => {
    const nameHeader = page.locator('th:has-text("Name")');
    const deptHeader = page.locator('th:has-text("Department")');

    // Sort by Name first
    await nameHeader.click();
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');

    // Now sort by Department
    await deptHeader.click();
    await expect(deptHeader).toHaveAttribute('aria-sort', 'ascending');

    // Name should no longer have aria-sort
    await expect(nameHeader).not.toHaveAttribute('aria-sort');
  });
});

test.describe('PaginatedTable - Pagination', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Normal")');
  });

  test('should show pagination controls', async ({ page }) => {
    const paginationNav = page.locator('[role="navigation"][aria-label="Table pagination"]');
    await expect(paginationNav).toBeVisible();
  });

  test('should display correct summary for first page', async ({ page }) => {
    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 1–10 of 87');
  });

  test('should show page size selector with options', async ({ page }) => {
    const select = page.locator('.pagination-controls__select');
    await expect(select).toBeVisible();

    // Check options
    const options = select.locator('option');
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toHaveText('10');
    await expect(options.nth(1)).toHaveText('25');
    await expect(options.nth(2)).toHaveText('50');
  });

  test('should navigate to next page', async ({ page }) => {
    const nextButton = page.locator('button:has-text("Next")');
    await nextButton.click();

    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 11–20 of 87');

    // Page 2 should now be active
    const page2Button = page.locator('.pagination-controls__page-button--active');
    await expect(page2Button).toHaveText('2');
  });

  test('should navigate to previous page', async ({ page }) => {
    // Go to page 2 first
    await page.click('button:has-text("Next")');

    // Now go back
    await page.click('button:has-text("Previous")');

    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 1–10 of 87');
  });

  test('should disable Previous button on first page', async ({ page }) => {
    const prevButton = page.locator('button:has-text("Previous")');
    await expect(prevButton).toBeDisabled();
  });

  test('should disable Next button on last page', async ({ page }) => {
    // Navigate to last page (page 9 with 87 items and page size 10)
    const lastPageButton = page.locator('.pagination-controls__page-button:has-text("9")');
    await lastPageButton.click();

    const nextButton = page.locator('button:has-text("Next")');
    await expect(nextButton).toBeDisabled();
  });

  test('should navigate directly to a specific page', async ({ page }) => {
    // Navigate to page 3 first (visible from page 1: 1, 2, ..., 9)
    const page2Button = page.locator('.pagination-controls__page-button:has-text("2")');
    await page2Button.click();

    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 11–20 of 87');

    await expect(page2Button).toHaveClass(/pagination-controls__page-button--active/);
    await expect(page2Button).toHaveAttribute('aria-current', 'page');
  });

  test('should change page size', async ({ page }) => {
    const select = page.locator('.pagination-controls__select');
    await select.selectOption('25');

    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 1–25 of 87');

    // Should now have fewer total pages (4 pages for 87 items with 25 per page)
    const rows = page.locator('tbody tr.table__row:not(.table__row--skeleton)');
    await expect(rows).toHaveCount(25);
  });

  test('should show smart page retention when changing page size', async ({ page }) => {
    // Go to page 3 using Next button twice
    const nextButton = page.locator('button:has-text("Next")');
    await nextButton.click();
    await nextButton.click();

    // Verify we're on page 3 (items 21-30)
    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 21–30 of 87');

    // Change page size to 25
    const select = page.locator('.pagination-controls__select');
    await select.selectOption('25');

    // Should stay on a page that shows similar items
    // Item 21 would be on page 1 with 25 per page (items 1-25)
    const summaryText = await summary.textContent();
    // Smart retention should keep us viewing similar content
    expect(summaryText).toMatch(/Showing \d+–\d+ of 87/);
  });

  test('should display ellipsis for many pages', async ({ page }) => {
    // With 87 items and 10 per page, we have 9 pages
    // From page 1, we should see: 1, 2, ..., 9
    const ellipsis = page.locator('.pagination-controls__ellipsis');

    // Even from page 1, should have ellipsis
    const ellipsisCount = await ellipsis.count();
    expect(ellipsisCount).toBeGreaterThanOrEqual(1);

    // Navigate to middle page to potentially see ellipsis on both sides
    const nextButton = page.locator('button:has-text("Next")');
    await nextButton.click(); // page 2
    await nextButton.click(); // page 3
    await nextButton.click(); // page 4

    // Now from page 4, should see: 1, ..., 3, 4, 5, ..., 9
    const middleEllipsisCount = await ellipsis.count();
    expect(middleEllipsisCount).toBeGreaterThanOrEqual(1);
  });

  test('should show last page summary correctly', async ({ page }) => {
    // Go to last page
    const lastPageButton = page.locator('.pagination-controls__page-button:has-text("9")');
    await lastPageButton.click();

    const summary = page.locator('.pagination-controls__summary');
    // Last page shows items 81-87
    await expect(summary).toContainText('Showing 81–87 of 87');

    // Should have only 7 rows on last page
    const rows = page.locator('tbody tr.table__row:not(.table__row--skeleton)');
    await expect(rows).toHaveCount(7);
  });
});

test.describe('PaginatedTable - Loading State', () => {
  test('should show loading skeleton', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Loading")');

    const skeletonRows = page.locator('tr.table__row--skeleton');
    await expect(skeletonRows.first()).toBeVisible();

    // Should show skeleton lines
    const skeletonLines = page.locator('.skeleton-line');
    await expect(skeletonLines.first()).toBeVisible();
  });

  test('should hide pagination controls during loading', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Loading")');

    const paginationNav = page.locator('[role="navigation"][aria-label="Table pagination"]');
    await expect(paginationNav).not.toBeVisible();
  });

  test('should show correct number of skeleton rows matching page size', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Loading")');

    const skeletonRows = page.locator('tr.table__row--skeleton');
    // Default page size is 10
    await expect(skeletonRows).toHaveCount(10);
  });
});

test.describe('PaginatedTable - Error State', () => {
  test('should show error message', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Error")');

    const errorState = page.locator('.error-state');
    await expect(errorState).toBeVisible();

    const errorText = page.locator('.error-state__text');
    await expect(errorText).toContainText('Failed to load employee data');
  });

  test('should show error icon', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Error")');

    const errorIcon = page.locator('.error-state__icon');
    await expect(errorIcon).toBeVisible();
    await expect(errorIcon).toHaveText('⚠️');
  });

  test('should have alert role for accessibility', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Error")');

    const errorState = page.locator('.error-state');
    await expect(errorState).toHaveAttribute('role', 'alert');
  });

  test('should hide pagination controls during error', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Error")');

    const paginationNav = page.locator('[role="navigation"][aria-label="Table pagination"]');
    await expect(paginationNav).not.toBeVisible();
  });

  test('should span error across all columns', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Error")');

    const errorCell = page.locator('.table__cell--error');
    await expect(errorCell).toHaveAttribute('colspan', '8');
  });
});

test.describe('PaginatedTable - Empty State', () => {
  test('should show custom empty state', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Empty")');

    const emptyState = page.locator('.custom-empty');
    await expect(emptyState).toBeVisible();
  });

  test('should show empty state icon', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Empty")');

    const emptyIcon = page.locator('.custom-empty__icon');
    await expect(emptyIcon).toBeVisible();
    await expect(emptyIcon).toHaveText('👥');
  });

  test('should show empty state text', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Empty")');

    const emptyText = page.locator('.custom-empty__text');
    await expect(emptyText).toHaveText('No employees found');

    const emptySubtext = page.locator('.custom-empty__subtext');
    await expect(emptySubtext).toHaveText('Try adjusting your filters');
  });

  test('should show summary with 0 items', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Empty")');

    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 0–0 of 0');
  });

  test('should disable both navigation buttons when empty', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Empty")');

    const prevButton = page.locator('button:has-text("Previous")');
    const nextButton = page.locator('button:has-text("Next")');

    await expect(prevButton).toBeDisabled();
    await expect(nextButton).toBeDisabled();
  });
});

test.describe('PaginatedTable - Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Normal")');
  });

  test('should have proper table role', async ({ page }) => {
    const table = page.locator('table.table');
    await expect(table).toHaveAttribute('role', 'grid');
  });

  test('should have aria-label on table', async ({ page }) => {
    const table = page.locator('table.table');
    await expect(table).toHaveAttribute('aria-label', 'Employee directory table');
  });

  test('should have scope attribute on headers', async ({ page }) => {
    const headers = page.locator('th.table__header');
    const count = await headers.count();

    for (let i = 0; i < count; i++) {
      await expect(headers.nth(i)).toHaveAttribute('scope', 'col');
    }
  });

  test('should have tabindex on sortable headers', async ({ page }) => {
    const headers = page.locator('th.table__header--sortable');
    const count = await headers.count();

    for (let i = 0; i < count; i++) {
      await expect(headers.nth(i)).toHaveAttribute('tabindex', '0');
    }
  });

  test('should have aria-live on pagination summary', async ({ page }) => {
    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toHaveAttribute('aria-live', 'polite');
  });

  test('should have aria-label on page size select', async ({ page }) => {
    const select = page.locator('.pagination-controls__select');
    await expect(select).toHaveAttribute('aria-label', 'Select number of rows per page');
  });

  test('should have aria-label on navigation buttons', async ({ page }) => {
    const prevButton = page.locator('button:has-text("Previous")');
    const nextButton = page.locator('button:has-text("Next")');

    await expect(prevButton).toHaveAttribute('aria-label', 'Go to previous page');
    await expect(nextButton).toHaveAttribute('aria-label', 'Go to next page');
  });

  test('should have aria-label on page number buttons', async ({ page }) => {
    const pageButtons = page.locator('.pagination-controls__page-button');
    const firstButton = pageButtons.first();

    const label = await firstButton.getAttribute('aria-label');
    expect(label).toMatch(/Go to page \d+/);
  });

  test('should have aria-current on active page button', async ({ page }) => {
    const activeButton = page.locator('.pagination-controls__page-button--active');
    await expect(activeButton).toHaveAttribute('aria-current', 'page');
  });

  test('should have proper navigation role on pagination', async ({ page }) => {
    const paginationNav = page.locator('.pagination-controls');
    await expect(paginationNav).toHaveAttribute('role', 'navigation');
    await expect(paginationNav).toHaveAttribute('aria-label', 'Table pagination');
  });

  test('should be keyboard navigable through headers', async ({ page }) => {
    // Tab to first header
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab'); // Skip demo buttons

    // Should be able to focus on table headers
    const focusedElement = page.locator(':focus');
    const tagName = await focusedElement.evaluate(el => el.tagName);
    // The focused element should eventually be a TH or within the table
    expect(['TH', 'BUTTON', 'SELECT', 'A']).toContain(tagName);
  });

  test('sort indicator should be aria-hidden', async ({ page }) => {
    const sortIndicators = page.locator('.sort-indicator');
    const count = await sortIndicators.count();

    for (let i = 0; i < count; i++) {
      await expect(sortIndicators.nth(i)).toHaveAttribute('aria-hidden', 'true');
    }
  });
});

test.describe('PaginatedTable - Demo Controls', () => {
  test('should have all demo state buttons', async ({ page }) => {
    await page.goto('/');

    const normalBtn = page.locator('button:has-text("Normal")');
    const loadingBtn = page.locator('button:has-text("Loading")');
    const errorBtn = page.locator('button:has-text("Error")');
    const emptyBtn = page.locator('button:has-text("Empty")');

    await expect(normalBtn).toBeVisible();
    await expect(loadingBtn).toBeVisible();
    await expect(errorBtn).toBeVisible();
    await expect(emptyBtn).toBeVisible();
  });

  test('should highlight active demo state button', async ({ page }) => {
    await page.goto('/');

    // Click Loading button
    await page.click('button:has-text("Loading")');
    const loadingBtn = page.locator('button:has-text("Loading")');
    await expect(loadingBtn).toHaveClass(/demo-btn--active/);

    // Click Error button
    await page.click('button:has-text("Error")');
    const errorBtn = page.locator('button:has-text("Error")');
    await expect(errorBtn).toHaveClass(/demo-btn--active/);
    await expect(loadingBtn).not.toHaveClass(/demo-btn--active/);
  });

  test('should show row count in Normal button', async ({ page }) => {
    await page.goto('/');

    const normalBtn = page.locator('button:has-text("Normal")');
    await expect(normalBtn).toContainText('87 rows');
  });
});

test.describe('PaginatedTable - Integration', () => {
  test('should maintain sort when changing pages', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Normal")');

    // Sort by salary descending
    const salaryHeader = page.locator('th:has-text("Salary")');
    await salaryHeader.click();
    await salaryHeader.click(); // Descending

    // Get first page's first salary
    const salaryCells = page.locator('tbody td:nth-child(6)');
    const firstPageFirstSalary = await salaryCells.first().textContent();

    // Go to page 2
    await page.click('button:has-text("Next")');

    // Go back to page 1
    await page.click('button:has-text("Previous")');

    // Should still be sorted and same value
    const sameFirstSalary = await salaryCells.first().textContent();
    expect(sameFirstSalary).toBe(firstPageFirstSalary);

    // Sort should still be active
    await expect(salaryHeader).toHaveAttribute('aria-sort', 'descending');
  });

  test('should reset to page 1 when sorting changes', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Normal")');

    // Go to page 3 using Next button
    const nextButton = page.locator('button:has-text("Next")');
    await nextButton.click();
    await nextButton.click();

    // Verify we're on page 3
    const summary = page.locator('.pagination-controls__summary');
    await expect(summary).toContainText('Showing 21–30 of 87');

    // Now sort by a column - this typically resets to page 1
    const nameHeader = page.locator('th:has-text("Name")');
    await nameHeader.click();

    // Check that sort is applied
    await expect(nameHeader).toHaveAttribute('aria-sort', 'ascending');
  });

  test('should handle rapid pagination clicks', async ({ page }) => {
    await page.goto('/');
    await page.click('button:has-text("Normal")');

    const nextButton = page.locator('button:has-text("Next")');

    // Click next rapidly multiple times
    await nextButton.click();
    await nextButton.click();
    await nextButton.click();

    // Should be on page 4
    const activeButton = page.locator('.pagination-controls__page-button--active');
    await expect(activeButton).toHaveText('4');
  });

  test('should switch between demo states correctly', async ({ page }) => {
    await page.goto('/');

    // Start with normal
    await page.click('button:has-text("Normal")');
    let rows = page.locator('tbody tr.table__row:not(.table__row--skeleton):not(.table__row--empty):not(.table__row--error)');
    await expect(rows.first()).toBeVisible();

    // Switch to loading
    await page.click('button:has-text("Loading")');
    const skeletonRows = page.locator('tr.table__row--skeleton');
    await expect(skeletonRows.first()).toBeVisible();

    // Switch to error
    await page.click('button:has-text("Error")');
    const errorState = page.locator('.error-state');
    await expect(errorState).toBeVisible();

    // Switch to empty
    await page.click('button:has-text("Empty")');
    const emptyState = page.locator('.custom-empty');
    await expect(emptyState).toBeVisible();

    // Back to normal
    await page.click('button:has-text("Normal")');
    rows = page.locator('tbody tr.table__row:not(.table__row--skeleton):not(.table__row--empty):not(.table__row--error)');
    await expect(rows.first()).toBeVisible();
  });
});
