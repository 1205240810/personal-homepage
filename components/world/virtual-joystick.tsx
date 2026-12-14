'use client';
import { useLayoutEffect, useRef, type PointerEvent } from 'react';
import { joystickVector } from '@/lib/world/joystick';
import type { Point } from '@/lib/world/types';

/** Keep a single pointer until release. A menu can unmount the stick mid-drag,
 * and switching apps does not always deliver pointerup on mobile. */
export function VirtualJoystick({
  onChange,
}: {
  onChange: (v: Point) => void;
}) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const pointer = useRef<number | null>(null);
  const change = useRef(onChange);
  useLayoutEffect(() => {
    change.current = onChange;
  }, [onChange]);

  const reset = () => {
    if (pointer.current === null) return;
    pointer.current = null;
    base.current?.removeAttribute('data-active');
    if (knob.current) knob.current.style.transform = '';
    change.current({ x: 0, y: 0 });
  };
  useLayoutEffect(() => {
    const hide = () => {
      if (document.hidden) reset();
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', hide);
      reset();
    };
  }, []);
  const track = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const knobSize = knob.current?.getBoundingClientRect().width ?? 46;
    const radius = (Math.min(box.width, box.height) - knobSize) / 2;
    const { direction, knob: offset } = joystickVector(
      event.clientX - box.left - box.width / 2,
      event.clientY - box.top - box.height / 2,
      radius,
    );
    if (knob.current)
      knob.current.style.transform = `translate(${offset.x}px,${offset.y}px)`;
    onChange(direction);
  };
  const release = (event: PointerEvent<HTMLDivElement>) => {
    if (pointer.current === event.pointerId) reset();
  };
  return (
    <div
      ref={base}
      className="joystick"
      aria-hidden="true"
      onPointerDown={(event) => {
        if (pointer.current !== null || event.button !== 0 || !event.isPrimary)
          return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = event.pointerId;
        event.currentTarget.setAttribute('data-active', '');
        track(event);
      }}
      onPointerMove={(event) => {
        if (pointer.current === event.pointerId) track(event);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <span ref={knob} className="joystick-knob" />
    </div>
  );
}
