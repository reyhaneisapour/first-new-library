import { fillSphereTargets } from "./sphere.js";

export function fillTextTargets({
  targets,
  particleCount,
  text,
  canvas,
  context,
  width,
  height,
  font,
  scale,
  jitter,
  fallbackRadius,
}) {
  canvas.width = width;
  canvas.height = height;

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#ffffff";
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, width / 2, height / 2);

  const imageData = context.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  const points = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha > 128) {
        points.push({
          x: (x - width / 2) * scale,
          y: (height / 2 - y) * scale,
        });
      }
    }
  }

  if (points.length === 0) {
    fillSphereTargets(targets, particleCount, fallbackRadius);
    return;
  }

  for (let i = 0; i < particleCount; i += 1) {
    const i3 = i * 3;
    const point = points[i % points.length];

    targets[i3] = point.x + (Math.random() - 0.5) * jitter;
    targets[i3 + 1] = point.y + (Math.random() - 0.5) * jitter;
    targets[i3 + 2] = (Math.random() - 0.5) * jitter;
  }
}
