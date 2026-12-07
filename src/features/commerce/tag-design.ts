import { getRegionalLocale } from '@/i18n';
import { getActiveLocale } from '@/i18n/active-locale';
import { parseTagDesign, type TagDesign } from '@/schemas/store';
import { palette } from '@/theme/tokens';

/**
 * The Finisher Legacy Tag (2026-12 redesign): vertical ≈1:2 rigid PVC card
 * with chamfered (octagonal) corners, a thin polished metal rim, a carbon
 * print, a horizontal slot near the top threaded by a flat black woven
 * strap, the metallic FL monogram, a gold condensed italic phrase,
 * "FINISHER LEGACY" in spaced caps and the NFC wave. Four designs replace
 * the old destination fronts (Cozumel / Veracruz / Valle de Bravo).
 */
export type TagPresetId = 'carmesi' | 'rose' | 'grafito-oro' | 'carbono-forjado';
export type TagMetal = 'rose_gold' | 'silver' | 'gold';
export type TagPattern = 'carbon_stripes' | 'forged_carbon';

export interface TagPalette {
  /** Print gradient, top-left → bottom-right. */
  base: [string, string];
  /** Carbon weave stripes over the base. */
  weave: string;
  /** The design's band/blade colour (crimson sweep, blush band, gold blade…). */
  band: string;
  /** Lighter end of the band. */
  bandLight: string;
}

/** A line printed on the piece, in Spanish and English. */
export interface LocalizedLine {
  es: string;
  en: string;
}

export interface TagPreset {
  id: TagPresetId;
  /** Display name ("Grafito Oro") — a product name, never translated. */
  name: string;
  /** Front phrase printed on the piece, in each language of the app (never mixed with the interface's). */
  phrase: LocalizedLine;
  metal: TagMetal;
  pattern: TagPattern;
  colors: TagPalette;
  /** Soft glow behind the piece on light stages. */
  accent: string;
}

export const TAG_PRESETS: Record<TagPresetId, TagPreset> = {
  carmesi: {
    id: 'carmesi',
    name: 'Carmesí',
    phrase: { es: 'RECUERDA POR QUÉ EMPEZASTE.', en: 'REMEMBER WHY YOU STARTED.' },
    metal: 'rose_gold',
    pattern: 'carbon_stripes',
    colors: { base: ['#8A1428', '#3A0711'], weave: '#A21D34', band: '#B8233F', bandLight: '#E0435F' },
    accent: '#A3203A',
  },
  rose: {
    id: 'rose',
    name: 'Rosé',
    phrase: { es: 'LO QUE HACEMOS EN VIDA RESUENA EN LA ETERNIDAD.', en: 'WHAT WE DO IN LIFE ECHOES IN ETERNITY.' },
    metal: 'rose_gold',
    pattern: 'carbon_stripes',
    colors: { base: ['#202024', '#0B0B0C'], weave: '#3A3A40', band: '#D98E98', bandLight: '#F3C2C4' },
    accent: '#D98E98',
  },
  'grafito-oro': {
    id: 'grafito-oro',
    name: 'Grafito Oro',
    phrase: { es: 'TERMINA LO QUE EMPEZASTE.', en: 'FINISH WHAT YOU STARTED.' },
    metal: 'gold',
    pattern: 'carbon_stripes',
    colors: { base: ['#34343A', '#121214'], weave: '#45454C', band: '#D4A24C', bandLight: '#F4D58D' },
    accent: '#C9A45C',
  },
  'carbono-forjado': {
    id: 'carbono-forjado',
    name: 'Carbono Forjado',
    phrase: { es: 'CADA KILÓMETRO TIENE UNA HISTORIA.', en: 'EVERY MILE HAS A STORY.' },
    metal: 'silver',
    pattern: 'forged_carbon',
    colors: { base: ['#26262A', '#0D0D0F'], weave: '#4A4A52', band: '#151517', bandLight: '#D2A679' },
    accent: '#9EA2AA',
  },
};

export const TAG_PRESET_ORDER: TagPresetId[] = ['carmesi', 'rose', 'grafito-oro', 'carbono-forjado'];

/** Polished metal gradient stops (light → shadow → highlight → shadow). */
export const METAL_STOPS: Record<TagMetal, [string, string, string, string]> = {
  rose_gold: ['#FBE3D6', '#D9A088', '#FCEDE4', '#8D5A47'],
  silver: ['#FFFFFF', '#C3C7CD', '#FFFFFF', '#6D7178'],
  /** Champagne gold (Grafito Oro). */
  gold: ['#F8EBCF', '#D2B07A', '#FBF1DC', '#86683D'],
};

/** What `TagRender` draws — resolved once from an API `tag_design` (or its absence). */
export interface TagFace {
  preset: TagPresetId;
  /** "Carmesí" — the design's display name. */
  designName: string;
  /** Upper-cased front phrase in the app's language; `null` → the "ACERCA TU CELULAR" / "TAP NFC" variant. */
  phrase: string | null;
  /** Whose default phrase `phrase` is (re-localized on a language change); `null` → a custom phrase or none. */
  phraseDefault: TagPresetId | null;
  metal: TagMetal;
  pattern: TagPattern;
  colors: TagPalette;
  /** Hex accent for the stage glow. */
  accent: string;
  /** Upper-cased name for labels ("GRAFITO ORO", or the server's name line). */
  nameLine: string;
  /** "TRIATLÓN 2026" — upper-cased, optional. */
  disciplineLine: string | null;
  /** Back phrase ("TU HISTORIA SIGUE VIVA" / "YOUR STORY LIVES ON"), upper-cased. */
  backLine: string;
  /** `backLine` is the default back phrase (re-localized on a language change). */
  backLineDefault: boolean;
  /** Remote official monogram; `null` → bundled fl-monograma.png. */
  monogramUrl: string | null;
  /** Static 3D render of this design (`tag-art-v2`), when the server has one. */
  renderUrl: string | null;
}

/**
 * Lines printed on the piece follow the app's language — never mixed: a
 * Spanish app draws Spanish phrases, any other language the English ones.
 */
export type TagLanguage = keyof LocalizedLine;

export function tagLanguage(locale: string = getActiveLocale()): TagLanguage {
  return locale.toLowerCase().startsWith('es') ? 'es' : 'en';
}

/** The default phrase engraved on the back. */
export const BACK_LINE: LocalizedLine = { es: 'TU HISTORIA SIGUE VIVA', en: 'YOUR STORY LIVES ON' };
/** Front line of the variant without a phrase. */
export const TAP_LINE: LocalizedLine = { es: 'ACERCA TU CELULAR', en: 'TAP NFC' };
/** @deprecated Spanish back line; use `BACK_LINE` + `tagLanguage()`. */
export const DEFAULT_BACK_LINE = BACK_LINE.es;

/** Comparable form of a printed line: no accents, case, spacing or final punctuation. */
const lineKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** A phrase that is any preset's default (in either language) → that preset; a custom phrase → `null`. */
export function defaultPhraseOf(phrase: string | null | undefined): TagPresetId | null {
  if (!phrase) return null;
  const key = lineKey(phrase);
  for (const id of TAG_PRESET_ORDER) {
    const { es, en } = TAG_PRESETS[id].phrase;
    if (key === lineKey(es) || key === lineKey(en)) return id;
  }
  return null;
}

/** The back line is the default one (in either language). */
export function isDefaultBackLine(line: string | null | undefined): boolean {
  if (!line) return true;
  const key = lineKey(line);
  return key === lineKey(BACK_LINE.es) || key === lineKey(BACK_LINE.en);
}

/**
 * The face with its default lines in `locale`'s language. Custom lines
 * (an admin's own phrase) are shown as they are. Cheap: call it at render
 * with `useLocale()` so a language change redraws the piece.
 */
export function localizeFace(face: TagFace, locale: string = getActiveLocale()): TagFace {
  const lang = tagLanguage(locale);
  const phrase = face.phraseDefault ? TAG_PRESETS[face.phraseDefault].phrase[lang] : face.phrase;
  const backLine = face.backLineDefault ? BACK_LINE[lang] : face.backLine;
  if (phrase === face.phrase && backLine === face.backLine) return face;
  return { ...face, phrase, backLine };
}

const upper = (value: string) => value.toLocaleUpperCase(getRegionalLocale());

const fold = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Any spelling of a preset ("Grafito_Oro", "graphite-gold", "Carmesí") → its id. */
export function presetIdFrom(value: string | null | undefined): TagPresetId | null {
  if (!value) return null;
  const v = fold(value);
  if (/grafito|graphite|gold.?blade/.test(v)) return 'grafito-oro';
  if (/forj|forged/.test(v)) return 'carbono-forjado';
  if (/carmes|crimson/.test(v)) return 'carmesi';
  if (/\brose?\b|blush/.test(v)) return 'rose';
  return null;
}

/** Without a preset (or a name that names one) a tag is drawn as Grafito Oro — same rule as the web. */
export const DEFAULT_PRESET: TagPresetId = 'grafito-oro';

function resolvePreset(parsed: TagDesign | null, names: (string | null | undefined)[]): TagPreset {
  const explicit = presetIdFrom(parsed?.preset);
  if (explicit) return TAG_PRESETS[explicit];
  if (parsed?.pattern && /forg|forj/.test(fold(parsed.pattern))) return TAG_PRESETS['carbono-forjado'];
  for (const name of names) {
    const named = presetIdFrom(name);
    if (named) return TAG_PRESETS[named];
  }
  return TAG_PRESETS[DEFAULT_PRESET];
}

function metalFrom(value: string | null | undefined, fallback: TagMetal): TagMetal {
  if (!value) return fallback;
  const v = fold(value);
  if (/silver|plata|platead|chrome|cromo|steel|acero/.test(v)) return 'silver';
  if (/rose|rosa|cobre|copper/.test(v)) return 'rose_gold';
  if (/gold|oro|dorad|champag/.test(v)) return 'gold';
  return fallback;
}

function patternFrom(value: string | null | undefined, fallback: TagPattern): TagPattern {
  if (!value) return fallback;
  const v = fold(value);
  if (/forg|forj/.test(v)) return 'forged_carbon';
  if (/twill|stripe|carbon|raya/.test(v)) return 'carbon_stripes';
  return fallback;
}

interface TagFaceFallback {
  /** Product / collection / design name: picks the design when the payload names no preset. */
  name?: string | null;
  discipline?: string | null;
}

/**
 * Maps a raw/parsed `tag_design` to the props TagRender needs. Tolerates
 * both payloads: the redesign's preset fields, and the older destination
 * contract (drawn as one of the four designs). Without any design the tag
 * still renders — the design is picked from the product name.
 */
export function tagFaceFrom(design: unknown, fallback: TagFaceFallback = {}): TagFace {
  // Parsing is idempotent, so an already-parsed design goes through the same path.
  const parsed = parseTagDesign(design);
  const preset = resolvePreset(parsed, [parsed?.name_line, fallback.name]);
  const hasPreset = presetIdFrom(parsed?.preset) !== null;
  const discipline = parsed ? parsed.discipline_line : (fallback.discipline?.trim() ?? null);

  // The server sends the phrase already in the request's language; any
  // default phrase (es or en) is redrawn in the app's current language.
  const lang = tagLanguage();
  let phrase: string | null = preset.phrase[lang];
  let phraseDefault: TagPresetId | null = preset.id;
  if (parsed && parsed.phrase !== undefined) {
    phraseDefault = defaultPhraseOf(parsed.phrase);
    phrase = phraseDefault ? TAG_PRESETS[phraseDefault].phrase[lang] : parsed.phrase;
  }
  const backLineDefault = isDefaultBackLine(parsed?.back_line);

  const colors: TagPalette = {
    ...preset.colors,
    base: parsed?.base_color ? [parsed.base_color, preset.colors.base[1]] : preset.colors.base,
    band: parsed?.band_color ?? preset.colors.band,
  };

  // An explicit preset keeps the server's own name/accent; an old destination
  // design is drawn as one of the new designs, so it takes that design's name.
  const name = hasPreset ? (parsed?.name_line ?? preset.name) : preset.name;

  return {
    preset: preset.id,
    designName: preset.name,
    phrase: phrase ? upper(phrase) : null,
    phraseDefault,
    metal: metalFrom(parsed?.frame_metal, preset.metal),
    pattern: patternFrom(parsed?.pattern, preset.pattern),
    colors,
    accent: hasPreset && parsed?.accent ? parsed.accent : preset.accent,
    nameLine: upper(name),
    disciplineLine: discipline ? upper(discipline) : null,
    backLine: backLineDefault || !parsed?.back_line ? BACK_LINE[lang] : upper(parsed.back_line),
    backLineDefault,
    monogramUrl: parsed?.monogram_url ?? null,
    renderUrl: parsed?.render_url ?? null,
  };
}

/** The face of one design (onboarding, activation, empty states). */
export function presetFace(id: TagPresetId, options: { phrase?: boolean } = {}): TagFace {
  return tagFaceFrom({ preset: id, ...(options.phrase === false ? { phrase: null } : {}) });
}

/** A Finisher Legacy Tag product: typed `legacy_tag`, or anything the server gave a tag design. */
export function isTagProduct(product: { type?: string | null; tag_design?: unknown } | null | undefined): boolean {
  if (!product) return false;
  return product.type === 'legacy_tag' || parseTagDesign(product.tag_design) !== null;
}

/**
 * Splits a phrase into balanced lines the way the tag sets it
 * ("REMEMBER WHY" / "YOU STARTED."); long phrases get more lines.
 */
export function balanceLines(text: string, maxChars = 14): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length < 3) return [words.join(' ')];
  const total = words.join(' ').length;
  const count = Math.min(words.length, Math.max(2, Math.ceil(total / maxChars)));
  const target = total / count;
  const lines: string[] = [];
  let current: string[] = [];
  for (const word of words) {
    const next = [...current, word].join(' ');
    if (current.length && next.length > target + 2 && count - lines.length > 1) {
      lines.push(current.join(' '));
      current = [word];
    } else {
      current.push(word);
    }
  }
  if (current.length) lines.push(current.join(' '));
  return lines;
}

/** `#RGB`/`#RRGGBB` + alpha (0–1) → `#RRGGBBAA`; invalid input falls back to Oro Legacy. */
export function withAlpha(hex: string, alpha: number): string {
  let clean = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) clean = clean.split('').map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) clean = palette.gold.slice(1);
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `#${clean.toUpperCase()}${a.toUpperCase()}`;
}
