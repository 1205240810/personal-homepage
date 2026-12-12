import Arrival from '@/components/home/arrival';
import { contentSource } from '@/lib/content/source';

export default async function Home() {
  const posts = await contentSource.list();
  const picks = ['icpc-2022-hefei', 'knapsack-dp', 'game-theory'];
  const published = posts.filter((post) => post.status !== 'draft');
  const selected = picks.flatMap((slug) =>
    published.filter((post) => post.slug === slug),
  );
  const reading = [
    ...selected,
    ...published.filter((p) => !selected.includes(p)),
  ]
    .slice(0, 3)
    .map(({ slug, title, date, summary }) => ({ slug, title, date, summary }));
  return <Arrival reading={reading} count={published.length} />;
}
