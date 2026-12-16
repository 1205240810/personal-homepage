'use client';
import { createElement, useEffect, useState, type ReactNode } from 'react';
import type { MarkedToken, Token } from 'marked';

// Only render known token types as React elements. The preview never injects
// arbitrary HTML, follows image URLs or creates remote embeds.
function render(tokens: Token[], depth = 0): ReactNode {
  if (depth > 28) return '…';
  const nested = (list: Token[]) => render(list, depth + 1);
  return (tokens as MarkedToken[]).map((item, i) => {
    switch (item.type) {
      case 'text':
        return item.tokens ? nested(item.tokens) : item.text;
      case 'heading':
        return createElement(
          'h' + Math.min(6, item.depth + 2),
          { key: i },
          nested(item.tokens),
        );
      case 'paragraph':
        return <p key={i}>{nested(item.tokens)}</p>;
      case 'code':
        return (
          <pre key={i}>
            <code>{item.text}</code>
          </pre>
        );
      case 'codespan':
        return <code key={i}>{item.text}</code>;
      case 'blockquote':
        return <blockquote key={i}>{nested(item.tokens)}</blockquote>;
      case 'strong':
        return <strong key={i}>{nested(item.tokens)}</strong>;
      case 'em':
        return <em key={i}>{nested(item.tokens)}</em>;
      case 'list':
        return item.ordered ? (
          <ol key={i} start={item.start || 1}>
            {nested(item.items)}
          </ol>
        ) : (
          <ul key={i}>{nested(item.items)}</ul>
        );
      case 'list_item':
        return <li key={i}>{nested(item.tokens)}</li>;
      case 'checkbox':
        return item.checked ? '☑ ' : '☐ ';
      case 'del':
        return <del key={i}>{nested(item.tokens)}</del>;
      case 'link':
        return /^https?:\/\//i.test(item.href) ? (
          <a key={i} href={item.href} target="_blank" rel="noreferrer noopener">
            {nested(item.tokens)}
          </a>
        ) : (
          <span key={i}>{nested(item.tokens)}</span>
        );
      case 'table':
        return (
          <table key={i}>
            <thead>
              <tr>
                {item.header.map((cell, j) => (
                  <th key={j}>{nested(cell.tokens)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {item.rows.map((row, k) => (
                <tr key={k}>
                  {row.map((cell, j) => (
                    <td key={j}>{nested(cell.tokens)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      case 'hr':
        return <hr key={i} />;
      case 'br':
        return <br key={i} />;
      case 'space':
      case 'def':
        return null;
      case 'escape':
        return item.text;
      case 'image':
      case 'html':
        return item.raw;
    }
  });
}
export function Markdown({ source }: { source: string }) {
  const [preview, setPreview] = useState<ReactNode>(null);
  useEffect(() => {
    let valid = true;
    const id = window.setTimeout(() => {
      void import('marked')
        .then(({ lexer }) => {
          if (valid) setPreview(render(lexer(source)));
        })
        .catch(() => {
          if (valid) setPreview('暂时无法排版，请检查输入或重试。');
        });
    }, 150);
    return () => {
      valid = false;
      clearTimeout(id);
    };
  }, [source]);
  return <div className="tool-markdown">{preview}</div>;
}
