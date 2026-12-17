import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Lock, Nfc, ShoppingCart, Tag, Trash2, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { FadeIn, FadeOutLeft, LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { removeCartItem } from '@/api/cart';
import { AppError } from '@/api/errors';
import { AppButton } from '@/components/app-button';
import { AppText } from '@/components/app-text';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FormInput } from '@/components/form-input';
import { BrandRefreshControl } from '@/components/motion/brand-refresh-control';
import { listEntering } from '@/components/motion/reveal';
import { Skeleton, SkeletonCartRow } from '@/components/skeleton';
import { InlineError } from '@/components/ui/inline-error';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { StickyFooter } from '@/components/ui/sticky-footer';
import { TopBar } from '@/components/ui/top-bar';
import { CartItemThumb } from '@/features/commerce/components/cart-item-thumb';
import { DEFAULT_MAX_QUANTITY, maxQuantityFor } from '@/features/commerce/variant-options';
import { useApplyCartCoupon, useCart, useRemoveCartCoupon, useUpdateCartItem } from '@/hooks/use-cart';
import { queryKeys } from '@/hooks/query-keys';
import { useResponsive } from '@/hooks/use-responsive';
import { useI18n } from '@/i18n';
import { ACTION_TOAST_MS, dismissToast, showToast } from '@/stores/toastStore';
import { colors, fontFamily, radius, shadows, spacing } from '@/theme/tokens';
import type { CartItem } from '@/types/models';
import { describeCommerceError } from '@/utils/commerce-errors';
import { haptics } from '@/utils/haptics';
import { formatMoney } from '@/utils/money';

/** Content never stretches edge to edge on big screens. */
const MAX_CONTENT_WIDTH = 640;

/**
 * The cart shows what the server computed — prices, discount, totals are
 * never recalculated here. Quantity at 1 turns the minus into a trash;
 * rows can also be swiped away.
 *
 * Removing a line can be undone: the row leaves at once, but the DELETE is
 * only sent when the "Deshacer" toast expires (or right before checkout /
 * when leaving the screen). The API can't faithfully re-create a line
 * (variant, Portarretrato design, cheer link…), so undo never re-adds —
 * it simply cancels the pending delete. While a delete is pending the
 * totals show a placeholder instead of a stale server number.
 */
export default function CartScreen() {
  const { t } = useI18n();
  const { data: cart, isPending, isError, error, refetch } = useCart();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion();
  const { isCompact } = useResponsive();
  const applyCoupon = useApplyCartCoupon();
  const removeCoupon = useRemoveCartCoupon();
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);

  async function handleApplyCoupon() {
    const code = couponCode.trim();
    if (!code) return;
    setCouponError(null);
    try {
      await applyCoupon.mutateAsync(code);
      setCouponCode('');
      showToast(t('Cupón aplicado.'), 'success');
    } catch (caught) {
      setCouponError(caught instanceof AppError ? describeCommerceError(caught) : t('No pudimos aplicar el cupón.'));
    }
  }

  // ----- Deferred removal (undo) -----
  const [pendingRemoval, setPendingRemoval] = useState<number[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const toastIds = useRef(new Map<number, number>());
  const [flushing, setFlushing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  function forget(id: number) {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    toastIds.current.delete(id);
  }

  function restore(id: number) {
    setPendingRemoval((current) => current.filter((pending) => pending !== id));
  }

  async function commitRemoval(id: number) {
    forget(id);
    try {
      // Straight to the API (no mutation haptic): the tap already got its
      // feedback when the row left, seconds ago.
      queryClient.setQueryData(queryKeys.cart, await removeCartItem(id));
    } catch (caught) {
      restore(id);
      showToast(caught instanceof AppError ? describeCommerceError(caught) : t('No pudimos actualizar tu carrito.'), 'destructive');
      throw caught;
    }
    restore(id);
  }

  function scheduleRemoval(item: CartItem) {
    if (timers.current.has(item.id)) return;
    haptics.light();
    setPendingRemoval((current) => [...current, item.id]);
    const toastId = showToast(t('Quitamos {name}.', { name: item.product_name }), 'default', {
      label: t('Deshacer'),
      onPress: () => {
        forget(item.id);
        restore(item.id);
      },
    });
    toastIds.current.set(item.id, toastId);
    timers.current.set(
      item.id,
      setTimeout(() => void commitRemoval(item.id).catch(() => {}), ACTION_TOAST_MS + 150),
    );
  }

  // Leaving the screen sends whatever is still waiting on its undo window.
  useEffect(() => {
    const pending = timers.current;
    const toasts = toastIds.current;
    return () => {
      pending.forEach((timer, id) => {
        clearTimeout(timer);
        const toastId = toasts.get(id);
        if (toastId !== undefined) dismissToast(toastId);
        removeCartItem(id)
          .then((fresh) => queryClient.setQueryData(queryKeys.cart, fresh))
          .catch(() => queryClient.invalidateQueries({ queryKey: queryKeys.cart }));
      });
      pending.clear();
    };
  }, [queryClient]);

  async function continueToCheckout() {
    const pending = [...timers.current.keys()];
    if (pending.length > 0) {
      setFlushing(true);
      pending.forEach((id) => {
        const toastId = toastIds.current.get(id);
        if (toastId !== undefined) dismissToast(toastId);
      });
      try {
        await Promise.all(pending.map((id) => commitRemoval(id)));
      } catch {
        return;
      } finally {
        setFlushing(false);
      }
    }
    router.push('/checkout');
  }

  async function onRefresh() {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }

  const items = cart?.items.filter((item) => !pendingRemoval.includes(item.id)) ?? [];
  const totalsPending = items.length !== (cart?.items.length ?? 0);
  const blockingItem = items.some((item) => !item.in_stock || !item.price_available);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const refreshControl = <BrandRefreshControl refreshing={refreshing} onRefresh={onRefresh} />;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <TopBar title={count > 0 ? t('Carrito ({count})', { count }) : t('Carrito')} />
      </View>

      {isPending ? (
        <View style={{ padding: spacing.lg, gap: spacing.lg, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }}>
          <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.hairline, overflow: 'hidden' }}>
            {[0, 1, 2].map((row) => (
              <SkeletonCartRow key={row} thumbWidth={isCompact ? 64 : 76} thumbHeight={isCompact ? 78 : 92} style={{ borderBottomWidth: row < 2 ? 1 : 0, borderBottomColor: colors.hairline }} />
            ))}
          </View>
          <Skeleton height={52} radius={14} />
        </View>
      ) : isError || !cart ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} refreshControl={refreshControl}>
          <ErrorState error={error} message={t('No pudimos cargar tu carrito.')} onRetry={refetch} />
        </ScrollView>
      ) : items.length === 0 ? (
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingBottom: spacing.xxl }} refreshControl={refreshControl}>
          <EmptyState
            icon={ShoppingCart}
            title={t('Tu carrito está vacío')}
            message={t('Equipo, gear y productos que se suman a tu historia.')}
            actionLabel={t('Ver colecciones')}
            onAction={() => router.replace('/store')}
          />
        </ScrollView>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl, width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} refreshControl={refreshControl}>
            <Animated.View
              layout={reduceMotion ? undefined : LinearTransition.springify().damping(22).stiffness(200)}
              style={{
                marginHorizontal: isCompact ? spacing.md : spacing.lg,
                marginTop: spacing.xs,
                backgroundColor: colors.card,
                borderRadius: radius.lg,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: colors.hairline,
                overflow: 'hidden',
                ...shadows.soft,
              }}>
              {items.map((item, index) => (
                <Animated.View
                  key={item.id}
                  entering={listEntering(index, reduceMotion)}
                  exiting={reduceMotion ? undefined : FadeOutLeft.duration(220)}
                  layout={reduceMotion ? undefined : LinearTransition.springify().damping(22).stiffness(200)}>
                  <CartRow item={item} last={index === items.length - 1} compact={isCompact} onRemove={() => scheduleRemoval(item)} />
                </Animated.View>
              ))}
            </Animated.View>

            <View style={{ paddingHorizontal: isCompact ? spacing.md : spacing.lg, marginTop: spacing.lg, gap: spacing.xs }}>
              <AppText variant="eyebrow" tone="subtle">{t('Cupón')}</AppText>
              {cart.coupon ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm }}>
                  <Tag size={18} color={colors.accent} />
                  <View style={{ flex: 1 }}>
                    <AppText style={{ fontFamily: fontFamily.semibold, color: colors.accent }}>{cart.coupon.code}</AppText>
                    <AppText variant="caption" tone="muted">
                      {cart.coupon.name}
                    </AppText>
                  </View>
                  <Pressable
                    onPress={() => removeCoupon.mutate()}
                    disabled={removeCoupon.isPending}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('Quitar cupón')}
                    style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <X color={colors.muted} size={18} />
                  </Pressable>
                </View>
              ) : (
                <FormInput
                  placeholder={t('Código de descuento')}
                  icon={Tag}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  value={couponCode}
                  onChangeText={(value) => {
                    setCouponCode(value);
                    setCouponError(null);
                  }}
                  onSubmitEditing={handleApplyCoupon}
                  returnKeyType="done"
                  error={couponError ?? undefined}
                  trailing={
                    couponCode.trim() ? (
                      <AppButton label={t('Aplicar')} size="sm" variant="ghost" fullWidth={false} loading={applyCoupon.isPending} onPress={handleApplyCoupon} />
                    ) : null
                  }
                />
              )}
            </View>

            <AppText variant="caption" style={{ color: colors.subtle, paddingHorizontal: isCompact ? spacing.md : spacing.lg, marginTop: spacing.md }}>
              {t('Los precios y el total los calcula nuestro sistema y se confirman al crear tu pedido.')}
            </AppText>
          </ScrollView>

          {/* Sticky summary — always visible while the list scrolls. Server-computed values only. */}
          <StickyFooter>
            <View style={{ width: '100%', maxWidth: MAX_CONTENT_WIDTH - spacing.lg * 2, alignSelf: 'center', gap: spacing.xs }}>
            {totalsPending ? (
              <Animated.View entering={FadeIn.duration(160)} style={{ gap: 8, paddingBottom: spacing.xs }} accessible accessibilityLabel={t('Actualizando el total…')}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText style={{ fontFamily: fontFamily.regular, fontSize: 15, color: colors.muted }}>{t('Actualizando el total…')}</AppText>
                  <Skeleton width={72} height={14} />
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 18, color: colors.foreground }}>{t('Total')}</AppText>
                  <Skeleton width={104} height={20} />
                </View>
              </Animated.View>
            ) : (
            <Animated.View entering={FadeIn.duration(200)} style={{ gap: 4, paddingBottom: spacing.xs }} accessible accessibilityLabel={
                cart.discount_minor > 0
                  ? t('Resumen. Subtotal {subtotal}, descuento {discount}, total {total}', {
                      subtotal: formatMoney(cart.subtotal_minor, cart.currency),
                      discount: formatMoney(cart.discount_minor, cart.currency),
                      total: formatMoney(cart.total_minor, cart.currency),
                    })
                  : t('Resumen. Subtotal {subtotal}, total {total}', {
                      subtotal: formatMoney(cart.subtotal_minor, cart.currency),
                      total: formatMoney(cart.total_minor, cart.currency),
                    })
              }>
              <TotalRow label={t('Subtotal')} value={formatMoney(cart.subtotal_minor, cart.currency)} />
              {cart.discount_minor > 0 ? <TotalRow label={cart.coupon ? t('Descuento · {code}', { code: cart.coupon.code }) : t('Descuento')} value={`−${formatMoney(cart.discount_minor, cart.currency)}`} gold /> : null}
              <TotalRow label={t('Total')} value={formatMoney(cart.total_minor, cart.currency)} strong />
            </Animated.View>
            )}
            {blockingItem ? <InlineError message={t('Quita o actualiza los productos marcados para continuar.')} /> : null}
            <AppButton label={t('Continuar al pago')} icon={Lock} onPress={continueToCheckout} loading={flushing} disabled={blockingItem || flushing} />
            </View>
          </StickyFooter>
        </>
      )}
    </SafeAreaView>
  );
}

function CartRow({ item, last, compact, onRemove }: { item: CartItem; last: boolean; compact: boolean; onRemove: () => void }) {
  const { t } = useI18n();
  const updateItem = useUpdateCartItem();
  const busy = updateItem.isPending;

  function onError(error: unknown) {
    showToast(error instanceof AppError ? describeCommerceError(error) : t('No pudimos actualizar tu carrito.'), 'destructive');
  }

  // Stock-limited: the server's cap when it sends one; the server
  // revalidates every change anyway (422 → toast).
  const maxQuantity = maxQuantityFor(item);
  const atMax = item.quantity >= maxQuantity;
  const sizeColor = [item.color, item.size ? t('Talla {size}', { size: item.size }) : null].filter(Boolean) as string[];
  // A Portarretrato line names the design it will be printed with.
  const portrait = item.portrait_design ? t('Diseño: {name}', { name: item.portrait_design.title || item.portrait_design.template_label || t('Mi portarretrato') }) : null;
  // A Tarjeta de ánimo line names the cheer link it will open.
  const cheer = item.cheer_link ? t('Abre: {title}', { title: item.cheer_link.title }) : null;
  const details = [...(sizeColor.length > 0 ? sizeColor : item.variant_name ? [item.variant_name] : []), item.event_edition_name, portrait, cheer].filter(Boolean) as string[];

  const remove = onRemove;

  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={60}
      overshootRight={false}
      renderRightActions={() => (
        <Pressable
          onPress={remove}
          accessibilityRole="button"
          accessibilityLabel={t('Quitar {name}', { name: item.product_name })}
          style={{ width: 88, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.destructive }}>
          <Trash2 size={20} color={colors.white} />
          <AppText variant="caption" style={{ color: colors.white, marginTop: 2 }}>
            {t('Quitar')}
          </AppText>
        </Pressable>
      )}>
      <View style={{ flexDirection: 'row', gap: compact ? spacing.sm : spacing.md, padding: compact ? spacing.sm : spacing.md, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.hairline, backgroundColor: colors.card, opacity: busy ? 0.6 : 1 }}>
        <Pressable onPress={() => router.push(`/store/${item.product_slug}`)} accessibilityRole="imagebutton" accessibilityLabel={t('Ver {name}', { name: item.product_name })}>
          <CartItemThumb item={item} width={compact ? 64 : 76} height={compact ? 78 : 92} />
        </Pressable>

        <View style={{ flex: 1, justifyContent: 'space-between' }}>
          <View style={{ gap: 2 }}>
            <AppText style={{ fontFamily: fontFamily.semibold, fontSize: 15 }} numberOfLines={2}>
              {item.product_name}
            </AppText>
            {details.length > 0 ? (
              <AppText variant="caption" tone="muted" numberOfLines={2}>
                {details.join(' · ')}
              </AppText>
            ) : null}
            {item.nfc_enabled ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Nfc size={12} color={colors.accent} />
                <AppText variant="caption" tone="gold">
                  {t('Producto conectado')}
                </AppText>
              </View>
            ) : null}
            {item.in_stock && atMax && maxQuantity < DEFAULT_MAX_QUANTITY ? (
              <AppText variant="caption" tone="gold">
                {t('Máximo disponible: {max}', { max: maxQuantity })}
              </AppText>
            ) : null}
            {!item.in_stock ? (
              <AppText variant="caption" tone="destructive">
                {t('Ya no hay existencias.')}
              </AppText>
            ) : !item.price_available ? (
              <AppText variant="caption" tone="destructive">
                {t('El precio cambió o ya no está disponible.')}
              </AppText>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xs }}>
            <QuantityStepper
              compact
              value={item.quantity}
              max={Math.max(item.quantity, maxQuantity)}
              disabled={busy}
              onChange={(quantity) => updateItem.mutate({ itemId: item.id, quantity }, { onError })}
              onRemove={remove}
            />
            <AppText style={{ fontFamily: fontFamily.bold, fontSize: 15 }}>{formatMoney(item.line_total_minor, item.currency)}</AppText>
          </View>
        </View>
      </View>
    </ReanimatedSwipeable>
  );
}

function TotalRow({ label, value, strong = false, gold = false }: { label: string; value: string; strong?: boolean; gold?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <AppText style={{ fontFamily: strong ? fontFamily.semibold : fontFamily.regular, fontSize: strong ? 18 : 15, color: strong ? colors.foreground : colors.muted }}>{label}</AppText>
      <AppText style={{ fontFamily: strong ? fontFamily.heading : fontFamily.medium, fontSize: strong ? 20 : 15, color: gold ? colors.accent : colors.foreground }}>{value}</AppText>
    </View>
  );
}
