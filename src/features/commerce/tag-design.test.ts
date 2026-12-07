import { tagGeometry, TAG_WIDTHS } from '@/components/tag/tag-geometry';
import { palette } from '@/theme/tokens';

import { resetI18nForTests } from '@/i18n';
import { setActiveLocale } from '@/i18n/active-locale';

import { BACK_LINE, DEFAULT_PRESET, TAG_PRESETS, balanceLines, defaultPhraseOf, isTagProduct, localizeFace, presetFace, presetIdFrom, tagFaceFrom, withAlpha } from './tag-design';

const DEFAULT_BACK_LINE = BACK_LINE.es;

beforeEach(() => resetI18nForTests());

/** Older destination contract (Veracruz…), still sent by servers before the redesign. */
const legacyDesign = {
  front_art_url: 'https://finisherlegacy.com/storage/veracruz.webp',
  accent: '#1F6F78',
  name_line: 'Veracruz',
  discipline_line: 'Triatlón 2026',
  back_line: 'Tu historia sigue viva',
  monogram_url: 'https://finisherlegacy.com/images/brand/logo/fl-monograma.png',
};

describe('tagFaceFrom — redesigned payload', () => {
  it('draws the named preset with its own phrase, metal and pattern', () => {
    const face = tagFaceFrom({ preset: 'grafito-oro', name_line: 'Grafito Oro' });
    expect(face).toMatchObject({
      preset: 'grafito-oro',
      designName: 'Grafito Oro',
      phrase: 'TERMINA LO QUE EMPEZASTE.',
      phraseDefault: 'grafito-oro',
      metal: 'gold',
      pattern: 'carbon_stripes',
      nameLine: 'GRAFITO ORO',
      backLine: DEFAULT_BACK_LINE,
      monogramUrl: null,
      renderUrl: null,
    });
  });

  it('reads the web contract (metal rose/champagne/silver, pattern twill/forged)', () => {
    expect(tagFaceFrom({ preset: 'carmesi', frame_metal: 'rose', pattern: 'twill' })).toMatchObject({ metal: 'rose_gold', pattern: 'carbon_stripes' });
    expect(tagFaceFrom({ tag_preset: 'grafito-oro', metal: 'champagne' }).metal).toBe('gold');
    expect(tagFaceFrom({ preset: 'carbono-forjado', pattern: 'forged' })).toMatchObject({ metal: 'silver', pattern: 'forged_carbon' });
  });

  it('accepts aliases and overrides (frame, phrase, render)', () => {
    const face = tagFaceFrom({
      design_key: 'Carbono_Forjado',
      frame_metal: 'silver',
      phrase: 'Every mile has a story.',
      render_3d_url: 'https://finisherlegacy.com/images/collections/tag-art-v2/carbono-forjado.webp',
      accent: '#9EA2AA',
    });
    expect(face.preset).toBe('carbono-forjado');
    expect(face.metal).toBe('silver');
    expect(face.pattern).toBe('forged_carbon');
    // A default phrase (sent in any language) is drawn in the app's: Spanish here.
    expect(face.phrase).toBe('CADA KILÓMETRO TIENE UNA HISTORIA.');
    expect(face.renderUrl).toContain('tag-art-v2');
    expect(face.accent).toBe('#9EA2AA');
  });

  it('an explicit empty phrase (or show_phrase false) is the "TAP NFC" variant', () => {
    expect(tagFaceFrom({ preset: 'rose', phrase: null }).phrase).toBeNull();
    expect(tagFaceFrom({ preset: 'rose', phrase: '  ' }).phrase).toBeNull();
    expect(tagFaceFrom({ preset: 'rose', show_phrase: false }).phrase).toBeNull();
    expect(presetFace('carmesi', { phrase: false }).phrase).toBeNull();
    expect(presetFace('carmesi').phrase).toBe('RECUERDA POR QUÉ EMPEZASTE.');
  });
});

describe('tag lines follow the app language (never mixed)', () => {
  it('draws the default phrases and back line in the active language', () => {
    expect(presetFace('rose').phrase).toBe('LO QUE HACEMOS EN VIDA RESUENA EN LA ETERNIDAD.');
    expect(presetFace('rose').backLine).toBe('TU HISTORIA SIGUE VIVA');
    // Spanish app, server phrase still in English → Spanish default.
    expect(tagFaceFrom({ preset: 'carmesi', phrase: 'Remember why you started.' }).phrase).toBe('RECUERDA POR QUÉ EMPEZASTE.');
    setActiveLocale('en');
    expect(presetFace('rose').phrase).toBe('WHAT WE DO IN LIFE ECHOES IN ETERNITY.');
    expect(tagFaceFrom({ preset: 'grafito-oro', phrase: 'TERMINA LO QUE EMPEZASTE.', back_line: 'Tu historia sigue viva' })).toMatchObject({
      phrase: 'FINISH WHAT YOU STARTED.',
      backLine: 'YOUR STORY LIVES ON',
    });
  });

  it('re-localizes a face at render, keeping custom phrases as they are', () => {
    const face = presetFace('carbono-forjado');
    expect(localizeFace(face, 'en').phrase).toBe('EVERY MILE HAS A STORY.');
    expect(localizeFace(face, 'en').backLine).toBe('YOUR STORY LIVES ON');
    expect(localizeFace(face, 'es')).toBe(face);
    const custom = tagFaceFrom({ preset: 'rose', phrase: 'Corre por Ana', back_line: 'Siempre contigo' });
    expect(custom.phraseDefault).toBeNull();
    expect(localizeFace(custom, 'en')).toMatchObject({ phrase: 'CORRE POR ANA', backLine: 'SIEMPRE CONTIGO' });
  });

  it('recognizes any default phrase, in either language', () => {
    expect(defaultPhraseOf('every mile has a story')).toBe('carbono-forjado');
    expect(defaultPhraseOf('Recuerda por que empezaste')).toBe('carmesi');
    expect(defaultPhraseOf('Corre por Ana')).toBeNull();
  });
});

describe('tagFaceFrom — older payloads', () => {
  it('draws an old destination design as the default design (Grafito Oro, like the web)', () => {
    const face = tagFaceFrom(legacyDesign);
    expect(face.preset).toBe(DEFAULT_PRESET);
    expect(face.nameLine).toBe('GRAFITO ORO');
    expect(face.accent).toBe(TAG_PRESETS['grafito-oro'].accent);
    expect(face.disciplineLine).toBe('TRIATLÓN 2026');
    expect(face.monogramUrl).toBe(legacyDesign.monogram_url);
  });

  it('picks the design from the product/design name when there is no tag_design', () => {
    expect(tagFaceFrom(undefined, { name: 'Finisher Legacy Tag Carmesí' }).preset).toBe('carmesi');
    expect(tagFaceFrom(null, { name: 'Rosé' }).preset).toBe('rose');
    const face = tagFaceFrom(undefined, { name: 'Finisher Legacy Tag Cozumel', discipline: 'Running' });
    expect(face.backLine).toBe(DEFAULT_BACK_LINE);
    expect(face.disciplineLine).toBe('RUNNING');
    expect(face.phrase).toBe(TAG_PRESETS[face.preset].phrase.es);
  });

  it('treats an invalid design as absent', () => {
    expect(tagFaceFrom({ name_line: '' }, { name: 'Grafito' }).preset).toBe('grafito-oro');
    expect(tagFaceFrom({ ...legacyDesign, discipline_line: null }, { discipline: 'Running' }).disciplineLine).toBeNull();
  });
});

describe('presetIdFrom', () => {
  it('reads any spelling of the four designs', () => {
    expect(presetIdFrom('Carmesí')).toBe('carmesi');
    expect(presetIdFrom('ROSÉ')).toBe('rose');
    expect(presetIdFrom('grafito_oro')).toBe('grafito-oro');
    expect(presetIdFrom('forged-carbon')).toBe('carbono-forjado');
    expect(presetIdFrom('Veracruz')).toBeNull();
    expect(presetIdFrom(null)).toBeNull();
  });
});

describe('isTagProduct', () => {
  it('detects tags by type or by a valid tag_design', () => {
    expect(isTagProduct({ type: 'legacy_tag' })).toBe(true);
    expect(isTagProduct({ type: 'apparel', tag_design: legacyDesign })).toBe(true);
    expect(isTagProduct({ type: 'apparel', tag_design: { preset: 'rose' } })).toBe(true);
    expect(isTagProduct({ type: 'apparel', tag_design: null })).toBe(false);
    expect(isTagProduct({ type: 'equipment' })).toBe(false);
    expect(isTagProduct(undefined)).toBe(false);
  });
});

describe('tag helpers', () => {
  it('balances phrases like the printed piece', () => {
    expect(balanceLines('TU HISTORIA SIGUE VIVA')).toEqual(['TU HISTORIA', 'SIGUE VIVA']);
    expect(balanceLines('REMEMBER WHY YOU STARTED.')).toEqual(['REMEMBER WHY', 'YOU STARTED.']);
    expect(balanceLines('WHAT WE DO IN LIFE ECHOES IN ETERNITY.', 10)).toEqual(['WHAT WE DO', 'IN LIFE', 'ECHOES IN', 'ETERNITY.']);
    expect(balanceLines('FINISHER')).toEqual(['FINISHER']);
  });

  it('adds alpha to hex accents', () => {
    expect(withAlpha('#c9ae8b', 0.2)).toBe('#C9AE8B33');
    expect(withAlpha('#abc', 1)).toBe('#AABBCCFF');
    expect(withAlpha('nope', 0)).toBe(`${palette.gold.toUpperCase()}00`);
  });

  it('keeps the ≈1:2 chamfered body at every size', () => {
    for (const width of Object.values(TAG_WIDTHS)) {
      const g = tagGeometry(width);
      expect(g.bodyH / g.width).toBeCloseTo(2);
      expect(g.height).toBeCloseTo(g.loopH + g.bodyH);
      expect(g.slot.width).toBeLessThan(g.width);
      expect(g.strap.width).toBeLessThan(g.slot.width);
      expect(g.chamfer).toBeLessThan(g.width / 4);
    }
    expect(TAG_WIDTHS.sm).toBeLessThan(TAG_WIDTHS.lg);
  });
});
