import type { DistributionItem, DistributionTile } from './types';

export const OTHERS_THRESHOLD = 0.005;
export const MIN_TILES = 3;

export function buildDistributionItems(
  raw: DistributionItem[],
  { othersThreshold = OTHERS_THRESHOLD }: { othersThreshold?: number } = {},
): DistributionItem[] {
  const items = raw.filter(({ value }) => value > 0);
  const total = items.reduce((sum, { value }) => sum + value, 0);
  if (!total) return [];
  const visible = items
    .filter(({ value }) => value / total >= othersThreshold)
    .sort((a, b) => b.value - a.value);
  const hidden = items.filter(({ value }) => value / total < othersThreshold);
  if (hidden.length)
    visible.push({
      id: '__others__',
      label: 'Others',
      value: hidden.reduce((sum, item) => sum + item.value, 0),
      isOthers: true,
    });
  return visible;
}

function aspect(areas: number[], side: number) {
  const sum = areas.reduce((a, b) => a + b, 0);
  if (!sum) return Infinity;
  return Math.max(
    (side ** 2 * Math.max(...areas)) / sum ** 2,
    sum ** 2 / (side ** 2 * Math.min(...areas)),
  );
}

export function computeTiles(
  items: DistributionItem[],
  width: number,
  height: number,
): DistributionTile[] {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0 || width <= 0 || height <= 0) return [];
  const pending = items.map((item) => ({ item, area: (item.value / total) * width * height }));
  const output: DistributionTile[] = [];
  let box = { x: 0, y: 0, w: width, h: height };
  let row: typeof pending = [];
  const place = () => {
    const area = row.reduce((sum, cell) => sum + cell.area, 0);
    if (box.w >= box.h) {
      const w = area / box.h;
      let y = box.y;
      row.forEach((cell) => {
        const h = (cell.area / area) * box.h;
        output.push({ item: cell.item, x: box.x, y, w, h });
        y += h;
      });
      box = { ...box, x: box.x + w, w: box.w - w };
    } else {
      const h = area / box.w;
      let x = box.x;
      row.forEach((cell) => {
        const w = (cell.area / area) * box.w;
        output.push({ item: cell.item, x, y: box.y, w, h });
        x += w;
      });
      box = { ...box, y: box.y + h, h: box.h - h };
    }
    row = [];
  };
  while (pending.length) {
    const next = pending[0];
    const areas = row.map(({ area }) => area);
    if (
      !row.length ||
      aspect([...areas, next.area], Math.min(box.w, box.h)) <= aspect(areas, Math.min(box.w, box.h))
    )
      row.push(pending.shift()!);
    else place();
  }
  place();
  return output;
}
