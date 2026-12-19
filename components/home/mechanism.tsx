/* oxlint-disable nextjs/no-img-element -- Transparent local artwork is available at full inspection resolution. */
'use client';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, X, Maximize2 } from 'lucide-react';
import { ARRIVAL_ART } from '@/lib/arrival-art';

const drawings = [
  {
    id: 'guardian',
    title: '山脊上的相遇',
    src: '/art/guardian.webp',
    alt: '身穿黄色风衣的旅人站在山石上，白色机甲俯下身，用琥珀色的目镜望着他。',
  },
  {
    id: 'assembly',
    title: '机甲头部拆解图',
    src: '/art/disassembly.webp',
    alt: '白色探测机甲的圆形镜头、顶盖、耳部轴承与颈部转轴依次分开。',
  },
  ...ARRIVAL_ART,
];

function GuardianSky() {
  return (
    <>
      <span className="guardian-sun" aria-hidden="true">
        <span className="sun-scale" />
      </span>
      <svg
        aria-hidden="true"
        className="guardian-birds"
        viewBox="0 0 160 108"
        fill="currentColor"
      >
        <path d="M4 34Q18 31 23 37Q28 30 43 30Q30 32 24 41Q23 42 22 41Q17 35 4 34Z" />
        <path d="M50 56Q57 53 63 57Q68 50 77 51Q68 53 64 60Q60 56 50 56Z" />
        <path d="M96 27Q104 25 110 31Q115 26 127 28Q115 29 110 34Q106 29 96 27Z" />
        <path d="M114 91Q122 88 126 91Q130 86 138 86Q130 88 126 94Q122 90 114 91Z" />
      </svg>
    </>
  );
}

export function Mechanism() {
  const gallery = useRef<HTMLDialogElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const [cover, setCover] = useState(0);
  const print = drawings[cover];
  const first = cover === 0;
  const turn = (by: number) =>
    setCover((i) => (i + by + drawings.length) % drawings.length);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const plate = current === null ? null : drawings[current];
  const guardian = plate?.id === 'guardian';
  const center = useCallback(() => {
    const el = stage.current;
    if (!el) return;
    // The traveller and eye sit together to the left of the image centre.
    el.scrollTo({
      left: el.scrollWidth * (guardian ? 0.29 : 0.5) - el.clientWidth / 2,
      top: el.scrollHeight * (guardian ? 0.565 : 0.5) - el.clientHeight / 2,
      behavior: 'instant',
    });
  }, [guardian]);
  useLayoutEffect(() => {
    const drawing = stage.current?.firstElementChild;
    if (!zoom || !drawing) return;
    const observer = new ResizeObserver(center);
    observer.observe(drawing);
    center();
    return () => observer.disconnect();
  }, [center, zoom]);
  const step = useCallback((by: number) => {
    setZoom(false);
    setCurrent((i) =>
      i === null ? null : (i + by + drawings.length) % drawings.length,
    );
  }, []);
  useEffect(() => {
    const dialog = gallery.current!;
    const navigate = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const dx =
        Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
      const dy =
        Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
      if (!dx && !(zoom && dy)) return;
      event.preventDefault();
      if (zoom) stage.current?.scrollBy(dx * 80, dy * 80);
      else step(dx);
    };
    dialog.addEventListener('keydown', navigate);
    return () => dialog.removeEventListener('keydown', navigate);
  }, [step, zoom]);
  return (
    <>
      <figure className="folio-edition" aria-label="机甲画集">
        <button
          type="button"
          className="folio-figure"
          data-framed={cover > 1 || undefined}
          aria-label={`查看机甲画集，从《${print.title}》开始`}
          aria-haspopup="dialog"
          title="打开机甲画集"
          onClick={() => {
            setCurrent(cover);
            setZoom(false);
            gallery.current?.showModal();
          }}
        >
          {first && <GuardianSky />}
          <img
            key={print.id}
            src={print.src}
            srcSet={
              first
                ? '/art/guardian-960.webp 960w, /art/guardian.webp 1536w'
                : undefined
            }
            sizes="(max-width: 720px) min(89vw, 490px), min(48vw, 680px)"
            width={1536}
            height={1024}
            fetchPriority="high"
            alt={print.alt}
          />
          <span className="guardian-zoom" aria-hidden="true">
            <Maximize2 size={17} strokeWidth={1.65} />
          </span>
        </button>
        <figcaption>
          <span className="edition-note" aria-live="polite" aria-atomic="true">
            <span className="edition-count">
              {String(cover + 1).padStart(2, '0')} /{' '}
              {String(drawings.length).padStart(2, '0')}
            </span>
            <span>{print.title}</span>
          </span>
          <button
            type="button"
            aria-label="首页画集上一幅"
            onClick={() => turn(-1)}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="首页画集下一幅"
            onClick={() => turn(1)}
          >
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </figcaption>
      </figure>
      <dialog
        ref={gallery}
        className="folio-gallery"
        aria-label="机甲画集"
        onClose={() => {
          setCurrent(null);
          setZoom(false);
        }}
      >
        <div className="drawing-view">
          <div className="drawing-heading">
            <h2 aria-live="polite">{plate?.title}</h2>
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
            onTouchStart={({ touches }) => {
              swipe.current =
                !zoom && touches.length === 1
                  ? { x: touches[0].clientX, y: touches[0].clientY }
                  : null;
            }}
            onTouchEnd={({ changedTouches }) => {
              const start = swipe.current;
              swipe.current = null;
              if (!start || zoom) return;
              const dx = changedTouches[0].clientX - start.x;
              const dy = changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5))
                step(dx < 0 ? 1 : -1);
            }}
            onPointerDown={(e) => {
              if (!zoom || e.pointerType !== 'mouse' || e.button !== 0) return;
              const el = e.currentTarget;
              el.setPointerCapture(e.pointerId);
              drag.current = {
                x: e.clientX + el.scrollLeft,
                y: e.clientY + el.scrollTop,
              };
            }}
            onPointerMove={(e) => {
              if (
                !drag.current ||
                !e.currentTarget.hasPointerCapture(e.pointerId)
              )
                return;
              e.currentTarget.scrollTo(
                drag.current.x - e.clientX,
                drag.current.y - e.clientY,
              );
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
          >
            {plate && (
              <div
                className="drawing-plate"
                key={plate.id}
                data-guardian={guardian || undefined}
              >
                {guardian && <GuardianSky />}
                <img src={plate.src} alt={plate.alt} draggable={false} />
              </div>
            )}
          </div>
          <div className="drawing-controls">
            <span>
              {String((current ?? 0) + 1).padStart(2, '0')} /{' '}
              {String(drawings.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => setZoom(!zoom)}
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
