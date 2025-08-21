"use client";
import React from "react";

const MetricCard = ({ icon: Icon, title, value, progress = 0 }) => {
  return (
    <div className="p-4 rounded-lg border border-theme bg-black flex flex-col space-y-2">
      <div className="flex items-center space-x-2">
        {Icon && <Icon className="w-5 h-5 text-pink" />}
        <span className="text-sm text-gray-400">{title}</span>
      </div>
      <div className="text-xl font-bold text-white">{value}</div>
      <div className="w-full h-1 bg-gray-800 rounded-full">
        <div
          className="h-full bg-pink rounded-full"
          style={{ width: `${Math.min(Math.max(progress, 0), 1) * 100}%` }}
        />
      </div>
    </div>
  );
};

export default MetricCard;