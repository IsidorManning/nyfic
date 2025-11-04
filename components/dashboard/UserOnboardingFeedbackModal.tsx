"use client";

import React, { useEffect, useMemo, useState, type FormEvent, type ChangeEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CustomButton, CustomTextField } from "@/components/ui";

export type FeedbackValue = "time_tracking" | "ai_mentoring" | "learning_analytics" | "other";

interface FeedbackOption {
  value: FeedbackValue;
  label: string;
}

export interface FeedbackFormData {
  answerOption: FeedbackValue;
  otherText: string;
}

interface UserOnboardingFeedbackModalProps {
  isOpen: boolean;
  onSubmit: (payload: FeedbackFormData) => void;
  onRemindLater: () => void;
  isSubmitting: boolean;
  errorMessage?: string;
  initialAnswer?: FeedbackValue | "";
  initialOtherText?: string;
  remindCount?: number;
}

const FEEDBACK_OPTIONS: FeedbackOption[] = [
  {
    value: "time_tracking",
    label: "Time & topic tracking",
  },
  {
    value: "ai_mentoring",
    label: "AI mentoring",
  },
  {
    value: "learning_analytics",
    label: "Learning analytics",
  },
  {
    value: "other",
    label: "Other",
  },
];

const UserOnboardingFeedbackModal: React.FC<UserOnboardingFeedbackModalProps> = ({
  isOpen,
  onSubmit,
  onRemindLater,
  isSubmitting,
  errorMessage = "",
  initialAnswer = "",
  initialOtherText = "",
  remindCount = 0,
}) => {
  const [selectedOption, setSelectedOption] = useState<FeedbackValue | "">(initialAnswer || "");
  const [otherResponse, setOtherResponse] = useState(initialOtherText || "");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSelectedOption(initialAnswer || "");
      setOtherResponse(initialOtherText || "");
      setLocalError("");
    }
  }, [isOpen, initialAnswer, initialOtherText]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  const submitButtonLabel = useMemo(
    () => (isSubmitting ? "Saving..." : "Save preferences"),
    [isSubmitting],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOption) {
      setLocalError("Please choose one option before continuing.");
      return;
    }

    if (selectedOption === "other" && !otherResponse.trim()) {
      setLocalError("Mind sharing a quick note before we continue?");
      return;
    }

    setLocalError("");
    onSubmit({
      answerOption: selectedOption,
      otherText: selectedOption === "other" ? otherResponse.trim() : "",
    });
  };

  const handleOtherChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setOtherResponse(event.target.value);
  };

  const showError = Boolean(localError || errorMessage);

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
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
          >
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#0f0f0f] p-8 shadow-2xl"
            >
              <p className="text-sm uppercase tracking-[0.4em] text-acc-3">
                Step 0 - Personalize
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white md:text-[28px]">
                Tell us what you&apos;d like to get out of Nyfic
              </h2>
              <p className="mt-3 text-sm text-acc-3">
                We&apos;ll tailor your dashboard nudges around what matters most to you.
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
                      className={`group w-full rounded-2xl border px-4 py-2 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-acc-1 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0f0f0f] ${
                        isActive
                          ? "border-acc-1 bg-acc-1/20 text-white shadow-[0_0_25px_rgba(206,171,177,0.18)]"
                          : "border-white/10 bg-white/5 text-acc-3 hover:border-acc-1/50 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span className="text-base font-medium md:text-sm">
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedOption === "other" && (
                <div className="mt-6">
                  <CustomTextField
                    label="Give us a quick hint"
                    multiline
                    minRows={3}
                    autoCompact={false}
                    value={otherResponse}
                    onChange={handleOtherChange}
                    disabled={isSubmitting}
                    placeholder="Let us know what you&apos;re hoping Nyfic can help with."
                  />
                </div>
              )}

              {showError && (
                <p className="mt-4 text-sm text-red-400">
                  {localError || errorMessage}
                </p>
              )}

              {remindCount > 0 && (
                <p className="mt-2 text-xs text-acc-3">
                  You&apos;ve asked to be reminded {remindCount} time{remindCount === 1 ? "" : "s"}.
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
                    "&:hover": {
                      bgcolor: "#e7c5cb",
                      borderColor: "#e7c5cb",
                    },
                    "&.Mui-disabled": {
                      bgcolor: "rgba(206,171,177,0.3)",
                      color: "rgba(18,18,18,0.6)",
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
                    "&:hover": {
                      bgcolor: "rgba(206,171,177,0.12)",
                      borderColor: "#CEABB1",
                    },
                    "&.Mui-disabled": {
                      color: "rgba(206,171,177,0.5)",
                      borderColor: "rgba(206,171,177,0.4)",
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
