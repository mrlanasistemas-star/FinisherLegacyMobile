import { Image } from 'expo-image';
import { Check, Link2, Sparkles, Ticket, UserRound, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { PressableScale } from '@/components/motion/pressable-scale';
import { Chip } from '@/components/ui/chip';
import { HOLDER_NAME_MAX, normalizeInviteToken, type LinkChoice, type LinkChoiceProblem } from '@/features/nfc/link-mode';
import { useLinkableStories, useLinkInvitePreview } from '@/features/nfc/use-tag-links';
import { useI18n, type Translate } from '@/i18n';
import type { LinkableStory, LinkMode } from '@/schemas/tag-link';
import { colors, fontFamily, radius, spacing } from '@/theme/tokens';

const LAYOUT = LinearTransition.springify().damping(22).stiffness(220);

interface ModeOption {
  mode: LinkMode;
  icon: LucideIcon;
  title: string;
  hint: string;
}

function modeOptions(t: Translate): ModeOption[] {
  return [
    { mode: 'new', icon: Sparkles, title: t('Crear un recuerdo nuevo'), hint: t('Esta tarjeta empieza su propia historia.') },
    { mode: 'link_story', icon: Link2, title: t('Encadenar a una de mis medallas'), hint: t('Abrirá el mismo recuerdo que tus otras tarjetas.') },
    { mode: 'link_invite', icon: Ticket, title: t('Tengo un código de invitación'), hint: t('Alguien te compartió su recuerdo para encadenar esta tarjeta.') },
    { mode: 'link_profile', icon: UserRound, title: t('Encadenar a mi perfil'), hint: t('Abrirá tu perfil de atleta con todas tus medallas.') },
  ];
}

/** Quick picks for "¿Para quién es esta tarjeta?". */
function holderSuggestions(t: Translate): string[] {
  return [t('Papá'), t('Mamá'), t('Abuelo'), t('Abuela'), t('Tío'), t('Tía'), t('Hermano'), t('Hermana')];
}

export function problemCopy(problem: LinkChoiceProblem, t: Translate): string | null {
  if (problem === 'story_required') return t('Elige la medalla a la que quieres encadenar esta tarjeta.');
  if (problem === 'invite_required') return t('Pega el código o el enlace de invitación que te enviaron.');
  return null;
}

/**
 * "¿Qué abrirá esta tarjeta?" — between the activation code and the NFC
 * write. Several cards of the same medal (Dad's, an uncle's…) can open one
 * memory: the person picks a new memory, one of theirs, an invite, or
 * their profile, and who the card is for. Never a "duplicate" error.
 */
export function LinkChoiceStep({ choice, onChange, problem }: { choice: LinkChoice; onChange: (next: LinkChoice) => void; problem: LinkChoiceProblem }) {
  const { t } = useI18n();
  const set = (patch: Partial<LinkChoice>) => onChange({ ...choice, ...patch });

  return (
    <>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title" accessibilityRole="header">
          {t('¿Qué abrirá esta tarjeta?')}
        </AppText>
        <AppText variant="body" tone="muted">
          {t('Puedes tener varias tarjetas de la misma medalla: una para ti, otra para tu papá, tu tío… Todas abren el mismo recuerdo.')}
        </AppText>
      </View>

      <View accessibilityRole="radiogroup" style={{ gap: spacing.xs }}>
        {modeOptions(t).map((option, index) => {
          const selected = choice.mode === option.mode;
          return (
            <Animated.View key={option.mode} entering={FadeInDown.delay(40 * index).springify().damping(20)} layout={LAYOUT}>
              <PressableScale
                onPress={() => set({ mode: option.mode })}
                scaleTo={0.98}
                haptic="selection"
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={option.title}
                accessibilityHint={option.hint}
                style={[styles.option, selected && styles.optionSelected]}>
                <View style={[styles.optionIcon, selected && { backgroundColor: colors.black }]}>
                  <option.icon size={18} color={selected ? colors.gold : colors.accent} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="bodyStrong">{option.title}</AppText>
                  <AppText variant="caption" tone="muted">
                    {option.hint}
                  </AppText>
                </View>
                <View style={[styles.radio, selected && styles.radioOn]}>{selected ? <Check size={13} color={colors.gold} strokeWidth={3} /> : null}</View>
              </PressableScale>
              {selected && option.mode === 'link_story' ? (
                <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} layout={LAYOUT} style={{ marginTop: spacing.xs }}>
                  <StoryPicker selected={choice.storyPublicId} onSelect={(story) => set({ storyPublicId: story.public_id, storyTitle: storyTitle(story, t) })} />
                </Animated.View>
              ) : null}
              {selected && option.mode === 'link_invite' ? (
                <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} layout={LAYOUT} style={{ marginTop: spacing.xs }}>
                  <TextInput
                    value={choice.inviteToken}
                    onChangeText={(value) => set({ inviteToken: value })}
                    placeholder={t('Código o enlace de invitación')}
                    placeholderTextColor={colors.subtle}
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                    keyboardType={Platform.OS === 'ios' ? 'url' : 'default'}
                    accessibilityLabel={t('Código o enlace de invitación')}
                    style={styles.input}
                  />
                  <InvitePreview token={normalizeInviteToken(choice.inviteToken)} onTitle={(title) => title !== choice.storyTitle && set({ storyTitle: title })} />
                </Animated.View>
              ) : null}
            </Animated.View>
          );
        })}
      </View>

      <Animated.View layout={LAYOUT} style={{ gap: spacing.xs }}>
        <AppText variant="caption" tone="muted" style={{ fontFamily: fontFamily.semibold }}>
          {t('¿Para quién es esta tarjeta?')}
        </AppText>
        <TextInput
          value={choice.holderName}
          onChangeText={(value) => set({ holderName: value })}
          placeholder={t('Ej. Papá, Tío Juan (opcional)')}
          placeholderTextColor={colors.subtle}
          maxLength={HOLDER_NAME_MAX}
          autoCapitalize="words"
          returnKeyType="done"
          accessibilityLabel={t('¿Para quién es esta tarjeta?')}
          style={styles.input}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {holderSuggestions(t).map((name) => (
            <Chip key={name} label={name} selected={choice.holderName.trim() === name} onPress={() => set({ holderName: name })} />
          ))}
        </View>
      </Animated.View>

      {problem ? (
        <AppText variant="caption" tone="destructive" accessibilityLiveRegion="polite">
          {problemCopy(problem, t)}
        </AppText>
      ) : null}
    </>
  );
}

/** What the pasted invite opens ("«Mi primer maratón» · de Ana"), or why it can't be used. */
function InvitePreview({ token, onTitle }: { token: string | null; onTitle: (title: string | null) => void }) {
  const { t } = useI18n();
  const preview = useLinkInvitePreview(token);
  const title = preview.data?.story_title?.trim() || preview.data?.title?.trim() || null;
  const valid = preview.data?.valid === true;

  useEffect(() => {
    if (valid) onTitle(title);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the invite itself changes
  }, [valid, title]);

  if (!token) return null;
  if (preview.isPending) {
    return (
      <View style={[styles.inviteRow, { backgroundColor: colors.surfaceMuted }]}>
        <ActivityIndicator size="small" color={colors.accent} />
        <AppText variant="caption" tone="muted">
          {t('Revisando la invitación…')}
        </AppText>
      </View>
    );
  }
  if (!valid) {
    return (
      <View style={[styles.inviteRow, { backgroundColor: colors.destructiveWash }]}>
        <AppText variant="caption" tone="destructive" style={{ flex: 1 }}>
          {preview.error?.message || t('Esta invitación ya no está disponible')}
        </AppText>
      </View>
    );
  }
  const owner = preview.data?.owner_first_name?.trim();
  return (
    <Animated.View entering={FadeIn.duration(200)} style={[styles.inviteRow, { backgroundColor: colors.goldWash }]}>
      <Check size={16} color={colors.accent} strokeWidth={2.6} />
      <AppText variant="caption" numberOfLines={2} style={{ flex: 1, color: colors.foreground }}>
        {owner ? t('Abrirá «{title}», de {owner}', { title: title ?? t('un recuerdo'), owner }) : t('Abrirá «{title}»', { title: title ?? t('un recuerdo') })}
      </AppText>
    </Animated.View>
  );
}

export function storyTitle(story: LinkableStory, t: Translate): string {
  return story.title || story.event_name || story.race_name || t('Mi recuerdo');
}

function StoryPicker({ selected, onSelect }: { selected: string | null; onSelect: (story: LinkableStory) => void }) {
  const { t, tc } = useI18n();
  const stories = useLinkableStories();
  const [showAll, setShowAll] = useState(false);

  if (stories.isPending) {
    return (
      <View style={[styles.pickerState, { flexDirection: 'row', gap: spacing.xs }]}>
        <ActivityIndicator color={colors.accent} />
        <AppText variant="caption" tone="muted">
          {t('Cargando tus medallas…')}
        </AppText>
      </View>
    );
  }
  if (stories.isError) {
    return (
      <PressableScale onPress={() => void stories.refetch()} accessibilityRole="button" style={styles.pickerState}>
        <AppText variant="caption" tone="destructive">
          {t('No pudimos cargar tus medallas. Toca para reintentar.')}
        </AppText>
      </PressableScale>
    );
  }
  const list = stories.data ?? [];
  if (list.length === 0) {
    return (
      <View style={styles.pickerState}>
        <AppText variant="caption" tone="muted">
          {t('Aún no tienes medallas con recuerdo. Elige «Crear un recuerdo nuevo» para la primera tarjeta.')}
        </AppText>
      </View>
    );
  }
  const visible = showAll ? list : list.slice(0, 4);

  return (
    <View style={{ gap: spacing.xs }}>
      {visible.map((story) => {
        const active = story.public_id === selected;
        const meta = [story.race_name && story.race_name !== story.title ? story.race_name : null, story.medal_label].filter(Boolean).join(' · ');
        const count = story.linked_cards_count ?? 0;
        return (
          <PressableScale
            key={story.public_id}
            onPress={() => onSelect(story)}
            scaleTo={0.98}
            haptic="selection"
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={storyTitle(story, t)}
            style={[styles.story, active && styles.optionSelected]}>
            {story.cover_url ? (
              <Image source={{ uri: story.cover_url }} style={styles.cover} contentFit="cover" transition={200} accessibilityIgnoresInvertColors />
            ) : (
              <View style={[styles.cover, { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.black }]}>
                <Link2 size={18} color={colors.gold} />
              </View>
            )}
            <View style={{ flex: 1, gap: 1 }}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {storyTitle(story, t)}
              </AppText>
              {meta ? (
                <AppText variant="caption" tone="muted" numberOfLines={1}>
                  {meta}
                </AppText>
              ) : null}
              <AppText variant="caption" style={{ color: colors.accent, fontFamily: fontFamily.semibold }}>
                {count > 0 ? tc('{count} tarjeta encadenada|{count} tarjetas encadenadas', count) : t('Sin tarjetas encadenadas')}
              </AppText>
            </View>
            {active ? <Check size={18} color={colors.black} strokeWidth={2.4} /> : null}
          </PressableScale>
        );
      })}
      {list.length > 4 && !showAll ? (
        <PressableScale onPress={() => setShowAll(true)} accessibilityRole="button" style={{ alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' }}>
          <AppText variant="caption" tone="accent" style={{ fontFamily: fontFamily.semibold }}>
            {t('Ver todas ({count})', { count: list.length })}
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  optionSelected: { borderColor: colors.black, borderWidth: 1.5 },
  optionIcon: { width: 38, height: 38, borderRadius: 11, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.goldWash },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.inputBorder, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: colors.black, borderColor: colors.black },
  story: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.card,
  },
  cover: { width: 52, height: 52, borderRadius: 10, borderCurve: 'continuous', backgroundColor: colors.surfaceMuted },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs, minHeight: 40, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.md },
  pickerState: { minHeight: 52, alignItems: 'center', justifyContent: 'center', padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceMuted },
  input: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.input,
    color: colors.foreground,
    fontFamily: fontFamily.regular,
    fontSize: 16,
  },
});
