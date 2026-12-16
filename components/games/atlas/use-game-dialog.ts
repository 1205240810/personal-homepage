'use client';
import { useEffect, useRef } from 'react';
import { isGameKey } from '../game-key';

/** Keep board shortcuts outside an open dialog and allow a backdrop click
 * without closing on a click in the dialog's own margins. */
export function useGameDialog({
  active = true,
  toggleKey,
}: {
  active?: boolean;
  toggleKey?: string;
} = {}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!active || !dialog) return;
    const backdrop = (event: MouseEvent) => {
      if (event.target !== dialog || !dialog.open) return;
      const box = dialog.getBoundingClientRect();
      if (
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom
      )
        dialog.close();
    };
    const stop = (event: KeyboardEvent) => {
      event.stopPropagation();
      if (toggleKey && event.key === toggleKey && isGameKey(event)) {
        event.preventDefault();
        dialog.close();
      }
    };
    dialog.addEventListener('keydown', stop);
    dialog.addEventListener('click', backdrop);
    return () => {
      dialog.removeEventListener('keydown', stop);
      dialog.removeEventListener('click', backdrop);
    };
  }, [active, toggleKey]);
  return ref;
}
