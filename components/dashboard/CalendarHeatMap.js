"use client"
import React, { useState } from 'react';
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { IconButton } from '@mui/material';

const CalendarHeatMap = ({ studyDays }) => {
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
      const hasStudied = studyDays.includes(dateString);
      
      days.push(
        <div
          key={day}
          className={`w-8 h-8 rounded-sm flex items-center justify-center text-[10px]
            ${hasStudied ? 'bg-orange-500 text-white' : 'bg-gray-800 text-gray-400'}`}
          title={`${dateString}: ${hasStudied ? 'Studied' : 'No study'}`}
        >
          {day}
        </div>
      );
    }

    return days;
  };

  return (
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-2 mb-1">
        <IconButton
          onClick={handlePrevMonth}
          size="small"
          sx={{
            color: 'grey',
            '&:hover': {
              color: 'pink',
            },
            transition: 'all 0.2s ease-in-out',
          }}
        >
          <IconChevronLeft size={16} />
        </IconButton>
        <div className="flex flex-col items-center">
          <h3 className="text-sm font-medium text-white/80">
            {currentDate.toLocaleString('default', { month: 'short' })}
          </h3>
          <span className="text-[10px] text-white/60">
            {currentDate.getFullYear()}
          </span>
        </div>
        <IconButton
          onClick={handleNextMonth}
          size="small"
          sx={{
            color: 'grey',
            '&:hover': {
              color: 'pink',
            },
            transition: 'all 0.2s ease-in-out',
          }}
        >
          <IconChevronRight size={16} />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {renderCalendar()}
      </div>
    </div>
  );
};

export default CalendarHeatMap; 