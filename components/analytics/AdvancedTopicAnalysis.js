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
  LineChart,
  Line,
  ComposedChart,
  Area,
  Legend
} from 'recharts';
import InsightCard from './InsightCard';
import RechartCustomTooltip from './RechartCustomTooltip';

const AdvancedTopicAnalysis = ({ data }) => {
  // Process data for knowledge progression
  const processKnowledgeProgression = (topics) => {
    return topics.map(topic => {
      const theoretical = topic.theoretical || 0;
      const practical = topic.practical || 0;
      const problemSolving = topic.problem_solving || 0;
      const recentPractice = topic.recent_practice || 0;
      
      return {
        name: topic.name,
        theoretical,
        practical,
        problemSolving,
        recentPractice,
        average: (theoretical + practical + problemSolving + recentPractice) / 4,
        lastUpdated: new Date(topic.updated_at).toLocaleDateString()
      };
    });
  };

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

  // Process data for topic relationships
  const processTopicRelationships = (topics) => {
    const fields = {};
    topics.forEach(topic => {
      if (!fields[topic.field]) {
        fields[topic.field] = {
          name: topic.field,
          topics: 0,
          averageKnowledge: 0,
          totalStudyTime: 0
        };
      }
      fields[topic.field].topics++;
      fields[topic.field].averageKnowledge += (topic.theoretical || 0) + (topic.practical || 0) + (topic.problem_solving || 0);
      fields[topic.field].totalStudyTime += topic.total_study_time || 0;
    });

    return Object.values(fields).map(field => ({
      ...field,
      averageKnowledge: field.averageKnowledge / (field.topics * 3),
      totalStudyTime: field.totalStudyTime / 3600 // Convert to hours
    }));
  };

  const knowledgeData = processKnowledgeProgression(data);
  const efficiencyData = processLearningEfficiency(data);
  const relationshipData = processTopicRelationships(data);

  const formatScore = (value) => `${value}%`;

  return (
    <div className="space-y-8">
      {/* Knowledge Progression Analysis */}
      <InsightCard
        title="Knowledge Progression"
        description="Track how your understanding evolves across different aspects of each topic"
        icon={IconBrain}
        dataExplanation={
          <div className="space-y-4">
            <div>
              <h4 className="text-white font-semibold mb-2">Data Structure</h4>
              <pre className="bg-black p-3 rounded-lg text-sm">
{`{
  topic: string,          // Topic name
  mastery: number,        // Mastery level (0-100)
  confidence: number,     // Confidence score (0-100)
  timeSpent: number      // Hours spent studying
}`}
              </pre>
            </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Visualization Details</h4>
            <ul className="list-disc pl-4 space-y-2">
              <li>Shows topic mastery levels</li>
              <li>Tracks confidence scores</li>
              <li>Analyzes study time distribution</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-2">Using the Plot</h4>
            <p className="text-white/60 text-sm">
              Compare the bars to see which aspects of a topic are strongest.
              The average line gives an overall picture of mastery. Focus on
              topics where the bars are uneven or the average is low.
            </p>
          </div>
        </div>
      }
      >
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={knowledgeData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis 
                dataKey="name" 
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
                  value: 'Score (%)', 
                  angle: -90, 
                  position: 'insideLeft',
                  style: { textAnchor: 'middle', fill: '#666' }
                }}
              />
              <Tooltip content={<RechartCustomTooltip formatter={formatScore} />} />
              <Bar 
                dataKey="theoretical" 
                name="Theoretical"
                fill="#CEABB1" 
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="practical" 
                name="Practical"
                fill="#6366f1" 
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="problemSolving" 
                name="Problem Solving"
                fill="#7DCEA0" 
                radius={[4, 4, 0, 0]}
              />
              <Line type="monotone" dataKey="average" name="Average" stroke="#FCD34D" strokeWidth={2} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>

      {/* Learning Efficiency Analysis */}
      <InsightCard
        title="Learning Efficiency"
        description="Analyze how effectively you're learning each topic"
        icon={IconChartBar}
      >
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="name" stroke="#666" angle={-45} textAnchor="end" height={100} />
              <YAxis yAxisId="left" stroke="#666" />
              <YAxis yAxisId="right" orientation="right" stroke="#666" />
              <Tooltip content={<RechartCustomTooltip formatter={formatScore} />} />
              <Legend />
              <Bar yAxisId="left" dataKey="efficiency" name="Efficiency (points/hour)" fill="#CEABB1" />
              <Line yAxisId="right" type="monotone" dataKey="studyTime" name="Study Time (hours)" stroke="#6366f1" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>

      {/* Field Analysis */}
      <InsightCard
        title="Field Analysis"
        description="Compare your progress across different fields of study"
        icon={IconTrendingUp}
      >
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={relationshipData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="name" stroke="#666" />
              <YAxis yAxisId="left" stroke="#666" domain={[0, 5]} />
              <YAxis yAxisId="right" orientation="right" stroke="#666" />
              <Tooltip content={<RechartCustomTooltip formatter={formatScore} />} />
              <Legend />
              <Bar yAxisId="left" dataKey="averageKnowledge" name="Average Knowledge" fill="#CEABB1" />
              <Line yAxisId="right" type="monotone" dataKey="totalStudyTime" name="Total Study Time (hours)" stroke="#6366f1" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>

      {/* Study Time Distribution */}
      <InsightCard
        title="Study Time Distribution"
        description="Analyze how you distribute your study time across topics"
        icon={IconClock}
      >
        <div className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={efficiencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
              <XAxis dataKey="name" stroke="#666" angle={-45} textAnchor="end" height={100} />
              <YAxis stroke="#666" />
              <Tooltip content={<RechartCustomTooltip formatter={formatScore} />} />
              <Legend />
              <Bar dataKey="studyTime" name="Study Time (hours)" fill="#CEABB1" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </InsightCard>
    </div>
  );
};

export default AdvancedTopicAnalysis; 