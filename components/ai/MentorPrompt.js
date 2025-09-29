"use client";
import { IconSparkles } from '@tabler/icons-react';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';
import { useAuth } from '@/lib/AuthContext';
import { useEffect, useState } from 'react';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import UpgradeNotice from '@/components/UpgradeNotice';

const MentorPrompt = ({ text, mentorPromptKey, mentorContext = {}, onClick }) => {
  const openMentorWithPrompt = useOpenMentorWithPrompt();
  const { user } = useAuth();
  const [plan, setPlan] = useState('free');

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
      let promptText;
      if (typeof preset.prompt === 'function') {
        // If the preset prompt is dynamic, try to pass a relevant context field
        const arg = mentorContext.topicName || mentorContext.topic || mentorContext;
        promptText = preset.prompt(arg);
      } else {
        promptText = preset.prompt;
      }
      openMentorWithPrompt(promptText, mentorContext);
    } else if (onClick) {
      onClick();
    }
  };

  if (plan !== 'pro') {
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
