export type SearchItem = {
  title: string;
  href: string;
  kind: '页面' | '文章' | '游戏' | '联机' | '作品' | '影像' | '工具' | '实验';
  detail?: string;
  keywords?: string;
};

const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·.\-_/]+/g, '');

// Search the public catalogue locally. Prefer an exact title over a category
// hit, so looking up a game's name opens solo play before the online mode.
export function searchItems(items: readonly SearchItem[], query: string) {
  const input = query
    .normalize('NFKC')
    .trim()
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean);
  if (!input.length) return items.slice(0, 6);
  const whole = input.join('');
  const found: { item: SearchItem; score: number }[] = [];
  for (const item of items) {
    const title = normalize(item.title);
    const kind = normalize(item.kind);
    const detail = normalize(item.detail || '');
    const secondary = normalize(item.keywords || '');
    const termWithKind = title + kind;
    let score = title === whole ? 100 : title.startsWith(whole) ? 35 : 0;
    if (
      !input.every((t) => {
        if (title.includes(t)) score += 12;
        else if (kind === t) score += 6;
        else if (detail === t) score += 5;
        else if (termWithKind.includes(t) || (kind + title).includes(t))
          score += 4;
        else if (detail.includes(t) || secondary.includes(t)) score += 1;
        else return false;
        return true;
      })
    )
      continue;
    found.push({ item, score });
  }
  return found.sort((a, b) => b.score - a.score).map((row) => row.item);
}
