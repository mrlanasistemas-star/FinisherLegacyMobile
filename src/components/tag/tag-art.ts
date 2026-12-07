import { octagonPath, pillPath } from './tag-geometry';

/**
 * Drawing units shared by TagRender and TagSheen: the tag is drawn in a
 * 100-wide box (1 unit = `tagGeometry(width).u` points), strap on top
 * (LOOP), body below (BODY), PAD for the edge + contact shadow.
 */
export const VIEW_W = 100;
export const LOOP = 34;
export const BODY = 200;
export const CHAMFER = 15;
export const RIM = 2.6;
export const DEPTH = 2.4;
export const PAD = 7;
export const SLOT = { x: 30, y: LOOP + 9, w: 40, h: 9 } as const;
export const STRAP_W = 32;

export const OUTER_PATH = octagonPath(0, LOOP, VIEW_W, BODY, CHAMFER);
export const INNER_PATH = octagonPath(RIM, LOOP + RIM, VIEW_W - RIM * 2, BODY - RIM * 2, CHAMFER - RIM * 0.42);
export const SLOT_PATH = pillPath(SLOT.x, SLOT.y, SLOT.w, SLOT.h);
