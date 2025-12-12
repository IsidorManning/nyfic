'use client';

import { createContext, useContext } from 'react';

export type OverlayPortalContextValue = {
  target: HTMLElement | null;
  registerOverlay?: (active: boolean) => void;
};

const OverlayPortalContext = createContext<OverlayPortalContextValue | null>(null);

export const useOverlayPortalContext = (): OverlayPortalContextValue | null =>
  useContext(OverlayPortalContext);

export default OverlayPortalContext;
