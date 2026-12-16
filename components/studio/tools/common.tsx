'use client';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
export function CopyText({
  text,
  label = '复制',
  tiny = false,
}: {
  text: string;
  label?: string;
  tiny?: boolean;
}) {
  const [message, set] = useState('');
  return (
    <button
      className={'st-btn ' + (tiny ? 'plain' : '')}
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set('已复制');
        } catch {
          set('请手动复制');
        }
        setTimeout(() => set(''), 1800);
      }}
      aria-live="polite"
    >
      {message === '已复制' ? <Check size={15} /> : <Copy size={15} />}
      {message || label}
    </button>
  );
}
export function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement('a'),
    url = URL.createObjectURL(blob);
  link.download = filename;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function attempt<T>(
  fn: () => T,
): { value: T; error?: undefined } | { value?: undefined; error: string } {
  try {
    return { value: fn() };
  } catch (e) {
    return { error: e instanceof Error ? e.message : '请检查输入内容。' };
  }
}
export function ErrorNote({ message }: { message?: string }) {
  return message ? (
    <p role="alert" className="tool-error">
      {message}
    </p>
  ) : null;
}
