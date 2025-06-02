import React from 'react';
import { IconTarget, IconCheck, IconClock, IconFlame } from '@tabler/icons-react';
import { CircularProgress } from '@mui/material';
import { motion } from 'framer-motion';

const GoalCompletionMetrics = ({ goals }) => {
  if (!goals || goals.length === 0) {
    return null;
  }

  // Calculate metrics
  const totalGoals = goals.length;
  const completedGoals = goals.filter(goal => goal.goal_status === 'completed').length;
  const activeGoals = goals.filter(goal => goal.goal_status === 'in_progress').length;
  const completionRate = (completedGoals / totalGoals) * 100;

  // Calculate average completion time for completed goals
  const completedGoalsWithDates = goals.filter(goal => 
    goal.goal_status === 'completed' && goal.start_date && goal.end_date
  );
  
  const averageCompletionTime = completedGoalsWithDates.length > 0
    ? completedGoalsWithDates.reduce((acc, goal) => {
        const start = new Date(goal.start_date);
        const end = new Date(goal.end_date);
        return acc + (end - start) / (1000 * 60 * 60 * 24); // Convert to days
      }, 0) / completedGoalsWithDates.length
    : 0;

  // Calculate current streak
  const streakGoals = goals.filter(goal => 
    goal.goal_type === 'streak' && goal.goal_status === 'in_progress'
  );
  const currentStreak = streakGoals.length > 0
    ? Math.max(...streakGoals.map(goal => goal.current_value || 0))
    : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {/* Overall Completion Rate */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black-2 p-6 rounded-lg"
      >
        <div className="flex items-center gap-4">
          <div className="relative">
            <CircularProgress
              variant="determinate"
              value={completionRate}
              size={60}
              thickness={4}
              sx={{
                color: '#CEABB1',
                '& .MuiCircularProgress-circle': {
                  strokeLinecap: 'round',
                },
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-lg font-bold text-white">{Math.round(completionRate)}%</span>
            </div>
          </div>
          <div>
            <h3 className="text-white font-medium">Completion Rate</h3>
            <p className="text-white/60 text-sm">
              {completedGoals} of {totalGoals} goals completed
            </p>
          </div>
        </div>
      </motion.div>

      {/* Active Goals */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-black-2 p-6 rounded-lg"
      >
        <div className="flex items-center gap-4">
          <IconClock className="text-white w-8 h-8" />
          <div>
            <h3 className="text-white font-medium">Active Goals</h3>
            <p className="text-white/60 text-sm">
              {activeGoals} goals in progress
            </p>
          </div>
        </div>
      </motion.div>

      {/* Average Completion Time */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-black-2 p-6 rounded-lg"
      >
        <div className="flex items-center gap-4">
          <IconTarget className="text-white w-8 h-8" />
          <div>
            <h3 className="text-white font-medium">Avg. Completion Time</h3>
            <p className="text-white/60 text-sm">
              {Math.round(averageCompletionTime)} days
            </p>
          </div>
        </div>
      </motion.div>

      {/* Current Streak */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-black-2 p-6 rounded-lg"
      >
        <div className="flex items-center gap-4">
        <IconFlame className="w-8 h-8] text-orange-500 animate-pulse" />
          <div>
            <h3 className="text-white font-medium">Current Streak</h3>
            <p className="text-white/60 text-sm">
              {currentStreak} days
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default GoalCompletionMetrics; 