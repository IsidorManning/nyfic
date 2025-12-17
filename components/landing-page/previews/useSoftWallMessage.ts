'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const useSoftWallMessage = (timeoutMs = 2600) => {
  const timeoutRef = useRef<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  const trigger = useCallback(
    (text: string) => {
      setMessage(text);
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        setMessage(null);
        timeoutRef.current = null;
      }, timeoutMs);
    },
    [timeoutMs],
  );

  return { message, trigger };
};

export default useSoftWallMessage;
