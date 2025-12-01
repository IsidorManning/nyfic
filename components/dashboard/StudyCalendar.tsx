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
import { AuthContext } from "@/lib/AuthContext";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import CalendarSummaryPanel, {
  type CalendarSummaryScope,
} from "./CalendarSummaryPanel";
import { createBrowserSupabase } from "@/lib/supabase/browser";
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

const supabase = createBrowserSupabase();

const StudyCalendar: React.FC<StudyCalendarProps> = ({
  dailyStudyData,
  currentDate,
  setCurrentDate,
  summarySlots,
  metricValues,
  onSummarySlotSelect,
  onSummarySlotReorder,
  selectedSlotId,
  isEditing,
  initialViewPreference = "month",
  summaryMetricLoading = {},
}) => {
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const resolvedInitialView = initialViewPreference === "year" ? "year" : "month";
  const [view, setView] = useState<CalendarSummaryScope>(resolvedInitialView);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const dayAggregateMap = useMemo<Record<string, DayAggregate>>(() => {
    const aggregates: Record<string, DayAggregate> = {};
    dailyStudyData.forEach((entry) => {
      const seconds = Math.max(0, entry.total_seconds ?? 0);
      aggregates[entry.date] = {
        activeSeconds: seconds,
        totalSeconds: seconds,
        sessionCount: 0,
        topics: new Map(),
      };
    });
    return aggregates;
  }, [dailyStudyData]);
  const dayDetailsMap = useMemo<DayDetailsMap>(() => {
    const map: DayDetailsMap = {};
    Object.entries(dayAggregateMap).forEach(([dateKey, aggregate]) => {
      map[dateKey] = {
        dateKey,
        date: new Date(dateKey),
        totalSeconds: aggregate.activeSeconds,
        sessionCount: aggregate.sessionCount,
        topTopics: [],
        focusQuality:
          aggregate.totalSeconds > 0
            ? aggregate.activeSeconds / aggregate.totalSeconds
            : null,
      };
    });
    return map;
  }, [dayAggregateMap]);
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
  const yearOverview = useMemo<YearOverview | null>(() => {
    if (view !== "year") return null;
    const topicTotals = new Map<string, number>();
    const totalActiveSeconds = Object.values(dayAggregateMap).reduce(
      (sum, aggregate) => sum + aggregate.activeSeconds,
      0,
    );
    return createYearOverview(
      currentDate,
      yearRangeStart,
      yearRangeEnd,
      dayAggregateMap,
      topicTotals,
      totalActiveSeconds,
      0,
    );
  }, [view, dayAggregateMap, currentDate, yearRangeStart, yearRangeEnd]);
  const yearSessions: StudySessionRecord[] = useMemo(() => [], []);
  const yearLoading = false;

  const activeRangeStart = view === "month" ? monthRangeStart : yearRangeStart;
  const activeRangeEnd = view === "month" ? monthRangeEnd : yearRangeEnd;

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

  const persistCalendarPreference = useCallback(
    async (nextView: CalendarSummaryScope) => {
      if (!user) return;
      try {
        const { error: upsertError } = await supabase
          .from("user_settings")
          .upsert(
            { user_id: user.id, calendar_mode_preference: nextView },
            { onConflict: "user_id", ignoreDuplicates: false },
          );
        if (upsertError) throw upsertError;
      } catch (error) {
        console.error("Failed to update calendar mode preference:", error);
      }
    },
    [user],
  );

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

  const handleToggleView = useCallback(() => {
    setView((prev) => {
      const nextView = prev === "month" ? "year" : "month";
      void persistCalendarPreference(nextView);
      return nextView;
    });
  }, [persistCalendarPreference]);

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
            <CustomButton
              variant="text"
              onClick={handlePrev}
              sx={{ minWidth: 0, p: "2px", border: "none", color: "primary.main" }}
            >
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
            <CustomButton
              variant="text"
              onClick={handleNext}
              sx={{ minWidth: 0, p: "2px", border: "none", color: "primary.main" }}
            >
              <IconChevronRight size={18} />
            </CustomButton>
            <CustomButton
              variant="text"
              onClick={handleToggleView}
              sx={{
                minWidth: 0,
                px: "10px",
                py: "2px",
                fontSize: "0.75rem",
                color: "primary.main",
                border: 2,
              }}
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
                metricLoading={summaryMetricLoading}
                isEditing={isEditing}
                selectedSlotId={selectedSlotId}
                onSelectSlot={onSummarySlotSelect}
                onReorderSlot={onSummarySlotReorder}
                selectedDayDetails={selectedDayKey ? dayDetailsMap[selectedDayKey] : undefined}
                loading={false}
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
      />
    </>
  );
};

export default StudyCalendar;
