/* oxlint-disable nextjs/no-img-element -- Transparent local artwork is available at full inspection resolution. */
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, X, Maximize2 } from 'lucide-react';
import { ARRIVAL_ART } from '@/lib/arrival-art';

const drawings = [
  {
    id: 'assembly',
    title: '机甲头部拆解图',
    src: '/art/disassembly.webp',
    alt: '白色探测机甲的圆形镜头、顶盖、耳部轴承与颈部转轴依次分开。',
  },
  ...ARRIVAL_ART,
];

export function Mechanism() {
  const gallery = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [zoom, setZoom] = useState(false);
  const center = useCallback(() => {
    const el = stage.current;
    if (el)
      el.scrollTo(
        (el.scrollWidth - el.clientWidth) / 2,
        (el.scrollHeight - el.clientHeight) / 2,
      );
  }, []);
  const step = useCallback(
    (by: number) => {
      setZoom(false);
      setCurrent((i) => (i + by + drawings.length) % drawings.length);
      requestAnimationFrame(center);
    },
    [center],
  );
  useEffect(() => {
    const dialog = gallery.current!;
    const navigate = (event: KeyboardEvent) => {
      if (zoom || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    };
    dialog.addEventListener('keydown', navigate);
    return () => dialog.removeEventListener('keydown', navigate);
  }, [step, zoom]);
  const plate = drawings[current];
  return (
    <>
      <button
        type="button"
        className="folio-figure"
        aria-label="放大机甲拆解图，查看画集"
        onClick={() => {
          setCurrent(0);
          setZoom(false);
          gallery.current?.showModal();
        }}
      >
        <span className="assembly-orbit" aria-hidden="true" />
        <img
          src={drawings[0].src}
          width={1448}
          height={1086}
          fetchPriority="high"
          alt={drawings[0].alt}
        />
        <span className="assembly-zoom">
          <Maximize2 size={17} strokeWidth={1.65} />
        </span>
      </button>
      <dialog ref={gallery} className="folio-gallery" aria-label="机甲画集">
        <div className="drawing-view">
          <div className="drawing-heading">
            <h2 aria-live="polite">{plate.title}</h2>
            <button
              type="button"
              onClick={() => gallery.current?.close()}
              aria-label="关闭画集"
            >
              <X />
            </button>
          </div>
          <div
            className="drawing-stage"
            ref={stage}
            data-zoomed={zoom || undefined}
          >
            <img
              src={plate.src}
              alt={plate.alt}
              key={plate.id}
              draggable={false}
            />
          </div>
          <div className="drawing-controls">
            <span>
              {String(current + 1).padStart(2, '0')} /{' '}
              {String(drawings.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => {
                setZoom(!zoom);
                requestAnimationFrame(center);
              }}
              aria-label={zoom ? '还原尺寸' : '放大细节'}
            >
              {zoom ? <Minus /> : <Plus />}
            </button>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="上一幅机甲画"
            >
              <ArrowLeft />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="下一幅机甲画"
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
