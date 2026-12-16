'use client';
import { useEffect, useRef, useState } from 'react';
import { Download, ImagePlus, RotateCcw, Upload } from 'lucide-react';
import { aspects, cropBox, swatches } from '@/lib/studio/image';
import { downloadBlob, ErrorNote } from './common';

const formats = ['image/jpeg', 'image/webp', 'image/png'];
const accept = 'image/jpeg,image/webp,image/png,image/avif,image/gif,image/bmp';
const bytes = (n: number) =>
  n >= 1048576
    ? (n / 1048576).toFixed(2) + ' MB'
    : (n / 1024).toFixed(1) + ' KB';
type Original = { source: HTMLImageElement; name: string; bytes: number };
type Result = { blob: Blob; colors: string[]; w: number; h: number };
const defaults = {
  zoom: 100,
  x: 50,
  y: 50,
  quality: 82,
  limit: 1600,
  ratio: 0,
  format: 'image/webp',
};
export function ImageTool() {
  const input = useRef<HTMLInputElement>(null),
    preview = useRef<HTMLCanvasElement>(null),
    version = useRef(0);
  const [source, change] = useState<Original | null>(null),
    [settings, configure] = useState(defaults);
  const [error, fail] = useState(''),
    [note, say] = useState(''),
    [busy, working] = useState(false);
  const [result, output] = useState<Result | null>(null);
  function adjust(settings: Partial<typeof defaults>) {
    configure((prev) => ({ ...prev, ...settings }));
    output(null);
    say('');
    fail('');
  }
  async function load(file?: File) {
    if (!file) return;
    const id = ++version.current;
    working(false);
    say('');
    fail('');
    if (!accept.split(',').includes(file.type)) {
      fail('请选择 JPEG、PNG、WebP、AVIF、GIF 或 BMP 图片。');
      return;
    }
    if (file.size > 60 * 1048576) {
      fail('文件大于 60 MB，请选用更小的图片。');
      return;
    }
    working(true);
    const url = URL.createObjectURL(file),
      image = new Image();
    try {
      image.src = url;
      await image.decode();
      if (id !== version.current) return;
      if (
        !image.naturalWidth ||
        image.naturalWidth * image.naturalHeight > 60000000
      ) {
        fail('请选用不超过 6000 万像素的图片。');
        return;
      }
      adjust({ ...defaults, limit: Math.min(image.naturalWidth, 1600) });
      change({ source: image, name: file.name, bytes: file.size });
    } catch {
      if (id === version.current)
        fail('浏览器无法解码这张图片，请尝试其他格式。');
    } finally {
      URL.revokeObjectURL(url);
      if (id === version.current) working(false);
    }
  }
  const { quality, x, y, ratio, zoom, format, limit } = settings;
  const width = source?.source.naturalWidth ?? 1,
    height = source?.source.naturalHeight ?? 1;
  const box = cropBox(width, height, ratio, zoom / 100, x, y);
  useEffect(() => {
    if (!source || !preview.current) return;
    const canvas = preview.current;
    let canceled = false;
    const crop = cropBox(width, height, ratio, zoom / 100, x, y);
    const factor = Math.min(
      1,
      (limit || 1) / crop.width,
      4096 / Math.max(crop.width, crop.height),
    );
    const w = Math.max(1, Math.round(crop.width * factor)),
      h = Math.max(1, Math.round(crop.height * factor));
    function draw(target: HTMLCanvasElement, max: number) {
      const scale = Math.min(1, max / Math.max(w, h));
      target.width = Math.max(1, Math.round(w * scale));
      target.height = Math.max(1, Math.round(h * scale));
      const ctx = target.getContext('2d');
      if (!ctx) throw new Error();
      ctx.imageSmoothingQuality = 'high';
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, target.width, target.height);
      }
      ctx.drawImage(
        source!.source,
        crop.x,
        crop.y,
        crop.width,
        crop.height,
        0,
        0,
        target.width,
        target.height,
      );
      return ctx;
    }
    draw(canvas, 1200);
    const timeout = window.setTimeout(() => {
      try {
        const thumb = document.createElement('canvas'),
          ctx = draw(thumb, 90);
        const colors = swatches(
          ctx.getImageData(0, 0, thumb.width, thumb.height).data,
        );
        const full = document.createElement('canvas');
        draw(full, 4096);
        full.toBlob(
          (blob) => {
            if (canceled) return;
            if (!blob || blob.type !== format) {
              fail('此浏览器无法导出所选格式，请切换到 PNG。');
              return;
            }
            output({ blob, w, h, colors });
            if (format !== 'image/png') {
              const url = URL.createObjectURL(blob),
                img = new Image();
              img.onload = () => {
                if (!canceled) {
                  const target = canvas.getContext('2d')!;
                  target.clearRect(0, 0, canvas.width, canvas.height);
                  target.drawImage(img, 0, 0, canvas.width, canvas.height);
                }
                URL.revokeObjectURL(url);
              };
              img.onerror = () => URL.revokeObjectURL(url);
              img.src = url;
            }
          },
          format,
          quality / 100,
        );
      } catch {
        if (!canceled) fail('图片处理失败，请缩小输出宽度。');
      }
    }, 180);
    return () => {
      canceled = true;
      window.clearTimeout(timeout);
    };
  }, [source, width, height, ratio, zoom, x, y, limit, quality, format]);
  const open = () => input.current?.click();
  const example = async () => {
    try {
      const res = await fetch('/art/album/preview/68-1280.webp');
      if (!res.ok) throw new Error();
      await load(
        new File([await res.blob()], '海面与远山.webp', { type: 'image/webp' }),
      );
    } catch {
      fail('示例图暂时不可用。');
    }
  };
  const drop = {
    onDragOver: (e: React.DragEvent) => e.preventDefault(),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      void load(e.dataTransfer.files[0]);
    },
  };
  return (
    <>
      <input
        type="file"
        accept={accept}
        aria-label="打开本机图片"
        hidden
        ref={input}
        onChange={(e) => {
          void load(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <ErrorNote message={error} />
      {!source ? (
        <div className="pic-pick" {...drop}>
          <div className="pic-demo" aria-hidden="true">
            <i />
            <i />
            <span />
          </div>
          <h3>{busy ? '正在读取图片…' : '拖入一张图片'}</h3>
          <p className="st-note">
            JPEG、PNG、WebP、AVIF、GIF 或 BMP，最大 60 MB
          </p>
          <div className="st-actions">
            <button className="st-btn primary" onClick={open}>
              <ImagePlus size={17} />
              选择图片
            </button>
            <button className="st-btn" onClick={example}>
              用示例图试试
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="st-row">
            <span className="st-note">
              {source.name} · {width} × {height} · {bytes(source.bytes)}
            </span>
            <div className="st-actions">
              <button className="st-btn plain" onClick={open}>
                <Upload size={14} />
                换一张
              </button>
              <button
                className="st-btn plain"
                onClick={() =>
                  adjust({ ...defaults, limit: Math.min(width, 1600) })
                }
              >
                <RotateCcw size={14} />
                还原
              </button>
              <button
                className="st-btn plain"
                onClick={() => {
                  version.current++;
                  change(null);
                  output(null);
                  working(false);
                  fail('');
                }}
              >
                移除
              </button>
            </div>
          </div>
          <div className="pic-editor">
            <div>
              <div className="pic-canvas" {...drop}>
                <canvas ref={preview} aria-label="图片处理效果" />
              </div>
              <div className="pic-colors">
                {result?.colors.map((color) => (
                  <button
                    key={color}
                    aria-label={'复制 ' + color}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(color);
                        say('已复制 ' + color);
                      } catch {
                        say(color);
                      }
                    }}
                  >
                    <i style={{ background: color }} />
                    {color}
                  </button>
                ))}
              </div>
              <p className="st-note" aria-live="polite">
                {note || '点击色块复制色值。配色取自裁剪后的画面。'}
              </p>
            </div>
            <div className="pic-settings">
              <label>
                裁剪比例
                <select
                  className="st-input"
                  value={ratio}
                  onChange={(e) => adjust({ ratio: +e.target.value })}
                >
                  {aspects.map((item) => (
                    <option value={item.ratio} key={item.name}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                裁剪缩放 · {zoom}%
                <input
                  type="range"
                  min="100"
                  max="400"
                  value={zoom}
                  onChange={(e) => adjust({ zoom: +e.target.value })}
                />
              </label>
              {box.width < width && (
                <label>
                  左右位置
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={x}
                    onChange={(e) => adjust({ x: +e.target.value })}
                  />
                </label>
              )}
              {box.height < height && (
                <label>
                  上下位置
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={y}
                    onChange={(e) => adjust({ y: +e.target.value })}
                  />
                </label>
              )}
              <div className="tool-pair">
                <label>
                  最大宽度
                  <input
                    className="st-input"
                    min="1"
                    max="4096"
                    type="number"
                    value={limit || ''}
                    onChange={(e) =>
                      adjust({
                        limit: Math.min(
                          4096,
                          Math.max(0, Math.trunc(+e.target.value)),
                        ),
                      })
                    }
                    onBlur={() => {
                      if (!limit) adjust({ limit: 1600 });
                    }}
                  />
                </label>
                <label>
                  输出格式
                  <select
                    className="st-input"
                    value={format}
                    onChange={(e) => adjust({ format: e.target.value })}
                  >
                    {formats.map((f) => (
                      <option key={f} value={f}>
                        {f.slice(6).toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {format !== 'image/png' && (
                <label>
                  质量 · {quality}%
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={quality}
                    onChange={(e) => adjust({ quality: +e.target.value })}
                  />
                </label>
              )}
              <p className="st-note">
                输出最长边 4096 px，不放大原图。动图仅导出静态帧。
                {format === 'image/jpeg' ? '透明区域将填白。' : ''}
              </p>
              <div className="pic-result" aria-live="polite">
                {result
                  ? result.w + ' × ' + result.h + '　' + bytes(result.blob.size)
                  : error
                    ? '请调整设置'
                    : '处理中…'}
              </div>
              <button
                className="st-btn primary"
                disabled={!result || !limit || busy}
                onClick={() => {
                  if (result)
                    downloadBlob(
                      result.blob,
                      source.name.replace(/\.[^.]+$/, '') +
                        '-edited.' +
                        format.slice(6),
                    );
                }}
              >
                <Download size={17} />
                下载图片
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
