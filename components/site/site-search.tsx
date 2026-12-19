/* oxlint-disable nextjs/no-html-link-for-pages -- Full navigation tears down game and media sessions. */
'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { searchItems, type SearchItem } from '@/lib/site-search';
import './site-search.css';

export function SiteSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const query = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState<SearchItem[]>();
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [selected, select] = useState(0);
  const matches = searchItems(index ?? [], term);
  const cursor = Math.min(selected, Math.max(0, matches.length - 1));

  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.altKey ||
        e.shiftKey ||
        !(e.ctrlKey || e.metaKey) ||
        e.key.toLowerCase() !== 'k'
      )
        return;
      if (dialog.current?.open) {
        e.preventDefault();
        dialog.current.close();
        return;
      }
      if (
        document.querySelector(
          'dialog[open], [aria-modal="true"]:not([hidden])',
        ) ||
        (e.target instanceof HTMLElement &&
          (e.target.isContentEditable ||
            e.target.closest('input,textarea,select,[role="textbox"]')))
      )
        return;
      e.preventDefault();
      setOpen(true);
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    if (!open || !dialog.current) return;
    dialog.current.showModal();
    query.current?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    if (!open || failed || index) return;
    const request = new AbortController();
    const timer = window.setTimeout(() => request.abort(), 12000);
    let closed = false;
    void fetch('/api/discover', { signal: request.signal, credentials: 'omit' })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = (await response.json()) as SearchItem[];
        if (!Array.isArray(data) || !data.length) throw Error();
        if (!closed) setIndex(data);
      })
      .catch(() => {
        if (!closed) setFailed(true);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      closed = true;
      clearTimeout(timer);
      request.abort();
    };
  }, [index, open, failed]);
  const reset = (value: string) => {
    setTerm(value);
    select(0);
    if (list.current) list.current.scrollTop = 0;
  };
  function move(to: number) {
    if (!matches.length) return;
    const n = (to + matches.length) % matches.length;
    select(n);
    list.current?.children[n]?.scrollIntoView({ block: 'nearest' });
  }
  return (
    <>
      <button
        type="button"
        className="site-find"
        aria-label="全站搜索"
        title="全站搜索（⌘ K / Ctrl K）"
        aria-keyshortcuts="Meta+k Control+k"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Search size={19} strokeWidth={1.75} aria-hidden="true" />
      </button>
      <dialog
        className="find-dialog"
        aria-label="全站搜索"
        ref={dialog}
        closedby="any"
        onClose={() => {
          setOpen(false);
          reset('');
          setFailed(false);
        }}
      >
        <div className="find-query">
          <Search size={21} aria-hidden="true" />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="go"
            ref={query}
            placeholder="搜索文章、游戏、作品和工具"
            aria-label="全站搜索"
            value={term}
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={!!matches.length}
            aria-controls="site-results"
            aria-activedescendant={
              matches.length ? 'match-' + cursor : undefined
            }
            onChange={(event) => reset(event.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.key === 'Process') return;
              if (e.key === 'Escape') {
                e.preventDefault();
                dialog.current?.close();
                return;
              }
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                move(cursor + (e.key === 'ArrowUp' ? -1 : 1));
              } else if (e.key === 'Enter' && matches[cursor]) {
                e.preventDefault();
                list.current?.children[cursor]?.querySelector('a')?.click();
              }
            }}
          />
          {term && (
            <button
              className="find-clear"
              type="button"
              aria-label="清空搜索词"
              onClick={() => {
                reset('');
                query.current?.focus();
              }}
            >
              清空
            </button>
          )}
          <button
            type="button"
            aria-label="关闭全站搜索"
            onClick={() => dialog.current?.close()}
          >
            <X size={19} />
          </button>
        </div>
        <output className="find-note">
          {failed
            ? '暂时无法载入目录'
            : !index
              ? '正在载入目录…'
              : !term.trim()
                ? '常用入口'
                : matches.length
                  ? '找到 ' + matches.length + ' 项'
                  : '没有匹配项，试试其他关键词。'}
          {failed && (
            <button type="button" onClick={() => setFailed(false)}>
              重新载入
            </button>
          )}
        </output>
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-element-to-interactive-role -- Combobox results are links with titles and descriptions, not native select values. */}
        <ul id="site-results" ref={list} role="listbox" aria-label="搜索结果">
          {matches.map((item, i) => (
            <li
              key={item.href}
              role="none"
              onPointerMove={(event) => {
                if (event.pointerType === 'mouse' && cursor !== i) select(i);
              }}
            >
              <a
                // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Retain native link actions in the combobox.
                role="option"
                id={'match-' + i}
                aria-selected={cursor === i}
                tabIndex={-1}
                href={item.href}
                onClick={() => dialog.current?.close()}
              >
                <span>{item.kind}</span>
                <strong>{item.title}</strong>
                {item.detail && <small>{item.detail}</small>}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <div className="find-help">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> 选择
          </span>
          <span>
            <kbd>Enter</kbd> 打开
          </span>
          <span>
            <kbd>Esc</kbd> 关闭
          </span>
        </div>
      </dialog>
    </>
  );
}
