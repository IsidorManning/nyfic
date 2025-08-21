"use client";
import React, { useMemo, useState } from 'react';
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import {
  addMonths,
  subMonths,
  addYears,
  subYears,
  startOfMonth,
  getDay,
  getDaysInMonth,
  startOfYear,
  endOfYear,
  eachDayOfInterval,
} from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import CustomButton from '../ui/CustomButton';
import NewPing from '../NewPing';

// StudyCalendar component shows either a month grid or a year heatmap
const StudyCalendar = ({ studyData, currentDate, setCurrentDate }) => {
  const [view, setView] = useState('month');

  const timezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    []
  );

  // map of date string -> total seconds studied
  const dataMap = useMemo(() => {
    const map = {};
    studyData.forEach((d) => {
      map[d.date] = d.total_seconds;
    });
    return map;
  }, [studyData]);

  const toDateKey = (d) => formatInTimeZone(d, timezone, 'yyyy-MM-dd');

  const formatHM = (sec) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    return `${h}h ${m}m`;
  };

  const formatDateString = (d, fmt) => formatInTimeZone(d, timezone, fmt);

  const handlePrev = () => {
    setCurrentDate((prev) =>
      view === 'month' ? subMonths(prev, 1) : subYears(prev, 1)
    );
  };

  const handleNext = () => {
    setCurrentDate((prev) =>
      view === 'month' ? addMonths(prev, 1) : addYears(prev, 1)
    );
  };

  // -------- Month View --------
  const renderMonth = () => {
    const firstDay = getDay(startOfMonth(currentDate));
    const daysInMonth = getDaysInMonth(currentDate);
    const totalCells = 42; // 6 weeks * 7 days
    const todayKey = toDateKey(new Date());

    let maxSeconds = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = toDateKey(
        new Date(currentDate.getFullYear(), currentDate.getMonth(), d)
      );
      maxSeconds = Math.max(maxSeconds, dataMap[key] || 0);
    }

    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - firstDay + 1;
      if (dayNum < 1 || dayNum > daysInMonth) {
        cells.push(
          <div
            key={i}
            className="w-full aspect-[12/5] rounded-md border border-white/10 bg-bg-secondary"
          />
        );
        continue;
      }
      const date = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        dayNum
      );
      const key = toDateKey(date);
      const seconds = dataMap[key] || 0;
      const opacity = maxSeconds ? 0.25 + 0.75 * (seconds / maxSeconds) : 0.25;
      const isToday = key === todayKey;
      cells.push(
        <div
          key={i}
          title={`${formatDateString(date, 'PPP')}: ${seconds ? formatHM(seconds) : 'No study'
            }`}
          className="relative w-full aspect-[12/5] flex flex-col items-center justify-center rounded-md border border-white/10 bg-bg-secondary text-center"
          style={{
            backgroundColor: seconds
              ? 'var(--color-pink)'
              : 'var(--color-bg-secondary)',
            opacity: seconds ? opacity : 1,
          }}
        >
          {isToday && <NewPing />}
          <span className="text-base text-white leading-none">{dayNum}</span>
          <span className="text-xs leading-none text-white">
            {formatHM(seconds)}
          </span>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-7 gap-1 w-full mx-auto">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="text-center text-[10px] text-tertiary mb-1">
            {d}
          </div>
        ))}
        {cells}
      </div>
    );
  };

  // -------- Year View --------
  const renderYear = () => {
    const start = startOfYear(currentDate);
    const end = endOfYear(currentDate);
    const days = eachDayOfInterval({ start, end }).map((d) => ({
      date: d,
      seconds: dataMap[toDateKey(d)] || 0,
    }));

    const max = Math.max(...days.map((d) => d.seconds), 0);

    // Build weeks
    const weeks = [];
    let week = new Array(7).fill(null);
    days.forEach((day) => {
      const dow = day.date.getDay();
      week[dow] = day;
      if (dow === 6) {
        weeks.push(week);
        week = new Array(7).fill(null);
      }
    });
    if (week.some((d) => d)) weeks.push(week);

    // Month labels
    const monthLabels = [];
    days.forEach((day, idx) => {
      if (day.date.getDate() === 1) {
        const weekIndex = Math.floor(idx / 7);
        monthLabels[weekIndex] = formatDateString(day.date, 'MMM');
      }
    });

    const weekMonths = weeks.map((w) => {
      const day = w.find((d) => d);
      return day ? day.date.getMonth() : null;
    });

    return (
      <div className="flex flex-col w-full">
        <div className="flex mb-1 w-full gap-[4px]">
          {weeks.map((_, i) => {
            const isNewMonth = i > 0 && weekMonths[i] !== weekMonths[i - 1];
            return (
              <div
                key={i}
                className={`flex-1 text-[10px] text-tertiary text-center ${isNewMonth ? 'ml-2' : ''
                  }`}
              >
                {monthLabels[i] || ''}
              </div>
            );
          })}
        </div>
        <div className="flex w-full gap-[4px]">
          {weeks.map((w, i) => {
            const isNewMonth = i > 0 && weekMonths[i] !== weekMonths[i - 1];
            return (
              <div
                key={i}
                className={`flex-1 flex flex-col gap-[4px] ${isNewMonth ? 'ml-2' : ''
                  }`}
              >
                {w.map((day, j) => {
                  if (!day)
                    return (
                      <div
                        key={j}
                        className="w-full aspect-square rounded-sm bg-bg-secondary"
                      />
                    );
                  const opacity = max
                    ? 0.25 + 0.75 * (day.seconds / max)
                    : 0.25;
                  return (
                    <div
                      key={j}
                      title={`${formatDateString(day.date, 'PPP')}: ${day.seconds ? formatHM(day.seconds) : 'No study'
                        }`}
                      className="w-full aspect-square rounded-sm"
                      style={{
                        backgroundColor: day.seconds
                          ? 'var(--color-pink)'
                          : 'var(--color-bg-secondary)',
                        opacity: day.seconds ? opacity : 1,
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-black rounded-lg p-4 sm:p-6 border border-theme mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <CustomButton onClick={handlePrev} sx={{ minWidth: 0, p: '2px', border: "none" }}>
            <IconChevronLeft size={18} />
          </CustomButton>
          <div className="text-sm sm:text-base text-primary">
            {view === 'month'
              ? formatDateString(currentDate, 'MMMM yyyy')
              : formatDateString(currentDate, 'yyyy')}
          </div>
          <CustomButton onClick={handleNext} sx={{ minWidth: 0, p: '2px', border: "none" }}>
            <IconChevronRight size={18} />
          </CustomButton>
        </div>
        <CustomButton
          onClick={() => setView(view === 'month' ? 'year' : 'month')}
          sx={{ minWidth: 0, px: '6px', py: '2px', fontSize: '0.75rem' }}
        >
          {view === 'month' ? 'Year' : 'Month'}
        </CustomButton>
      </div>
      {view === 'month' ? renderMonth() : renderYear()}
    </div>
  );
};

export default StudyCalendar;
