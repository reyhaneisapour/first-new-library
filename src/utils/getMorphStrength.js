export function getMorphStrength(deltaMs, morphDurationMs) {
  const safeDuration = Math.max(1, morphDurationMs);
  return 1 - Math.pow(0.01, deltaMs / safeDuration);
}
