import { useEffect, useRef, type RefObject } from 'react';

/**
 * Manages modal/drawer keyboard Escape handling and restores focus to the
 * trigger control when the dialog closes.
 */
export function useDialogFocus(
  isOpen: boolean,
  onClose: () => void,
  dialogRef: RefObject<HTMLElement | null>
) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const frameId = window.requestAnimationFrame(() => {
      dialogRef.current?.focus({ preventScroll: true });
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
      const opener = previousFocusRef.current;
      if (opener && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
    };
  }, [isOpen, onClose, dialogRef]);
}
