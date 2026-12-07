import { z } from 'zod';

/**
 * Store payloads that drive drawn artwork (`/store/products*`,
 * `/store/collections`). Parsed, not cast: `tag_design` is additive (older
 * servers omit it) and a malformed one must degrade to the black-and-gold
 * fallback tag instead of crashing a grid card.
 */

/** `#RGB` / `#RRGGBB` only — anything else falls back to Oro Legacy. */
const HEX = /^#(?:[0-9a-fA-F]{3}){1,2}$/;

const nullableString = z
  .string()
  .nullish()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : null;
  });

/**
 * Aliases a newer backend may use for the 2026-12 tag (chamfered octagon,
 * metal rim, carbon print, webbing strap) → the canonical keys below. The
 * first non-undefined alias wins; canonical keys always win over aliases.
 */
const TAG_DESIGN_ALIASES: Record<string, string[]> = {
  preset: ['preset', 'tag_preset', 'design_preset', 'design_key', 'style'],
  pattern: ['pattern', 'print', 'texture'],
  frame_metal: ['frame_metal', 'frame', 'metal', 'rim', 'rim_metal'],
  phrase: ['phrase', 'front_phrase', 'front_line', 'motto'],
  base_color: ['base_color', 'primary_color'],
  band_color: ['band_color', 'secondary_color', 'stripe_color'],
  render_url: ['render_url', 'render_3d_url', 'front_render_url'],
};

function normalizeTagDesignInput(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return raw;
  const source = raw as Record<string, unknown>;
  const out: Record<string, unknown> = { ...source };
  for (const [key, aliases] of Object.entries(TAG_DESIGN_ALIASES)) {
    const hit = aliases.find((alias) => source[alias] !== undefined);
    if (hit !== undefined) out[key] = source[hit];
  }
  // `show_phrase: false` is the "TAP NFC" variant: no phrase on the front.
  if (source.show_phrase === false) out.phrase = null;
  return out;
}

const hexOrNull = z
  .unknown()
  .optional()
  .transform((value) => (typeof value === 'string' && HEX.test(value.trim()) ? value.trim() : null));

const looseString = z
  .unknown()
  .optional()
  .transform((value) => (typeof value === 'string' && value.trim() ? value.trim() : null));

/**
 * `tag_design`. Older servers send the destination contract (`name_line`,
 * `back_line`, `front_art_url`…); newer ones add the preset fields of the
 * redesigned tag (`preset`, `pattern`, `frame_metal`, `phrase`, colors,
 * `render_url`). Everything new is optional; a design needs at least a
 * name line or a preset to count.
 *
 * `phrase` keeps the difference between "not sent" (`undefined` → the
 * preset's own phrase) and "sent empty/null" (`null` → "TAP NFC" variant).
 */
export const tagDesignSchema = z.preprocess(
  normalizeTagDesignInput,
  z
    .object({
      front_art_url: nullableString,
      accent: hexOrNull,
      name_line: looseString,
      discipline_line: nullableString,
      back_line: looseString,
      monogram_url: nullableString,
      preset: looseString,
      pattern: looseString,
      frame_metal: looseString,
      phrase: z
        .unknown()
        .optional()
        .transform((value) => {
          if (value === undefined) return undefined;
          return typeof value === 'string' && value.trim() ? value.trim() : null;
        }),
      base_color: hexOrNull,
      band_color: hexOrNull,
      render_url: looseString,
    })
    .refine((design) => design.name_line !== null || design.preset !== null, { message: 'tag_design needs name_line or preset' }),
);

export type TagDesign = z.infer<typeof tagDesignSchema>;

/** Optional `tag_design` → a valid design or `null` (never throws). */
export function parseTagDesign(raw: unknown): TagDesign | null {
  if (raw === null || raw === undefined) return null;
  const result = tagDesignSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** One named design of a collection (`tag_designs[]`, primary first). */
export interface NamedTagDesign {
  slug: string;
  name: string;
  design: TagDesign;
}

function parseNamedDesigns(raw: unknown): NamedTagDesign[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => {
    if (typeof row !== 'object' || row === null) return [];
    const { slug, name } = row as { slug?: unknown; name?: unknown };
    const design = parseTagDesign(row);
    if (typeof slug !== 'string' || !slug || typeof name !== 'string' || !design) return [];
    return [{ slug, name, design }];
  });
}

/**
 * `GET /store/collections` (+ `/{slug}`): CollectionResource. `products`
 * only comes on the detail endpoint and is kept raw here — the API layer
 * normalizes each row like any product summary.
 */
export const storeCollectionSchema = z.object({
  uuid: z.string().nullish(),
  name: z.string().min(1),
  slug: z.string().min(1),
  tagline: nullableString,
  description: nullableString,
  discipline: nullableString,
  destination: nullableString,
  year: z.number().int().nullish(),
  accent_color: z.string().nullish(),
  cover_url: nullableString,
  products_count: z.number().int().nonnegative().nullish(),
  tag_design: z.unknown().optional().transform(parseTagDesign),
  tag_designs: z.unknown().optional().transform(parseNamedDesigns),
  products: z.array(z.unknown()).nullish(),
});

export type StoreCollection = z.infer<typeof storeCollectionSchema>;

/** A single collection body → parsed collection or `null`. */
export function parseCollection(raw: unknown): StoreCollection | null {
  const result = storeCollectionSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** A collections list: invalid rows are dropped, never fabricated. */
export function parseCollections(raw: unknown): StoreCollection[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((row) => {
    const result = storeCollectionSchema.safeParse(row);
    return result.success ? [result.data] : [];
  });
}
