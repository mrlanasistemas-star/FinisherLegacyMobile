import { Image } from 'expo-image';
import { memo } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Pattern, Rect, Stop } from 'react-native-svg';

import { METAL_STOPS, TAP_LINE, balanceLines, localizeFace, tagLanguage, type TagFace } from '@/features/commerce/tag-design';
import { useI18n } from '@/i18n';
import { fontFamily } from '@/theme/tokens';

import { BODY, CHAMFER, DEPTH, INNER_PATH, LOOP, OUTER_PATH, PAD, SLOT, SLOT_PATH, STRAP_W, VIEW_W } from './tag-art';
import { MONOGRAM_RATIO, TAG_WIDTHS, octagonPath, tagGeometry, type TagGeometry, type TagSide, type TagSize } from './tag-geometry';
import { TagSheen } from './TagSheen';

const MONOGRAM = require('@/assets/images/brand/fl-monograma.png');
export { TAG_WIDTHS, tagGeometry, type TagSide, type TagSize } from './tag-geometry';

const W = VIEW_W;

/** Phrase ink: warm metallic gold, as printed on the four designs. */
const INK = '#E8C597';
const INK_SOFT = '#D9B486';

interface TagRenderProps {
  face: TagFace;
  side?: TagSide;
  size?: TagSize;
  /** Explicit body width; overrides `size`. */
  width?: number;
  /** Contact shadow under the body (off for flat thumbnails). */
  shadow?: boolean;
  /** Specular sweep position (−1…1) driven on the UI thread; omit for a static tag. */
  sheen?: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
}

/**
 * The Finisher Legacy Tag, drawn (2026-12 piece): ≈1:2 rigid PVC card with
 * chamfered corners and a thin polished metal rim (rose gold, or silver on
 * Carbono Forjado), a carbon print with the design's bands, a horizontal
 * slot threaded by a flat black woven strap, and
 * - front: metallic FL monogram, the gold condensed italic phrase,
 *   "FINISHER LEGACY" and the NFC wave — or, without a phrase, the
 *   "ACERCA TU CELULAR" / "TAP NFC" variant;
 * Every printed line follows the app's language (never mixed): default
 * phrases are redrawn in it, a custom phrase is shown as it came.
 * - back: the same print, monogram, the back phrase and the NFC mark.
 * One static SVG per face (no per-frame work); the optional sheen overlay
 * is the only animated layer. No QR anywhere — the tag opens by NFC.
 */
export const TagRender = memo(function TagRender({ face: rawFace, side = 'front', size = 'md', width, shadow = true, sheen, style }: TagRenderProps) {
  const { t, locale } = useI18n();
  const face = localizeFace(rawFace, locale);
  const g = tagGeometry(width ?? TAG_WIDTHS[size]);
  const label =
    side === 'front'
      ? face.disciplineLine
        ? t('Finisher Legacy Tag {name}, {discipline}', { name: face.nameLine, discipline: face.disciplineLine })
        : t('Finisher Legacy Tag {name}', { name: face.nameLine })
      : t('Reverso del Finisher Legacy Tag: {line}. Se abre con NFC.', { line: face.backLine });

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[{ width: g.width, height: g.height }, style]}>
      <TagBody face={face} g={g} shadow={shadow} />
      <View pointerEvents="none" style={{ position: 'absolute', top: g.loopH, left: 0, width: g.width, height: g.bodyH }}>
        {side === 'front' ? <FrontInk face={face} g={g} tapLine={TAP_LINE[tagLanguage(locale)]} /> : <BackInk face={face} g={g} />}
      </View>
      {sheen ? <TagSheen progress={sheen} g={g} metal={face.metal} /> : null}
    </View>
  );
});

/** Strap, metal rim, print, slot and gloss — static SVG in drawing units. */
const TagBody = memo(function TagBody({ face, g, shadow }: { face: TagFace; g: TagGeometry; shadow: boolean }) {
  const metal = METAL_STOPS[face.metal];
  const id = `${face.preset}-${face.metal}`;
  const detailed = g.width >= 48;
  return (
    <Svg width={g.width} height={g.height + PAD * g.u} viewBox={`0 0 ${W} ${LOOP + BODY + PAD}`} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id={`fl-metal-${face.metal}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={metal[0]} />
          <Stop offset="0.35" stopColor={metal[1]} />
          <Stop offset="0.6" stopColor={metal[2]} />
          <Stop offset="1" stopColor={metal[3]} />
        </LinearGradient>
        <LinearGradient id={`fl-print-${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={face.colors.base[0]} />
          <Stop offset="1" stopColor={face.colors.base[1]} />
        </LinearGradient>
        <LinearGradient id={`fl-band-${id}`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={face.colors.band} />
          <Stop offset="0.6" stopColor={face.colors.bandLight} />
          <Stop offset="1" stopColor={face.colors.band} />
        </LinearGradient>
        <LinearGradient id="fl-strap" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#050506" />
          <Stop offset="0.18" stopColor="#1D1D20" />
          <Stop offset="0.5" stopColor="#141416" />
          <Stop offset="0.82" stopColor="#1D1D20" />
          <Stop offset="1" stopColor="#050506" />
        </LinearGradient>
        <LinearGradient id="fl-gloss" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
          <Stop offset="0.38" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="0.8" stopColor="#FFFFFF" stopOpacity={0} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0.06} />
        </LinearGradient>
        {detailed ? (
          <Pattern id={`fl-weave-${id}`} patternUnits="userSpaceOnUse" width={3.4} height={3.4} patternTransform="rotate(-38)">
            <Rect x={0} y={0} width={1.5} height={3.4} fill={face.colors.weave} fillOpacity={0.55} />
          </Pattern>
        ) : null}
        {detailed ? (
          <Pattern id="fl-webbing" patternUnits="userSpaceOnUse" width={2} height={1.6}>
            <Rect x={0} y={0} width={2} height={0.55} fill="#FFFFFF" fillOpacity={0.07} />
          </Pattern>
        ) : null}
        <ClipPath id="fl-inner">
          <Path d={INNER_PATH} />
        </ClipPath>
      </Defs>

      {/* Contact shadow + PVC edge: the piece has thickness. */}
      {shadow ? (
        <>
          <Path d={octagonPath(3, LOOP + 5, W - 6, BODY, CHAMFER)} fill="#000000" fillOpacity={0.1} />
          <Path d={octagonPath(1.5, LOOP + 3.5, W - 3, BODY, CHAMFER)} fill="#000000" fillOpacity={0.12} />
        </>
      ) : null}
      <Path d={octagonPath(0.4, LOOP + DEPTH, W - 0.8, BODY, CHAMFER)} fill={metal[3]} />

      {/* Polished metal rim. */}
      <Path d={OUTER_PATH} fill={`url(#fl-metal-${face.metal})`} />

      {/* Print. */}
      <Path d={INNER_PATH} fill={`url(#fl-print-${id})`} />
      <G clipPath="url(#fl-inner)">
        {face.pattern === 'forged_carbon' ? (
          <ForgedCarbon />
        ) : detailed ? (
          <Rect x={0} y={LOOP} width={W} height={BODY} fill={`url(#fl-weave-${id})`} />
        ) : null}
        <Bands face={face} id={id} />
        <Rect x={0} y={LOOP} width={W} height={BODY} fill="url(#fl-gloss)" />
      </G>
      {/* Inner bevel + rim highlight. */}
      <Path d={INNER_PATH} fill="none" stroke="#000000" strokeOpacity={0.55} strokeWidth={0.7} />
      <Path d={OUTER_PATH} fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={0.5} />

      {/* Slot: dark opening with a polished lip. */}
      <Path d={SLOT_PATH} fill="#050505" stroke={metal[0]} strokeWidth={0.6} />

      {/* Flat woven strap: rises from behind, folds over the top edge into the slot. */}
      <Strap detailed={detailed} />
    </Svg>
  );
});

function Strap({ detailed }: { detailed: boolean }) {
  const x = (W - STRAP_W) / 2;
  const end = SLOT.y + SLOT.h * 0.62;
  const d = `M ${x} ${end} L ${x} 7 Q ${x} 1 ${x + 6} 1 L ${x + STRAP_W - 6} 1 Q ${x + STRAP_W} 1 ${x + STRAP_W} 7 L ${x + STRAP_W} ${end} Z`;
  return (
    <>
      <Path d={d} fill="url(#fl-strap)" />
      {detailed ? <Path d={d} fill="url(#fl-webbing)" /> : null}
      {/* Selvedge stitch lines, the fold over the top edge and the shade where it enters the slot. */}
      <Line x1={x + 1.6} y1={6} x2={x + 1.6} y2={end - 1} stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={0.4} />
      <Line x1={x + STRAP_W - 1.6} y1={6} x2={x + STRAP_W - 1.6} y2={end - 1} stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={0.4} />
      <Rect x={x} y={LOOP - 1.2} width={STRAP_W} height={2.4} fill="#000000" fillOpacity={0.45} />
      <Rect x={x} y={end - 1.4} width={STRAP_W} height={1.4} fill="#000000" fillOpacity={0.6} />
    </>
  );
}

/** The design's printed bands, in body coordinates (clipped to the print). */
function Bands({ face, id }: { face: TagFace; id: string }) {
  const y = (k: number) => LOOP + BODY * k;
  const line = METAL_STOPS[face.metal][0];
  switch (face.preset) {
    case 'carmesi':
      return (
        <>
          <Path d={`M 0 ${y(0)} L ${W * 0.95} ${y(0)} Q ${W * 0.45} ${y(0.09)} 0 ${y(0.3)} Z`} fill={face.colors.bandLight} fillOpacity={0.32} />
          <Path d={`M 0 ${y(0.64)} L ${W} ${y(0.46)} L ${W} ${y(0.52)} L 0 ${y(0.72)} Z`} fill={`url(#fl-band-${id})`} fillOpacity={0.55} />
          <Path d={`M 0 ${y(0.72)} L ${W} ${y(0.52)} L ${W} ${y(1)} L 0 ${y(1)} Z`} fill="#000000" fillOpacity={0.26} />
          <Line x1={0} y1={y(0.64)} x2={W} y2={y(0.46)} stroke={line} strokeWidth={0.9} />
        </>
      );
    case 'rose':
      return (
        <>
          <Path d={`M 0 ${y(0)} L ${W * 0.44} ${y(0)} L 0 ${y(0.21)} Z`} fill={`url(#fl-band-${id})`} />
          <Path d={`M 0 ${y(0.64)} L ${W} ${y(0.47)} L ${W} ${y(0.53)} L 0 ${y(0.7)} Z`} fill={`url(#fl-band-${id})`} />
          <Path d={`M 0 ${y(0.7)} L ${W} ${y(0.53)} L ${W} ${y(1)} L 0 ${y(1)} Z`} fill="#000000" fillOpacity={0.3} />
          <Line x1={0} y1={y(0.715)} x2={W} y2={y(0.545)} stroke={line} strokeWidth={0.7} />
        </>
      );
    case 'grafito-oro':
      return (
        <>
          <Path d={`M ${W * 0.84} ${y(0.2)} L ${W} ${y(0.1)} L ${W} ${y(0.74)} L ${W * 0.78} ${y(0.92)} L ${W * 0.9} ${y(0.5)} Z`} fill={`url(#fl-band-${id})`} />
          <Path d={`M 0 ${y(0.63)} L ${W * 0.86} ${y(0.47)} L ${W} ${y(0.47)} L ${W} ${y(1)} L 0 ${y(1)} Z`} fill="#000000" fillOpacity={0.3} />
          <Line x1={0} y1={y(0.63)} x2={W * 0.86} y2={y(0.47)} stroke={face.colors.bandLight} strokeWidth={0.8} />
        </>
      );
    case 'carbono-forjado':
    default: {
      const step = `M 0 ${y(0.7)} L ${W * 0.36} ${y(0.62)} L ${W * 0.46} ${y(0.56)} L ${W} ${y(0.5)}`;
      return (
        <>
          <Path d={`${step} L ${W} ${y(1)} L 0 ${y(1)} Z`} fill={face.colors.band} fillOpacity={0.94} />
          <Path d={step} fill="none" stroke={face.colors.bandLight} strokeWidth={0.9} />
        </>
      );
    }
  }
}

/** Forged-carbon flakes: a fixed, seeded scatter (same on every render). */
const FLAKES = (() => {
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const tones = ['#4A4A52', '#2C2C31', '#5A5A63', '#1C1C20'];
  return Array.from({ length: 34 }, (_, i) => {
    const cx = rand() * W;
    const cy = LOOP + rand() * BODY * 0.72;
    const w = 8 + rand() * 14;
    const h = 3 + rand() * 5;
    const a = rand() * Math.PI;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const skew = (rand() - 0.5) * 4;
    const pts = [
      [cx - dx * w * 0.5 - dy * h * 0.5, cy - dy * w * 0.5 + dx * h * 0.5],
      [cx + dx * w * 0.5 - dy * h * 0.5 + skew, cy + dy * w * 0.5 + dx * h * 0.5],
      [cx + dx * w * 0.5 + dy * h * 0.5, cy + dy * w * 0.5 - dx * h * 0.5 + skew],
      [cx - dx * w * 0.5 + dy * h * 0.5 - skew, cy - dy * w * 0.5 - dx * h * 0.5],
    ];
    return { d: `M ${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L ')} Z`, fill: tones[i % tones.length], opacity: 0.55 + rand() * 0.4 };
  });
})();

function ForgedCarbon() {
  return (
    <>
      {FLAKES.map((flake, i) => (
        <Path key={i} d={flake.d} fill={flake.fill} fillOpacity={flake.opacity} />
      ))}
    </>
  );
}

function Monogram({ face, width, opacity = 1 }: { face: TagFace; width: number; opacity?: number }) {
  return (
    <Image
      source={face.monogramUrl ? { uri: face.monogramUrl } : MONOGRAM}
      placeholder={MONOGRAM}
      placeholderContentFit="contain"
      style={{ width, height: width * MONOGRAM_RATIO, opacity }}
      contentFit="contain"
      cachePolicy="memory-disk"
      accessible={false}
    />
  );
}

const inkShadow = (u: number) => ({
  textShadowColor: 'rgba(0,0,0,0.65)',
  textShadowOffset: { width: 0, height: Math.max(0.5, 0.5 * u) },
  textShadowRadius: Math.max(0.5, 0.8 * u),
});

/** Drawing units across the print available to a centered line. */
const LINE_W = W - 8;
/** Montserrat caps: average advance per character, in ems. */
const CAP_EM = 0.72;

function SpacedCaps({ text, u, top, size: base = 5.2 }: { text: string; u: number; top: number; size?: number }) {
  // Longer lines ("ACERCA TU CELULAR") shrink type and tracking together so nothing is cut.
  const fit = Math.min(1, LINE_W / (text.length * (CAP_EM * base + 1.5)));
  const size = base * fit;
  return (
    <Text
      allowFontScaling={false}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      style={{
        position: 'absolute',
        top,
        left: 4 * u,
        right: 4 * u,
        textAlign: 'center',
        fontFamily: fontFamily.headingSemibold,
        fontSize: size * u,
        letterSpacing: 1.5 * fit * u,
        color: INK_SOFT,
        includeFontPadding: false,
        ...inkShadow(u),
      }}>
      {text}
    </Text>
  );
}

/**
 * Sets a phrase like the printed piece: 2 lines for short phrases, up to 4
 * for long ones (the Spanish phrases run longer), and a type size that
 * fits the longest line across the print.
 */
function phraseLayout(phrase: string | null): { lines: string[]; size: number; lineHeight: number } {
  if (!phrase) return { lines: [], size: 0, lineHeight: 0 };
  const lines = balanceLines(phrase, phrase.length <= 28 ? 14 : Math.max(12, Math.ceil(phrase.length / 4)));
  const base = lines.length <= 2 ? 10.6 : lines.length === 3 ? 9.4 : 8.4;
  const longest = Math.max(...lines.map((line) => line.length));
  const size = Math.min(base, (W - 16) / (longest * CAP_EM));
  // Accented capitals (É, Ó) need headroom or Android clips them.
  const accented = /[À-ÖØ-Þ]/.test(phrase);
  return { lines, size, lineHeight: size * (accented ? 1.26 : 1.12) };
}

function FrontInk({ face, g, tapLine }: { face: TagFace; g: TagGeometry; tapLine: string }) {
  const { u, bodyH } = g;
  const tiny = g.width < 60;
  const { lines, size: phraseSize, lineHeight } = phraseLayout(face.phrase);
  return (
    <>
      <View style={{ position: 'absolute', top: bodyH * 0.19, left: 0, right: 0, alignItems: 'center' }}>
        <Monogram face={face} width={g.monogram.width} />
      </View>
      {tiny ? null : face.phrase ? (
        <>
          <View style={{ position: 'absolute', top: bodyH * 0.33, left: 8 * u, right: 8 * u, alignItems: 'center', transform: [{ skewX: '-9deg' }] }}>
            {lines.map((line, index) => (
              <Text
                key={`${index}-${line}`}
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                style={{
                  fontFamily: fontFamily.headingBlack,
                  fontSize: phraseSize * u,
                  lineHeight: lineHeight * u,
                  letterSpacing: 0.2 * u,
                  color: INK,
                  textAlign: 'center',
                  includeFontPadding: false,
                  ...inkShadow(u),
                }}>
                {line}
              </Text>
            ))}
          </View>
          <View style={{ position: 'absolute', top: bodyH * 0.72, right: 12 * u }}>
            <Monogram face={face} width={g.monogram.width * 0.62} opacity={0.12} />
          </View>
          <SpacedCaps text="FINISHER LEGACY" u={u} top={bodyH * 0.825} />
          <View style={{ position: 'absolute', top: bodyH * 0.875, left: 0, right: 0, alignItems: 'center' }}>
            <NfcMark size={11 * u} />
          </View>
        </>
      ) : (
        <>
          <View style={{ position: 'absolute', top: bodyH * 0.67, left: 0, right: 0, alignItems: 'center' }}>
            <NfcMark size={12 * u} />
          </View>
          <SpacedCaps text={tapLine} u={u} top={bodyH * 0.75} size={5.6} />
          <View style={{ position: 'absolute', top: bodyH * 0.795, alignSelf: 'center', width: 10 * u, height: Math.max(0.6, 0.5 * u), backgroundColor: INK_SOFT }} />
        </>
      )}
    </>
  );
}

function BackInk({ face, g }: { face: TagFace; g: TagGeometry }) {
  const { u, bodyH } = g;
  if (g.width < 60) {
    return (
      <View style={{ position: 'absolute', top: bodyH * 0.3, left: 0, right: 0, alignItems: 'center' }}>
        <Monogram face={face} width={g.monogram.width} />
      </View>
    );
  }
  const lines = balanceLines(face.backLine);
  return (
    <>
      <View style={{ position: 'absolute', top: bodyH * 0.24, left: 8 * u, right: 8 * u, alignItems: 'center' }}>
        <Monogram face={face} width={g.monogram.width * 0.9} />
        <View style={{ height: 6 * u }} />
        <View style={{ width: 14 * u, height: Math.max(0.6, 0.55 * u), backgroundColor: INK_SOFT }} />
        <View style={{ height: 6 * u }} />
        {lines.map((line, index) => (
          <Text
            key={`${index}-${line}`}
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={{ fontFamily: fontFamily.semibold, fontSize: 5.6 * u, lineHeight: 8.6 * u, letterSpacing: 2 * u, color: INK, textAlign: 'center', ...inkShadow(u) }}>
            {line}
          </Text>
        ))}
      </View>
      <SpacedCaps text="FINISHER LEGACY" u={u} top={bodyH * 0.8} />
      <View style={{ position: 'absolute', top: bodyH * 0.86, left: 0, right: 0, alignItems: 'center' }}>
        <NfcMark size={12 * u} />
      </View>
    </>
  );
}

/** "•)))" — the contactless mark printed on the piece. */
function NfcMark({ size }: { size: number }) {
  const stroke = (Math.max(0.8, size * 0.08) * 24) / size;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={5} cy={12} r={1.6} fill={INK} />
      <Path d="M9 8.5a5 5 0 0 1 0 7" stroke={INK} strokeWidth={stroke} strokeLinecap="round" fill="none" />
      <Path d="M12.5 5.5a9 9 0 0 1 0 13" stroke={INK} strokeWidth={stroke} strokeLinecap="round" fill="none" />
      <Path d="M16 2.5a13 13 0 0 1 0 19" stroke={INK} strokeWidth={stroke} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
