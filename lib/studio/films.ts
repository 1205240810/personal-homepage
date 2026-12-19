import { bareHands, lastSinger, worldExecute } from './film-levels.ts';

export type Chapter = {
  at: number;
  title: string;
  image: string;
  still?: string;
};
export type Film = {
  id: string;
  title: string;
  category: string;
  src: string;
  lowSrc?: string;
  economySrc?: string;
  fps: number;
  poster: string;
  art: string;
  previewArt?: string;
  thumbnail: string;
  description: string;
  credits?: string;
  aliases?: string;
  duration: number;
  captions?: string;
  ticketCode?: string;
  chapters: readonly Chapter[];
  waveform: readonly number[];
};

// Keep masters and private preview files outside public/. The web encodes share
// one timebase so viewers can switch quality without losing their place.
export const films: readonly Film[] = [
  {
    id: 'bare-hands',
    title: '徒手拆机甲',
    category: '短片',
    src: '/media/films/bare-hands-1080-1ca5ec2631.mp4',
    lowSrc: '/media/films/bare-hands-720-fa71685873.mp4',
    economySrc: '/media/films/bare-hands-480-4b81467dcf.mp4',
    fps: 30,
    duration: 40,
    description: '一只手伸向机甲。等最后一枚齿轮散开，谁站在谁的掌心？',
    poster: '/art/studio/films/encounter.jpg',
    art: '/art/studio/films/bare-hands.webp',
    thumbnail: '/art/studio/films/exploded.webp',
    ticketCode: '/art/studio/films/bare-hands.svg',
    waveform: bareHands,
    chapters: [
      { at: 0, title: '对望', image: '/art/studio/films/encounter.webp' },
      { at: 7, title: '拆解', image: '/art/studio/films/exploded.webp' },
      { at: 31, title: '掌心', image: '/art/studio/films/palm.webp' },
    ],
  },
  {
    id: 'last-singer',
    title: '世末歌者 · 回应版',
    category: 'MV',
    src: '/media/films/last-singer-1080p60-1089d9c232.mp4',
    lowSrc: '/media/films/last-singer-720-0993f66e8e.mp4',
    economySrc: '/media/films/last-singer-480-02397b1219.mp4',
    fps: 60,
    duration: 321,
    description: '下雨的天桥上，她抱着吉他唱歌。人群走过，一把红伞停了下来。',
    credits: '词曲  COP　 /　 演唱  乐正绫',
    poster: '/art/studio/films/singer.webp',
    art: '/art/studio/films/last-singer.webp',
    previewArt: '/art/folio/last-singer-1120.webp',
    thumbnail: '/art/studio/films/rain.webp',
    ticketCode: '/art/studio/films/last-singer.svg',
    waveform: lastSinger,
    chapters: [
      {
        at: 0,
        title: '雨城',
        image: '/art/studio/films/city.webp',
        still: '/art/folio/city-540.webp',
      },
      { at: 133, title: '游鱼', image: '/art/studio/films/fish.webp' },
      { at: 222, title: '黑胶', image: '/art/studio/films/vinyl.webp' },
      {
        at: 292,
        title: '红伞',
        image: '/art/studio/films/umbrella.webp',
        still: '/art/folio/umbrella-540.webp',
      },
    ],
  },
  {
    id: 'world-execute',
    title: 'world.execute(me);',
    category: 'MV',
    aliases: '世界执行 相位版 LAST PROCESS 代码动画',
    src: '/media/films/world-execute-1080p60-bd4e23730f.mp4',
    lowSrc: '/media/films/world-execute-720-c4cc70ad9e.mp4',
    economySrc: '/media/films/world-execute-480-cd6a469656.mp4',
    fps: 60,
    duration: 212,
    description:
      '青色光标是我，琥珀色光标是你。换了四个系统，我还在等你回一个字节。',
    credits: '原曲 Mili · 作词 momocashew · 非官方 MV',
    poster: '/art/studio/films/execute-cover.jpg',
    art: '/art/studio/films/world-execute.webp',
    previewArt: '/art/folio/world-execute-1120.webp',
    thumbnail: '/art/studio/films/execute-thumb.webp',
    ticketCode: '/art/studio/films/world-execute.svg',
    captions: '/captions/world-execute.zh.vtt',
    waveform: worldExecute,
    chapters: [
      {
        at: 0,
        title: '创建世界',
        image: '/art/studio/films/execute-planet.webp',
        still: '/art/folio/execute-planet-540.webp',
      },
      {
        at: 55,
        title: '海面之下',
        image: '/art/studio/films/execute-whale.webp',
      },
      {
        at: 99,
        title: '回车蝶变',
        image: '/art/studio/films/execute-butterfly.webp',
      },
      {
        at: 133,
        title: '四次检索',
        image: '/art/studio/films/execute-null.webp',
      },
      {
        at: 168,
        title: '事件视界',
        image: '/art/studio/films/execute-gravity.webp',
      },
      {
        at: 192,
        title: '代码之城',
        image: '/art/studio/films/execute-city.webp',
        still: '/art/folio/execute-city-540.webp',
      },
    ],
  },
];

// Keep ticket numbers in release order, even when browsing newest first.
export const screenings = [...films].reverse();

export type Quality = 'HD' | 'SD' | 'ECO';
export type NetworkHint = {
  saveData?: boolean;
  effectiveType?: string;
  downlink?: number;
};

// Use the network estimate only to make the initial choice. Never undo a
// viewer's explicit selection while the film is playing.
export function startingQuality(
  film: Film,
  narrow: boolean,
  network?: NetworkHint,
): Quality {
  const mbps =
    network?.downlink && network.downlink > 0 ? network.downlink : Infinity;
  const constrained =
    network?.saveData ||
    /2g|3g/.test(network?.effectiveType ?? '') ||
    mbps < 2.6;
  if (constrained && film.economySrc) return 'ECO';
  if (film.lowSrc && (narrow || constrained || mbps < 7)) return 'SD';
  return 'HD';
}

export function filmById(id?: string) {
  if (!id) return screenings[0];
  return films.find((film) => film.id === id) ?? films[0];
}

export function chapterAt(film: Film, seconds: number) {
  return (
    film.chapters.findLast((scene) => scene.at <= seconds) ?? film.chapters[0]
  );
}

export function timecode(seconds?: number) {
  if (!seconds || !Number.isFinite(seconds)) return '';
  const mins = Math.floor(seconds / 60);
  const hours = Math.floor(mins / 60);
  return (
    (hours ? hours + ':' : '') +
    String(mins % 60).padStart(2, '0') +
    ':' +
    String(Math.floor(seconds % 60)).padStart(2, '0')
  );
}
export const isVideo = (file: Pick<File, 'name' | 'type'>) =>
  file.type.startsWith('video/') ||
  /\.(mp4|webm|m4v|mov|ogv|mkv|avi)$/i.test(file.name);
