import React from 'react';
import { CircularProgress } from '@mui/material';

const GoalCompletionRate = ({ goals }) => {
  const completedGoals = goals.filter(goal => goal.goal_status === 'completed').length;
  const totalGoals = goals.length;
  const completionRate = totalGoals > 0 ? (completedGoals / totalGoals) * 100 : 0;

  return (
    <div className="bg-mbg-2 p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Goal Completion Rate</h3>
      <div className="flex items-center justify-center">
        <div className="relative w-48 h-48">
          <CircularProgress
            variant="determinate"
            value={completionRate}
            size={192}
            thickness={4}
            sx={{
              color: '#CEABAB',
              '& .MuiCircularProgress-circle': {
                strokeLinecap: 'round',
              },
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-bold text-white">{Math.round(completionRate)}%</span>
          </div>
        </div>
      </div>
      <div className="mt-4 text-center text-acc-2">
        {completedGoals} of {totalGoals} goals completed
      </div>
    </div>
  );
};

export default GoalCompletionRate;