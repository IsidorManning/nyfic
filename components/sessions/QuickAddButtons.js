"use client"
import React from 'react';
import { CustomButton } from '@/components/ui';
import { useTimerContext } from '@/lib/TimerContext';

const QuickAddButtons = ({ times, onAdd }) => {
  const { timerFontColor } = useTimerContext();
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {times.map(({ label, value }) => (
        <CustomButton
          key={value}
          onClick={() => onAdd(value)}
          sx={{ px: 2, py: 1, backgroundColor: "transparent", border: "transparent", color: timerFontColor }}
        >
          {label}
        </CustomButton>
      ))}
    </div>
  );
};

export default QuickAddButtons;