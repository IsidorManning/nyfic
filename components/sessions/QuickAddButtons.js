"use client"
import React from 'react';
import { CustomButton } from '@/components/ui';
import { useTimerPreferences } from '@/lib/timer/context/hooks/useTimerPreferences';

const QuickAddButtons = ({ times, onAdd }) => {
  const { timerFontColor } = useTimerPreferences();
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