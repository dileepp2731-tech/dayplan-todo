import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { toPng } from 'html-to-image';
import {
  Check,
  Download,
  Loader2,
  RectangleHorizontal,
  RectangleVertical,
  X,
} from 'lucide-react';
import { SimpleTask } from '../types';
import {
  formatDuration,
  formatLongDate,
  formatTime12h,
  formatWeekday,
  getDurationMinutes,
} from '../utils/time';

interface SaveImageModalProps {
  open: boolean;
  onClose: () => void;
  dateKey: string;
  tasks: SimpleTask[];
  isDark: boolean;
}

type Orientation = 'portrait' | 'landscape';

export const SaveImageModal: React.FC<SaveImageModalProps> = ({
  open,
  onClose,
  dateKey,
  tasks,
  isDark,
}) => {
  const [orientation, setOrientation] = useState<Orientation>('portrait');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalMinutes = tasks.reduce(
    (sum, t) => sum + getDurationMinutes(t.startTime, t.endTime),
    0
  );

  const renderImage = useCallback(async () => {
    if (!sheetRef.current) return;
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      await new Promise((r) => window.setTimeout(r, 40));
      const dataUrl = await toPng(sheetRef.current, {
        pixelRatio: 2,
        backgroundColor: isDark ? '#0b1120' : '#ffffff',
        skipFonts: true,
      });
      setPreviewUrl(dataUrl);
    } catch (err) {
      console.error('Image export failed:', err);
      setError('Could not generate image preview.');
    } finally {
      setLoading(false);
    }
  }, [isDark]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(renderImage, 60);
    return () => window.clearTimeout(t);
  }, [open, orientation, dateKey, tasks, isDark, renderImage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const filename = `Daily_Plan_${dateKey}.png`;
    const link = document.createElement('a');
    link.download = filename;
    link.href = previewUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setSaved(true);
  };

  if (!open) return null;

  const width = orientation === 'landscape' ? 1200 : 800;
  const twoCol = orientation === 'landscape' && tasks.length > 5;
  const bg = isDark ? '#0b1120' : '#ffffff';
  const cardBg = isDark ? '#111a2e' : '#f8fafc';
  const border = isDark ? '#1e293b' : '#e2e8f0';
  const textPrimary = isDark ? '#f1f5f9' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';
  const accent = isDark ? '#818cf8' : '#4f46e5';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Save day as image"
    >
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Save Day as Image
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily_Plan_{dateKey}.png
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Orientation Toggle + Preview */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOrientation('portrait')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                orientation === 'portrait'
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <RectangleVertical className="h-3.5 w-3.5" />
              Portrait
            </button>
            <button
              type="button"
              onClick={() => setOrientation('landscape')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                orientation === 'landscape'
                  ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-400 dark:bg-brand-500/20 dark:text-brand-300'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <RectangleHorizontal className="h-3.5 w-3.5" />
              Landscape
            </button>
          </div>

          <div className="relative flex min-h-[260px] flex-1 items-start justify-center overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-3 dark:border-slate-700 dark:bg-slate-950">
            {loading && !previewUrl && (
              <div className="flex h-60 items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                Preparing image...
              </div>
            )}
            {error && <p className="m-auto text-xs text-rose-500">{error}</p>}
            {previewUrl && !error && (
              <div className="relative w-full">
                {loading && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/60 dark:bg-slate-950/60">
                    <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
                  </div>
                )}
                <img
                  src={previewUrl}
                  alt={`Daily plan preview for ${dateKey}`}
                  className="mx-auto w-full rounded-lg shadow-md"
                />
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!previewUrl || loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            {saved ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Saved! Download Again
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </>
            )}
          </button>
        </div>
      </div>

      {/* Clean button-free off-screen sheet rendered to PNG */}
      {createPortal(
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-12000px',
            top: 0,
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <div
            ref={sheetRef}
            style={{
              width,
              backgroundColor: bg,
              color: textPrimary,
              padding: '40px 44px',
              boxSizing: 'border-box',
              fontFamily:
                'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}
          >
            {/* Top accent bar */}
            <div
              style={{
                height: 5,
                borderRadius: 999,
                background: 'linear-gradient(90deg, #4f46e5, #0ea5e9)',
                marginBottom: 26,
              }}
            />

            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 20,
                paddingBottom: 20,
                borderBottom: `2px solid ${border}`,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: accent,
                    marginBottom: 6,
                  }}
                >
                  Daily Plan
                </div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 800,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.1,
                  }}
                >
                  {formatLongDate(dateKey)}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 16,
                    fontWeight: 600,
                    color: textMuted,
                  }}
                >
                  {formatWeekday(dateKey)}
                </div>
              </div>

              <div
                style={{
                  textAlign: 'right',
                  fontSize: 13,
                  fontWeight: 600,
                  color: textMuted,
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 800, color: textPrimary }}>
                  {tasks.length} task{tasks.length === 1 ? '' : 's'}
                </div>
                <div style={{ marginTop: 4 }}>
                  {completedCount} done · {formatDuration(totalMinutes)} total
                </div>
              </div>
            </div>

            {/* Chronological Task List */}
            <div style={{ marginTop: 26 }}>
              {tasks.length === 0 ? (
                <div
                  style={{
                    padding: '40px 24px',
                    borderRadius: 14,
                    border: `2px dashed ${border}`,
                    backgroundColor: cardBg,
                    textAlign: 'center',
                    fontSize: 14,
                    color: textMuted,
                  }}
                >
                  No tasks planned for this day.
                </div>
              ) : (
                <div
                  style={{
                    display: twoCol ? 'grid' : 'flex',
                    gridTemplateColumns: twoCol ? '1fr 1fr' : undefined,
                    flexDirection: twoCol ? undefined : 'column',
                    gap: 12,
                  }}
                >
                  {tasks.map((task) => {
                    const dur = getDurationMinutes(task.startTime, task.endTime);
                    return (
                      <div
                        key={task.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 16,
                          padding: '15px 18px',
                          borderRadius: 14,
                          backgroundColor: cardBg,
                          border: `1px solid ${border}`,
                          borderLeft: `5px solid ${task.completed ? '#10b981' : accent}`,
                        }}
                      >
                        <div
                          style={{
                            width: 170,
                            flexShrink: 0,
                            borderRight: `1px solid ${border}`,
                            paddingRight: 14,
                          }}
                        >
                          <div style={{ fontSize: 14, fontWeight: 700, color: textPrimary }}>
                            {formatTime12h(task.startTime)} – {formatTime12h(task.endTime)}
                          </div>
                          <div style={{ marginTop: 3, fontSize: 11, fontWeight: 600, color: textMuted }}>
                            {formatDuration(dur)}
                          </div>
                        </div>

                        <div
                          style={{
                            flex: 1,
                            minWidth: 0,
                            fontSize: 16,
                            fontWeight: 600,
                            color: task.completed ? textMuted : textPrimary,
                            textDecoration: task.completed ? 'line-through' : 'none',
                            wordBreak: 'break-word',
                          }}
                        >
                          {task.title}
                        </div>

                        <div
                          style={{
                            flexShrink: 0,
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: task.completed
                              ? isDark
                                ? 'rgba(16,185,129,0.2)'
                                : '#d1fae5'
                              : isDark
                              ? 'rgba(99,102,241,0.2)'
                              : '#eef2ff',
                            color: task.completed
                              ? isDark
                                ? '#6ee7b7'
                                : '#047857'
                              : isDark
                              ? '#c7d2fe'
                              : '#4338ca',
                          }}
                        >
                          {task.completed ? 'Done' : 'Pending'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div
              style={{
                marginTop: 28,
                paddingTop: 14,
                borderTop: `1px solid ${border}`,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11,
                color: textMuted,
              }}
            >
              <span>Simple Day Planner</span>
              <span>{dateKey}</span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
