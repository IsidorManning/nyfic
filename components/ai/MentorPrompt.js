"use client";
import { IconSparkles } from '@tabler/icons-react';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';

const MentorPrompt = ({ text, mentorPromptKey, mentorContext = {}, onClick }) => {
  const openMentorWithPrompt = useOpenMentorWithPrompt();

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