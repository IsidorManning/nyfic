import React from 'react';

const AverageCompletionTime = ({ goals }) => {
  const completedGoals = goals.filter(
    (goal) => goal.goal_status === 'completed' && goal.start_date && goal.end_date,
  );

  const totalDays = completedGoals.reduce((acc, goal) => {
    const start = new Date(goal.start_date);
    const end = new Date(goal.end_date);
    if (isNaN(start) || isNaN(end) || end < start) return acc;
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return acc + days;
  }, 0);
  
  const averageDays = completedGoals.length > 0 ? totalDays / completedGoals.length : 0;

  return (
    <div className="bg-black p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Average Goal Completion Time</h3>
      <div className="flex items-center justify-center">
        <div className="text-4xl font-bold text-white">{Math.round(averageDays)}</div>
        <div className="ml-2 text-acc-2">days</div>
      </div>
      <div className="mt-4 text-center text-acc-2">
        Based on {completedGoals.length} completed goals
      </div>
    </div>
  );
};

export default AverageCompletionTime;