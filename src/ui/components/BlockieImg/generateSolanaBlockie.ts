function stringSeed(value: string) {
  let result = 0;
  for (const character of value) result = ((result << 5) - result + character.charCodeAt(0)) | 0;
  return result;
}

export function generateSolanaBlockie(address: string, size: number): HTMLCanvasElement {
  const pixelRatio = window.devicePixelRatio;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size * pixelRatio;
  const context = canvas.getContext('2d')!;
  context.scale((size / 8) * pixelRatio, (size / 8) * pixelRatio);
  let seed = stringSeed(address);
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed & 0xffffff) / 0x1000000;
  };
  const colors = [80, 70, 60, 90].map(
    (saturation, index) => `hsl(${Math.floor(random() * 360)}, ${saturation}%, ${60 - index * 10 + (index === 3 ? 40 : 0)}%)`,
  );
  context.fillStyle = colors[Math.floor(random() * colors.length)];
  context.fillRect(0, 0, 8, 8);
  const foreground = colors[Math.floor(random() * colors.length)];
  for (let x = 0; x < 8; x++) {
    for (let y = 0; y < 8; y++) {
      if (random() > 0.5) {
        context.fillStyle = foreground;
        context.beginPath();
        context.arc(x + 0.5, y + 0.5, 0.4, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = `rgba(255, 255, 255, ${random() * 0.3 + 0.2})`;
        context.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}
