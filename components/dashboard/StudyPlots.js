"use client";
import React from 'react';
import TopicTimeDistribution from './TopicTimeDistribution';
import AverageStudyTimeHistogram from './AverageStudyTimeHistogram';
import { CustomStack } from '@/components/ui';

const StudyPlots = () => (
  <CustomStack spacing={4}>
    <TopicTimeDistribution />
    <AverageStudyTimeHistogram />
  </CustomStack>
);

export default StudyPlots;
