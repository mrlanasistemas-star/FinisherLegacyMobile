/** fl-monograma.png is 1024×462. */
export const MONOGRAM_RATIO = 462 / 1024;

export type TagSide = 'front' | 'back';
export type TagSize = 'xs' | 'sm' | 'md' | 'lg';

/** Body widths (pt). xs = cart thumbnail, sm = grid card, md = carousel, lg = detail hero. */
export const TAG_WIDTHS: Record<TagSize, number> = { xs: 34, sm: 76, md: 112, lg: 172 };

/**
 * Geometry of the drawn tag for a body width, in points: the 2026-12 piece,
 * a ≈1:2 vertical card with chamfered (octagonal) corners, a thin metal
 * rim, a horizontal slot near the top and a flat woven strap rising above
 * it. Everything scales with `u` (1/100 of the width) so every size matches.
 */
export function tagGeometry(width: number) {
  const u = width / 100;
  const loopH = 34 * u;
  const bodyH = 200 * u;
  return {
    u,
    width,
    loopH,
    bodyH,
    height: loopH + bodyH,
    /** Corner chamfer (45° cut) of the octagon. */
    chamfer: 15 * u,
    /** Polished metal rim thickness (never thinner than a hairline). */
    rim: Math.max(0.8, 2.6 * u),
    /** PVC edge visible under the face (1.0–1.5 mm on a ≈45 mm piece). */
    depth: Math.max(1, 2.4 * u),
    slot: { top: 9 * u, width: 40 * u, height: 9 * u },
    strap: { width: 32 * u },
    monogram: { width: 50 * u, height: 50 * u * MONOGRAM_RATIO },
  };
}

export type TagGeometry = ReturnType<typeof tagGeometry>;

/** SVG path of an octagon (chamfered rectangle) at x,y of w×h with corner cut c. */
export function octagonPath(x: number, y: number, w: number, h: number, c: number): string {
  const r = (n: number) => Math.round(n * 100) / 100;
  return [
    `M ${r(x + c)} ${r(y)}`,
    `L ${r(x + w - c)} ${r(y)}`,
    `L ${r(x + w)} ${r(y + c)}`,
    `L ${r(x + w)} ${r(y + h - c)}`,
    `L ${r(x + w - c)} ${r(y + h)}`,
    `L ${r(x + c)} ${r(y + h)}`,
    `L ${r(x)} ${r(y + h - c)}`,
    `L ${r(x)} ${r(y + c)}`,
    'Z',
  ].join(' ');
}

/** Rounded-rect path (the slot), so it can be cut from the body with evenodd. */
export function pillPath(x: number, y: number, w: number, h: number): string {
  const r = h / 2;
  return `M ${x + r} ${y} L ${x + w - r} ${y} A ${r} ${r} 0 0 1 ${x + w - r} ${y + h} L ${x + r} ${y + h} A ${r} ${r} 0 0 1 ${x + r} ${y} Z`;
}
