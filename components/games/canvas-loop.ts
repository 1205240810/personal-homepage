// A single pending frame absorbs input, resize and theme changes. Only running
// simulations ask for a continuation. Idle and background time never advances play.
export function createCanvasLoop(
  render: (now: number, elapsed: number, changed: boolean) => boolean,
) {
  let frame: number | undefined;
  let previous: number | undefined;
  let changed = true;
  let disposed = false;

  function schedule() {
    if (!disposed && frame === undefined && !document.hidden)
      frame = window.requestAnimationFrame(tick);
  }
  function tick(now: number) {
    frame = undefined;
    const elapsed = previous === undefined ? 0 : Math.max(0, now - previous);
    const repaint = changed;
    changed = false;
    const running = render(now, elapsed, repaint);
    previous = running ? now : undefined;
    if (running) schedule();
  }
  function request() {
    changed = true;
    schedule();
  }
  function stop() {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = previous = undefined;
  }
  function visibility() {
    if (document.hidden) stop();
    else request();
  }
  document.addEventListener('visibilitychange', visibility);
  schedule();
  return {
    request,
    dispose() {
      disposed = true;
      stop();
      document.removeEventListener('visibilitychange', visibility);
    },
  };
}
