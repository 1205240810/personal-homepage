// A separate worker lets the main thread stop a runaway expression.
self.onmessage = ({
  data,
}: {
  data: { pattern: string; flags: string; source: string };
}) => {
  try {
    const { pattern, flags, source } = data;
    const regex = new RegExp(pattern, flags);
    const hits: { start: number; end: number; groups: string[] }[] = [];
    let clipped = false;
    const collect = (match: RegExpExecArray) => {
      const start = match.index;
      hits.push({
        start,
        end: start + match[0].length,
        groups: match.slice(1, 10).map((x) => (x ?? '').slice(0, 256)),
      });
    };
    if (regex.global) {
      for (const m of source.matchAll(regex)) {
        if (hits.length >= 300) {
          clipped = true;
          break;
        }
        collect(m);
      }
    } else {
      const m = regex.exec(source);
      if (m) collect(m);
    }
    self.postMessage({ hits, clipped });
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : '表达式有误。',
    });
  }
};
export {};
