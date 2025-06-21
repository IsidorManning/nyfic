import React from 'react';
import { IconTarget, IconChartBar, IconTrendingUp } from '@tabler/icons-react';
import {
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';


const GoalAnalytics = ({ goals }) => {
  if (!goals || goals.length === 0) {
    return null;
  }

  // Process data for goal completion trends
  const processCompletionTrends = () => {
    const monthlyData = {};
    
    goals.forEach(goal => {
      if (goal.end_date) {
        const date = new Date(goal.end_date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        
        if (!monthlyData[monthKey]) {
          monthlyData[monthKey] = {
            completed: 0,
            failed: 0,
            total: 0,
            successRate: 0,
          };
        }
        
        monthlyData[monthKey].total++;
        if (goal.goal_status === 'completed') {
          monthlyData[monthKey].completed++;
        } else if (goal.goal_status === 'failed') {
          monthlyData[monthKey].failed++;
        }
      }
    });

    return Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        completed: data.completed,
        failed: data.failed,
        successRate: (data.completed / data.total) * 100,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  };

  // Process data for goal type performance
  const processTypePerformance = () => {
    const typeData = {};
    
    goals.forEach(goal => {
      if (!typeData[goal.goal_type]) {
        typeData[goal.goal_type] = {
          total: 0,
          completed: 0,
          avgCompletionTime: 0,
          totalCompletionTime: 0,
        };
      }
      
      typeData[goal.goal_type].total++;
      
      if (goal.goal_status === 'completed' && goal.start_date && goal.end_date) {
        typeData[goal.goal_type].completed++;
        const completionTime = (new Date(goal.end_date) - new Date(goal.start_date)) / (1000 * 60 * 60 * 24);
        typeData[goal.goal_type].totalCompletionTime += completionTime;
      }
    });

    return Object.entries(typeData).map(([type, data]) => ({
      type,
      completionRate: (data.completed / data.total) * 100,
      avgCompletionTime: data.completed > 0 ? data.totalCompletionTime / data.completed : 0,
    }));
  };

  // Process data for goal difficulty analysis
  const processDifficultyAnalysis = () => {
    const difficultyData = {};
    
    goals.forEach(goal => {
      if (!difficultyData[goal.difficulty]) {
        difficultyData[goal.difficulty] = {
          total: 0,
          completed: 0,
          avgCompletionTime: 0,
          totalCompletionTime: 0,
        };
      }
      
      difficultyData[goal.difficulty].total++;
      
      if (goal.goal_status === 'completed' && goal.start_date && goal.end_date) {
        difficultyData[goal.difficulty].completed++;
        const completionTime = (new Date(goal.end_date) - new Date(goal.start_date)) / (1000 * 60 * 60 * 24);
        difficultyData[goal.difficulty].totalCompletionTime += completionTime;
      }
    });

    return Object.entries(difficultyData).map(([difficulty, data]) => ({
      difficulty,
      completionRate: (data.completed / data.total) * 100,
      avgCompletionTime: data.completed > 0 ? data.totalCompletionTime / data.completed : 0,
    }));
  };

  const completionTrends = processCompletionTrends();
  const typePerformance = processTypePerformance();
  const difficultyAnalysis = processDifficultyAnalysis();

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-black-2 p-4 rounded-lg border border-pink-500/20">
          <p className="text-white font-medium mb-2">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-white/80 text-sm" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toFixed(1)}%
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const formatProgress = (value) => `${value}%`;

  return (
    <div className="space-y-6">
      {/* Goal Completion Trends */}
      <InsightCard
        title="Goal Completion Trends"
        description="Track your goal completion success rate over time"
        icon={<IconTrendingUp className="w-6 h-6" />}
      >
        <div className="h-[300px] p-8">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={completionTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="month" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="completed" name="Completed Goals" fill="#CEABB1" />
              <Bar dataKey="failed" name="Failed Goals" fill="#666" />
              <Line
                type="monotone"
                dataKey="successRate"
                name="Success Rate"
                stroke="#CEABB1"
                strokeWidth={2}
                dot={{ fill: '#CEABB1' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>

      {/* Goal Type Performance */}
      <InsightCard
        title="Goal Type Performance"
        description="Compare completion rates and average completion times across different goal types"
        icon={<IconTarget className="w-6 h-6" />}
      >
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={typePerformance}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="type" stroke="#666" />
              <YAxis yAxisId="left" stroke="#666" />
              <YAxis yAxisId="right" orientation="right" stroke="#666" />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="completionRate"
                name="Completion Rate"
                fill="#CEABB1"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="avgCompletionTime"
                name="Avg. Days to Complete"
                stroke="#CEABB1"
                strokeWidth={2}
                dot={{ fill: '#CEABB1' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>

      {/* Goal Difficulty Analysis */}
      <InsightCard
        title="Goal Difficulty Analysis"
        description="Analyze how goal difficulty affects completion rates and time"
        icon={<IconChartBar className="w-6 h-6" />}
      >
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={difficultyAnalysis}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="difficulty" stroke="#666" />
              <YAxis yAxisId="left" stroke="#666" />
              <YAxis yAxisId="right" orientation="right" stroke="#666" />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar
                yAxisId="left"
                dataKey="completionRate"
                name="Completion Rate"
                fill="#CEABB1"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="avgCompletionTime"
                name="Avg. Days to Complete"
                stroke="#CEABB1"
                strokeWidth={2}
                dot={{ fill: '#CEABB1' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>

      {/* Goal Analytics */}
      <InsightCard
        title="Goal Analytics"
        description="Track your progress towards study goals"
        icon={IconTarget}
        dataExplanation={
          <div className="space-y-4">
            <div>
              <h4 className="text-white font-semibold mb-2">Data Structure</h4>
              <pre className="bg-black p-3 rounded-lg text-sm">
{`{
  topic: string,          // Topic name
  progress: number,       // Progress percentage (0-100)
  target: number         // Target hours
}`}
              </pre>
            </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows progress towards study goals</li>
              <li>Compares current progress with targets</li>
              <li>Helps prioritize study topics</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Each bar displays how far you have progressed toward a specific
              goal. Bars reaching or surpassing the target line indicate
              completion. Focus on goals with the smallest percentages to stay
              on track.
            </p>
          </div>
        </div>
      }
      >
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={goals} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis 
                dataKey="topic" 
                stroke="#666"
                label={{ 
                  value: 'Topics', 
                  position: 'bottom',
                  style: { fill: '#666' }
                }}
              />
              <YAxis 
                stroke="#666"
                label={{ 
                  value: 'Progress (%)', 
                  angle: -90, 
                  position: 'insideLeft',
                  style: { textAnchor: 'middle', fill: '#666' }
                }}
              />
              <Tooltip content={<RechartCustomTooltip formatter={formatProgress} />} />
              <Bar 
                dataKey="progress" 
                name="Progress"
                fill="#CEABB1" 
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="target" 
                name="Target"
                fill="#6366f1" 
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>
    </div>
  );
};

export default GoalAnalytics;