"use client";
import React from "react";
import CustomTooltip from "../CustomTooltip";

const MetricCard = ({ icon: Icon, title, value, progress = 0, tooltip }) => {
  return (
    <div className="p-4 rounded-lg border border-theme bg-black flex flex-col space-y-2">
      <div className="flex items-center space-x-2">
        {Icon && <Icon className="w-5 h-5 text-pink" />}
        <span className="text-sm text-gray-400 flex items-center gap-1">
          {title}
          {tooltip && <CustomTooltip content={tooltip} icon />}
        </span>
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