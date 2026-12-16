import { beforeEach, afterEach } from 'vitest';

// jsdom lacks native dialog methods. Model opening, focus and close. The
// real-browser checks exercise Escape, the top layer and focus restoration.
export function installDialogMock() {
  const proto = HTMLDialogElement.prototype;
  const methods = ['showModal', 'close'] as const;
  const original = methods.map((key) =>
    Object.getOwnPropertyDescriptor(proto, key),
  );

  beforeEach(() => {
    Object.defineProperty(proto, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
        this.querySelector<HTMLElement>('button')?.focus();
      },
    });
    Object.defineProperty(proto, 'close', {
      configurable: true,
      value(this: HTMLDialogElement) {
        if (!this.open) return;
        this.open = false;
        this.dispatchEvent(new Event('close'));
      },
    });
  });
  afterEach(() => {
    methods.forEach((name, i) => {
      const before = original[i];
      if (before) Object.defineProperty(proto, name, before);
      else Reflect.deleteProperty(proto, name);
    });
  });
}
