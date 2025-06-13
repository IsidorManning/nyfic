"use client"

import React from 'react';

const QuickAddButtons = ({ times, onAdd }) => (
  <div className="flex flex-wrap justify-center gap-2 mb-4">
    {times.map(({ label, value }) => (
      <button
        key={value}
        onClick={() => onAdd(value)}
        className="px-4 py-2 rounded-full bg-black text-white hover:bg-black transition-all duration-200 ease-in-out hover:scale-105 cursor-pointer text-sm"
      >
        {label}
      </button>
    ))}
  </div>
);

export default QuickAddButtons;