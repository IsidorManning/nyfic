"use client"
import React, { useState } from 'react';
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { IconButton } from '@mui/material';

const CalendarHeatMap = ({ studyData }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  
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

  const formatDate = (date) => {
    return date.toISOString().split('T')[0];
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const getStudyHoursForDate = (dateString) => {
    const dayData = studyData.find(day => day.date === dateString);
    if (!dayData) return 0;
    return Math.round(dayData.total_seconds / 3600);
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDayOfMonth = getFirstDayOfMonth(currentDate);
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} className="w-5 h-5" />);
    }

    // Add cells for each day of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      const dateString = formatDate(date);
      const studyHours = getStudyHoursForDate(dateString);
      const hasStudied = studyHours > 0;
      
      days.push(
        <div
          key={day}
          className={`w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-sm flex flex-col items-center justify-center
            ${hasStudied ? 'bg-pink text-white' : 'bg-secondary text-tertiary'}`}
          title={`${dateString}: ${hasStudied ? `${studyHours}h studied` : 'No study'}`}
        >
          <span className="text-[10px] sm:text-xs md:text-sm">{day}</span>
          <span className="text-[8px] sm:text-[10px] md:text-xs mt-0.5">{studyHours}h</span>
        </div>
      );
    }

    return days;
  };

  return (
    <div className="flex flex-col items-end w-full">
      <div className="flex items-center gap-2 mb-2">
        <IconButton
          onClick={handlePrevMonth}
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
            {currentDate.toLocaleString('default', { month: 'short' })}
          </h3>
          <span className="text-[10px] sm:text-xs text-tertiary">
            {currentDate.getFullYear()}
          </span>
        </div>
        <IconButton
          onClick={handleNextMonth}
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
      <div className="grid grid-cols-10 lg:grid-cols-7 gap-0.5 w-full">
        {renderCalendar()}
      </div>
    </div>
  );
};

export default CalendarHeatMap; 