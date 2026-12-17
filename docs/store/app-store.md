# App Store — paso a paso

Bundle ID: `com.finisherlegacy.app` · Solo iPhone (`supportsTablet: false`) · Vertical · Hermes.

Marca cada casilla al terminarla. Lo que depende de tus cuentas está también en [pendientes-externos.md](./pendientes-externos.md) como **PENDIENTE**.

---

## Paso 0 — Requisitos previos

- [ ] **Apple Developer Program** activo (99 USD/año) — PENDIENTE (pendientes §2). Para que el vendedor aparezca como empresa hace falta cuenta de organización con **D-U-N-S**.
- [ ] EAS CLI:
  ```bash
  npm i -g eas-cli
  eas login
  eas whoami
  ```
- [ ] No necesitas una Mac: EAS compila y firma en la nube.

## Paso 1 — Team ID y placeholders

- [ ] developer.apple.com › Account › **Membership details** → **Team ID** (10 caracteres) — PENDIENTE.
- [ ] Reemplázalo en `eas.json › submit.production.ios.appleTeamId` (hoy `REEMPLAZAR_APPLE_TEAM_ID`).
- [ ] `.env` del servidor de producción: `APPLE_TEAM_ID=<TEAM_ID>` (activa `/.well-known/apple-app-site-association` — Paso 10).

## Paso 2 — Identificador y capacidades

EAS crea el App ID y activa las capacidades en el primer build si inicias sesión con la cuenta del equipo. Comprueba en developer.apple.com › Certificates, IDs & Profiles › Identifiers › `com.finisherlegacy.app`:

- [ ] **NFC Tag Reading** (entitlement `com.apple.developer.nfc.readersession.formats = [TAG]`; sin `NDEF`, evita el error ITMS-90778).
- [ ] **Associated Domains** (`applinks:finisherlegacy.com`).
- [ ] **Push Notifications** (`aps-environment = production` en builds de producción).
- [ ] **In-App Purchase**.
- [ ] Modos en segundo plano (Info.plist, no son capacidades del portal): `location` y `audio`.

## Paso 3 — Credenciales iOS

- [ ] Certificado de distribución y perfil de aprovisionamiento: los crea EAS en el primer build (elige «Let EAS handle it»).
- [ ] **Llave APNs (.p8)** para push:
  ```bash
  eas credentials --platform ios    # production › Push Notifications › generar o subir la APNs key
  ```
- [ ] (Opcional, recomendado para `eas submit` sin pedir contraseña) **App Store Connect API Key**: `eas credentials --platform ios` › App Store Connect API Key › generar.

## Paso 4 — Crear la app en App Store Connect

- [ ] App Store Connect › Apps › **+** › Nueva app: plataforma iOS, nombre `Finisher Legacy`, idioma principal **Español (México)**, Bundle ID `com.finisherlegacy.app`, SKU `finisherlegacy-ios`, acceso completo.
- [ ] Información de la app › **Apple ID** (número) → `eas.json › submit.production.ios.ascAppId` (hoy `REEMPLAZAR_ASC_APP_ID`) y `IOS_APP_STORE_ID` en el `.env` del servidor (smart app banner) — PENDIENTE.

> Mientras `eas.json` tenga los valores `REEMPLAZAR_…`, `eas submit` falla. Reemplázalos (Pasos 1 y 4) antes de enviar.

## Paso 5 — Versión y build

- [ ] Si es versión nueva para usuarios, sube `app.json › expo.version`. El **buildNumber lo incrementa EAS** (`appVersionSource: remote` + `autoIncrement`).
  ```bash
  eas build:version:get --platform ios
  ```
- [ ] Build de producción:
  ```bash
  eas build --profile production --platform ios
  ```

## Paso 6 — Subir a App Store Connect / TestFlight

- [ ] ```bash
  eas submit --profile production --platform ios --latest      # último build
  eas submit --profile production --platform ios --id <BUILD_ID>
  # o compilar y enviar en un paso:
  eas build --profile production --platform ios --auto-submit
  ```
- [ ] El build aparece en **TestFlight** tras el procesamiento (10–30 min). No pregunta por cifrado: `ITSAppUsesNonExemptEncryption = false` ya está en el Info.plist.
- [ ] **TestFlight interno** en un iPhone real con NFC (XS o posterior): activar un Tag, tocar un Tag activado, entrenamiento con GPS y pantalla bloqueada, seguimiento en vivo, audio con pantalla bloqueada, push, enlace universal `https://finisherlegacy.com/t/…`, compra sandbox, eliminar cuenta (sin confirmar).

## Paso 7 — Ficha de la versión

| Campo | Español (México) | English (U.S.) — agregar como localización |
|---|---|---|
| Nombre (≤ 30) | `Finisher Legacy` | `Finisher Legacy` |
| Subtítulo (≤ 30) | `Tu historia deportiva, viva` (27) | `Your running legacy, alive` (26) |
| Palabras clave (≤ 100, comas sin espacios) | `correr,maratón,medallas,carreras,running,NFC,resultados,entrenamiento,GPS,atletas,trail,triatlón` (96) | `running,marathon,medals,race,NFC,results,training,GPS,live tracking,runner,trail,triathlon,5K,10K` (97) |
| Texto promocional (≤ 170) | `Activa tu Finisher Legacy Tag, entrena con GPS, guarda cada carrera y deja que tu gente te siga en vivo el día de la carrera.` | `Activate your Finisher Legacy Tag, train with GPS, keep every race and let your people follow you live on race day.` |
| Descripción | Descripción completa en español de [google-play.md › Paso 7](./google-play.md#paso-7--ficha-de-play-store-crecimiento--presencia-en-play-store--ficha-principal) | Descripción completa en inglés del mismo paso |

| Campo general | Valor |
|---|---|
| Categoría principal | **Salud y forma física** (Health & Fitness) |
| Categoría secundaria | **Deportes** (Sports) |
| URL de soporte | `https://finisherlegacy.com/contact` |
| URL de marketing | `https://finisherlegacy.com` |
| URL de política de privacidad | `https://finisherlegacy.com/privacy` |
| Licencia (EULA) | Personalizada → enlazar `https://finisherlegacy.com/terms` (incluye reglas de la comunidad con tolerancia cero) |
| Copyright | `2026 Finisher Legacy` (cambiar por la razón social cuando exista — pendientes §12) |
| Precio | Gratis, con compras dentro de la app |
| Disponibilidad | Países donde se venden y envían los Tags |

**Por qué Salud y forma física + Deportes:** la función de uso diario es el entrenamiento (GPS, ritmo, audio de ánimo) y el registro de carreras propias; Apple reserva «Deportes» sobre todo a marcadores, noticias y equipos. Como secundaria, «Deportes» cubre resultados de eventos y medallas.

## Paso 8 — Clasificación por edad (cuestionario)

| Sección / pregunta | Respuesta |
|---|---|
| Controles parentales dentro de la app | No |
| Verificación de edad (age assurance) | No |
| Acceso web sin restricciones | No (solo abre páginas propias y de pago en el navegador del sistema) |
| Contenido generado por usuarios | **Sí** (momentos, comentarios, fotos; moderado: filtro, reportes, bloqueo, revisión en 24 h) |
| Mensajería y chat | **Sí** (comentarios y mensajes de ánimo de voz) |
| Publicidad | No |
| Lenguaje soez, terror, alcohol/tabaco/drogas, violencia, sexualidad/desnudos | Ninguno |
| Información médica o de tratamiento | No |
| Temas de salud o bienestar | Sí, poco frecuente (entrenamiento y fitness; sin consejos médicos) |
| Apuestas, concursos, cajas de botín | No |

Apple calcula la edad (esperado: 13+ por la interacción entre usuarios). No la elijas a mano.

## Paso 9 — Privacidad de la app (etiquetas «nutricionales»)

- [ ] ¿Recopila datos? **Sí.** Para **todos** los tipos: **vinculados a la identidad**, **no** usados para rastreo, única finalidad **Funcionalidad de la app** (no Publicidad, no Analítica, no Personalización).

| Categoría Apple | Tipo | De dónde sale |
|---|---|---|
| Información de contacto | Nombre | Registro |
| Información de contacto | Correo electrónico | Registro |
| Información de contacto | Número de teléfono | Datos de entrega |
| Información de contacto | Dirección física | Envío de pedidos |
| Salud y forma física | Forma física (Fitness) | Entrenamientos, resultados, tiempos, medallas |
| Ubicación | Ubicación precisa | Entrenamiento con GPS y seguimiento en vivo iniciados por el usuario |
| Contenido del usuario | Fotos o videos | Medallas, momentos, recuerdos, perfil |
| Contenido del usuario | Otro contenido del usuario | Comentarios, biografía, historias |
| Identificadores | ID de usuario | Legacy ID / nombre de usuario |
| Identificadores | ID del dispositivo | Token de push |
| Compras | Historial de compras | Pedidos y ampliaciones |

**No** se declara: Información financiera › Pago (la tarjeta se captura en la página de pago de Stripe; Apple cobra los bienes digitales), Diagnósticos (no hay SDK de crash/analítica), Datos de uso, Contactos, Audio (la app no graba), Historial de navegación, Identificador de publicidad.

Esta tabla es la misma que `app.config.ts › PRIVACY_MANIFEST › NSPrivacyCollectedDataTypes` — cambiarlas juntas.

**Privacy Manifest** (`ios.privacyManifests`, ya configurado): `NSPrivacyTracking = false`; APIs con motivo declarado (las que usan React Native y los módulos Expo instalados):

| API | Motivos | Quién la usa |
|---|---|---|
| UserDefaults | `CA92.1` | React Native, expo-constants, expo-notifications, expo-localization, expo-task-manager, expo-system-ui |
| FileTimestamp | `C617.1`, `0A2A.1`, `3B52.1` | React Native, AsyncStorage, expo-file-system |
| SystemBootTime | `35F9.1` | expo-device, boost (RN) |
| DiskSpace | `E174.1`, `85F4.1` | expo-file-system |

## Paso 10 — Universal links

- [ ] `APPLE_TEAM_ID` en el servidor (Paso 1).
- [ ] Comprobar `https://finisherlegacy.com/.well-known/apple-app-site-association` → 200, `Content-Type: application/json`, sin redirecciones, con el JSON de [pendientes-externos.md](./pendientes-externos.md#archivos-well-known-que-sirve-el-backend).
- [ ] Apple cachea el archivo en su CDN: tras cambiarlo, reinstala la app para probar. Prueba en el iPhone tocando un enlace `https://finisherlegacy.com/t/…` en Notas o Mensajes (no pegándolo en Safari).

## Paso 11 — Compras dentro de la app (ampliación de fotos)

Lo único digital que vende la app es **espacio extra de fotos para una historia**, **solo** con StoreKit (`expo-iap`), como exige la guía 3.1.1. Los bienes físicos se pagan con Stripe en el checkout web (3.1.3(e)). Detalle: backend `docs/renovacion/compras-dentro-de-app.md`.

- [ ] Business › **Paid Apps Agreement** firmado, con banco y formularios fiscales (estado *Active*) — PENDIENTE.
- [ ] Mi app › Monetización › Compras dentro de la app › **+** › **Consumible**. ID permanente sugerido `com.finisherlegacy.app.fotos10`; localizaciones es-MX y en-US («10 fotos más» / «10 more photos»); precio; captura de la hoja de compra + nota para la revisión: «Adds photo slots to the user's Legacy story; consumable; delivered by our server after verification».
- [ ] El **primer** producto se envía **junto con una versión** (selecciónalo en la versión antes de «Enviar a revisión»).
- [ ] Admin web › Límites y tarifas › la ampliación › «ID de producto en App Store» = el mismo ID.
- [ ] Usuarios y acceso › Integraciones › **Compras dentro de la app** › generar llave → `.env` del servidor: `APPLE_IAP_KEY_ID`, `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_PRIVATE_KEY`, `APPLE_BUNDLE_ID=com.finisherlegacy.app`, `APPLE_IAP_ALLOW_SANDBOX=true` (el revisor compra en sandbox) — PENDIENTE.
- [ ] Información de la app › **App Store Server Notifications** › Versión 2 → producción y sandbox: `https://finisherlegacy.com/api/webhooks/app-store` → «Enviar notificación de prueba» (200).
- [ ] Usuarios y acceso › **Sandbox** › crear testers y probar en TestFlight: comprar, cancelar, Ask to Buy, modo avión tras pagar, «Restaurar compras».

## Paso 12 — Información para la revisión y envío

- [ ] **Inicio de sesión requerido: Sí** → usuario y contraseña que imprime `php artisan app:review-account revision@finisherlegacy.com` (en producción, justo antes de enviar).
- [ ] **Contacto:** nombre, teléfono y correo reales del responsable — PENDIENTE (pendientes §13).
- [ ] **Notas:** bloque «App Store — Review Notes (English)» de [review-notes-es-en.md](./review-notes-es-en.md), con la URL del video.
- [ ] Capturas 6.9" (ver [screenshots.md](./screenshots.md)); con `supportsTablet: false` no se piden de iPad.
- [ ] Versión 1.0.0 › elegir el build › **Añadir para revisión** › **Enviar a revisión**.
- [ ] Recomendado: «Publicar manualmente esta versión» para controlar el día de salida.

## Después: actualizaciones

- Solo JavaScript / textos / imágenes: `npm run update:production -- "Qué cambió"` ([actualizaciones.md](./actualizaciones.md)). Apple lo permite para código JavaScript siempre que no cambie el propósito principal de la app ni agregue funciones que deban pasar revisión.
- Cambios nativos: subir `version`, `eas build` + `eas submit` y nueva revisión.
