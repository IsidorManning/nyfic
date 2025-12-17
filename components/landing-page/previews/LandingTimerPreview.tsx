'use client';

import { useEffect, useMemo, useRef } from 'react';
import Timer from '@/components/sessions/Timer';
import { useDemoData } from '@/lib/demo/DemoDataContext';
import useDemoGuard from '@/lib/demo/demoGuards';
import useSoftWallMessage from '@/components/landing-page/previews/useSoftWallMessage';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';

const TIMER_NOTES = 'Structured matrices unlocked today. Remember to revisit vector spaces tomorrow.';
const TIMER_TODOS = [
  { id: 'todo-1', text: 'Complete eigenvalues drill', completed: false },
  { id: 'todo-2', text: 'Summarise lecture highlights', completed: true },
];

type LandingTimerPreviewProps = {
  isActive?: boolean;
  hasBeenActive?: boolean;
};

const LandingTimerPreview = ({ isActive = true }: LandingTimerPreviewProps) => {
  const demoData = useDemoData();
  const demoTopics = useMemo(() => demoData?.topics ?? [], [demoData?.topics]);
  const softWall = useSoftWallMessage();
  const { pause, state } = useSessionEngine();
  const runningRef = useRef(state.running);

  useEffect(() => {
    runningRef.current = state.running;
  }, [state.running]);

  useEffect(() => {
    if (isActive || !state.running) return;
    pause();
  }, [isActive, pause, state.running]);

  useEffect(
    () => () => {
      if (runningRef.current) {
        pause();
      }
    },
    [pause],
  );

  const notesHandler = useDemoGuard(async () => undefined, {
    actionLabel: 'timer/save-notes',
    onBlocked: () => softWall.trigger('Create an account to save session notes.'),
  });

  const todosHandler = useDemoGuard(async () => undefined, {
    actionLabel: 'timer/save-todos',
    onBlocked: () => softWall.trigger('Sign up to track todos across sessions.'),
  });

  const initialTopic = useMemo(() => demoTopics[0] ?? null, [demoTopics]);

  return (
    <div className="flex h-full flex-col">
      <Timer
        initialDuration={25 * 60}
        sessionIntentKey={1}
        autostart
        initialTopic={initialTopic}
        sessionNotes={TIMER_NOTES}
        onNotesSave={notesHandler}
        sessionTodos={TIMER_TODOS}
        onTodosChange={todosHandler}
        enableCustomization={false}
        sidebarOptions={{
          navbarAware: false,
          showCustomizationEntry: false,
          interactionGuards: {
            disablePomodoro: true,
            disableSpotify: true,
          },
        }}
        layoutOptions={{
          clampHeight: true,
          allowFullscreen: false,
        }}
      />
      {softWall.message && (
        <p className="mt-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center text-xs text-white/70">
          {softWall.message}
        </p>
      )}
    </div>
  );
};

export default LandingTimerPreview;
