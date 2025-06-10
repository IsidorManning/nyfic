import React from 'react';

const StreakAnalysis = ({ goals }) => {
  const streakGoals = goals.filter(goal => goal.goal_type === 'streak');
  const currentStreaks = streakGoals.map(goal => ({
    title: goal.title,
    current: goal.current_value,
    target: goal.streak_target,
  }));

  return (
    <div className="bg-black p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Current Streaks</h3>
      <div className="space-y-4">
        {currentStreaks.map((streak, index) => (
          <div key={index} className="flex items-center justify-between">
            <span className="text-white">{streak.title}</span>
            <div className="flex items-center">
              <span className="text-acc-2 mr-2">{streak.current}/{streak.target}</span>
              <div className="w-32 h-2 bg-black rounded-full">
                <div
                  className="h-full bg-pink rounded-full"
                  style={{ width: `${(streak.current / streak.target) * 100}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StreakAnalysis;