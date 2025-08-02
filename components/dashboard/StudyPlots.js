"use client";
import React from 'react';
import TopicTimeDistribution from './TopicTimeDistribution';
import AverageStudyTimeHistogram from './AverageStudyTimeHistogram';

const StudyPlots = ({ }) => {
  return (
    <div className="bg-black rounded-lg p-4 sm:p-6 border border-theme">
      <TopicTimeDistribution />
      <AverageStudyTimeHistogram />
    </div>
  );
};

export default StudyPlots; 