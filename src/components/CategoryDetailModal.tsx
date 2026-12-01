import { useEffect, useMemo } from "react";
import { formatDuration, getPercentage } from "../utils/time";
import type { ActivityRecord, CategoryBreakdown } from "../types/electron";

interface CategoryDetailModalProps {
  category: CategoryBreakdown;
  activities: ActivityRecord[];
  totalTime: number;
  dateRange: { start: number; end: number };
  onClose: () => void;
}

interface RankedItem {
  key: string;
  label: string;
  sublabel?: string;
  duration: number;
}

function rankBy(
  items: ActivityRecord[],
  getKey: (a: ActivityRecord) => string | null,
  getSublabel?: (a: ActivityRecord) => string,
): RankedItem[] {
  const map = new Map<string, RankedItem>();
  for (const a of items) {
    const key = getKey(a);
    if (!key) continue;
    const existing = map.get(key);
    if (existing) {
      existing.duration += a.duration;
    } else {
      map.set(key, { key, label: key, sublabel: getSublabel?.(a), duration: a.duration });
    }
  }
  return [...map.values()].sort((a, b) => b.duration - a.duration);
}

function RankedList({
  title,
  items,
  total,
  color,
  emptyText,
  limit = 8,
}: {
  title: string;
  items: RankedItem[];
  total: number;
  color: string;
  emptyText: string;
  limit?: number;
}) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wider text-grey-500 mb-3">{title}</p>
      {items.length === 0 ? (
        <p className="text-grey-600 text-xs py-2">{emptyText}</p>
      ) : (
        <div className="space-y-2">
          {items.slice(0, limit).map((item) => (
            <div key={item.key} className="flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate" title={item.label}>{item.label}</p>
                {item.sublabel && (
                  <p className="text-[10px] text-grey-500 truncate">{item.sublabel}</p>
                )}
              </div>
              <div className="w-20 h-1.5 bg-grey-800 rounded-full overflow-hidden shrink-0">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${getPercentage(item.duration, total)}%`, backgroundColor: color }}
                />
              </div>
              <span className="text-xs text-grey-500 w-14 text-right shrink-0">
                {formatDuration(item.duration)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function CategoryDetailModal({
  category,
  activities,
  totalTime,
  dateRange,
  onClose,
}: CategoryDetailModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const categoryActivities = useMemo(
    () => activities.filter((a) => (a.category_id ?? 0) === category.category_id),
    [activities, category.category_id],
  );

  const categoryTotal = category.total_duration;
  const color = category.category_color;

  const apps = useMemo(() => rankBy(categoryActivities, (a) => a.app_name), [categoryActivities]);
  const websites = useMemo(() => rankBy(categoryActivities, (a) => a.domain), [categoryActivities]);
  const projects = useMemo(() => rankBy(categoryActivities, (a) => a.project_name), [categoryActivities]);
  const windows = useMemo(
    () => rankBy(categoryActivities, (a) => a.window_title || null, (a) => a.app_name),
    [categoryActivities],
  );

  // Hourly breakdown for a single day, daily breakdown for longer ranges
  const isMultiDay = dateRange.end - dateRange.start > DAY_MS;
  const timeline = useMemo(() => {
    if (isMultiDay) {
      const days: Array<{ key: string; label: string; duration: number }> = [];
      const start = new Date(dateRange.start);
      start.setHours(0, 0, 0, 0);
      for (let t = start.getTime(); t <= dateRange.end; t += DAY_MS) {
        const d = new Date(t);
        days.push({
          key: d.toDateString(),
          label: d.toLocaleDateString("en-US", { weekday: "short" }),
          duration: 0,
        });
      }
      for (const a of categoryActivities) {
        const day = days.find((d) => d.key === new Date(a.start_time).toDateString());
        if (day) day.duration += a.duration;
      }
      return days;
    }
    const hours = Array.from({ length: 24 }, (_, h) => ({
      key: String(h),
      label: `${h}`,
      duration: 0,
    }));
    for (const a of categoryActivities) {
      hours[new Date(a.start_time).getHours()].duration += a.duration;
    }
    return hours;
  }, [categoryActivities, dateRange.start, dateRange.end, isMultiDay]);

  const timelineMax = Math.max(...timeline.map((t) => t.duration), 1);
  const peak = timeline.reduce((max, t) => (t.duration > max.duration ? t : max), timeline[0]);
  const displayName = category.category_name.replace(/_/g, " ");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-full flex flex-col bg-[#111113] border border-white/[0.06] rounded-xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`${displayName} details`}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-white/[0.06] flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color }} />
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-white capitalize truncate">{displayName}</h3>
              <p className="text-xs text-grey-500">
                {formatDuration(categoryTotal)} · {getPercentage(categoryTotal, totalTime)}% of tracked time ·{" "}
                {categoryActivities.length} {categoryActivities.length === 1 ? "activity" : "activities"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-grey-500 hover:text-white text-lg leading-none px-2 py-1 rounded hover:bg-white/5"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto space-y-6">
          {/* Timeline */}
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <p className="text-[11px] uppercase tracking-wider text-grey-500">
                {isMultiDay ? "Daily breakdown" : "Hourly breakdown"}
              </p>
              {peak && peak.duration > 0 && (
                <p className="text-[11px] text-grey-500">
                  Peak: {isMultiDay ? peak.label : `${peak.label}:00`} ({formatDuration(peak.duration)})
                </p>
              )}
            </div>
            <div className="flex items-end gap-1 h-24">
              {timeline.map((t) => (
                <div key={t.key} className="flex-1 h-full flex flex-col justify-end group relative">
                  <div
                    className="w-full rounded-t"
                    style={{
                      height: t.duration > 0 ? `${Math.max(6, (t.duration / timelineMax) * 100)}%` : "3px",
                      backgroundColor: t.duration > 0 ? color : "#27272a",
                    }}
                  />
                  {t.duration > 0 && (
                    <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block z-10">
                      <div className="bg-grey-900 text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap">
                        {formatDuration(t.duration)}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-1 mt-1.5 text-[10px] text-grey-600">
              {timeline.map((t, i) => (
                <span key={t.key} className="flex-1 text-center">
                  {isMultiDay || i % 3 === 0 ? t.label : ""}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <RankedList
              title="Applications"
              items={apps}
              total={categoryTotal}
              color={color}
              emptyText="No applications"
            />
            <RankedList
              title="Websites"
              items={websites}
              total={categoryTotal}
              color={color}
              emptyText="No websites tracked"
            />
          </div>

          {projects.length > 0 && (
            <RankedList
              title="Projects"
              items={projects}
              total={categoryTotal}
              color={color}
              emptyText="No projects"
              limit={5}
            />
          )}

          <RankedList
            title="Windows"
            items={windows}
            total={categoryTotal}
            color={color}
            emptyText="No windows tracked"
            limit={10}
          />
        </div>
      </div>
    </div>
  );
}
