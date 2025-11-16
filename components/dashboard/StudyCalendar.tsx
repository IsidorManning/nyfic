"use client";

import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useMediaQuery from "@mui/material/useMediaQuery";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { addMonths, addYears, endOfMonth, endOfYear, startOfMonth, startOfYear, subMonths, subYears } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import CustomButton from "../ui/CustomButton";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import CustomTooltip from "../CustomTooltip";
import { formatHoursMinutes } from "@/lib/utils/time";
import { AuthContext } from "@/lib/AuthContext";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import CalendarSummaryPanel, {
  type CalendarSummaryScope,
  type DayDetails,
} from "./CalendarSummaryPanel";
import MonthView from "./studycalendar/MonthView";
import YearView from "./studycalendar/YearView";
import MonthDetailModal from "./studycalendar/MonthDetailModal";
import {
  type DayAggregate,
  type DayDetailsMap,
  type MonthOverviewSummary,
  type StudyCalendarProps,
  type StudyDayDatum,
  type StudySessionRecord,
  type YearOverview,
} from "./studycalendar/types";
import { createYearOverview } from "./studycalendar/utils";
import {
  DASHBOARD_METRIC_KEYS,
  type DashboardMetricKey,
  type DashboardMetricValues,
} from "@/components/dashboard/metrics/catalog";

const supabase = createBrowserSupabase();

const StudyCalendar: React.FC<StudyCalendarProps> = ({
  dailyStudyData,
  currentDate,
  setCurrentDate,
  summarySlots,
  metricValues,
  onSummaryMetricsChange,
  onSummarySlotSelect,
  onSummarySlotReorder,
  selectedSlotId,
  isEditing,
}) => {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const [view, setView] = useState<CalendarSummaryScope>("month");
  const [dayDetailsMap, setDayDetailsMap] = useState<DayDetailsMap>({});
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [yearOverview, setYearOverview] = useState<YearOverview | null>(null);
  const [yearLoading, setYearLoading] = useState(false);
  const [dayAggregateMap, setDayAggregateMap] = useState<Record<string, DayAggregate>>({});
  const [yearSessions, setYearSessions] = useState<StudySessionRecord[]>([]);
  const [activeMonth, setActiveMonth] = useState<MonthOverviewSummary | null>(null);
  const [isMonthModalOpen, setMonthModalOpen] = useState(false);
  const [plan, setPlan] = useState<"free" | "pro" | string>("free");
  const [planLoading, setPlanLoading] = useState(true);

  const timezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    [],
  );
  const enableHoverPreviews = useMediaQuery("(hover: hover) and (pointer: fine)");

  const dataMap = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    dailyStudyData.forEach((entry: StudyDayDatum) => {
      map[entry.date] = entry.total_seconds;
    });
    return map;
  }, [dailyStudyData]);

  const toDateKey = useCallback(
    (date: Date) => formatInTimeZone(date, timezone, "yyyy-MM-dd"),
    [timezone],
  );
  const formatDateString = useCallback(
    (date: Date, fmt: string) => formatInTimeZone(date, timezone, fmt),
    [timezone],
  );

  const monthRangeStart = useMemo(() => startOfMonth(currentDate), [currentDate]);
  const monthRangeEnd = useMemo(() => endOfMonth(currentDate), [currentDate]);
  const yearRangeStart = useMemo(() => startOfYear(currentDate), [currentDate]);
  const yearRangeEnd = useMemo(() => endOfYear(currentDate), [currentDate]);

  const activeRangeStart = view === "month" ? monthRangeStart : yearRangeStart;
  const activeRangeEnd = view === "month" ? monthRangeEnd : yearRangeEnd;
  const canEditSessions = !planLoading && plan === "pro";

  const handlePrev = () => {
    setCurrentDate((prev) =>
      view === "month" ? subMonths(prev, 1) : subYears(prev, 1),
    );
  };

  const handleNext = () => {
    setCurrentDate((prev) =>
      view === "month" ? addMonths(prev, 1) : addYears(prev, 1),
    );
  };

  useEffect(() => {
    if (view !== "year") {
      setMonthModalOpen(false);
      setActiveMonth(null);
    }
  }, [view]);

  useEffect(() => {
    let cancelled = false;
    const fetchPlan = async () => {
      if (!user) {
        if (!cancelled) {
          setPlan("free");
          setPlanLoading(false);
        }
        return;
      }
      setPlanLoading(true);
      try {
        const currentPlan = await getUserPlan(user.id);
        if (!cancelled) setPlan(currentPlan);
      } catch (error) {
        console.error("Failed to load plan", error);
        if (!cancelled) setPlan("free");
      } finally {
        if (!cancelled) setPlanLoading(false);
      }
    };
    fetchPlan();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    let isMounted = true;
    const scope = view;
    const rangeStartKey = formatInTimeZone(activeRangeStart, timezone, "yyyy-MM-dd");
    const rangeEndKey = formatInTimeZone(activeRangeEnd, timezone, "yyyy-MM-dd");

    const hydrateFromDailyData = () => {
      const filteredEntries = dailyStudyData.filter(
        (entry) => entry.date >= rangeStartKey && entry.date <= rangeEndKey,
      );
      const fallbackSeconds = filteredEntries.reduce((sum, entry) => sum + entry.total_seconds, 0);
      const fallbackDetails: DayDetailsMap = {};
      const fallbackAggregates: Record<string, DayAggregate> = {};

      filteredEntries.forEach((entry) => {
        fallbackDetails[entry.date] = {
          dateKey: entry.date,
          date: new Date(entry.date),
          totalSeconds: entry.total_seconds,
          sessionCount: 0,
          topTopics: [],
          focusQuality: null,
        };
        fallbackAggregates[entry.date] = {
          activeSeconds: entry.total_seconds,
          totalSeconds: entry.total_seconds,
          sessionCount: 0,
          topics: new Map<string, number>(),
        };
      });

      if (!isMounted) return;

      setDayDetailsMap(fallbackDetails);
      setDayAggregateMap(fallbackAggregates);
      setYearSessions([]);
      const fallbackActiveDays = Object.keys(fallbackAggregates).length;
      const summaryValues: DashboardMetricValues = {
        [DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC]: "—",
        [DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME]: fallbackSeconds,
        [DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT]: 0,
        [DASHBOARD_METRIC_KEYS.MONTH_ACTIVE_DAYS]: fallbackActiveDays,
        [DASHBOARD_METRIC_KEYS.MONTH_AVG_SESSION_LENGTH]: 0,
        [DASHBOARD_METRIC_KEYS.MONTH_FOCUS_QUALITY]: null,
        [DASHBOARD_METRIC_KEYS.MONTH_BEST_DAY]: "—",
      };
      onSummaryMetricsChange?.(summaryValues);

      if (scope === "year") {
        const overview =
          createYearOverview(
            currentDate,
            yearRangeStart,
            yearRangeEnd,
            fallbackAggregates,
            new Map(),
            fallbackSeconds,
            0,
          ) ?? null;
        setYearOverview(overview);
        setYearLoading(false);
      } else {
        setYearOverview(null);
      }
      setLoadingMetrics(false);
    };

    if (!user) {
      hydrateFromDailyData();
      return () => {
        isMounted = false;
      };
    }

    const fetchMetrics = async () => {
      if (isMounted) {
        setLoadingMetrics(true);
        if (scope === "year") setYearLoading(true);
      }

      try {
        const { data, error } = await supabase
          .from("study_sessions")
          .select("id, total_seconds, break_time, paused_seconds, start_time, topic_name")
          .eq("user_id", user.id)
          .gte("start_time", activeRangeStart.toISOString())
          .lte("start_time", activeRangeEnd.toISOString());
        if (error) throw error;

        const dayAggregates: Record<string, DayAggregate> = {};
        const topicTotals = new Map<string, number>();
        let totalActiveSeconds = 0;
        let sumTotalSeconds = 0;
        const typedSessions: StudySessionRecord[] = [];

        data?.forEach((session) => {
          const totalSeconds = Math.max(0, session.total_seconds ?? 0);
          const activeSeconds = Math.max(
            0,
            totalSeconds - (session.break_time ?? 0) - (session.paused_seconds ?? 0),
          );
          const day = new Date(session.start_time);
          const dateKey = toDateKey(day);

          if (!dayAggregates[dateKey]) {
            dayAggregates[dateKey] = {
              activeSeconds: 0,
              totalSeconds: 0,
              sessionCount: 0,
              topics: new Map<string, number>(),
            };
          }

          const aggregate = dayAggregates[dateKey];
          aggregate.activeSeconds += activeSeconds;
          aggregate.totalSeconds += totalSeconds;
          aggregate.sessionCount += 1;
          const topicName = session.topic_name ?? "Uncategorized";
          aggregate.topics.set(topicName, (aggregate.topics.get(topicName) ?? 0) + activeSeconds);

          topicTotals.set(topicName, (topicTotals.get(topicName) ?? 0) + activeSeconds);
          totalActiveSeconds += activeSeconds;
          sumTotalSeconds += totalSeconds;

          typedSessions.push({
            id: session.id,
            total_seconds: session.total_seconds,
            break_time: session.break_time,
            paused_seconds: session.paused_seconds,
            start_time: session.start_time,
            topic_name: session.topic_name,
          });
        });

        const processedDayDetails: DayDetailsMap = {};
        Object.entries(dayAggregates).forEach(([key, aggregate]) => {
          const sortedTopics = [...aggregate.topics.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([name]) => name);

          processedDayDetails[key] = {
            dateKey: key,
            date: new Date(key),
            totalSeconds: aggregate.activeSeconds,
            sessionCount: aggregate.sessionCount,
            topTopics: sortedTopics.slice(0, 3),
            focusQuality:
              aggregate.totalSeconds > 0
                ? aggregate.activeSeconds / aggregate.totalSeconds
                : null,
          };
        });

        const topTopicEntry = [...topicTotals.entries()].sort((a, b) => b[1] - a[1])[0];
        const activeDaysCount = Object.keys(dayAggregates).length;
        const avgSessionSeconds = data && data.length > 0 ? Math.round(totalActiveSeconds / data.length) : 0;
        const focusQualityRatio =
          sumTotalSeconds > 0 ? `${Math.round((totalActiveSeconds / sumTotalSeconds) * 100)}%` : "—";
        const bestDayEntry = Object.entries(dayAggregates).sort(
          (a, b) => b[1].activeSeconds - a[1].activeSeconds,
        )[0];
        const bestDayValue =
          bestDayEntry && bestDayEntry[1].activeSeconds > 0
            ? `${formatDateString(new Date(bestDayEntry[0]), "MMM d")} • ${formatHoursMinutes(
                bestDayEntry[1].activeSeconds / 3_600,
              )}`
            : "—";

        const summaryValues: DashboardMetricValues = {
          [DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC]: topTopicEntry?.[0] ?? "—",
          [DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME]: totalActiveSeconds,
          [DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT]: data?.length ?? 0,
          [DASHBOARD_METRIC_KEYS.MONTH_ACTIVE_DAYS]: activeDaysCount,
          [DASHBOARD_METRIC_KEYS.MONTH_AVG_SESSION_LENGTH]: avgSessionSeconds,
          [DASHBOARD_METRIC_KEYS.MONTH_FOCUS_QUALITY]:
            sumTotalSeconds > 0 ? totalActiveSeconds / sumTotalSeconds : null,
          [DASHBOARD_METRIC_KEYS.MONTH_BEST_DAY]: bestDayValue,
        };

        const overview =
          scope === "year"
            ? createYearOverview(
              currentDate,
              yearRangeStart,
              yearRangeEnd,
              dayAggregates,
              topicTotals,
              totalActiveSeconds,
              data?.length ?? 0,
            )
            : null;

        if (!isMounted) return;
        onSummaryMetricsChange?.(summaryValues);
        setDayDetailsMap(processedDayDetails);
        setDayAggregateMap(dayAggregates);
        setYearSessions(typedSessions);
        setYearOverview(scope === "year" ? overview ?? null : null);
      } catch (error) {
        console.error("Failed to fetch calendar summary", error);
        if (isMounted) {
          setSummaryMetrics([]);
          setDayDetailsMap({});
          setDayAggregateMap({});
          setYearSessions([]);
          if (scope === "year") {
            setYearOverview(null);
          }
        }
      } finally {
        if (!isMounted) return;
        setLoadingMetrics(false);
        if (scope === "year") setYearLoading(false);
      }
    };

    void fetchMetrics();

    return () => {
      isMounted = false;
    };
  }, [
    user,
    user?.id,
    view,
    activeRangeStart,
    activeRangeEnd,
    toDateKey,
    dailyStudyData,
    currentDate,
    timezone,
    yearRangeStart,
    yearRangeEnd,
  ]);

  const summaryLoadingMap = useMemo<Partial<Record<DashboardMetricKey, boolean>>>(() => {
    if (!loadingMetrics) return {};
    return summarySlots.reduce<Partial<Record<DashboardMetricKey, boolean>>>((acc, slot) => {
      acc[slot.metricKey] = true;
      return acc;
    }, {});
  }, [summarySlots, loadingMetrics]);

  const handleMonthTileClick = (summary: MonthOverviewSummary) => {
    setActiveMonth(summary);
    setMonthModalOpen(true);
  };

  const handleMonthModalClose = () => {
    setMonthModalOpen(false);
    setActiveMonth(null);
  };

  const handleOpenFullMonthView = (monthDate: Date) => {
    setCurrentDate(monthDate);
    setView("month");
    setMonthModalOpen(false);
    setActiveMonth(null);
  };

  if (!dailyStudyData?.length) {
    return (
      <CustomBox bordered sx={{ p: { xs: 3, md: 4 }, textAlign: "center" }}>
        <CustomTypography variant="body1">
          No study activity yet.{" "}
          <Link href="/sessions" className="underline">
            Start a session
          </Link>{" "}
          to unlock your calendar.
        </CustomTypography>
      </CustomBox>
    );
  }

  return (
    <>
      <CustomStack spacing={3}>
        <CustomStack direction="row" alignItems="center" justifyContent="space-between">
          <CustomStack direction="row" spacing={1} alignItems="center">
            <CustomTypography variant="h6">Study Calendar</CustomTypography>
            <CustomTooltip
              content="Displays study time per day. Use Month view for detailed tracking or switch to Year view for a broader overview."
              icon
            />
          </CustomStack>
          <CustomStack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              width: "auto",
              flexWrap: { xs: "wrap", sm: "nowrap" },
              justifyContent: { xs: "center", sm: "flex-end" },
              rowGap: 1,
            }}
          >
            <CustomButton onClick={handlePrev} sx={{ minWidth: 0, p: "2px", border: "none" }}>
              <IconChevronLeft size={18} />
            </CustomButton>
            <CustomTypography
              color="primary"
              variant="body2"
              noWrap
              sx={{
                fontWeight: 600,
                px: 1,
                whiteSpace: "nowrap",
                minWidth: 0,
                maxWidth: { xs: "100%", sm: "20ch" },
                textAlign: "center",
              }}
            >
              {view === "month"
                ? formatDateString(currentDate, "MMMM yyyy")
                : `Year ${formatDateString(currentDate, "yyyy")}`}
            </CustomTypography>
            <CustomButton onClick={handleNext} sx={{ minWidth: 0, p: "2px", border: "none" }}>
              <IconChevronRight size={18} />
            </CustomButton>
            <CustomButton
              onClick={() => setView(view === "month" ? "year" : "month")}
              sx={{ minWidth: 0, px: "10px", py: "2px", fontSize: "0.75rem" }}
              aria-label={`Switch to ${view === "month" ? "year" : "month"} mode`}
            >
              {view === "month" ? "Year" : "Month"}
            </CustomButton>
          </CustomStack>
        </CustomStack>

        {view === "month" ? (
          <CustomStack
            direction={{ xs: "column", md: "row" }}
            spacing={{ xs: 3, md: 4 }}
            alignItems="stretch"
          >
            <CustomBox
              sx={{
                flex: { md: 0.65 },
                width: "100%",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <MonthView
                currentDate={currentDate}
                dataMap={dataMap}
                toDateKey={toDateKey}
                dayDetailsMap={dayDetailsMap}
                selectedDayKey={selectedDayKey}
                onSelectDay={setSelectedDayKey}
              />
            </CustomBox>
            <CustomBox
              sx={{
                flex: { md: 0.35 },
                width: "100%",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <CalendarSummaryPanel
                scope={view}
                rangeStart={activeRangeStart}
                rangeEnd={activeRangeEnd}
                slots={summarySlots}
                metricValues={metricValues}
                metricLoading={summaryLoadingMap}
                isEditing={isEditing}
                selectedSlotId={selectedSlotId}
                onSelectSlot={onSummarySlotSelect}
                onReorderSlot={onSummarySlotReorder}
                selectedDayDetails={selectedDayKey ? dayDetailsMap[selectedDayKey] : null}
                loading={loadingMetrics}
              />
            </CustomBox>
          </CustomStack>
        ) : (
          <YearView
            currentDate={currentDate}
            yearOverview={yearOverview}
            yearLoading={yearLoading}
            dataMap={dataMap}
            timezone={timezone}
            enableHoverPreviews={enableHoverPreviews}
            activeMonth={activeMonth}
            onMonthClick={handleMonthTileClick}
            formatDateString={formatDateString}
          />
        )}
      </CustomStack>
      <MonthDetailModal
        open={view === "year" && isMonthModalOpen && Boolean(activeMonth)}
        monthSummary={view === "year" ? activeMonth : null}
        onClose={handleMonthModalClose}
        dayAggregates={dayAggregateMap}
        timezone={timezone}
        onOpenMonthView={handleOpenFullMonthView}
        sessions={yearSessions}
        canEditSessions={canEditSessions}
      />
    </>
  );
};

export default StudyCalendar;
