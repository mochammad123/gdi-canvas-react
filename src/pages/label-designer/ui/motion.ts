/** Must match transition durations in `src/styles/tokens.css` (.ui-modal-*, .ui-popover). */
export const MOTION_MS = {
  modal: 200,
  popover: 160,
} as const;

/** Extra time after `data-state=closed` so CSS transition can finish before unmount. */
export const MOTION_UNMOUNT_BUFFER_MS = 48;

/** Provider / imperative dismiss: wait from `open=false` until safe to unmount tree. */
export const motionExitSequenceMs = (transitionMs: number): number => 32 + transitionMs + MOTION_UNMOUNT_BUFFER_MS;
