export const ARCADE_GROUPS = [
  '全部',
  '牌桌与骰子',
  '棋类',
  '策略桌游',
  '解谜',
  '模拟',
] as const;

export type ArcadeMode = 'solo' | 'online' | 'daily';
export type ArcadeFilters = {
  mode: ArcadeMode;
  group: (typeof ARCADE_GROUPS)[number];
  query: string;
};

export function directoryUrl(
  { mode, group, query }: ArcadeFilters,
  fromExplore: boolean,
) {
  const params = new URLSearchParams();
  if (fromExplore) params.set('from', 'explore');
  if (mode !== 'solo') params.set('mode', mode);
  if (group !== '全部') params.set('group', group);
  if (query) params.set('q', query);
  return params.size ? '/games?' + params.toString() : '/games';
}

/** A directory link works in a new tab too. Never navigate to a raw referrer,
 * persist search terms, or carry invitation parameters back from a room. */
export function returnToDirectory(
  mode: ArcadeMode,
  fromExplore: boolean,
  referrer?: string,
  origin?: string,
) {
  const fallback = directoryUrl(
    { mode, group: '全部', query: '' },
    fromExplore,
  );
  if (!referrer || !origin || !URL.canParse(referrer)) return fallback;
  const source = new URL(referrer);
  if (source.origin !== origin || source.pathname !== '/games') return fallback;
  const params = source.searchParams;
  if ((params.get('from') === 'explore') !== fromExplore) return fallback;
  const previous = params.get('mode');
  const group = ARCADE_GROUPS.find((g) => g === params.get('group')) ?? '全部';
  const query = params.get('q') ?? '';
  if (!previous && group === '全部' && !query) return fallback;
  return directoryUrl(
    {
      mode: previous === 'daily' || previous === 'online' ? previous : 'solo',
      group,
      query,
    },
    fromExplore,
  );
}
