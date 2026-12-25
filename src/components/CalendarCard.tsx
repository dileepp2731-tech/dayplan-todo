import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  formatMonthYear,
  getMonthGrid,
  parseDateKey,
  shiftMonthKey,
  todayKey,
} from '../utils/time';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface CalendarCardProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onClose?: () => void;
  taskCountByDate: Map<string, { total: number; done: number }>;
}

export const CalendarCard: React.FC<CalendarCardProps> = ({
  selectedDate,
  onSelectDate,
  onClose,
  taskCountByDate,
}) => {
  const [displayMonth, setDisplayMonth] = useState(selectedDate);
  const today = todayKey();

  useEffect(() => {
    setDisplayMonth(selectedDate);
  }, [selectedDate]);

  const grid = useMemo(() => getMonthGrid(displayMonth), [displayMonth]);
  const monthIdx = parseDateKey(displayMonth).getMonth();

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          {formatMonthYear(displayMonth)}
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDisplayMonth((m) => shiftMonthKey(m, -1))}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(today)}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-brand-500/15"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setDisplayMonth((m) => shiftMonthKey(m, 1))}
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="ml-0.5 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Hide calendar"
              title="Hide calendar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mb-2 grid grid-cols-7 text-center">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-[11px] font-semibold text-slate-400 dark:text-slate-500"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {grid.map((dateKey) => {
          const d = parseDateKey(dateKey);
          const inMonth = d.getMonth() === monthIdx;
          const isSelected = dateKey === selectedDate;
          const isToday = dateKey === today;
          const meta = taskCountByDate.get(dateKey);
          const allDone = meta && meta.total > 0 && meta.done === meta.total;

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              className={`relative flex h-10 w-full flex-col items-center justify-center rounded-xl text-sm font-medium transition-all ${
                isSelected
                  ? 'bg-brand-600 text-white shadow-sm'
                  : isToday
                  ? 'bg-brand-50 font-bold text-brand-700 ring-1 ring-brand-200 dark:bg-brand-500/20 dark:text-brand-300 dark:ring-brand-500/40'
                  : inMonth
                  ? 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  : 'text-slate-300 hover:bg-slate-100/60 dark:text-slate-600 dark:hover:bg-slate-800/50'
              }`}
              aria-label={dateKey}
            >
              <span>{d.getDate()}</span>
              {meta && meta.total > 0 && (
                <span
                  className={`absolute bottom-1 h-1.5 w-1.5 rounded-full ${
                    isSelected
                      ? 'bg-white'
                      : allDone
                      ? 'bg-emerald-500'
                      : 'bg-brand-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>Pick any date to plan</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Auto-saved
        </span>
      </div>
    </div>
  );
};
