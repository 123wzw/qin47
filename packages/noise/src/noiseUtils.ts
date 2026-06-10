export function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function lerp(a: number, b: number, t: number): number {
  return a + t * (b - a);
}

export function grad(hash: number, x: number, y: number): number {
  const h = hash & 3;
  const u = h < 2 ? x : y;
  const v = h < 2 ? y : x;
  return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
}

export function dot2(gx: number, gy: number, x: number, y: number): number {
  return gx * x + gy * y;
}

export function dot3(gx: number, gy: number, gz: number, x: number, y: number, z: number): number {
  return gx * x + gy * y + gz * z;
}

export function mulberry32(seed: number): () => number {
  let a = seed;
  return function() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
