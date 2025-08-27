"use client";
import { useAIPanel } from '@/lib/AIPanelContext';
import { useCallback } from 'react';

export const useOpenMentorWithPrompt = () => {
  const { open } = useAIPanel();
  return useCallback((prompt, context = {}) => {
    window.dispatchEvent(
      new CustomEvent('mentor-prompt', { detail: { prompt, context } })
    );
    open();
  }, [open]);
};