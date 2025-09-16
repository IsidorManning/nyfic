"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CustomButton, CustomTextField } from '@/components/ui';

const FEEDBACK_OPTIONS = [
  {
    value: 'motivation',
    label: 'Staying motivated by seeing my progress',
  },
  {
    value: 'time_tracker',
    label: 'Tracking my study time consistently',
  },
  {
    value: 'topic_tracker',
    label: 'Organizing my learning topics and goals',
  },
  {
    value: 'habit_tracker',
    label: 'Building consistent habits and streaks',
  },
  {
    value: 'AI_mentor',
    label: 'Getting personalized insights and help from AI',
  },
  {
    value: 'other',
    label: 'Something else',
  },
];

const UserOnboardingFeedbackModal = ({
  isOpen,
  onSubmit,
  onRemindLater,
  isSubmitting,
  errorMessage,
  initialAnswer = '',
  initialOtherText = '',
  remindCount = 0,
}) => {
  const [selectedOption, setSelectedOption] = useState(initialAnswer || '');
  const [otherResponse, setOtherResponse] = useState(initialOtherText || '');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedOption(initialAnswer || '');
      setOtherResponse(initialOtherText || '');
      setLocalError('');
    }
  }, [isOpen, initialAnswer, initialOtherText]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const submitButtonLabel = useMemo(
    () => (isSubmitting ? 'Saving...' : 'Submit response'),
    [isSubmitting]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedOption) {
      setLocalError('Please choose one option before continuing.');
      return;
    }

    setLocalError('');
    onSubmit?.({
      answerOption: selectedOption,
      otherText: otherResponse.trim(),
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          <motion.div
            className="fixed inset-0 z-[130] flex items-center justify-center p-4"
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 24 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          >
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#0f0f0f] p-8 shadow-2xl"
            >
              <p className="text-sm uppercase tracking-[0.4em] text-acc-3">Survey</p>
              <h2 className="mt-2 text-2xl font-semibold text-white md:text-[28px]">
                What’s the #1 thing you want Nyfic to help you with right now?
              </h2>
              <p className="mt-3 text-sm text-acc-3">
                Choose the single option that best matches what you need today.
              </p>

              <div className="mt-6 space-y-3">
                {FEEDBACK_OPTIONS.map((option) => {
                  const isActive = selectedOption === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setSelectedOption(option.value)}
                      className={`group w-full rounded-2xl border px-4 py-4 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-acc-1 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0f0f] ${isActive
                        ? 'border-acc-1 bg-acc-1/20 text-white shadow-[0_0_25px_rgba(206,171,177,0.18)]'
                        : 'border-white/10 bg-white/5 text-acc-3 hover:border-acc-1/50 hover:bg-white/10 hover:text-white'
                        }`}
                    >
                      <span className="text-base font-medium md:text-lg">
                        {option.label}
                      </span>
                      <span className="mt-1 block text-xs uppercase tracking-[0.3em] text-acc-3/80">
                        {option.value}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6">
                <CustomTextField
                  label="Anything else you’d like to share? (optional)"
                  multiline
                  minRows={3}
                  autoCompact={false}
                  value={otherResponse}
                  onChange={(event) => setOtherResponse(event.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              {(localError || errorMessage) && (
                <p className="mt-4 text-sm text-red-400">
                  {localError || errorMessage}
                </p>
              )}

              {remindCount > 0 && (
                <p className="mt-2 text-xs text-acc-3">
                  You’ve asked to be reminded {remindCount} time{remindCount === 1 ? "" : "s"}.
                </p>
              )}

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <CustomButton
                  type="submit"
                  disabled={isSubmitting || !selectedOption}
                  sx={{
                    flex: 1,
                    bgcolor: "#CEABB1",
                    color: "#121212",
                    borderColor: "#CEABB1",
                    fontWeight: 600,
                    '&:hover': {
                      bgcolor: '#e7c5cb',
                      borderColor: '#e7c5cb',
                    },
                    '&.Mui-disabled': {
                      bgcolor: 'rgba(206,171,177,0.3)',
                      color: 'rgba(18,18,18,0.6)',
                    },
                  }}
                >
                  {submitButtonLabel}
                </CustomButton>

                <CustomButton
                  type="button"
                  onClick={onRemindLater}
                  disabled={isSubmitting}
                  sx={{
                    flex: 1,
                    bgcolor: "transparent",
                    color: "#CEABB1",
                    borderColor: "#CEABB1",
                    '&:hover': {
                      bgcolor: 'rgba(206,171,177,0.12)',
                      borderColor: '#CEABB1',
                    },
                    '&.Mui-disabled': {
                      color: 'rgba(206,171,177,0.5)',
                      borderColor: 'rgba(206,171,177,0.4)',
                    },
                  }}
                >
                  Remind me later
                </CustomButton>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default UserOnboardingFeedbackModal;