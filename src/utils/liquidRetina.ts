export interface TiltAngles {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
}

export interface LensVelocityState {
  scaleX: number;
  scaleY: number;
  angleDeg: number;
  speed: number;
}

export interface MagnifierCoords {
  bgXPercent: number;
  bgYPercent: number;
  localX: number;
  localY: number;
  inside: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Computes restrained luxury 3D optical tilt angles and specular glare coordinates
 * for Liquid Retina media cards given normalized pointer coordinates inside the box.
 */
export function computeCardTilt(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxDeg = 4.5,
): TiltAngles {
  const safeW = Math.max(1, rect.width);
  const safeH = Math.max(1, rect.height);
  const nx = clamp((clientX - rect.left) / safeW, 0, 1);
  const ny = clamp((clientY - rect.top) / safeH, 0, 1);

  const rotateY = Number(((nx - 0.5) * 2 * maxDeg).toFixed(2));
  const rotateX = Number(((0.5 - ny) * 2 * maxDeg).toFixed(2));

  return {
    rotateX,
    rotateY,
    glareX: Number((nx * 100).toFixed(1)),
    glareY: Number((ny * 100).toFixed(1)),
  };
}

/**
 * Computes liquid-droplet elastic stretch and orientation from per-frame pointer delta.
 */
export function computeVelocitySquish(vx: number, vy: number): LensVelocityState {
  const speed = Math.hypot(vx, vy);
  const normalized = clamp(speed / 55, 0, 1);
  const stretch = normalized * 0.24;
  const scaleX = Number((1 + stretch).toFixed(3));
  const scaleY = Number((1 - stretch * 0.55).toFixed(3));
  const angleDeg = speed > 0.25 ? Number(((Math.atan2(vy, vx) * 180) / Math.PI).toFixed(1)) : 0;

  return {
    scaleX,
    scaleY,
    angleDeg,
    speed: Number(speed.toFixed(2)),
  };
}

/**
 * Maps a pointer position over an image container to clamped magnifier coordinates.
 */
export function computeMagnifierCoords(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): MagnifierCoords {
  const safeW = Math.max(1, rect.width);
  const safeH = Math.max(1, rect.height);
  const rawX = clientX - rect.left;
  const rawY = clientY - rect.top;
  const inside = rawX >= 0 && rawX <= safeW && rawY >= 0 && rawY <= safeH;
  const clampedX = clamp(rawX, 0, safeW);
  const clampedY = clamp(rawY, 0, safeH);

  return {
    bgXPercent: Number(((clampedX / safeW) * 100).toFixed(2)),
    bgYPercent: Number(((clampedY / safeH) * 100).toFixed(2)),
    localX: Number(clampedX.toFixed(1)),
    localY: Number(clampedY.toFixed(1)),
    inside,
  };
}

/**
 * Builds deterministic focal crop presets for product gallery views so every
 * fragrance displays a multi-angle studio gallery without fragile external URLs.
 */
export interface GalleryViewPreset {
  id: string;
  label: string;
  transform: string;
  origin: string;
  filter: string;
}

export const PRODUCT_GALLERY_PRESETS: GalleryViewPreset[] = [
  {
    id: 'studio',
    label: 'Front view',
    transform: 'scale(1)',
    origin: '50% 50%',
    filter: 'none',
  },
  {
    id: 'label',
    label: 'Label macro',
    transform: 'scale(1.62)',
    origin: '50% 56%',
    filter: 'contrast(1.06) saturate(1.08)',
  },
  {
    id: 'neck',
    label: 'Cap & neck detail',
    transform: 'scale(1.55)',
    origin: '50% 22%',
    filter: 'brightness(1.04) contrast(1.05)',
  },
  {
    id: 'mood',
    label: 'Evening light',
    transform: 'scale(1.18)',
    origin: '64% 48%',
    filter: 'brightness(0.92) contrast(1.12) saturate(1.16)',
  },
];
