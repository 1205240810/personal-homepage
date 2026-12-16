import { FilmGallery } from '@/components/studio/videos/gallery';
import { VideoLibrary } from '@/components/studio/videos/library';
import { filmById, films } from '@/lib/studio/films';

type Props = { searchParams: Promise<{ film?: string; preview?: string }> };

export async function generateMetadata({ searchParams }: Props) {
  const { film, preview } = await searchParams;
  if (preview === 'local' || !films.length) return { title: '本机预览 · 影像' };
  const work = filmById(film);
  const title = work.id === film ? work.title + ' · 影像' : '影像 · 徒手拆机甲';
  const description =
    work.id === film
      ? work.description
      : '短片与 MV。翻看分镜，从喜欢的画面开始放映。';
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: ['https://tscjj.com' + work.poster],
    },
  };
}

export default async function Videos({ searchParams }: Props) {
  const { film, preview } = await searchParams;
  if (preview === 'local' || !films.length) return <VideoLibrary />;
  return <FilmGallery initial={film} />;
}
