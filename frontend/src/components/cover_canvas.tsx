import { useEffect, useRef } from 'react';

export function CoverCanvas() {
  const canvas_ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvas_ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const motion_query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scheme_query = window.matchMedia('(prefers-color-scheme: light)');
    let width = 0;
    let height = 0;
    let accent = '#8b7bff';
    let frame_id = 0;

    const read_accent = () => {
      accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || accent;
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.fillStyle = accent;
      const count = Math.max(12, Math.floor(width / 32));
      const slot = width / count;
      const bar_width = slot * 0.55;
      for (let index = 0; index < count; index += 1) {
        const wave = Math.abs(Math.sin(time / 800 + index * 0.55) * Math.sin(time / 2100 + index * 0.21));
        const bar_height = height * (0.12 + 0.3 * wave);
        context.globalAlpha = 0.12 + 0.28 * wave;
        context.fillRect(index * slot + (slot - bar_width) / 2, height - bar_height, bar_width, bar_height);
      }
      context.globalAlpha = 1;
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      read_accent();
      draw(performance.now());
    };

    const loop = (time: number) => {
      draw(time);
      frame_id = window.requestAnimationFrame(loop);
    };

    const start = () => {
      window.cancelAnimationFrame(frame_id);
      if (!motion_query.matches) frame_id = window.requestAnimationFrame(loop);
    };

    const handle_scheme_change = () => {
      read_accent();
      draw(performance.now());
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    scheme_query.addEventListener('change', handle_scheme_change);
    motion_query.addEventListener('change', start);
    start();

    return () => {
      window.cancelAnimationFrame(frame_id);
      observer.disconnect();
      scheme_query.removeEventListener('change', handle_scheme_change);
      motion_query.removeEventListener('change', start);
    };
  }, []);

  return <canvas ref={canvas_ref} className="cover_canvas" aria-hidden="true" />;
}
