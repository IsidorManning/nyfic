"use client"

import InlinePopup from '@/components/InlinePopup';
import { CustomButton } from '@/components/ui';
import { useTimerContext } from '@/lib/TimerContext';

export default function StillTherePrompt() {
  const { showStillTherePrompt, handleStillThereStay, handleStillThereTimeout } = useTimerContext();

  return (
    <InlinePopup isOpen={showStillTherePrompt} onClose={handleStillThereTimeout} duration={20000}>
      <p className="mb-4">Are you still there?</p>
      <div className="flex justify-end">
        <CustomButton onClick={handleStillThereStay}>Yes</CustomButton>
      </div>
    </InlinePopup>
  );
}