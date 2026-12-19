export const keys = 'BAND';
export const instruments = ['球鞋底鼓', '低音鱼', '钥匙琴', '礼帽镲'];
export const words = ['KICK', 'BASS', 'KEYS', 'HI-HAT'];
export const artNames = ['kick', 'bass', 'keys', 'hat', 'duck', 'banana'];
export const root = '/art/band/';
export const colors = ['#d93827', '#2462d8', '#ffbc27', '#007d5d'];
export const secret = 'BANANA';

export function cleanRiff(input: string | null) {
  const s = input?.trim().toUpperCase() || '';
  return s === secret || /^[BAND]{1,4}$/.test(s) ? s : '';
}
export function displayRiff(history: string) {
  const line = history.toUpperCase();
  return line.endsWith(secret) ? secret : line.slice(-4);
}
export function shareLink(origin: string, history: string) {
  const url = new URL('/band', origin);
  url.searchParams.set('riff', cleanRiff(displayRiff(history)) || keys);
  return url.href;
}
export function replyNotes(input: string) {
  const seq = cleanRiff(input) || keys;
  const forward = Array.from(seq, (_, i) => i);
  return [...forward, ...forward.slice().reverse()].map((slot, i) => ({
    at: i * 0.25 + (i >= seq.length ? 0.125 : 0),
    index: keys.indexOf(seq[slot]),
    slot,
    reverse: i >= seq.length,
  }));
}
export function parseClips(pack: ArrayBuffer) {
  const header = new DataView(pack);
  const count = header.getUint32(0, true);
  if (count !== 19) throw new Error('Invalid instrument pack');
  let start = 4 + 4 * count;
  const clips: Uint8Array[] = [];
  for (let i = 0; i < count; i++) {
    const length = header.getUint32(4 + i * 4, true);
    if (
      !length ||
      (i < 4 && length !== 96000) ||
      start + length > pack.byteLength
    )
      throw new Error('Incomplete instrument pack');
    clips.push(new Uint8Array(pack, start, length));
    start += length;
  }
  if (start !== pack.byteLength) throw new Error('Unknown instrument pack');
  return clips;
}
