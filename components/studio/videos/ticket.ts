import { timecode, type Film } from '@/lib/studio/films';

async function picture(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

// Render the keepsake locally. No API calls, user identifiers or visitor counters.
export async function makeTicket(film: Film, number: string) {
  const [still, code] = await Promise.all([
    picture(film.art),
    film.ticketCode ? picture(film.ticketCode) : null,
    document.fonts.ready,
  ]);
  const card = document.createElement('canvas');
  card.width = 1080;
  card.height = 1240;
  const c = card.getContext('2d');
  if (!c) throw new Error('Canvas unavailable');
  const paper = '#f6f3ea',
    ink = '#14202b';
  const mono = 'SFMono-Regular, Menlo, monospace';
  const sans = '"PingFang SC", "Microsoft YaHei", sans-serif';
  c.fillStyle = paper;
  c.fillRect(0, 0, 1080, 1240);
  c.fillStyle = ink;
  c.fillRect(0, 0, 1080, 100);
  c.fillStyle = '#ff7648';
  c.beginPath();
  c.arc(62, 50, 13, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = paper;
  c.font = '600 30px ' + mono;
  c.fillText('TSCJJ   /   影像', 96, 61);
  c.textAlign = 'right';
  c.fillText('FILM  ' + number, 1020, 61);
  c.textAlign = 'left';
  c.drawImage(still, 0, 100, 1080, 608);
  c.fillStyle = ink;
  c.font = 'bold 74px "Songti SC", "Noto Serif CJK SC", serif';
  c.fillText(film.title, 52, 826, 964);
  c.font = '500 31px ' + sans;
  c.fillText(
    film.category +
      '     /     ' +
      timecode(film.duration) +
      '     /     ' +
      film.fps +
      ' FPS',
    56,
    900,
  );
  c.strokeStyle = '#8d918e';
  c.setLineDash([13, 12]);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(28, 968);
  c.lineTo(1052, 968);
  c.stroke();
  c.globalCompositeOperation = 'destination-out';
  for (const x of [0, 1080]) {
    c.beginPath();
    c.arc(x, 968, 27, 0, Math.PI * 2);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#a93819';
  const pitch = (code ? 688 : 960) / film.waveform.length;
  film.waveform.forEach((v, i) => {
    const h = Math.max(3, v * 1.08);
    c.fillRect(56 + i * pitch, 1080 - h / 2, pitch * 0.65, h);
  });
  c.fillStyle = ink;
  c.font = '500 25px ' + mono;
  c.fillText('tscjj.com/videos?film=' + film.id, 56, 1180, 720);
  if (code) {
    c.imageSmoothingEnabled = false;
    c.drawImage(code, 1080 - 48 - code.width, 984);
  }
  return card.toDataURL('image/png');
}
