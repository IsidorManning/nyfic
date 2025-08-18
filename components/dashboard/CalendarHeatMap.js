"use client"
import React from 'react';
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { IconButton } from '@mui/material';
import { formatDate } from '@/lib/utils/time';

const CalendarHeatMap = ({ studyData, currentDate, onPrevMonth, onNextMonth }) => {
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month, 1).getDay();
  };

  const toDateKey = (date) => {
    return date.toISOString().split('T')[0];
  };

  const getStudyHoursForDate = (dateString) => {
    const dayData = studyData.find(day => day.date === dateString);
    if (!dayData) return 0;
    return Math.round(dayData.total_seconds / 3600);
  };

  const getMonthData = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const result = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dateString = toDateKey(date);
      const hours = getStudyHoursForDate(dateString);
      result.push({ date: dateString, hours });
    }
    return result;
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDayOfMonth = getFirstDayOfMonth(currentDate);
    const monthData = getMonthData();
    const maxHours = Math.max(...monthData.map((d) => d.hours), 0);
    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const { date, hours } = monthData[day - 1];
      const hasStudied = hours > 0;
      const intensity = maxHours ? hours / maxHours : 0;
      const opacity = 0.25 + 0.75 * intensity;

      days.push(
        <div
          key={day}
          className={`aspect-square rounded-sm flex flex-col items-center justify-center ${hasStudied ? 'text-white' : 'text-tertiary'}`}
          style={hasStudied ? { backgroundColor: 'var(--color-pink)', opacity } : { backgroundColor: 'var(--color-bg-secondary)' }}
          title={`${date}: ${hasStudied ? `${hours}h studied` : 'No study'}`}
        >
          <span className="text-[10px] sm:text-xs md:text-sm">{day}</span>
          <span className="text-[8px] sm:text-[10px] md:text-xs mt-0.5">{hours}h</span>
        </div>
      );
    }

    return days;
  };

  return (
    <div className="flex flex-col items-end w-full">
      <div className="flex items-center gap-2 mb-2">
        <IconButton
          onClick={onPrevMonth}
          size="small"
          sx={{
            color: 'var(--color-grey-3)',
            '&:hover': {
              color: 'var(--color-pink)',
            },
            transition: 'all 0.2s ease-in-out',
          }}
        >
          <IconChevronLeft size={16} />
        </IconButton>
        <div className="flex flex-col items-center">
          <h3 className="text-sm sm:text-base font-medium text-primary">
            {formatDate(currentDate, undefined, { month: 'short' })}
          </h3>
          <span className="text-[10px] sm:text-xs text-tertiary">
            {currentDate.getFullYear()}
          </span>
        </div>
        <IconButton
          onClick={onNextMonth}
          size="small"
          sx={{
            color: 'var(--color-grey-3)',
            '&:hover': {
              color: 'var(--color-pink)',
            },
            transition: 'all 0.2s ease-in-out',
          }}
        >
          <IconChevronRight size={16} />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 gap-0.5 w-full">
        {renderCalendar()}
      </div>
    </div>
  );
};

export default CalendarHeatMap; 