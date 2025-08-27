import React from 'react';
import { IconChevronDown, IconInfoCircle } from '@tabler/icons-react';
import { Accordion, AccordionSummary, AccordionDetails, Typography } from '@mui/material';
import MentorPrompt from '@/components/mentor/MentorPrompt';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';

const InsightCard = ({ title, description, icon: Icon, children, dataExplanation, mentorPromptKey, mentorContext, mentorLabel = 'Ask mentor for insights' }) => {
  const openMentorWithPrompt = useOpenMentorWithPrompt();
  const preset = mentorPromptKey ? PRESET_MENTOR_PROMPTS[mentorPromptKey] : null;

  return (
    <div className="!bg-black g-2 p-6 rounded-lg border border-theme">
      <div className="flex items-start gap-4 mb-4">
        <div className="p-2 bg-text-white/10 rounded-lg">
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-white">{title}</h3>
          <p className="text-white mt-1">{description}</p>
        </div>
      </div>
      <div className="relative">
        {children}
        {preset && (
          <MentorPrompt
            text={mentorLabel}
            onClick={() => openMentorWithPrompt(preset.prompt, mentorContext)}
          />
        )}
        {dataExplanation && (
          <div>
            <Accordion className="!bg-transparent !shadow-none !border-0 !p-0">
              <AccordionSummary
                expandIcon={<IconChevronDown className="text-white transition-transform duration-200" />}
                className="!min-h-0 !p-0 hover:!bg-transparent"
                sx={{
                  color: "black",
                  '& .MuiAccordionSummary-expandIconWrapper': {
                    transform: 'rotate(0deg)',
                  },
                  '& .MuiAccordionSummary-expandIconWrapper.Mui-expanded': {
                    transform: 'rotate(180deg)',
                  },
                }}
              >
                <div className="flex items-center gap-2">
                  <IconInfoCircle className="text-white" size={20} />
                  <Typography className="text-white">How to use this plot?</Typography>
                </div>
              </AccordionSummary>
              <AccordionDetails className="!p-0 !mt-2">
                <div className="prose prose-invert max-w-none bg-black p-4 rounded-lg border border-theme">
                  {dataExplanation}
                </div>
              </AccordionDetails>
            </Accordion>
          </div>
        )}
      </div>
    </div>
  );
};

export default InsightCard; 