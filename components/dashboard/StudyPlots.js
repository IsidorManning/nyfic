"use client"
import React from 'react';
import CalendarHeatMap from './CalendarHeatMap';
import AverageStudyTimeHistogram from './AverageStudyTimeHistogram';

const StudyPlots = ({ studyData }) => {
  return (
    <div className="bg-black rounded-lg p-6 border border-theme">
      <div className="flex gap-8 items-start">
        <div className="w-[400px]">
          <CalendarHeatMap studyData={studyData} />
        </div>
        <div className="flex-1">
          <AverageStudyTimeHistogram />
        </div>
      </div>
    </div>
  );
};

export default StudyPlots; 