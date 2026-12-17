# Arquitectura de comercio (móvil)

> **Actualización 2026-12-17 — la pasarela del checkout web es Stripe** (antes OpenPay). La app no cambia: mismos endpoints y mismo deep link de regreso; solo cambia la página web que abre. El SDK nativo de Stripe (PaymentSheet) sigue retirado de la app; lo que sigue sobre PaymentSheet es histórico. Detalle y pasos de habilitación: `docs/renovacion/pagos.md` del repo web.
>
> ```
> Checkout (crea Order) → POST /orders/{uuid}/checkout-session → {url, expires_at}
>   → WebBrowser.openAuthSessionAsync(url, 'finisherlegacy://checkout/return', {preferEphemeralSession: true})
>   → página de pago de Stripe + 3-D Secure en la web (sesión limitada a ese pedido)
>   → regreso → GET /orders/{uuid} (con backoff) → pagado / en proceso / pendiente / falló / sin terminar
> ```
>
> - Código: `src/api/payments.ts`, `src/payments/web-checkout.ts`, `src/payments/payment-flow.ts` (máquina de estados pura, con tests), `src/payments/checkout-return.ts`, `src/hooks/use-payment-flow.ts`.
> - El deep link de regreso no trae resultado y nunca se confía en él; `+native-intent` no navega mientras el checkout espera, y fuera de eso lleva a `/orders/{uuid}`.
> - Solo productos físicos: el catálogo no trae `digital_photo`; un pedido con `app_payable: false` no muestra "Pagar" (sin enlazar a la web).
> - `@stripe/stripe-react-native` desinstalado y fuera de `app.json`/`app.config.ts` (2026-11-20). **Requiere nueva build nativa.**
> - Sin llaves en la app: todo lo configura el backend (admin → Configuración → Pagos).

> **Actualización 2026-11-20 — entrega, envío y cancelación.**
>
> - `GET /cart` trae (aditivo) `requires_shipping`, `delivery_options` (`pickup` / `shipping` con `fee_minor` calculado por el servidor, `ShippingRates`) y `last_shipping_address` para prellenar.
> - El checkout envía `POST /checkout {delivery_method, phone, address_*, notes}` (`src/features/commerce/delivery.ts`, con tests; `components/delivery-form.tsx`). El servidor congela `shipping_minor` en el pedido y lo suma a `total_minor`, que es lo que cobra la pasarela (Stripe). La app nunca envía montos.
> - Idempotencia: una llave por cuerpo; el servidor solo recuerda respuestas exitosas, así que un 422 se corrige y se reintenta. La app crea llave nueva tras un 4xx o si cambia la dirección.
> - `OrderResource` suma `shipping_minor`, `delivery {method, address}`, `shipment {carrier, tracking_number, shipped_at, delivered_at}` y `cancellable`.
> - `POST /orders/{uuid}/cancel`: el comprador cancela un pedido sin pagar y sin cobro en curso (3-D Secure); libera stock y cupón. Si no se puede: 409 `ORDER_NOT_CANCELLABLE`.

> Estado anterior (histórico): implementado con Stripe PaymentSheet; nunca tuvo llaves reales.

## Flujo

```
Tienda → Producto → Carrito → Checkout (crea Order) → Stripe PaymentSheet → Confirmación (servidor) → Detalle del pedido
```

1. **Catálogo** — `GET /store/products?q=&category=<slug>&sort=newest` → productos + `meta.categories` (chips). Cada producto trae `in_stock` (booleano, nunca un conteo).
2. **Carrito** — `POST /cart/items {product_variant_uuid, quantity}`. El backend resuelve el UUID a su PK interna, valida activo/stock/precio. Todo cambio devuelve el `Cart` completo **calculado por el servidor**; la app nunca recalcula dinero. Cupones: `POST/DELETE /cart/coupon`.
3. **Checkout** — `POST /checkout` con `Idempotency-Key` (una llave por intento de carrito, reutilizada en reintentos → nunca dos pedidos por doble tap/timeout).
4. **Pago** — `POST /orders/{uuid}/payments/online {provider: "stripe"}` → `{client_payload: {client_secret, publishable_key, merchant_display_name}}`. La app presenta **PaymentSheet** (`@stripe/stripe-react-native`); los datos de tarjeta van directo a Stripe y nunca pasan por Laravel.
5. **Confirmación** — al cerrar la hoja, la app llama `POST /orders/{uuid}/payments/sync`: el servidor consulta a Stripe (server-to-server) y aplica el estado por el mismo camino que el webhook (`ProcessPaymentWebhook`: verificación de monto/moneda, matriz de transiciones, `MarkOrderPaid`). El webhook firmado `POST /api/webhooks/stripe` sigue siendo la otra vía equivalente.

**Nunca** se marca pagado desde el cliente: el resultado de PaymentSheet sólo significa "confirmando…".

## Reintentos sin doble cobro

- `CreateOnlinePayment` reserva la fila `Payment` bajo lock antes de llamar a Stripe.
- Si ya hay un intento en curso del **mismo** proveedor, el backend **reanuda el mismo PaymentIntent** (`ResumablePaymentGateway::resumePayment`) en lugar de crear otro. Cerrar la hoja, perder conexión o una tarjeta rechazada → "Intentar de nuevo" usa el mismo intent.
- Stripe además recibe `idempotency_key = payment-{uuid}` al crear el intent.

## Estados de pago (`OrderResource.payment_state`)

| `payment_state` | Significado | UI |
|---|---|---|
| `pending` | sin pago aún (o esperando al usuario) | "Pagar $X" |
| `processing` | Stripe lo está procesando (`provider_status = processing`) | "Pago en proceso" — sin éxito falso |
| `paid` | confirmado por el servidor | "Pago confirmado" |
| `failed` | último intento falló | mensaje + reintentar |
| `cancelled` | pedido cancelado/expirado sin pago | volver al carrito |
| `refunded` | reembolsado | informativo |

También: `payable` (el servidor decide si todavía se puede pagar) y `expires_at` (hasta cuándo queda apartado). Lógica en `src/payments/payment-flow.ts` (con tests) y `src/hooks/use-payment-flow.ts`.

`GET /orders` usa ahora paginación estándar `{data, links, meta}` (se quitó el workaround del cliente).

## Por qué Stripe (y no OpenPay) en móvil (histórico)

Ambos gateways existen y son reales en el backend. OpenPay requiere tokenizar la tarjeta con **Openpay.js** (web) y no tiene SDK nativo oficial para React Native; Stripe tiene SDK oficial compatible con Expo SDK 57 (`@stripe/stripe-react-native@0.64.0`, instalado con `expo install`), PaymentSheet con 3-D Secure, y su webhook ya estaba firmado y probado. `config('finisher.payments.api_gateway')` = `stripe` por defecto para `/api/v1`; la web conserva `default_gateway`.

## Configuración (producción / sandbox)

Backend `.env`:
```
STRIPE_KEY=pk_live_… (o pk_test_… en sandbox)
STRIPE_SECRET=sk_live_…
STRIPE_WEBHOOK_SECRET=whsec_…
FINISHER_API_PAYMENT_GATEWAY=stripe
FINISHER_MERCHANT_DISPLAY_NAME="Finisher Legacy"
```
Stripe Dashboard → Webhooks → `https://finisherlegacy.com/api/webhooks/stripe` con eventos `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`, `payment_intent.processing`.

Sin esas llaves el endpoint responde `501` y la app muestra "El pago con tarjeta todavía no está activo" — el pedido queda guardado y pagable después. La llave publicable viaja desde el backend, así que cambiar de test a live no requiere un build nuevo.

Apple Pay / Google Pay: desactivados (`merchantIdentifier: []`, `enableGooglePay: false` en `app.json`). Activarlos requiere un Merchant ID de Apple y configurar Google Pay en Stripe.

## Memory Packs (base preparada, apagada)

`media_entitlements` suma fotos/videos extra por participación sobre el plan gratis. `FINISHER_MEMORY_PACKS_ENABLED=false` hasta que exista un producto real con precio real. La app ya lee los límites de `GET /me/events/{participant}/media-entitlement`.

## Legacy Plates

> **OBSOLETO (2026-11-10).** Finisher Legacy ya no produce placas metálicas grabadas; el producto físico es el Finisher Legacy Tag NFC (terminado por el proveedor, activado digitalmente). El catálogo `GET /legacy-plate-models` y su cliente en la app se eliminaron. La ficha conserva el manejo de productos `legacy_plate` sólo por si el backend devuelve alguno histórico.

Una Legacy Plate se graba con el resultado de un evento, así que no se agrega desde la ficha genérica del producto: la ficha lo explica y lleva a Eventos (el backend exige evento + modelo).

## Consolidación final (rama feature/final-consolidation-store)

- **Tienda**: `src/features/commerce/store-home-screen.tsx` (la pestaña `(tabs)/store.tsx` solo la re-exporta): hero, Lo más nuevo, Productos conectados (NFC), Colección Legacy y catálogo. Los rieles se ocultan si están vacíos.
- **Ficha**: galería con zoom (pellizcar / doble toque, pantalla completa), video bajo demanda (`expo-video`), **3D** con `@google/model-viewer@4.0.0` dentro de `react-native-webview` (13.16.1, incluido en el bundle de SDK 57 → sin código nativo propio, funciona en Expo Go y dev builds). El modelo solo se descarga al tocar "Ver en 3D"; si falla, botón "Ver en 3D en la web". Medios `type: "model_3d"` (GLB/GLTF, https) son aditivos.
- **Variantes**: tallas/colores leídos de `size`/`color` o de `attributes` (`talla`, `color`, `color_hex`), con agotados tachados. Cantidad limitada por `max_quantity` del servidor (si lo envía) o 20.
- **Carrito**: resumen fijo (subtotal, cupón, descuento, total) siempre del servidor.
- **Checkout**: secciones Tus datos / Entrega / Pago / Resumen. Tras la hoja de Stripe: `payments/sync` (o lectura del pedido) con backoff y, si queda `processing`, la pantalla sigue leyendo el pedido (4 s → 10 s, hasta ~4 min) hasta que el webhook lo resuelva. El detalle del pedido también se actualiza solo mientras está `processing`.
- **Stripe**: `extractStripeParams` acepta `client_secret`/`publishable_key` en el nivel superior (contrato nuevo) o en `client_payload` (anterior) y **rechaza cualquier llave que no empiece con `pk_`**. `returnURL = finisherlegacy://stripe-redirect` (3-D Secure), entregado al SDK en `+native-intent.tsx` con `handleURLCallback`. Requiere **development build** (no Expo Go).
