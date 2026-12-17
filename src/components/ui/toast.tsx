import { CheckCircle2, TriangleAlert } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { GlassSurface } from '@/components/brand/glass-surface';

import { ACTION_TOAST_MS, useToastStore, type ToastTone } from '@/stores/toastStore';
import { colors, fontFamily, radius, spacing } from '@/theme/tokens';
import { haptics } from '@/utils/haptics';
import { PressableScale } from '@/components/motion/pressable-scale';

const AUTO_DISMISS_MS = 2600;

const ICONS: Record<ToastTone, typeof CheckCircle2 | null> = {
  default: null,
  success: CheckCircle2,
  destructive: TriangleAlert,
};

const ICON_COLORS: Record<ToastTone, string> = {
  default: colors.foreground,
  success: colors.success,
  destructive: colors.destructive,
};

/** Mounted once at the root — a single toast at a time, auto-dismissing (AGENTS.md §114). */
export function ToastHost() {
  const toast = useToastStore((state) => state.toast);
  const dismiss = useToastStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(dismiss, toast.action ? ACTION_TOAST_MS : AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  if (!toast) return null;

  const Icon = ICONS[toast.tone];
  const action = toast.action;

  return (
    <Animated.View
      key={toast.id}
      entering={FadeInDown.duration(220)}
      exiting={FadeOutDown.duration(180)}
      pointerEvents={action ? 'box-none' : 'none'}
      accessibilityLiveRegion="polite"
      style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: insets.bottom + 84 }}>
      <GlassSurface rounded={false} intensity={60} style={{ borderRadius: radius.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: action ? spacing.xxs : spacing.sm, paddingLeft: spacing.md, paddingRight: action ? spacing.xs : spacing.md }}>
          {Icon ? <Icon color={ICON_COLORS[toast.tone]} size={18} /> : null}
          <AppText variant="bodyStrong" style={{ flex: 1, paddingVertical: action ? spacing.xs : 0 }} numberOfLines={2}>
            {toast.message}
          </AppText>
          {action ? (
            <PressableScale dim scaleTo={0.97}
              onPress={() => {
                haptics.selection();
                dismiss();
                action.onPress();
              }}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              hitSlop={8}
              style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: radius.md, backgroundColor: 'transparent' }}>
              <AppText style={{ fontFamily: fontFamily.bold, fontSize: 15, color: colors.accent }}>{action.label}</AppText>
            </PressableScale>
          ) : null}
        </View>
      </GlassSurface>
    </Animated.View>
  );
}
