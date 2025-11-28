"use client";

import React, { useEffect, useState, type ReactNode } from "react";
import { IconSparkles } from "@tabler/icons-react";
import { useOpenMentorWithPrompt } from "@/lib/useOpenMentorWithPrompt";
import { PRESET_MENTOR_PROMPTS } from "@/lib/utils/mentorPrompts";
import { useAuth } from "@/lib/AuthContext";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import UpgradeNotice from "@/components/UpgradeNotice";

type MentorContext = Record<string, unknown>;
type MentorPromptKey = keyof typeof PRESET_MENTOR_PROMPTS;

type MentorPromptProps = {
  text: string;
  mentorPromptKey: MentorPromptKey;
  mentorContext?: MentorContext;
  onClick?: () => void;
};

const MentorPrompt: React.FC<MentorPromptProps> = ({
  text,
  mentorPromptKey,
  mentorContext = {},
  onClick,
}) => {
  const openMentorWithPrompt = useOpenMentorWithPrompt();
  const { user } = useAuth();
  const [plan, setPlan] = useState("free");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!user) return;
      const p = await getUserPlan(user.id);
      if (!cancelled) setPlan(p);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleClick = () => {
    if (mentorPromptKey) {
      const preset = PRESET_MENTOR_PROMPTS[mentorPromptKey];
      if (!preset) return;
      let promptText: string | undefined;
      if (typeof preset.prompt === "function") {
        const arg =
          (mentorContext as Record<string, unknown>)?.topicName ||
          (mentorContext as Record<string, unknown>)?.topic ||
          mentorContext;
        promptText = preset.prompt(arg);
      } else {
        promptText = preset.prompt;
      }
      if (promptText) {
        openMentorWithPrompt(promptText, mentorContext);
      }
    } else if (onClick) {
      onClick();
    }
  };

  if (plan !== "pro") {
    return (
      <UpgradeNotice
        mode="inline"
        plan={plan}
        message="Upgrade to Pro for AI mentor insights."
        buttonText="Upgrade"
        className="w-full mb-4"
      />
    );
  }

  return (
    <div
      onClick={handleClick}
      className="flex items-center justify-center w-full mb-4 cursor-pointer rounded-md bg-pink/20 py-2 px-4 text-white hover:bg-pink/30"
    >
      <IconSparkles fontSize="small" className="mr-2" />
      <span>{text}</span>
    </div>
  );
};

export default MentorPrompt;
