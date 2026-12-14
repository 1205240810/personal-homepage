import { ArrowUpRight } from 'lucide-react';
import './sunny-link.css';

// Independently hosted at the same domain, outside the /games router. The
// absolute URL also works from a local preview or a staging host.
export const SUNNY = {
  id: 'sunny',
  href: 'https://tscjj.com/sunny/',
  title: '晴空尸潮',
  pitch: '和队友去海岛，一起抵挡尸潮。',
  format: '1–4 人合作',
  aliases: '潮声来信 Sunny Side Z suuny 海岛 联机 组队',
} as const;

export function SunnyLink() {
  return (
    <a href={SUNNY.href} className="sunny-link">
      <svg viewBox="0 0 30 26" width="26" height="23" aria-hidden="true">
        <path fill="var(--signal)" d="M6 16a9 9 0 0 1 18 0Z" />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          d="M15 1.7v2.6M4.8 5.8l1.9 1.9M25.2 5.8l-1.9 1.9M1 15.9h28M4 20c3.7 0 3.7-1.5 7.3-1.5s3.8 1.5 7.4 1.5 3.7-1.5 7.3-1.5M8 23.5c3.6-2 6.4 0 9.7 0 1.5 0 3-.3 4.3-.9"
        />
      </svg>
      <strong>{SUNNY.title}</strong>
      <span>{SUNNY.format}</span>
      <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}
