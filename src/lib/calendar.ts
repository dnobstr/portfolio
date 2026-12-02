export interface CalendarDay {
  date: Date;
  isoDate: string;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export const WEEKDAY_LABELS = [
  'Su',
  'Mo',
  'Tu',
  'We',
  'Th',
  'Fr',
  'Sa',
] as const;

function toLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const normalized = new Date(year, monthIndex + delta, 1);
  return {
    year: normalized.getFullYear(),
    monthIndex: normalized.getMonth(),
  };
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, monthIndex, 1));
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  today: Date = new Date()
): CalendarDay[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const targetYear = firstOfMonth.getFullYear();
  const targetMonth = firstOfMonth.getMonth();
  const startOffset = firstOfMonth.getDay(); // 0 = Sunday .. 6 = Saturday
  const todayIso = toLocalIsoDate(today);

  const cells: CalendarDay[] = [];
  for (let index = 0; index < 42; index += 1) {
    const cellDate = new Date(targetYear, targetMonth, 1 - startOffset + index);
    const isoDate = toLocalIsoDate(cellDate);
    cells.push({
      date: cellDate,
      isoDate,
      dayOfMonth: cellDate.getDate(),
      isCurrentMonth:
        cellDate.getFullYear() === targetYear &&
        cellDate.getMonth() === targetMonth,
      isToday: isoDate === todayIso,
    });
  }

  return cells;
}
