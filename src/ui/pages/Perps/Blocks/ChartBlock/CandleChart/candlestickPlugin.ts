import { BarController, BarElement, type Element } from 'chart.js';

export interface CandlestickPoint {
  x: number;
  o: number;
  h: number;
  l: number;
  c: number;
}

type Parsed = CandlestickPoint & { y: number };

export class CandlestickElement extends BarElement {
  static id = 'candlestick';
  static defaults = {
    ...BarElement.defaults,
    upColor: '#01a345',
    downColor: '#e02f44',
    bodyWidth: 8,
  };

  draw(ctx: CanvasRenderingContext2D) {
    const point = this as unknown as {
      x: number;
      yOpen: number;
      yHigh: number;
      yLow: number;
      yClose: number;
      width: number;
      options: { upColor: string; downColor: string; bodyWidth: number };
    };
    const up = point.yClose <= point.yOpen;
    const width = Math.max(1, Math.min(point.width, point.options.bodyWidth));
    const top = Math.min(point.yOpen, point.yClose);
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = up ? point.options.upColor : point.options.downColor;
    ctx.beginPath();
    ctx.moveTo(point.x, point.yHigh);
    ctx.lineTo(point.x, point.yLow);
    ctx.stroke();
    ctx.fillRect(
      point.x - width / 2,
      top,
      width,
      Math.max(1, Math.abs(point.yClose - point.yOpen)),
    );
    ctx.restore();
  }

  private geometry() {
    return this as unknown as { x: number; yHigh: number; yLow: number; width: number };
  }

  tooltipPosition() {
    const { x, yHigh, yLow } = this.geometry();
    return { x, y: (yHigh + yLow) / 2 };
  }

  getRange(axis: 'x' | 'y') {
    return axis === 'x' ? this.geometry().width / 2 : 0;
  }
  inRange(x: number, y: number) {
    return this.inXRange(x) && this.inYRange(y);
  }
  inXRange(x: number) {
    const point = this.geometry();
    return x >= point.x - point.width / 2 && x <= point.x + point.width / 2;
  }
  inYRange(y: number) {
    const point = this.geometry();
    return y >= point.yHigh && y <= point.yLow;
  }
  getCenterPoint() {
    return this.tooltipPosition();
  }
}

export class CandlestickController extends BarController {
  static id = 'candlestick';
  static defaults = { ...BarController.defaults, dataElementType: CandlestickElement.id };
  static overrides = {
    interaction: { mode: 'index' as const, intersect: false },
    scales: { x: { type: 'time' as const }, y: { type: 'linear' as const } },
  };

  parseObjectData(
    meta: { iScale?: { parse(value: unknown): unknown } },
    data: CandlestickPoint[],
    start: number,
    count: number,
  ): Parsed[] {
    return data.slice(start, start + count).map((point) => ({
      ...point,
      x: Number(meta.iScale?.parse(point.x) ?? point.x),
      y: point.c,
    }));
  }

  getMinMax(scale: { axis: string }) {
    const parsed = (this.getMeta()._parsed ?? []) as Parsed[];
    if (!parsed.length) return { min: 0, max: 1 };
    if (scale.axis === 'x') return { min: parsed[0].x, max: parsed[parsed.length - 1].x };
    const low = Math.min(...parsed.map((point) => point.l));
    const high = Math.max(...parsed.map((point) => point.h));
    const padding = Math.max(high - low, 1e-9) * 0.08;
    return { min: low - padding, max: high + padding };
  }

  getLabelAndValue(index: number) {
    const point = (this.getMeta()._parsed?.[index] ?? {}) as Partial<Parsed>;
    return {
      label: String(point.x ?? ''),
      value: `O ${point.o} H ${point.h} L ${point.l} C ${point.c}`,
    };
  }

  updateElements(
    elements: Element[],
    start: number,
    count: number,
    mode: 'default' | 'reset' | 'hide' | 'show' | 'none' | 'active' | 'resize',
  ) {
    const meta = this.getMeta();
    if (!meta.xScale || !meta.yScale) return;
    const data = (meta._parsed ?? []) as Parsed[];
    const width =
      count > 1
        ? Math.max(
            2,
            Math.abs(
              meta.xScale.getPixelForValue(data[1].x) - meta.xScale.getPixelForValue(data[0].x),
            ) * 0.75,
          )
        : 8;
    for (let index = start; index < start + count; index += 1) {
      const point = data[index];
      const x = meta.xScale.getPixelForValue(point.x);
      const base = meta.yScale.getBasePixel();
      this.updateElement(
        elements[index],
        index,
        {
          x,
          y: mode === 'reset' ? base : meta.yScale.getPixelForValue(point.c),
          yOpen: mode === 'reset' ? base : meta.yScale.getPixelForValue(point.o),
          yHigh: mode === 'reset' ? base : meta.yScale.getPixelForValue(point.h),
          yLow: mode === 'reset' ? base : meta.yScale.getPixelForValue(point.l),
          yClose: mode === 'reset' ? base : meta.yScale.getPixelForValue(point.c),
          width,
        },
        mode,
      );
    }
  }
}
