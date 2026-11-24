import { useEffect, useRef } from 'react';

function make_random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jagged_shape(
  context: CanvasRenderingContext2D,
  random: () => number,
  center_x: number,
  center_y: number,
  radius: number,
): void {
  const points = 6 + Math.floor(random() * 6);
  const start = random() * Math.PI * 2;
  context.beginPath();
  for (let index = 0; index < points; index += 1) {
    const angle = start + (index / points) * Math.PI * 2 + (random() - 0.5) * 0.7;
    const distance = radius * (0.35 + random() * 0.65);
    const x = center_x + Math.cos(angle) * distance;
    const y = center_y + Math.sin(angle) * distance * (0.5 + random() * 0.6);
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
}

function paint(context: CanvasRenderingContext2D, width: number, height: number): void {
  const random = make_random(20261124);
  const size = Math.max(width, height);

  const base = context.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, '#030304');
  base.addColorStop(0.55, '#010101');
  base.addColorStop(1, '#040405');
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  for (let index = 0; index < 46; index += 1) {
    const tone = 6 + Math.floor(random() * 14);
    context.fillStyle = `rgba(${tone}, ${tone}, ${tone + 6}, ${0.08 + random() * 0.18})`;
    jagged_shape(context, random, random() * width, random() * height, size * (0.05 + random() * 0.22));
    context.fill();
  }

  context.lineCap = 'round';
  for (let index = 0; index < 90; index += 1) {
    let x = random() * width;
    let y = random() * height;
    const light = random() > 0.5;
    context.strokeStyle = light ? `rgba(200, 200, 215, ${0.01 + random() * 0.025})` : `rgba(0, 0, 0, ${0.2 + random() * 0.3})`;
    context.lineWidth = 0.5 + random() * 2.2;
    context.beginPath();
    context.moveTo(x, y);
    const steps = 3 + Math.floor(random() * 6);
    for (let step = 0; step < steps; step += 1) {
      x += (random() - 0.5) * size * 0.14;
      y += (random() - 0.5) * size * 0.1;
      context.lineTo(x, y);
    }
    context.stroke();
  }

  const vignette = context.createRadialGradient(width / 2, height / 2, size * 0.1, width / 2, height / 2, size * 0.75);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);

  const grain_size = 160;
  const grain = context.createImageData(grain_size, grain_size);
  for (let offset = 0; offset < grain.data.length; offset += 4) {
    const value = random() > 0.5 ? 255 : 0;
    grain.data[offset] = value;
    grain.data[offset + 1] = value;
    grain.data[offset + 2] = value;
    grain.data[offset + 3] = 5 + Math.floor(random() * 8);
  }
  const tile = document.createElement('canvas');
  tile.width = grain_size;
  tile.height = grain_size;
  tile.getContext('2d')?.putImageData(grain, 0, 0);
  const pattern = context.createPattern(tile, 'repeat');
  if (pattern) {
    context.fillStyle = pattern;
    context.fillRect(0, 0, width, height);
  }
}

export function CoverCanvas() {
  const canvas_ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvas_ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const motion_query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const texture = document.createElement('canvas');
    let width = 0;
    let height = 0;
    let frame_id = 0;

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      context.drawImage(texture, 0, 0, width, height);
      context.fillStyle = '#d8d8e4';
      const count = Math.max(12, Math.floor(width / 32));
      const slot = width / count;
      const bar_width = slot * 0.55;
      for (let index = 0; index < count; index += 1) {
        const wave = Math.abs(Math.sin(time / 800 + index * 0.55) * Math.sin(time / 2100 + index * 0.21));
        const bar_height = height * (0.1 + 0.3 * wave);
        context.globalAlpha = 0.05 + 0.16 * wave;
        context.fillRect(index * slot + (slot - bar_width) / 2, height - bar_height, bar_width, bar_height);
      }
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      draw(time);
      frame_id = window.requestAnimationFrame(loop);
    };

    const start = () => {
      window.cancelAnimationFrame(frame_id);
      if (!motion_query.matches) frame_id = window.requestAnimationFrame(loop);
      else draw(0);
    };

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      texture.width = Math.floor(width * ratio);
      texture.height = Math.floor(height * ratio);
      const texture_context = texture.getContext('2d');
      if (texture_context) {
        texture_context.setTransform(ratio, 0, 0, ratio, 0, 0);
        paint(texture_context, width, height);
      }
      start();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion_query.addEventListener('change', start);
    return () => {
      window.cancelAnimationFrame(frame_id);
      observer.disconnect();
      motion_query.removeEventListener('change', start);
    };
  }, []);

  return <canvas ref={canvas_ref} className="cover_canvas" aria-hidden="true" />;
}
