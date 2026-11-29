import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  RefreshCw,
  TriangleAlert,
} from 'lucide-react';
import { usePortfolioData } from '../../context/PortfolioDataContext';
import { GNOME_EASE } from '../../lib/adwaita';
import {
  buildMonthGrid,
  formatMonthYear,
  shiftMonth,
  WEEKDAY_LABELS,
} from '../../lib/calendar';
import { formatLockDate } from '../../lib/format';

interface CalendarPopoverProps {
  now: Date;
}

export function CalendarPopover({ now }: CalendarPopoverProps) {
  const { projects, loading, error, isUsingDefaults, refreshData } =
    usePortfolioData();

  const [viewMonth, setViewMonth] = useState<{
    year: number;
    monthIndex: number;
  }>(() => ({
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
  }));

  const isViewingCurrentMonth =
    viewMonth.year === now.getFullYear() &&
    viewMonth.monthIndex === now.getMonth();

  const days = useMemo(
    () => buildMonthGrid(viewMonth.year, viewMonth.monthIndex, now),
    [viewMonth.year, viewMonth.monthIndex, now]
  );

  const monthLabel = formatMonthYear(viewMonth.year, viewMonth.monthIndex);

  const handleStepMonth = (delta: number) => {
    setViewMonth((prev) => shiftMonth(prev.year, prev.monthIndex, delta));
  };

  const handleResetToday = () => {
    setViewMonth({
      year: now.getFullYear(),
      monthIndex: now.getMonth(),
    });
  };

  return (
    <motion.div
      role="dialog"
      aria-label="Calendar and system status"
      initial={{ opacity: 0, y: -8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.98 }}
      transition={{ duration: 0.16, ease: GNOME_EASE }}
      className="shell-popover fixed top-10 left-1/2 z-[2400] w-[320px] max-w-[calc(100vw-16px)] -translate-x-1/2 rounded-2xl p-4 shadow-2xl"
    >
      {/* Today Header */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium tracking-wide text-white/55 uppercase">
            Today
          </p>
          <p className="text-sm font-semibold text-white">
            {formatLockDate(now)}
          </p>
        </div>
        {!isViewingCurrentMonth && (
          <button
            type="button"
            onClick={handleResetToday}
            className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90 transition-colors hover:bg-white/20"
          >
            Today
          </button>
        )}
      </div>

      {/* Month Controls */}
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleStepMonth(-1)}
          aria-label="Previous month"
          className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-semibold tracking-tight text-white">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={() => handleStepMonth(1)}
          aria-label="Next month"
          className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday Labels */}
      <div className="mb-1 grid grid-cols-7 text-center">
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            className="py-1 text-[11px] font-medium text-white/45"
          >
            {label}
          </span>
        ))}
      </div>

      {/* 6-Week Day Grid */}
      <div className="grid grid-cols-7 gap-y-0.5 text-center tabular-nums">
        {days.map((day) => (
          <div
            key={day.isoDate}
            aria-current={day.isToday ? 'date' : undefined}
            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs transition-colors ${
              day.isToday
                ? 'font-semibold text-white shadow-sm'
                : day.isCurrentMonth
                  ? 'text-white/90 hover:bg-white/10'
                  : 'text-white/30'
            }`}
            style={
              day.isToday
                ? { backgroundColor: 'var(--adw-accent)' }
                : undefined
            }
          >
            {day.dayOfMonth}
          </div>
        ))}
      </div>

      {/* Compact Data Status Footer */}
      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
        <div className="flex min-w-0 items-center gap-2">
          {error ? (
            <TriangleAlert
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--adw-warning)' }}
            />
          ) : loading ? (
            <Database
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--adw-accent)' }}
            />
          ) : (
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: 'var(--adw-success)' }}
            />
          )}
          <span className="truncate text-white/80">
            {loading
              ? 'Syncing portfolio…'
              : error
                ? 'Fallback mode'
                : isUsingDefaults
                  ? `Local defaults · ${projects.length} projects`
                  : `Supabase live · ${projects.length} projects`}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void refreshData()}
          disabled={loading}
          aria-label="Refresh portfolio data"
          title="Refresh portfolio data"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/12 hover:text-white disabled:opacity-40"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
          />
        </button>
      </div>
    </motion.div>
  );
}
