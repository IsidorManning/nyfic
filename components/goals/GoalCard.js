"use client";

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { IconButton } from '@mui/material';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import CustomTooltip from '@/components/CustomTooltip';
import ConfirmDialog from '@/components/ConfirmDialog';

const GoalCard = ({ goal, onEdit, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const progress = (goal.current_value / goal.target_value) * 100;
  const daysRemaining = Math.ceil(
    (new Date(goal.end_date) - new Date()) / (1000 * 60 * 60 * 24)
  );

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
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="bg-pink h-2 rounded-full"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-acc-2">
            {goal.current_value.toFixed(2)} / {goal.target_value} hours
          </div>
          <span
            className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(goal.goal_status)}`}
          >
            {goal.goal_status.charAt(0).toUpperCase() + goal.goal_status.slice(1)}
          </span>
        </div>

        {daysRemaining > 0 && (
          <div className="mt-2 text-sm text-acc-2">{daysRemaining} days remaining</div>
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

export default GoalCard;