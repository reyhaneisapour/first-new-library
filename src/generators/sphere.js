export function fillSphereTargets(targets, particleCount, radius) {
  for (let i = 0; i < particleCount; i += 1) {
    const i3 = i * 3;
    const u = Math.random();
    const v = Math.random();
    const theta = 2 * Math.PI * u;
    const phi = Math.acos(2 * v - 1);

    targets[i3] = radius * Math.sin(phi) * Math.cos(theta);
    targets[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    targets[i3 + 2] = radius * Math.cos(phi);
  }
}
