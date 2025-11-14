"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { IconArrowUpRight, IconEdit } from "@tabler/icons-react";
import { alpha } from "@mui/material/styles";
import { format as formatDate } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import CustomTooltip from "@/components/CustomTooltip";
import { CustomBox, CustomButton, CustomStack, CustomTypography, OverlayPage } from "@/components/ui";
import { formatHoursMinutes } from "@/lib/utils/time";
import { dayLabels } from "./constants";
import { DayAggregate, MiniCalendarCell, MonthOverviewSummary, StudySessionRecord } from "./types";
import { buildMiniMonthCalendar, calculateBestStreak, formatHoursCompact } from "./utils";

interface MonthDetailModalProps {
  open: boolean;
  monthSummary: MonthOverviewSummary | null;
  onClose: () => void;
  dayAggregates: Record<string, DayAggregate>;
  timezone: string;
  onOpenMonthView: (date: Date) => void;
  sessions: StudySessionRecord[];
  canEditSessions: boolean;
}

const MonthDetailModal: React.FC<MonthDetailModalProps> = ({
  open,
  monthSummary,
  onClose,
  dayAggregates,
  timezone,
  onOpenMonthView,
  sessions,
  canEditSessions,
}) => {
  const isOpen = open && Boolean(monthSummary);
  if (!monthSummary) {
    return null;
  }

  const monthKey = formatInTimeZone(monthSummary.date, timezone, "yyyy-MM");
  const { cells, maxSeconds } = useMemo(
    () => buildMiniMonthCalendar(monthSummary.date, timezone, dayAggregates),
    [monthSummary.date, timezone, dayAggregates],
  );

  const monthlyAggregates = useMemo(() => {
    const map: Record<string, DayAggregate> = {};
    Object.entries(dayAggregates).forEach(([key, aggregate]) => {
      if (key.startsWith(monthKey)) {
        map[key] = aggregate;
      }
    });
    return map;
  }, [dayAggregates, monthKey]);

  const monthBestStreak = useMemo(() => calculateBestStreak(monthlyAggregates), [monthlyAggregates]);

  const bestDayEntry = useMemo(() => {
    const entries = Object.entries(monthlyAggregates);
    if (!entries.length) return null;
    return entries.sort((a, b) => b[1].activeSeconds - a[1].activeSeconds)[0];
  }, [monthlyAggregates]);

  const bestDay =
    bestDayEntry && bestDayEntry[1].activeSeconds > 0
      ? {
          date: new Date(bestDayEntry[0]),
          seconds: bestDayEntry[1].activeSeconds,
          topic:
            bestDayEntry[1].topics.size > 0
              ? [...bestDayEntry[1].topics.entries()].sort((a, b) => b[1] - a[1])[0][0]
              : undefined,
        }
      : null;

  const recentSessions = useMemo(() => {
    return sessions
      .map((session) => {
        const sessionDate = new Date(session.start_time);
        const sessionMonthKey = formatInTimeZone(sessionDate, timezone, "yyyy-MM");
        const totalSeconds = Math.max(0, session.total_seconds ?? 0);
        const activeSeconds = Math.max(
          0,
          totalSeconds - (session.break_time ?? 0) - (session.paused_seconds ?? 0),
        );
        return {
          id: session.id,
          monthKey: sessionMonthKey,
          start: sessionDate,
          activeSeconds,
          topic: session.topic_name ?? "Uncategorized",
        };
      })
      .filter((entry) => entry.monthKey === monthKey)
      .sort((a, b) => b.start.getTime() - a.start.getTime())
      .slice(0, 6);
  }, [sessions, monthKey, timezone]);

  const studyPercentage = monthSummary.daysInMonth
    ? Math.round((monthSummary.studyDays / monthSummary.daysInMonth) * 100)
    : 0;

  const todayKey = formatInTimeZone(new Date(), timezone, "yyyy-MM-dd");

  return (
    <OverlayPage
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClassName="max-w-5xl"
      title={
        <CustomStack spacing={0.5}>
          <CustomTypography variant="h6" sx={{ fontWeight: 700 }}>
            {formatDate(monthSummary.date, "MMMM yyyy")}
          </CustomTypography>
          <CustomTypography variant="body2" color="text.secondary">
            {formatHoursCompact(monthSummary.totalSeconds)} • {monthSummary.studyDays}/{monthSummary.daysInMonth} days studied
          </CustomTypography>
        </CustomStack>
      }
      headerActions={
        <CustomButton
          variant="outlined"
          onClick={() => onOpenMonthView(monthSummary.date)}
          startIcon={<IconArrowUpRight size={16} />}
          sx={{ borderColor: "rgba(255,255,255,0.4)", color: "white" }}
        >
          Open full month view
        </CustomButton>
      }
    >
      <CustomStack direction={{ xs: "column", lg: "row" }} spacing={3} alignItems="stretch">
        <CustomBox bordered sx={{ p: 2.5, flex: { lg: 0.5 } }}>
          <CustomStack spacing={1.5}>
            <div>
              <CustomTypography
                variant="subtitle2"
                color="text.secondary"
                sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
              >
                Mini calendar
              </CustomTypography>
              <CustomTypography variant="body2" color="text.secondary">
                Tap a day to view intensity
              </CustomTypography>
            </div>
            <div className="grid grid-cols-7 gap-1 text-[11px] uppercase tracking-tight text-white/50">
              {dayLabels.map((label) => (
                <span key={label} className="text-center">
                  {label[0]}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell) => (
                <MiniCalendarCellView key={cell.key} cell={cell} maxSeconds={maxSeconds} todayKey={todayKey} />
              ))}
            </div>
          </CustomStack>
        </CustomBox>
        <CustomBox bordered sx={{ p: 2.5, flex: { lg: 0.5 } }}>
          <CustomStack spacing={2}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >
              {[
                { label: "Total hours", value: formatHoursMinutes(monthSummary.totalSeconds / 3_600) },
                { label: "Study days", value: `${monthSummary.studyDays}/${monthSummary.daysInMonth} (${studyPercentage}%)` },
                { label: "Sessions", value: monthSummary.sessionCount || "—" },
                { label: "Best streak", value: monthBestStreak ? `${monthBestStreak.length} days` : "—" },
              ].map((stat) => (
                <CustomBox
                  key={stat.label}
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    backgroundColor: "rgba(255,255,255,0.02)",
                  }}
                >
                  <CustomTypography variant="caption" color="text.secondary">
                    {stat.label}
                  </CustomTypography>
                  <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {stat.value}
                  </CustomTypography>
                </CustomBox>
              ))}
            </div>

            {monthSummary.topTopicsDetailed.length ? (
              <div>
                <CustomTypography
                  variant="subtitle2"
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
                >
                  Top topics
                </CustomTypography>
                <CustomStack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
                  {monthSummary.topTopicsDetailed.map((topic) => (
                    <CustomBox
                      key={topic.name}
                      sx={{
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 999,
                        backgroundColor: "rgba(255,255,255,0.06)",
                        fontSize: "0.8rem",
                      }}
                    >
                      {topic.name} • {formatHoursCompact(topic.seconds)}
                    </CustomBox>
                  ))}
                </CustomStack>
              </div>
            ) : null}

            {bestDay ? (
              <div>
                <CustomTypography
                  variant="subtitle2"
                  color="text.secondary"
                  sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
                >
                  Best day
                </CustomTypography>
                <CustomTypography variant="body2" color="text.secondary">
                  {formatDate(bestDay.date, "MMM d")} • {formatHoursMinutes(bestDay.seconds / 3_600)}
                  {bestDay.topic ? ` on ${bestDay.topic}` : ""}
                </CustomTypography>
              </div>
            ) : null}

            <div>
              <CustomTypography
                variant="subtitle2"
                color="text.secondary"
                sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
              >
                Recent sessions
              </CustomTypography>
              <div className="mt-2 space-y-1.5">
                {recentSessions.length ? (
                  recentSessions.map((session, idx) => (
                    <div
                      key={`${session.id}-${idx}`}
                      className="flex items-center gap-3 rounded border border-white/10 px-3 py-2 text-sm text-white/80"
                    >
                      <span className="w-20 text-white/70">{formatDate(session.start, "MMM d")}</span>
                      <span className="w-16 text-center">{formatHoursMinutes(session.activeSeconds / 3_600)}</span>
                      <span className="flex-1 text-right text-white/60">{session.topic}</span>
                      <CustomTooltip
                        content={
                          canEditSessions ? "Open in session editor" : "Upgrade to Nyfic Pro to edit sessions"
                        }
                      >
                        {canEditSessions ? (
                          <Link
                            href={`/sessions/editing?select=${encodeURIComponent(session.id)}`}
                            className="rounded-full p-1 text-white/80 transition hover:bg-white/10 hover:text-white"
                            aria-label="Open in session editor"
                          >
                            <IconEdit size={16} />
                          </Link>
                        ) : (
                          <span className="rounded-full p-1 text-white/30" aria-disabled="true">
                            <IconEdit size={16} />
                          </span>
                        )}
                      </CustomTooltip>
                    </div>
                  ))
                ) : (
                  <CustomTypography variant="body2" color="text.secondary">
                    No sessions logged this month yet.
                  </CustomTypography>
                )}
              </div>
            </div>
          </CustomStack>
        </CustomBox>
      </CustomStack>
    </OverlayPage>
  );
};

const MiniCalendarCellView: React.FC<{ cell: MiniCalendarCell; maxSeconds: number; todayKey: string }> = ({
  cell,
  maxSeconds,
  todayKey,
}) => {
  if (cell.isPlaceholder) {
    return <span key={cell.key} className="h-8 rounded border border-white/5" />;
  }
  const intensity = maxSeconds ? cell.seconds / maxSeconds : 0;
  const backgroundColor = cell.seconds ? alpha("#FF7BAC", 0.18 + 0.5 * intensity) : "rgba(255,255,255,0.04)";
  return (
    <CustomTooltip
      key={cell.key}
      content={
        <div className="space-y-1 text-xs">
          <p className="font-semibold">{formatDate(cell.date!, "EEE, MMM d")}</p>
          <p>
            {cell.seconds ? formatHoursMinutes(cell.seconds / 3_600) : "No study"} • {cell.sessionCount} sessions
          </p>
        </div>
      }
    >
      <span
        className="flex h-8 items-center justify-center rounded text-xs font-semibold"
        style={{
          backgroundColor,
          border: cell.key === todayKey ? "1px solid rgba(255,255,255,0.7)" : "1px solid transparent",
          color: cell.seconds ? "white" : "rgba(255,255,255,0.7)",
        }}
      >
        {cell.label}
      </span>
    </CustomTooltip>
  );
};

export default MonthDetailModal;
