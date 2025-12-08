"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/AuthContext';
import { IconPlus, IconFilter, IconSearch, IconChartBar } from '@tabler/icons-react';
import { AnimatePresence } from 'framer-motion';
import { useTopics } from '@/lib/hooks/useTopics';
import { IconButton } from '@mui/material';
import GoalCompletionMetrics from '@/components/goals/GoalCompletionMetrics';
import GoalsSidebar from '@/components/goals/GoalsSidebar';
import CustomTooltip from '@/components/CustomTooltip';
import StudyChallengesDisplay from '@/components/goals/StudyChallengesDisplay';
import { LoadingIndicator } from '@/components/ui';
import GoalCard from '@/components/goals/GoalCard';
import { useGoals } from '@/lib/hooks/goals/useGoals';

export default function GoalsPage() {
  const { user } = useAuth();
  const { fetchTopics } = useTopics(user);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [preselectedChallenge, setPreselectedChallenge] = useState(null);

  const {
    goals,
    filteredGoals,
    loading,
    error,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    saveGoal,
    deleteGoal,
  } = useGoals(user);

  useEffect(() => {
    fetchTopics();
  }, [user, fetchTopics]);

  const handleChallengeClick = (challenge) => {
    setPreselectedChallenge(challenge);
    setEditingGoal(null);
    setIsSidebarOpen(true);
  };

  if (loading) {
    return (
      <div className="p-8 pt-24">
        <LoadingIndicator text="Loading" />
      </div>
    );
  }

  return (
    <div className="p-8 bg-black pt-24 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-white">Goals</h1>
            <p className="text-white/60 text-sm sm:text-base">
              Set study targets, monitor progress, and overcome challenges to stay on track.
            </p>
          </div>
          <div className="flex gap-4">
            <CustomTooltip content="View detailed goal analytics and progress">
              <Link
                href="/dashboard"
                className="ml-2 inline-flex items-center gap-2 text-white transition-colors hover:text-[#CEABB1]"
              >
                <IconChartBar size={20} aria-hidden="true" />
                <span>Goal analytics</span>
              </Link>
            </CustomTooltip>
            <CustomTooltip content="Goals: Create New Goal">
              <IconButton
                onClick={() => {
                  setEditingGoal(null);
                  setIsSidebarOpen(true);
                }}
                sx={{
                  color: 'white',
                  '&:hover': {
                    bgcolor: 'rgba(206, 171, 177, 0.1)',
                    color: '#CEABB1',
                    transform: 'scale(1.1)'
                  }
                }}
              >
                <IconPlus size={24} />
              </IconButton>
            </CustomTooltip>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-acc-1/10 text-acc-1 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex gap-4 mb-6 items-center">
          <div className="flex-1 relative group">
            <input
              type="text"
              placeholder="Search goals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full p-2 pl-10 bg-transparent border-b border-white text-white focus:outline-none focus:border-pink transition-colors"
              style={{ color: 'white' }}
            />
            <IconSearch className="absolute left-2 top-2.5 text-acc-2 group-focus-within:text-pink transition-colors" size={20} />
          </div>
          <div className="relative group">
            <CustomTooltip content="Goals: Filter by Status">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="appearance-none p-2 pl-10 pr-8 bg-transparent border-b border-theme text-white focus:outline-none focus:border-pink transition-colors cursor-pointer"
                style={{ color: 'white' }}
              >
                <option value="all" style={{ color: 'white', backgroundColor: '#1a1a1a' }}>All</option>
                <option value="active" style={{ color: 'white', backgroundColor: '#1a1a1a' }}>Active</option>
                <option value="completed" style={{ color: 'white', backgroundColor: '#1a1a1a' }}>Completed</option>
                <option value="paused" style={{ color: 'white', backgroundColor: '#1a1a1a' }}>Paused</option>
                <option value="failed" style={{ color: 'white', backgroundColor: '#1a1a1a' }}>Failed</option>
              </select>
            </CustomTooltip>
            <IconFilter className="absolute left-2 top-2.5 text-acc-2 group-focus-within:text-pink transition-colors" size={20} />
          </div>
        </div>

        <GoalCompletionMetrics goals={goals} />

        <AnimatePresence mode="popLayout">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onEdit={(goal) => {
                  setEditingGoal(goal);
                  setIsSidebarOpen(true);
                }}
                onDelete={deleteGoal}
              />
            ))}
          </div>
        </AnimatePresence>

        <div className='mt-8'>
          <StudyChallengesDisplay onSelect={handleChallengeClick} />
        </div>

        <GoalsSidebar
          isOpen={isSidebarOpen}
          onClose={() => {
            setIsSidebarOpen(false);
            setEditingGoal(null);
            setPreselectedChallenge(null);
          }}
          onSave={async (goalData) => {
            await saveGoal(goalData, editingGoal);
            setIsSidebarOpen(false);
            setEditingGoal(null);
          }}
          editingGoal={editingGoal}
          preselectedChallenge={preselectedChallenge}
        />
      </div>
    </div>
  );
}
