import { describe, expect, it } from 'vitest';
import {
  buildMonthGrid,
  formatMonthYear,
  shiftMonth,
  WEEKDAY_LABELS,
} from '../calendar';

describe('calendar helpers', () => {
  it('exposes 7 Sunday-first weekday labels', () => {
    expect(WEEKDAY_LABELS).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
  });

  it('always builds a 42-cell (6-week) Sunday-first grid', () => {
    const today = new Date(2026, 10, 29); // Nov 29, 2026 (Sunday)
    const grid = buildMonthGrid(2026, 10, today);

    expect(grid).toHaveLength(42);
    // Nov 1, 2026 is a Sunday, so cell 0 is Nov 1
    expect(grid[0].isoDate).toBe('2026-11-01');
    expect(grid[0].isCurrentMonth).toBe(true);
    expect(grid[29].isoDate).toBe('2026-11-30');
    expect(grid[29].isCurrentMonth).toBe(true);
    // Trailing days belong to December 2026
    expect(grid[30].isoDate).toBe('2026-12-01');
    expect(grid[30].isCurrentMonth).toBe(false);
    // Exactly one cell is marked as today
    const todayCells = grid.filter((cell) => cell.isToday);
    expect(todayCells).toHaveLength(1);
    expect(todayCells[0].isoDate).toBe('2026-11-29');
  });

  it('handles leap year February 2024 accurately', () => {
    const grid = buildMonthGrid(2024, 1, new Date(2024, 1, 29));
    const febDays = grid.filter((cell) => cell.isCurrentMonth);

    expect(febDays).toHaveLength(29);
    expect(febDays[febDays.length - 1].isoDate).toBe('2024-02-29');
    expect(febDays[febDays.length - 1].isToday).toBe(true);
    // Feb 1, 2024 was a Thursday (index 4), so cells 0..3 are Jan 28..31
    expect(grid[0].isoDate).toBe('2024-01-28');
    expect(grid[0].isCurrentMonth).toBe(false);
    expect(grid[4].isoDate).toBe('2024-02-01');
  });

  it('handles non-leap year February 2026 accurately', () => {
    const grid = buildMonthGrid(2026, 1, new Date(2026, 1, 14));
    const febDays = grid.filter((cell) => cell.isCurrentMonth);

    expect(febDays).toHaveLength(28);
    expect(febDays[febDays.length - 1].isoDate).toBe('2026-02-28');
  });

  it('shifts months across year boundaries', () => {
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, monthIndex: 11 });
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 });
    expect(shiftMonth(2026, 5, 2)).toEqual({ year: 2026, monthIndex: 7 });
  });

  it('formats month and year labels', () => {
    expect(formatMonthYear(2026, 10)).toBe('November 2026');
    expect(formatMonthYear(2024, 1)).toBe('February 2024');
  });
});
