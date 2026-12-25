import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Moon,
  Pencil,
  Plus,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { SimpleTask } from './types';
import { CalendarCard } from './components/CalendarCard';
import { SaveImageModal } from './components/SaveImageModal';
import {
  formatDuration,
  formatLongDate,
  formatTime12h,
  formatWeekday,
  generateId,
  getDurationMinutes,
  minutesToTime,
  shiftDateKey,
  timeToMinutes,
  todayKey,
} from './utils/time';

const TASKS_STORAGE_KEY = 'simple_day_planner_tasks_v1';
const THEME_STORAGE_KEY = 'simple_day_planner_theme_v1';

function loadTasks(): SimpleTask[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function App() {
  const [tasks, setTasks] = useState<SimpleTask[]>(loadTasks);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  // Add form state
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [formError, setFormError] = useState<string | null>(null);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  // Image export modal & collapsible calendar
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(true);

  // Persist tasks automatically
  useEffect(() => {
    try {
      localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  }, [tasks]);

  // Persist & apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Map date -> { total, done } for calendar dots
  const taskCountByDate = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    for (const t of tasks) {
      const entry = map.get(t.date) ?? { total: 0, done: 0 };
      entry.total += 1;
      if (t.completed) entry.done += 1;
      map.set(t.date, entry);
    }
    return map;
  }, [tasks]);

  // Tasks for selected date sorted chronologically
  const dayTasks = useMemo(() => {
    return tasks
      .filter((t) => t.date === selectedDate)
      .sort((a, b) => {
        const diff = timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
        if (diff !== 0) return diff;
        return timeToMinutes(a.endTime) - timeToMinutes(b.endTime);
      });
  }, [tasks, selectedDate]);

  const completedCount = dayTasks.filter((t) => t.completed).length;
  const totalMinutes = dayTasks.reduce(
    (sum, t) => sum + getDurationMinutes(t.startTime, t.endTime),
    0
  );
  const progressPct =
    dayTasks.length === 0
      ? 0
      : Math.round((completedCount / dayTasks.length) * 100);

  const formDuration = getDurationMinutes(startTime, endTime);

  const handleStartChange = (value: string) => {
    setStartTime(value);
    setFormError(null);
    const s = timeToMinutes(value);
    const e = timeToMinutes(endTime);
    if (e <= s) {
      setEndTime(minutesToTime(Math.min(1440, s + 60)));
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) {
      setFormError('Enter what you want to do.');
      return;
    }
    if (!startTime || !endTime || timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setFormError('End time must be after start time.');
      return;
    }

    const nextTask: SimpleTask = {
      id: generateId(),
      date: selectedDate,
      title: clean,
      startTime,
      endTime,
      completed: false,
    };
    setTasks((prev) => [...prev, nextTask]);
    setTitle('');
    setFormError(null);

    // Advance default time slot smoothly to the end of the just-added task
    const nextStart = timeToMinutes(endTime);
    if (nextStart < 1380) {
      setStartTime(minutesToTime(nextStart));
      setEndTime(minutesToTime(Math.min(1439, nextStart + 60)));
    }
  };

  const toggleComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const startEdit = (task: SimpleTask) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditStart(task.startTime);
    setEditEnd(task.endTime);
  };

  const saveEdit = (id: string) => {
    const clean = editTitle.trim();
    if (!clean || timeToMinutes(editEnd) <= timeToMinutes(editStart)) return;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, title: clean, startTime: editStart, endTime: editEnd }
          : t
      )
    );
    setEditingId(null);
  };

  const isToday = selectedDate === todayKey();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Minimal Top Bar */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white shadow-sm">
              <Clock className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              DayPlan
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            aria-label="Toggle theme"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Layout: Full focus on the selected day once calendar closes */}
      <main
        className={`mx-auto px-4 py-6 sm:px-6 lg:py-8 ${
          calendarOpen ? 'max-w-5xl' : 'max-w-3xl'
        }`}
      >
        <div
          className={
            calendarOpen
              ? 'grid grid-cols-1 gap-6 lg:grid-cols-12'
              : 'flex flex-col gap-4'
          }
        >
          {/* Calendar (visible only when opened; disappears after selecting a date) */}
          {calendarOpen && (
            <div className="lg:col-span-4">
              <div className="lg:sticky lg:top-6">
                <CalendarCard
                  selectedDate={selectedDate}
                  onSelectDate={(d) => {
                    setSelectedDate(d);
                    setEditingId(null);
                    setCalendarOpen(false);
                  }}
                  onClose={() => setCalendarOpen(false)}
                  taskCountByDate={taskCountByDate}
                />
              </div>
            </div>
          )}

          {/* Selected Day's Simple To-Do Plan */}
          <section className={calendarOpen ? 'space-y-4 lg:col-span-8' : 'space-y-4'}>
          {/* Date Header & Save as Image Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-5">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
                  {formatLongDate(selectedDate)}
                </h1>
                {isToday && (
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    Today
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium">{formatWeekday(selectedDate)}</span>
                <span>·</span>
                <span>
                  {completedCount}/{dayTasks.length} done
                </span>
                {totalMinutes > 0 && (
                  <>
                    <span>·</span>
                    <span>{formatDuration(totalMinutes)}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!calendarOpen && (
                <button
                  type="button"
                  onClick={() => setCalendarOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 sm:text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Calendar className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  Calendar
                </button>
              )}

              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
                  className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                  aria-label="Previous day"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
                  className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                  aria-label="Next day"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSaveModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                Save as Image
              </button>
            </div>

            {/* Subtle progress bar when tasks exist */}
            {dayTasks.length > 0 && (
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>

          {/* Simple Inline Add Task Bar */}
          <form
            onSubmit={handleAddTask}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Task
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="What do you want to do?"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-end">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    From
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => handleStartChange(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    To
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setFormError(null);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 dark:bg-brand-600 dark:hover:bg-brand-700"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs">
              {formError ? (
                <span className="font-medium text-rose-500">{formError}</span>
              ) : (
                <span className="text-slate-400">
                  Press Enter to add · sorted automatically by time
                </span>
              )}
              {formDuration > 0 && (
                <span className="font-semibold text-brand-600 dark:text-brand-400">
                  {formatDuration(formDuration)}
                </span>
              )}
            </div>
          </form>

          {/* Simple Chronological Task List */}
          <div className="space-y-2">
            {dayTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  No tasks planned for {formatLongDate(selectedDate)}.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Add a task and time range above to start your day.
                </p>
              </div>
            ) : (
              dayTasks.map((task) => {
                const dur = getDurationMinutes(task.startTime, task.endTime);
                const isEditing = editingId === task.id;

                if (isEditing) {
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl border border-brand-300 bg-white p-3.5 shadow-sm dark:border-brand-500/50 dark:bg-slate-900"
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          autoFocus
                          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            value={editStart}
                            onChange={(e) => setEditStart(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <span className="text-xs text-slate-400">–</span>
                          <input
                            type="time"
                            value={editEnd}
                            onChange={(e) => setEditEnd(e.target.value)}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => saveEdit(task.id)}
                            className="rounded-lg bg-brand-600 p-2 text-white hover:bg-brand-700"
                            aria-label="Save changes"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                            aria-label="Cancel edit"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={task.id}
                    className={`group flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 shadow-soft transition-colors dark:bg-slate-900 ${
                      task.completed
                        ? 'border-emerald-200/80 opacity-70 dark:border-emerald-500/20'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleComplete(task.id)}
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        task.completed
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 hover:border-brand-500 dark:border-slate-600'
                      }`}
                      aria-label={task.completed ? 'Mark undone' : 'Mark done'}
                    >
                      {task.completed && <Check className="h-3.5 w-3.5" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-sm font-semibold ${
                          task.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-brand-600 dark:text-brand-400">
                          {formatTime12h(task.startTime)} – {formatTime12h(task.endTime)}
                        </span>
                        <span>·</span>
                        <span>{formatDuration(dur)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        aria-label="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(task.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
        </div>
      </main>

      <SaveImageModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        dateKey={selectedDate}
        tasks={dayTasks}
        isDark={isDark}
      />
    </div>
  );
}

export default App;
