"use client"
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { IconPlus, IconEdit, IconTrash, IconFilter, IconSearch, IconCalendar, IconChartBar } from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTopics } from '@/lib/hooks/useTopics';
import { IconButton } from '@mui/material';
import GoalCompletionMetrics from '@/components/goals/GoalCompletionMetrics';
import AnalysisLink from '@/components/UnderlineLink';
import GoalsSidebar from '@/components/goals/GoalsSidebar';
import CustomTooltip from '@/components/CustomTooltip';
import StudyChallengesDisplay from '@/components/goals/StudyChallengesDisplay';
import ConfirmDialog from '@/components/ConfirmDialog';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { LoadingIndicator } from '@/components/ui';
import { evaluateStudyGoals } from '@/lib/utils/goalUtils';
import { evaluateStudyChallenges } from '@/lib/utils/challengeUtils';

const GoalCard = ({ goal, onEdit, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const progress = (goal.current_value / goal.target_value) * 100;
  const daysRemaining = Math.ceil((new Date(goal.end_date) - new Date()) / (1000 * 60 * 60 * 24));

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
        return 'bg-pink text-black';
      case 'completed':
        return 'bg-blue-500/20 text-blue-500';
      case 'paused':
        return 'bg-yellow-500/20 text-yellow-500';
      case 'failed':
        return 'bg-red-500/20 text-red-500';
      default:
        return 'bg-gray-500/20 text-gray-500';
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    await onDelete(goal.id);
    setShowDeleteDialog(false);
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20, transition: { duration: 0.2 } }}
        className={`bg-mbg-2 p-4 rounded-lg border border-theme hover:shadow-lg transition-shadow ${isDeleting ? 'opacity-0' : 'opacity-100'
          }`}
      >
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold text-white">{goal.title}</h3>
            <p className="text-acc-2 text-sm mt-1">{goal.description}</p>
          </div>
          <div className="flex gap-2">
            <CustomTooltip title="Goals: Edit Goal">
              <IconButton
                onClick={() => onEdit(goal)}
                sx={{
                  color: 'white',
                  '&:hover': {
                    bgcolor: 'rgba(206, 171, 177, 0.1)',
                    transform: 'scale(1.1)'
                  }
                }}
              >
                <IconEdit size={20} />
              </IconButton>
            </CustomTooltip>
            <CustomTooltip title="Goals: Delete Goal">
              <IconButton
                onClick={handleDeleteClick}
                sx={{
                  color: '#EF4444',
                  '&:hover': {
                    bgcolor: 'rgba(239, 68, 68, 0.1)',
                    transform: 'scale(1.1)'
                  }
                }}
              >
                <IconTrash size={20} />
              </IconButton>
            </CustomTooltip>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div className="flex justify-between text-sm mb-1">
            <span className="text-acc-2">Progress</span>
            <span className="text-white">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-mbg-3 rounded-full h-2">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="bg-pink h-2 rounded-full"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-acc-2">
            {goal.current_value.toFixed(2)} / {goal.target_value} hours
          </div>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(goal.goal_status)}`}>
            {goal.goal_status.charAt(0).toUpperCase() + goal.goal_status.slice(1)}
          </span>
        </div>

        {daysRemaining > 0 && (
          <div className="mt-2 text-sm text-acc-2">
            {daysRemaining} days remaining
          </div>
        )}
      </motion.div>

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Goal"
        message={`Are you sure you want to delete "${goal.title}"? This action cannot be undone.`}
      />
    </>
  );
};

export default function GoalsPage() {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const { topics, fetchTopics } = useTopics(user);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [preselectedChallenge, setPreselectedChallenge] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchGoals = async () => {
    if (!user) {
      return;
    }

    try {
      setError(null);

      const { data, error } = await supabase
        .from('study_goals')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error details:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        setError(error.message || 'Failed to fetch goals');
        throw error;
      }

      await evaluateStudyGoals(user.id);
      await evaluateStudyChallenges(user.id);

      setGoals(data || []);
    } catch (error) {
      console.error('Error fetching goals:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      setError(error.message || 'Failed to fetch goals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
    fetchTopics();
  }, [user]);

  const handleSaveGoal = async (goalData) => {
    if (!user) {
      setError('You must be logged in to save goals');
      return;
    }

    try {
      setError(null);

      if (editingGoal) {
        const { data, error } = await supabase
          .from('study_goals')
          .update(goalData)
          .eq('id', editingGoal.id)
          .select()
          .maybeSingle();

        if (error) {
          console.error('Supabase update error:', {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code
          });
          setError(error.message || 'Failed to update goal');
          throw error;
        }
        const { data: sessionData } = await supabase.auth.getSession();
        // Update the embedding representing this goal
        await requestEmbeddingUpdate(
          'study_goals',
          data,
          'upsert',
          sessionData?.session?.access_token
        );
      } else {
        const { data, error } = await supabase
          .from('study_goals')
          .insert([{ ...goalData, user_id: user.id }])
          .select()
          .maybeSingle();

        if (error) {
          console.error('Supabase insert error:', {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code
          });
          setError(error.message || 'Failed to create goal');
          throw error;
        }
        const { data: sessionData } = await supabase.auth.getSession();
        // Create an embedding entry for the newly inserted goal
        await requestEmbeddingUpdate(
          'study_goals',
          data,
          'upsert',
          sessionData?.session?.access_token
        );
      }

      await fetchGoals();
      setIsSidebarOpen(false);
      setEditingGoal(null);
    } catch (error) {
      console.error('Error saving goal:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      setError(error.message || 'Failed to save goal');
    }
  };

  const handleDeleteGoal = async (goalId) => {
    if (!user) {
      setError('You must be logged in to delete goals');
      return;
    }

    try {
      setError(null);

      const { error } = await supabase
        .from('study_goals')
        .delete()
        .eq('id', goalId);

      if (error) {
        console.error('Supabase delete error:', {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        setError(error.message || 'Failed to delete goal');
        throw error;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      // Remove the embedding when a goal is deleted
      await requestEmbeddingUpdate(
        'study_goals',
        { id: goalId },
        'delete',
        sessionData?.session?.access_token
      );

      await fetchGoals();
    } catch (error) {
      console.error('Error deleting goal:', {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      });
      setError(error.message || 'Failed to delete goal');
    }
  };

  const handleChallengeClick = (challenge) => {
    setPreselectedChallenge(challenge);
    setEditingGoal(null);
    setIsSidebarOpen(true);
  };

  const filteredGoals = goals.filter(goal => {
    const matchesSearch = goal.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      goal.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || goal.goal_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
            <AnalysisLink
              analysisType="Goal"
              href="/analytics/#goal-analysis"
              className="ml-2"
              iconSize={20}
              tooltipText="View detailed goal analytics and progress"
            />
            <CustomTooltip title="Goals: Create New Goal">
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
            <CustomTooltip title="Goals: Filter by Status">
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
                onDelete={handleDeleteGoal}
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
          onSave={handleSaveGoal}
          editingGoal={editingGoal}
          preselectedChallenge={preselectedChallenge}
        />
      </div>
    </div>
  );
}