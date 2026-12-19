import { films } from '@/lib/studio/films';

// The standalone static file server treats .vtt as a generic download.
const captions = import.meta.glob<string>(
  '../../../content/captions/*.zh.vtt',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const track = captions['../../../content/captions/' + file];
  if (!track || !films.some((film) => film.captions === '/captions/' + file))
    return new Response(null, { status: 404 });

  return new Response(track, {
    headers: {
      'Content-Type': 'text/vtt; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
