'use client';

import React from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { OverlayPage } from '@/components/ui';

type SessionPanelContainerProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  variant?: 'sidebar' | 'overlay';
  width?: string;
  position?: 'left' | 'right';
  backdrop?: boolean;
};

const SessionPanelContainer: React.FC<SessionPanelContainerProps> = ({
  isOpen,
  onClose,
  title,
  children,
  variant = 'sidebar',
  width,
  position,
  backdrop,
}) => {
  if (variant === 'overlay') {
    return (
      <OverlayPage
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        maxWidthClassName="max-w-2xl"
        surfaceColor="var(--color-bg-primary)"
      >
        {children}
      </OverlayPage>
    );
  }

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      {...(width ? { width } : {})}
      {...(position ? { position } : {})}
      {...(typeof backdrop !== "undefined" ? { backdrop } : {})}
    >
      {children}
    </SlideInSidebar>
  );
};

export default SessionPanelContainer;
