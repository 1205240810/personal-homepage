/**
 * Keyboard ownership for the exploration canvas. Phaser's global key capture
 * used to swallow Space/arrow keys page-wide, so focused buttons could not be
 * pressed with Space and sliders could not be nudged with arrows.
 */
type KeyTarget = { closest?: (selector: string) => unknown } | null;
const FORM_FIELD =
  'input,select,textarea,[contenteditable]:not([contenteditable="false"]),dialog,[role="dialog"],[role="alertdialog"],[role="slider"],[role="spinbutton"]';
const INTERACTIVE = `${FORM_FIELD},a[href],button,summary,[role="button"],[role="link"],[role="menuitem"],[role="tab"],[role="option"],[role="checkbox"],[role="switch"]`;
/** Keys that would scroll the page or press a control if left to the browser. */
export const WORLD_SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);
const asTarget = (target: unknown) =>
  target && typeof target === 'object' ? (target as KeyTarget) : null;
/** Typing or adjusting a control: movement keys must not walk the pilot. */
export const isFormField = (target: unknown) =>
  !!asTarget(target)?.closest?.(FORM_FIELD);
/** The page body or the game canvas has focus, so the world may claim the key. */
export const ownsKeyboard = (target: unknown) => {
  const element = asTarget(target);
  return !element?.closest || !element.closest(INTERACTIVE);
};

/** Keep browser and assistive-technology shortcuts available; Shift still sprints. */
export const shouldCaptureWorldKey = (event: {
  code: string;
  target: unknown;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  isComposing?: boolean;
  defaultPrevented?: boolean;
}) =>
  !event.isComposing &&
  !event.defaultPrevented &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  WORLD_SCROLL_KEYS.has(event.code) &&
  ownsKeyboard(event.target);

export function isInteractionKey(
  event: Pick<
    KeyboardEvent,
    | 'code'
    | 'repeat'
    | 'target'
    | 'ctrlKey'
    | 'altKey'
    | 'metaKey'
    | 'defaultPrevented'
    | 'isComposing'
  >,
) {
  return (
    ['KeyE', 'Enter', 'NumpadEnter', 'Space'].includes(event.code) &&
    !event.repeat &&
    !event.defaultPrevented &&
    !event.isComposing &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    ownsKeyboard(event.target)
  );
}
