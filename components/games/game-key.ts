/** Allow Shift for uppercase keys and "?". Leave browser shortcuts and
 * the last composition keystroke to the browser or input method. */
export function isGameKey(event: KeyboardEvent) {
  return (
    !event.defaultPrevented &&
    !event.repeat &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.isComposing &&
    // oxlint-disable-next-line typescript/no-deprecated -- The final IME event can report only keyCode 229.
    event.keyCode !== 229
  );
}
