"use client";
import { createContext, useContext, useState, useEffect } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';

const AIPanelContext = createContext({});

export const AIPanelProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  const open = () => setIsOpen(true);
  const close = () => setIsOpen(false);
  const toggle = () => setIsOpen((o) => !o);

  useHotkeys('ctrl+i', (e) => {
    e.preventDefault();
    toggle();
  });

  return (
    <AIPanelContext.Provider value={{ isOpen, open, close, toggle }}>
      {children}
    </AIPanelContext.Provider>
  );
};

export const useAIPanel = () => useContext(AIPanelContext);