import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { checkout, type CheckoutPayload } from '@/api/checkout';
import { AppError } from '@/api/errors';
import { fetchOrder } from '@/api/orders';
import { createCheckoutSession } from '@/api/payments';
import { queryKeys } from '@/hooks/query-keys';
import { openWebCheckout } from '@/payments/web-checkout';
import { CONFIRM_POLL_DELAYS_MS, phaseAfterPolling, phaseFromOrder, phaseFromSessionError, type BrowserOutcome, type PaymentPhase } from '@/payments/payment-flow';
import type { Order } from '@/types/models';
import { describeCommerceError } from '@/utils/commerce-errors';
import { haptics } from '@/utils/haptics';
import { ensureOnline } from '@/utils/network';
import { uuidv4 } from '@/utils/uuid';
import { t } from '@/i18n';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Cart → Checkout → pasarela de pago (Stripe, in-app browser) → Confirmation, end to end.
 *
 * Idempotency: the checkout key is created once per cart attempt and reused
 * until an order exists (a timeout/double tap never creates two orders).
 * Each "Pagar" mints a fresh one-time checkout URL for the SAME order; the
 * backend resumes a pending charge (3-D Secure) instead of charging
 * twice.
 *
 * "Paid" is only ever set from the server (`GET /orders/{uuid}`, which
 * re-reads the payment from the provider) — never from the browser or its return
 * deep link.
 */
export function usePaymentFlow(initialOrder: Order | null = null) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<PaymentPhase>(initialOrder ? phaseFromOrder(initialOrder, null) : 'review');
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [message, setMessage] = useState<string | null>(null);
  // Server validation of the checkout form (422), keyed by field name.
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null);
  const checkoutKey = useRef<string | null>(null);
  // The body the current key was minted for: a different delivery/address
  // is a different request and gets its own key.
  const checkoutBody = useRef<string | null>(null);
  const busy = useRef(false);

  const refreshOrderCaches = useCallback(
    (updated: Order) => {
      queryClient.setQueryData(queryKeys.order(updated.uuid), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.orders, exact: true });
    },
    [queryClient],
  );

  const confirm = useCallback(
    async (target: Order, outcome: BrowserOutcome): Promise<void> => {
      setPhase('confirming');
      let last: PaymentPhase = 'confirming';
      for (const delay of CONFIRM_POLL_DELAYS_MS) {
        try {
          const fresh = await fetchOrder(target.uuid);
          setOrder(fresh);
          refreshOrderCaches(fresh);
          last = phaseFromOrder(fresh, outcome);
          if (last !== 'confirming') {
            setPhase(last);
            if (last === 'paid') haptics.success();
            if (last === 'failed') haptics.error();
            return;
          }
        } catch {
          // Transient — keep polling; the webhook / next read settles it.
        }
        await wait(delay);
      }
      // Came back but no result yet: say so honestly ("aún no vemos tu pago").
      setPhase(phaseAfterPolling(last));
    },
    [refreshOrderCaches],
  );

  const pay = useCallback(
    async (target: Order): Promise<void> => {
      setMessage(null);
      setPhase('preparing');

      let session;
      try {
        await ensureOnline();
        session = await createCheckoutSession(target.uuid);
      } catch (error) {
        const appError = error instanceof AppError ? error : null;
        const next = phaseFromSessionError(appError);
        if (next === 'confirming') {
          await confirm(target, { type: 'returned' });
        } else if (next) {
          setPhase(next);
        } else {
          setMessage(appError ? describeCommerceError(appError) : t('No pudimos iniciar el pago. Intenta otra vez.'));
          setPhase('failed');
        }
        return;
      }

      setPhase('in_browser');
      let outcome: BrowserOutcome;
      try {
        outcome = await openWebCheckout(session);
      } catch {
        // The browser couldn't open — nothing was charged. Still ask the
        // server, in case a previous attempt settled meanwhile.
        outcome = { type: 'closed' };
        setMessage(t('No pudimos abrir la ventana de pago. Intenta otra vez.'));
      }

      // Whatever the browser says, the server decides.
      await confirm(target, outcome);
    },
    [confirm],
  );

  /** From the review step: create the order (once), then pay it. */
  const checkoutAndPay = useCallback(async (payload?: CheckoutPayload) => {
    if (busy.current) return;
    busy.current = true;
    try {
      let target = order;
      if (!target) {
        setMessage(null);
        setFieldErrors(null);
        setPhase('creating_order');
        try {
          await ensureOnline();
          const body = JSON.stringify(payload ?? {});
          if (checkoutBody.current !== body) {
            checkoutKey.current = null;
            checkoutBody.current = body;
          }
          checkoutKey.current ??= uuidv4();
          target = await checkout(checkoutKey.current, payload);
          checkoutKey.current = null;
          checkoutBody.current = null;
          setOrder(target);
          queryClient.invalidateQueries({ queryKey: queryKeys.cart });
          queryClient.invalidateQueries({ queryKey: queryKeys.orders, exact: true });
        } catch (error) {
          // A definitive 4xx (sold out, invalid form…) created nothing: the
          // next attempt is a new request. Timeouts/5xx keep the key, so a
          // retry can never create a second order.
          if (error instanceof AppError && error.status !== undefined && error.status >= 400 && error.status < 500) {
            checkoutKey.current = null;
          }
          setFieldErrors(error instanceof AppError ? (error.fieldErrors ?? null) : null);
          setMessage(error instanceof AppError ? describeCommerceError(error) : t('No pudimos crear tu pedido. Intenta otra vez.'));
          setPhase('review');
          return;
        }
      }
      await pay(target);
    } finally {
      busy.current = false;
    }
  }, [order, pay, queryClient]);

  /** "Pagar ahora" for an existing unpaid order (order detail / retry). */
  const payExisting = useCallback(async () => {
    if (busy.current || !order) return;
    busy.current = true;
    try {
      await pay(order);
    } finally {
      busy.current = false;
    }
  }, [order, pay]);

  /** "Revisar de nuevo" from the pending state: one more server read. */
  const checkAgain = useCallback(async () => {
    if (busy.current || !order) return;
    busy.current = true;
    try {
      await confirm(order, { type: 'returned' });
    } finally {
      busy.current = false;
    }
  }, [confirm, order]);

  return { phase, order, message, fieldErrors, checkoutAndPay, payExisting, checkAgain, setOrder };
}
