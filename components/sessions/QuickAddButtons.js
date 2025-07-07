"use client"
import React from 'react';
import { CustomButton } from '@/components/ui';

const QuickAddButtons = ({ times, onAdd }) => (
  <div className="flex flex-wrap justify-center gap-2 mb-4">
    {times.map(({ label, value }) => (
      <CustomButton
        key={value}
        onClick={() => onAdd(value)}
        sx={{ px: 2, py: 1, border: "transparent", color: "white" }}
      >
        {label}
      </CustomButton>
    ))}
  </div>
);

export default QuickAddButtons;