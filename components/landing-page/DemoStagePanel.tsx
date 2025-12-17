'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [activeCount, setActiveCount] = useState(0);
  const [portalTarget, setPortalTarget] = useState<HTMLDivElement | null>(null);

  const registerOverlay = useCallback<NonNullable<OverlayPortalContextValue['registerOverlay']>>(
    (active: boolean) => {
      setActiveCount((prev) => {
        const next = prev + (active ? 1 : -1);
        return next < 0 ? 0 : next;
      });
    },
    [],
  );

  useEffect(() => {
    setPortalTarget(rootRef.current);
  }, []);

  const contextValue = useMemo<OverlayPortalContextValue>(() => {
    if (!enableLocalOverlays) {
      return { target: null };
    }
    return {
      target: portalTarget,
      registerOverlay,
    };
  }, [enableLocalOverlays, registerOverlay, portalTarget]);

  return (
    <OverlayPortalContext.Provider value={contextValue}>
      <div
        ref={rootRef}
        className={clsx(
          'relative flex h-full w-full',
          className,
        )}
      >
        <div
          className={clsx(
            'relative flex-1',
            scrollBehavior === 'lock' ? 'overflow-hidden' : 'overflow-auto',
            activeCount > 0 ? 'pointer-events-none' : '',
          )}
        >
          {children}
        </div>
        {enableLocalOverlays && activeCount > 0 ? (
          <div className="pointer-events-none absolute inset-0 z-[5]" aria-hidden />
        ) : null}
      </div>
    </OverlayPortalContext.Provider>
  );
};

export default DemoStagePanel;
