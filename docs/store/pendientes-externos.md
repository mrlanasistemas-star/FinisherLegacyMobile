# Pendientes externos (solo tú puedes hacerlos)

Nada de esto lo resuelve el código: necesita tus cuentas, llaves, datos legales o un teléfono real. Todo está **PENDIENTE** hasta que tú lo marques. Lista completa del backend (variables y pantallas): `finisherLegacy/docs/PENDIENTES_EXTERNOS.md`.

## A. Bloqueantes para enviar

| # | Estado | Pendiente | Dónde se usa |
|---|---|---|---|
| 1 | PENDIENTE | **Cuenta de Google Play Console** (pago único 25 USD). Personal u organización; la de organización requiere **D-U-N-S** (gratis, 1–4 semanas) y se libra de los 12 testers × 14 días. | Android |
| 2 | PENDIENTE | **Apple Developer Program** (99 USD/año). Organización requiere D-U-N-S y entidad legal; la verificación tarda hasta 2 semanas. | iOS |
| 3 | PENDIENTE | **Apple Team ID** → `eas.json` (`REEMPLAZAR_APPLE_TEAM_ID`) y `APPLE_TEAM_ID` en el `.env` del servidor. | `eas submit`, universal links |
| 4 | PENDIENTE | **ASC App ID** (número de la app en App Store Connect) → `eas.json` (`REEMPLAZAR_ASC_APP_ID`) y `IOS_APP_STORE_ID` en el servidor. | `eas submit` iOS |
| 5 | PENDIENTE | **Cuenta de servicio de Google Play** (JSON) con permiso de publicación → `./secrets/google-play-service-account.json` (no se versiona). Guía: https://docs.expo.dev/submit/android/ | `eas submit` Android |
| 6 | PENDIENTE | **Primer AAB subido a mano** en Play Console (prueba interna). | Android |
| 7 | PENDIENTE | **Stripe en producción** (llaves live + webhook) con llaves reales y una compra de prueba. Si el revisor ve «El pago con tarjeta todavía no está activo», es rechazo por app incompleta (Apple 2.1). | Tienda |
| 8 | PENDIENTE | **Correo `hola@finisherlegacy.com` funcionando** (la app lo publica en Configuración › Acerca de y en los avisos de NFC). | Soporte, UGC 1.2 |
| 9 | PENDIENTE | **Cuenta de revisión en producción**: `php artisan app:review-account revision@finisherlegacy.com` antes de cada envío; pegar las credenciales en ambas tiendas. Usa un correo que controles. | Revisores |
| 10 | PENDIENTE | **Capturas reales** (teléfono o simulador) y **gráfico de funciones 1024×500** — [screenshots.md](./screenshots.md). | Fichas |
| 11 | PENDIENTE | **Video de demostración** (NFC, seguimiento en vivo, audio en segundo plano) en YouTube **no listado**. Guion en [review-notes-es-en.md](./review-notes-es-en.md#guion-del-video-de-demostración). | Apple, declaraciones de Play |
| 12 | PENDIENTE | **Revisión legal** de `/privacy` y `/terms` + **razón social y domicilio** del responsable (LFPDPPP). También para el Copyright de App Store. | Ambas fichas |
| 13 | PENDIENTE | **Contacto para App Review**: nombre, teléfono y correo de una persona real. | App Store |
| 14 | PENDIENTE | **12 testers reales** 14 días seguidos en prueba cerrada (solo si la cuenta de Play es personal). | Acceso a producción en Play |
| 15 | PENDIENTE | **Moderación diaria**: alguien revisa Administración › Comunidad › Reportes y las solicitudes de `/eliminar-cuenta` en menos de 24 h (lo prometen los Términos y las notas de revisión). | UGC, eliminación |

## B. Para que todas las funciones sirvan

| Estado | Pendiente | Cómo |
|---|---|---|
| PENDIENTE | **Push Android (FCM)** | Proyecto Firebase › app Android `com.finisherlegacy.app` › `google-services.json` → `eas env:create --environment production --name GOOGLE_SERVICES_JSON --type file --value ./secrets/google-services.json --visibility secret`. Llave de cuenta de servicio **FCM V1** en `eas credentials --platform android`. |
| PENDIENTE | **Push iOS (APNs)** | `eas credentials --platform ios` › Push Notifications › generar/subir la llave .p8. |
| PENDIENTE | **Push en el backend** | `PUSH_PROVIDER=expo` en el `.env` del servidor. |
| PENDIENTE | **SHA-256 de Play App Signing** | Play Console › Integridad de la app › Firma de apps → `ANDROID_SHA256_CERT_FINGERPRINTS` en el servidor (activa `assetlinks.json`). |
| PENDIENTE | **Compras dentro de la app** | Contratos/perfil de pagos, productos y llaves del servidor: [app-store.md › Paso 11](./app-store.md#paso-11--compras-dentro-de-la-app-ampliación-de-fotos), [google-play.md › Paso 9](./google-play.md#paso-9--productos-integrados-ampliación-de-fotos). |
| PENDIENTE | **Web desplegada** | HTTPS válido en `finisherlegacy.com` con `/privacy`, `/terms`, `/eliminar-cuenta`, `/contact` y `/.well-known/*` accesibles sin sesión. |

## Archivos `.well-known` que sirve el backend

El backend ya tiene las rutas (`routes/web/nfc.php` → `App\Http\Controllers\Nfc\AppLinksController`) y arma el JSON con `config/nfc.php › app`. **No hay que subir archivos a `public/`**: basta con las variables del `.env`. Mientras falte la variable, la ruta responde 404 y los enlaces abren la web (no rompe nada).

Rutas que la app reclama (iguales en `config/nfc.php › app.paths` y en `app.config.ts › intentFilters`): `/n/*`, `/t/*`, `/reset-password/*`, `/live/*`, `/familia/invitacion/*`. `/animo/*` queda solo web a propósito (es para personas sin la app).

### `https://finisherlegacy.com/.well-known/apple-app-site-association`

Requiere `APPLE_TEAM_ID` (PENDIENTE). Contenido exacto que responde, con `<TEAM_ID>` sustituido:

```json
{
  "applinks": {
    "apps": [],
    "details": [
      {
        "appID": "<TEAM_ID>.com.finisherlegacy.app",
        "appIDs": ["<TEAM_ID>.com.finisherlegacy.app"],
        "paths": ["/n/*", "/t/*", "/reset-password/*", "/live/*", "/familia/invitacion/*"],
        "components": [
          { "/": "/n/*" },
          { "/": "/t/*" },
          { "/": "/reset-password/*" },
          { "/": "/live/*" },
          { "/": "/familia/invitacion/*" }
        ]
      }
    ]
  }
}
```

Requisitos de Apple: HTTPS sin redirecciones, `Content-Type: application/json`, sin extensión en la URL. La app lo usa por `ios.associatedDomains = ["applinks:finisherlegacy.com"]`.

### `https://finisherlegacy.com/.well-known/assetlinks.json`

Requiere `ANDROID_SHA256_CERT_FINGERPRINTS` (PENDIENTE: SHA-256 de **Play App Signing**; opcionalmente, separada por coma, la de la llave de subida de EAS). Contenido exacto:

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.finisherlegacy.app",
      "sha256_cert_fingerprints": ["<SHA256_PLAY_APP_SIGNING — PENDIENTE, formato AA:BB:CC:…>"]
    }
  }
]
```

La app lo verifica por `android.intentFilters` con `autoVerify: true` (host `finisherlegacy.com`, `pathPrefix` `/n/`, `/t/`, `/reset-password/`, `/live/`, `/familia/invitacion/`).

## QA en emulador (17 dic 2026)

Probado en el emulador Android con el backend local: entrenamiento en vivo con GPS simulado (empezar, pausar, reanudar, segundo plano, terminar, resumen, historial, detalle, notas, compartir como momento), registrar actividad pasada, mensajes de ánimo (texto y voz enviados desde `/animo/{token}`, reproductor), lectura de `/t/{code}` (tarjeta de ánimo, pieza sin vender, código desconocido, historia), activación con código (pasos 2 a 4; sin NFC el emulador muestra «Tu teléfono no tiene NFC»), carrito (cantidad, quitar y deshacer), checkout y cancelación de pedido.

Lo que este QA no pudo probar y queda pendiente:

- **Pago con tarjeta (Stripe)**: el backend local no tiene llaves (`POST /orders/{uuid}/checkout-session` → 501, la app muestra «Pago en línea no disponible»). Con las llaves de prueba de Stripe en el `.env`, repetir: carrito → Pagar → tarjeta `4242 4242 4242 4242` → volver a la app → «Pago confirmado».
- **Escritura NFC real**: solo en teléfono físico (Android con NFC y un iPhone). Activar un Tag con su código, acercarlo de nuevo y comprobar que abre la historia.
- **Teléfono sin la app**: en el emulador `https://finisherlegacy.com/t/{code}` abre Chrome y hoy el sitio de producción responde **404** en `/t/…`: falta desplegar la web. Cuando esté publicada, el Tag sin app debe abrir la web con los botones a las tiendas.
- **App Links verificados**: el emulador reporta el dominio sin verificar (estado 1024) porque falta `assetlinks.json` con el SHA-256 de Play App Signing (sección B).

## C. Recomendado (no bloquea)

- Probar el APK `preview` (release con R8) antes de cada envío — [google-play.md › Paso 3](./google-play.md#paso-3--probar-el-build-release-antes-de-la-tienda-apk).
- Guardar un respaldo de la llave de subida Android (`eas credentials --platform android`).
- Lanzamiento por etapas en la primera versión de Play.
