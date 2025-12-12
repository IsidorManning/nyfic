'use client';

import React, { useCallback, useMemo, useState } from 'react';
import clsx from 'clsx';
import OverlayPortalContext, {
  type OverlayPortalContextValue,
} from '@/lib/OverlayPortalContext';

type DemoStagePanelProps = {
  children: React.ReactNode;
  enableLocalOverlays?: boolean;
  className?: string;
  scrollBehavior?: "auto" | "lock";
};

const DemoStagePanel: React.FC<DemoStagePanelProps> = ({
  children,
  enableLocalOverlays = false,
  className,
  scrollBehavior = "auto",
}) => {
  const [portalNode, setPortalNode] = useState<HTMLDivElement | null>(null);
  const [activeCount, setActiveCount] = useState(0);

  const registerOverlay = useCallback<NonNullable<OverlayPortalContextValue['registerOverlay']>>(
    (active: boolean) => {
      setActiveCount((prev) => {
        const next = prev + (active ? 1 : -1);
        return next < 0 ? 0 : next;
      });
    },
    [],
  );

  const contextValue = useMemo<OverlayPortalContextValue>(
    () => ({
      target: enableLocalOverlays ? portalNode : null,
      registerOverlay: enableLocalOverlays ? registerOverlay : undefined,
    }),
    [enableLocalOverlays, portalNode, registerOverlay],
  );

  return (
    <OverlayPortalContext.Provider value={contextValue}>
      <div
        className={clsx(
          'relative flex h-full w-full',
          className,
        )}
      >
        <div
          className={clsx(
            'relative flex-1',
            scrollBehavior === 'lock' ? 'overflow-hidden' : 'overflow-auto',
          )}
        >
          {children}
        </div>
        {enableLocalOverlays ? (
          <div
            ref={setPortalNode}
            className={clsx(
              'absolute inset-0 z-[120]',
              activeCount > 0 ? 'pointer-events-auto' : 'pointer-events-none',
            )}
          />
        ) : null}
      </div>
    </OverlayPortalContext.Provider>
  );
};

export default DemoStagePanel;
