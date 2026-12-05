import { useEffect, useState } from 'react';
import { MOTION_UNMOUNT_BUFFER_MS } from './motion';

/** Mount immediately on open; delay unmount for exit transition. */
export const usePresence = (open: boolean, transitionMs = 200): { mounted: boolean; visible: boolean } => {
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const enterFrame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(enterFrame);
    }

    let exitFrame = 0;
    let unmountTimer = 0;
    exitFrame = requestAnimationFrame(() => {
      setVisible(false);
      unmountTimer = window.setTimeout(() => setMounted(false), transitionMs + MOTION_UNMOUNT_BUFFER_MS);
    });

    return () => {
      cancelAnimationFrame(exitFrame);
      window.clearTimeout(unmountTimer);
    };
  }, [open, transitionMs]);

  return { mounted, visible };
};
export const presenceState = (visible: boolean): 'open' | 'closed' => (visible ? 'open' : 'closed');
