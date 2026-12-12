'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';

export function HeaderMenu({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (
        event.target instanceof Element &&
        !event.target.closest('.site-navigation')
      )
        setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const wide = matchMedia('(min-width: 901px)');
    const reset = () => setOpen(false);
    wide.addEventListener('change', reset);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      wide.removeEventListener('change', reset);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, [open]);
  return (
    <div className="site-navigation">
      <button
        type="button"
        ref={button}
        className="site-menu-trigger"
        aria-label={open ? '收起导航' : '展开导航'}
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      <nav
        className="site-nav"
        id="main-nav"
        aria-label={label}
        data-open={open || undefined}
      >
        {children}
      </nav>
    </div>
  );
}
