# Publicación en tiendas — índice

Guía paso a paso para publicar **Finisher Legacy** (`com.finisherlegacy.app`) en Google Play y App Store. Revisada en diciembre de 2026 contra Expo SDK 57 y las políticas vigentes de ambas tiendas.

| Documento | Para qué |
|---|---|
| [pendientes-externos.md](./pendientes-externos.md) | **Empieza aquí.** Lo que solo tú puedes hacer (cuentas, llaves, IDs, legal, capturas) y el contenido exacto de `apple-app-site-association` y `assetlinks.json`. |
| [google-play.md](./google-play.md) | Paso a paso Android: credenciales, build, primer AAB, ficha es/en, IARC, Data safety, permisos, compras, 12 testers, App Links. |
| [app-store.md](./app-store.md) | Paso a paso iOS: Team ID, capacidades, credenciales, build, TestFlight, ficha es/en, edad, App Privacy, compras, envío. |
| [review-notes-es-en.md](./review-notes-es-en.md) | Notas para el revisor (es/en) y guion del video de demostración. |
| [screenshots.md](./screenshots.md) | Qué capturar, tamaños exactos y cómo hacerlo con `adb` / simulador. |
| [actualizaciones.md](./actualizaciones.md) | Actualizaciones por aire (EAS Update) y cuándo hace falta un build nuevo. |

## Ruta completa (resumen)

1. Resolver la sección A de [pendientes-externos.md](./pendientes-externos.md).
2. Iniciar sesión y revisar la configuración:
   ```bash
   npm i -g eas-cli
   eas login
   npm ci
   npx expo config --type public > /dev/null && echo OK
   npx expo-doctor
   ```
3. Probar el build release (R8) en un teléfono Android:
   ```bash
   eas build --profile preview --platform android
   ```
4. Builds de producción:
   ```bash
   eas build --profile production --platform android
   eas build --profile production --platform ios
   ```
5. Subir: el **primer** AAB a mano en Play Console (prueba interna); después y en iOS:
   ```bash
   eas submit --profile production --platform android --latest
   eas submit --profile production --platform ios --latest
   ```
6. Completar fichas, formularios y notas ([google-play.md](./google-play.md), [app-store.md](./app-store.md)) y enviar a revisión.
7. Cambios posteriores solo de JS: `npm run update:production -- "Qué cambió"`.

Credenciales: `eas credentials --platform android` (llave de subida, FCM) · `eas credentials --platform ios` (certificado, perfil, APNs, API key de ASC).

## Configuración de la app (qué hace cada cosa)

### `app.json` (identidad estática)

| Clave | Valor | Motivo |
|---|---|---|
| `name` / `slug` / `scheme` | Finisher Legacy / FinisherLegacyMobile / `finisherlegacy` | Nombre visible, proyecto EAS, esquema de deep links. |
| `version` | `1.0.0` | Versión visible. **Se sube a mano** en cada versión para usuarios. También es la `runtimeVersion` de EAS Update (`policy: appVersion`). |
| `ios.bundleIdentifier`, `android.package` | `com.finisherlegacy.app` | Definitivo. **Nunca cambiarlo** tras el primer envío. |
| `ios.buildNumber`, `android.versionCode` | (no están) | Los lleva EAS en remoto (`appVersionSource: remote` + `autoIncrement` en `production`). |
| `ios.supportsTablet` | `false` | No diseñada para iPad: sin capturas ni revisión en iPad. |
| `userInterfaceStyle` / `orientation` | `light` / `portrait` | Identidad solo clara, solo vertical. |
| `icon`, `android.adaptiveIcon`, `expo-splash-screen` | Monograma FL | Ícono 1024 (iOS); adaptive con fondo, primer plano y **monocromo** (íconos temáticos Android 13+); splash claro `#F8F7F3`. |
| `locales` | `locales/es.json`, `locales/en.json` | Textos de permisos de iOS en español e inglés (cámara, fotos, ubicación ×3, NFC). |
| `android.permissions` | `CAMERA`, `NFC`, `VIBRATE` | Únicos permisos propios; ubicación, servicios en primer plano, audio y facturación los añaden sus plugins. |
| `expo-image-picker` | `microphonePermission: false` | La cámara solo toma fotos. |
| `expo-location` | segundo plano solo iOS; servicio en primer plano Android | Entrenamiento y seguimiento en vivo iniciados por el usuario; Android **no** pide `ACCESS_BACKGROUND_LOCATION`. |
| `updates` / `runtimeVersion` | EAS Update | Ver [actualizaciones.md](./actualizaciones.md). |

### `app.config.ts` (capa dinámica, comentada en el archivo)

- Universal links / App Links `https://finisherlegacy.com` en `/n/*`, `/t/*`, `/reset-password/*`, `/live/*`, `/familia/invitacion/*` (igual que `config/nfc.php › app.paths` del backend). `ios.associatedDomains` + `android.intentFilters` con `autoVerify`.
- NFC (`react-native-nfc-manager`): `NFCReaderUsageDescription` y entitlement **solo `TAG`** (evita ITMS-90778).
- `expo-audio`: solo reproducción, segundo plano activo, sin micrófono.
- `expo-notifications`: `aps-environment` = `production` en builds de producción; ícono y color de notificación Android.
- `expo-iap`: StoreKit 2 / Play Billing (permiso `BILLING`) para la ampliación de fotos.
- `expo-build-properties`: **R8** en release de Android (`enableMinifyInReleaseBuilds` + `enableShrinkResourcesInReleaseBuilds`) con reglas `-keep` para NFC y expo-iap. targetSdk/compileSdk **36** (valor por defecto de SDK 57 / RN 0.86; Play exige al menos API 35 para apps nuevas y actualizaciones). Motor JS: **Hermes** (por defecto; `jsEngine` no se define).
- `ios.privacyManifests`: Privacy Manifest (APIs con motivo + tipos de datos, igual que las etiquetas de [app-store.md](./app-store.md#paso-9--privacidad-de-la-app-etiquetas-nutricionales)).
- `ITSAppUsesNonExemptEncryption: false`.
- `android.blockedPermissions`: `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `READ_MEDIA_*`, `ACCESS_BACKGROUND_LOCATION`, `AD_ID`.
- `android:enforceNavigationBarContrast=false` (edge-to-edge Android 15/16).
- `googleServicesFile` desde la variable de archivo de EAS `GOOGLE_SERVICES_JSON` (FCM).

La carpeta `android/` local está en `.gitignore`: EAS regenera el proyecto nativo (prebuild) en cada build, así que todo cambio nativo va en `app.json` / `app.config.ts`.

### `eas.json`

| Perfil | Uso | Detalle |
|---|---|---|
| `development` | Dev client | Distribución interna, APK, canal `development`. |
| `preview` | Pruebas internas | APK release (con R8) / ad-hoc iOS contra producción, canal `preview`. |
| `production` | Tiendas | AAB, `autoIncrement`, URLs de producción, canal `production`. |
| `submit.production` | `eas submit` | Android: `./secrets/google-play-service-account.json`, pista `internal`, borrador. iOS: `appleTeamId` y `ascAppId` con **`REEMPLAZAR_…`** (pendientes §3–4). |

`/secrets/`, `google-services.json` y `GoogleService-Info.plist` están en `.gitignore`.

## URLs públicas (verificadas en las rutas del backend)

| Uso | URL | Ruta en el backend |
|---|---|---|
| Política de privacidad | https://finisherlegacy.com/privacy | `routes/web.php` (`privacy`) — la app la abre en Configuración › Acerca de, Privacidad y en el registro |
| Términos / EULA | https://finisherlegacy.com/terms | `routes/web.php` (`terms`) |
| Eliminación de cuenta (web, Play) | https://finisherlegacy.com/eliminar-cuenta | `routes/web/public.php` (`account-deletion.show` / `store`) |
| Soporte | https://finisherlegacy.com/contact | `routes/web.php` (`contact`); `/contacto` y `/ayuda` redirigen aquí |
| Marketing | https://finisherlegacy.com | — |
| AASA / assetlinks | `/.well-known/apple-app-site-association`, `/.well-known/assetlinks.json` | `routes/web/nfc.php` (`AppLinksController`) |

## Estado de cumplimiento

| Requisito | Estado |
|---|---|
| Eliminación de cuenta en la app (Apple 5.1.1(v), Google) | Hecho: Perfil › engrane › Contraseña y cuenta › Eliminar mi cuenta (`DELETE /api/v1/me/account`). |
| Eliminación desde la web sin la app (Google) | Hecho: `/eliminar-cuenta`. |
| Política de privacidad y términos publicados | Hecho. PENDIENTE: revisión legal, razón social y domicilio. |
| UGC (Apple 1.2): términos, filtro, reportar, bloquear, moderación | Hecho en código. PENDIENTE: moderación diaria real. |
| Bienes digitales solo por IAP (Apple 3.1.1, Play Payments) | Hecho en código (`expo-iap`). PENDIENTE: productos y contratos en las tiendas. |
| Bienes físicos con pago externo (Apple 3.1.3(e)) | Permitido. PENDIENTE: OpenPay en producción. |
| Sign in with Apple (4.8) | No aplica: solo correo y contraseña. |
| Cuenta demo (2.1) | Hecho: `php artisan app:review-account`. |
| Ubicación / audio en segundo plano justificados | Hecho en notas. PENDIENTE: video. |
| Privacy Manifest iOS, cifrado exento | Hecho. |
| targetSdk ≥ 35 (Play) | Hecho: 36. |
| Permisos mínimos con textos es/en | Hecho. |
| R8 / Hermes | Hecho (R8 nuevo: probar el APK `preview` antes de enviar). |
| Universal links / App Links | Hecho en app y backend. PENDIENTE: `APPLE_TEAM_ID` y SHA-256 de Play en el servidor. |
