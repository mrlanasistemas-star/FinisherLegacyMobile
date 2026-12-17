# Release Checklist

Estado real verificado — no se marca ✅ nada que no se haya confirmado.

> **Publicación en tiendas:** la guía paso a paso vigente (comandos `eas build` / `eas submit`, fichas es/en, Data safety, App Privacy, notas de revisión, cuenta demo, AASA / assetlinks y pendientes externos) está en [`docs/store/`](./store/README.md). Este documento queda como checklist técnico general.

## App identity

- ✅ `app.json`: "Finisher Legacy", slug `FinisherLegacyMobile`, scheme `finisherlegacy`.
- ✅ `com.finisherlegacy.app` en iOS y Android — **no cambiar**.
- ✅ Build number / versionCode remotos en EAS (`appVersionSource: remote` + `autoIncrement`); ya no están en `app.json`.
- ✅ Ícono, adaptive icon y splash reales.
- ✅ `ios.supportsTablet: false` (V1 no se diseñó para iPad).
- ✅ Sin login social (solo correo y contraseña): Sign in with Apple no aplica.

## Build Android / iOS

- ✅ targetSdk / compileSdk 36 (por defecto de SDK 57 / RN 0.86; Play exige ≥ 35). minSdk 24.
- ✅ Hermes (por defecto; `jsEngine` no se define en la config).
- ✅ R8 en release de Android (`expo-build-properties`: minify + shrinkResources, reglas `-keep` para NFC y expo-iap). ⚠️ Probar cada versión en el APK `preview` (también es release) antes de subir el AAB.
- ✅ Textos de permisos iOS en español e inglés (`locales/es.json`, `locales/en.json`), incluido `NFCReaderUsageDescription`.

## Plugins nativos (requieren development build / EAS, no Expo Go)

- ✅ `expo-image-picker`, `expo-video`, `expo-audio`, `expo-location`, `expo-notifications`, `expo-secure-store`, `expo-iap`, `expo-build-properties`, `react-native-nfc-manager`. (`@stripe/stripe-react-native` retirado: el pago es en el checkout web con Stripe.)

## Permisos

- ✅ Android: `CAMERA`, `NFC`, `VIBRATE` + ubicación / servicios en primer plano de sus plugins. Bloqueados: `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `READ_MEDIA_*`, `ACCESS_BACKGROUND_LOCATION`, `AD_ID` (ver `docs/store/README.md`).

## EAS

- ✅ `eas.json` con perfiles `development`, `preview` (APK) y `production` (AAB); `EXPO_PUBLIC_API_URL` inyectada en `preview`/`production`; versionado remoto + `autoIncrement` en `production`.
- ⚠️ `submit.production.ios` tiene `REEMPLAZAR_APPLE_TEAM_ID` / `REEMPLAZAR_ASC_APP_ID` (ver `docs/store/pendientes-externos.md`).
- ✅ `extra.eas.projectId` existe.

## Configuración externa pendiente (lo único que el código no puede resolver)

### Pagos — Stripe y compras dentro de la app (backend)
- Stripe: llaves y webhook `https://finisherlegacy.com/api/webhooks/stripe` (backend admin → Configuración → Pagos, `docs/PENDIENTES_EXTERNOS.md`).
- Compras dentro de la app: credenciales `APPLE_IAP_*` / `GOOGLE_PLAY_*` e IDs de producto en Admin › Límites y tarifas (backend `docs/renovacion/compras-dentro-de-app.md`).
- Sin llaves: la app muestra "El pago con tarjeta todavía no está activo" y el pedido queda guardado; sin credenciales de tienda oculta «Ampliar espacio».

### Google / Apple sign-in
- Retirado de la app (código `socialSignIn` y variables `EXPO_PUBLIC_GOOGLE_*` eliminados). Las cuentas antiguas sin contraseña pueden eliminarse escribiendo ELIMINAR.

### Push
- Envío real por Expo Push ya implementado: `PUSH_PROVIDER=expo` en el servidor + credenciales FCM (archivo `GOOGLE_SERVICES_JSON` en EAS) y APNs en EAS.

### Universal Links / App Links
- El backend ya sirve `apple-app-site-association` y `assetlinks.json`; faltan `APPLE_TEAM_ID` y `ANDROID_SHA256_CERT_FINGERPRINTS` en su `.env` (`ios.associatedDomains` / `android.intentFilters` ya están en `app.config.ts`). Sin ellos, los enlaces `https://` abren el navegador (los `finisherlegacy://` ya funcionan).
- Web: la ruta `/moments/{uuid}` todavía no existe en el sitio (ver `SOCIAL_ARCHITECTURE.md` › URLs).

### Tiendas
- Apple Developer / App Store Connect (App Privacy: email, nombre, fotos, contenido generado por el usuario; reporte/bloqueo ya existen), TestFlight.
- Google Play Console (Data Safety, content rating, track interno).
- Legal: textos finales de privacidad/términos y política de contenido de la comunidad.

## Cuenta de usuario

- ✅ Eliminación de cuenta desde la app (Configuración › Contraseña y cuenta) — requisito de App Store/Play.
- ✅ Restablecer contraseña (correo + pantalla en app).
- ✅ Reportar/bloquear perfiles, momentos y mensajes (requisito de apps con contenido generado por usuarios).

## Seguridad cliente

- ✅ Token sólo en SecureStore. ✅ Sin secretos en el bundle (la app no lleva llaves de pago).
- ✅ Datos de tarjeta nunca pasan por la app ni por Laravel (Stripe captura la tarjeta en su página de pago). ✅ Logger silencioso en producción.
- ✅ Caché persistido sólo de lectura y borrado al cerrar sesión.

## Quality gates (antes de cada build)

```
npm ci
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx expo export --platform android
```

Backend: `composer test` (Pest), `vendor/bin/pint --test`, `vendor/bin/phpstan analyse`, y `php artisan migrate --pretend` contra una copia de producción antes de migrar (nunca migrar producción sin aprobación).

## APK preview

```
eas login
eas build --platform android --profile preview
```
