/* oxlint-disable nextjs/no-html-link-for-pages -- Navigation resets interactive pages. */
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowUp } from 'lucide-react';
import { IcpFilingLink } from '@/components/icp-filing-link';
import './site-footer.css';

export function SiteFooter({
  back,
  children,
}: {
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <footer className="site-end">
      {back && (
        <a href={back.href}>
          <ArrowLeft size={15} aria-hidden="true" />
          {back.label}
        </a>
      )}
      {children}
      <a className="site-up" href="#site-top">
        回到顶部 <ArrowUp size={15} aria-hidden="true" />
      </a>
      <IcpFilingLink />
    </footer>
  );
}
