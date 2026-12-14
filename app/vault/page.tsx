import { SiteHeader } from '@/components/site/site-header';
import { PrivateVault } from '@/components/world/private-vault';
import '@/components/world/editorial.css';
export const dynamic = 'force-dynamic';
export const metadata = {
  title: '私藏室 · 徒手拆机甲',
  robots: { index: false, follow: false, noarchive: true },
  referrer: 'no-referrer',
};
export default function VaultPage() {
  return (
    <>
      <SiteHeader
        back={{ href: '/explore?scene=undergraduate', label: '回到旧纸库' }}
      />
      <main className="vault-page editorial-page" aria-label="私藏室">
        <PrivateVault />
      </main>
    </>
  );
}
