import React from 'react';
import { IconBrain, IconChartBar, IconTrendingUp, IconClock } from '@tabler/icons-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
  Legend
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const AdvancedTopicAnalysis = ({ data }) => {
  // Process data for learning efficiency
  const processLearningEfficiency = (topics) => {
    return topics.map(topic => {
      const studyTime = topic.total_study_time || 0;
      const theoretical = topic.theoretical || 0;
      const practical = topic.practical || 0;
      const problemSolving = topic.problem_solving || 0;
      
      const knowledgeGained = (theoretical + practical + problemSolving) / 3;
      const efficiency = studyTime > 0 ? knowledgeGained / (studyTime / 3600) : 0; // points per hour
      
      return {
        name: topic.name,
        efficiency,
        studyTime: studyTime / 3600, // Convert to hours
        knowledgeGained
      };
    });
  };

  const efficiencyData = processLearningEfficiency(data);
  const formatScore = (value) => `${value.toFixed(2)}`;

  return (
    <div className="space-y-8">

      {/* Learning Efficiency Analysis */}
      <InsightCard
        title="Learning Efficiency"
        description="Analyze how effectively you're learning each topic"
        icon={IconChartBar}
      >
        <div className="h-[400px] p-8">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="name" stroke="#666" angle={-45} textAnchor="end" height={100} />
              <YAxis yAxisId="left" stroke="#666" />
              <YAxis yAxisId="right" orientation="right" stroke="#666" />
              <Tooltip content={<RechartCustomTooltip formatter={formatScore} />} />
              <Legend />
              <Bar yAxisId="left" dataKey="efficiency" name="Topic Efficiency (knowledge points/hour)" fill="#CEABB1" />
              <Line yAxisId="right" type="monotone" dataKey="studyTime" name="Study Time (hours)" stroke="#6366f1" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>
    </div>
  );
};

export default AdvancedTopicAnalysis; 