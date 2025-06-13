"use client"

import React from 'react';

const PresetsPanel = ({ presets, onSelect }) => (
  <div className="w-48 p-3">
    <div className="mb-3">
      <h3 className="text-white font-bold text-sm mb-1">Select Duration</h3>
      <p className="text-white/60 text-xs">Choose a preset duration</p>
    </div>
    <div className="space-y-1">
      {presets.map((p) => (
        <button
          key={p.value}
          onClick={() => onSelect(p.value)}
          className="w-full px-3 py-2 text-left text-white hover:bg-white/5 rounded-lg transition-all duration-200 ease-in-out hover:scale-[1.02] cursor-pointer"
        >
          <div className="font-medium text-sm">{p.label}</div>
        </button>
      ))}
    </div>
  </div>
);

export default PresetsPanel;