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
  base.addColorStop(0, '#0b0b0e');
  base.addColorStop(0.55, '#060608');
  base.addColorStop(1, '#0d0c11');
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);

  for (let index = 0; index < 46; index += 1) {
    const tone = 18 + Math.floor(random() * 26);
    context.fillStyle = `rgba(${tone}, ${tone}, ${tone + 6}, ${0.1 + random() * 0.22})`;
    jagged_shape(context, random, random() * width, random() * height, size * (0.05 + random() * 0.22));
    context.fill();
  }

  context.lineCap = 'round';
  for (let index = 0; index < 90; index += 1) {
    let x = random() * width;
    let y = random() * height;
    const light = random() > 0.5;
    context.strokeStyle = light ? `rgba(200, 200, 215, ${0.015 + random() * 0.04})` : `rgba(0, 0, 0, ${0.2 + random() * 0.3})`;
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
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.7)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);

  const grain_size = 160;
  const grain = context.createImageData(grain_size, grain_size);
  for (let offset = 0; offset < grain.data.length; offset += 4) {
    const value = random() > 0.5 ? 255 : 0;
    grain.data[offset] = value;
    grain.data[offset + 1] = value;
    grain.data[offset + 2] = value;
    grain.data[offset + 3] = 7 + Math.floor(random() * 12);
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

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(context, width, height);
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return <canvas ref={canvas_ref} className="cover_canvas" aria-hidden="true" />;
}
