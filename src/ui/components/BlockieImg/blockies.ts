const state = [0, 0, 0, 0];

function initialize(seed: string) {
  state.fill(0);
  for (let index = 0; index < seed.length; index++) {
    const slot = index % state.length;
    state[slot] = (state[slot] << 5) - state[slot] + seed.charCodeAt(index);
  }
}

function random() {
  const mixed = state[0] ^ (state[0] << 11);
  state.copyWithin(0, 1);
  state[3] = state[3] ^ (state[3] >> 19) ^ mixed ^ (mixed >> 8);
  return (state[3] >>> 0) / 0x80000000;
}

function randomColor() {
  const hue = Math.floor(random() * 360);
  const saturation = random() * 60 + 40;
  const lightness = (random() + random() + random() + random()) * 25;
  return `hsl(${hue},${saturation}%,${lightness}%)`;
}

export interface BlockiesOptions {
  seed?: string;
  size?: number;
  scale?: number;
  color?: string;
  bgcolor?: string;
  spotcolor?: string;
}

export function renderIcon(options: BlockiesOptions, canvas: HTMLCanvasElement): HTMLCanvasElement {
  const seed = options.seed || Math.floor(Math.random() * 1e16).toString(16);
  const size = options.size || 8;
  const scale = options.scale || 4;
  initialize(seed);
  const foreground = options.color || randomColor();
  const background = options.bgcolor || randomColor();
  const spot = options.spotcolor || randomColor();
  const half = Math.ceil(size / 2);
  const cells: number[] = [];
  for (let row = 0; row < size; row++) {
    const left = Array.from({ length: half }, () => Math.floor(random() * 2.3));
    cells.push(...left, ...left.slice(0, size - half).reverse());
  }
  canvas.width = canvas.height = size * scale;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = foreground;
  cells.forEach((cell, index) => {
    if (!cell) return;
    context.fillStyle = cell === 1 ? foreground : spot;
    context.fillRect((index % size) * scale, Math.floor(index / size) * scale, scale, scale);
  });
  return canvas;
}

export function createIcon(options: BlockiesOptions): HTMLCanvasElement {
  return renderIcon(options, document.createElement('canvas'));
}
