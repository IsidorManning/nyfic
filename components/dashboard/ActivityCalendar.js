"use client";
import React from 'react';
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { IconButton } from '@mui/material';
import { startOfMonth, endOfMonth, eachDayOfInterval, getDay, format } from 'date-fns';

const ActivityCalendar = ({ studyData, currentDate, onPrevMonth, onNextMonth }) => {
  const start = startOfMonth(currentDate);
  const end = endOfMonth(currentDate);
  const days = eachDayOfInterval({ start, end });

  const toDateKey = (date) => format(date, 'yyyy-MM-dd');

  const getStudyHoursForDate = (dateString) => {
    const dayData = studyData.find(day => day.date === dateString);
    if (!dayData) return 0;
    return Math.round(dayData.total_seconds / 3600);
  };

  const monthData = days.map((day) => {
    const dateKey = toDateKey(day);
    const hours = getStudyHoursForDate(dateKey);
    return { date: dateKey, day, hours };
  });

  const maxHours = Math.max(...monthData.map(d => d.hours), 0);
  const firstDay = getDay(start);

  const renderDays = () => {
    const elements = [];

    for (let i = 0; i < firstDay; i++) {
      elements.push(<div key={`empty-${i}`} className="aspect-square" />);
    }

    monthData.forEach(({ date, day, hours }) => {
      const hasStudied = hours > 0;
      const intensity = maxHours ? hours / maxHours : 0;
      const opacity = 0.25 + 0.75 * intensity;

      elements.push(
        <div
          key={date}
          className={`aspect-square rounded-sm flex flex-col items-center justify-center ${hasStudied ? 'text-white' : 'text-tertiary'}`}
          style={hasStudied ? { backgroundColor: 'var(--color-pink)', opacity } : { backgroundColor: 'var(--color-bg-secondary)' }}
          title={`${date}: ${hasStudied ? `${hours}h studied` : 'No study'}`}
        >
          <span className="text-[10px] sm:text-xs md:text-sm">{format(day, 'd')}</span>
          <span className="text-[8px] sm:text-[10px] md:text-xs mt-0.5">{hours}h</span>
        </div>
      );
    });

    return elements;
  };

  return (
    <div className="flex flex-col items-end w-full">
      <div className="flex items-center gap-2 mb-2">
        <IconButton
          onClick={onPrevMonth}
          size="small"
          sx={{
            border: 'none',
            backgroundColor: 'transparent',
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
            {format(currentDate, 'MMM')}
          </h3>
          <span className="text-[10px] sm:text-xs text-tertiary">
            {format(currentDate, 'yyyy')}
          </span>
        </div>
        <IconButton
          onClick={onNextMonth}
          size="small"
          sx={{
            border: 'none',
            backgroundColor: 'transparent',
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
        {renderDays()}
      </div>
    </div>
  );
};

export default ActivityCalendar;