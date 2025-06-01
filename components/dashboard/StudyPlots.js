"use client"
import React from 'react';
import CalendarHeatMap from './CalendarHeatMap';
import AverageStudyTimeHistogram from './AverageStudyTimeHistogram';
import ResponsiveText from '@/components/ResponsiveText';

const StudyPlots = ({ studyData }) => {
  return (
    <div className="bg-black rounded-lg p-4 sm:p-6 border border-theme">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        <div className="w-full lg:w-[400px]">
          <ResponsiveText variant="h5" className="text-white mb-4">
            Study Streak
          </ResponsiveText>
          <CalendarHeatMap studyData={studyData} />
        </div>
        <div className="flex-1 w-full">
          <AverageStudyTimeHistogram />
        </div>
      </div>
    </div>
  );
};

export default StudyPlots; 