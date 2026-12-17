# Google Play — paso a paso

Paquete: `com.finisherlegacy.app` · AAB firmado con **Play App Signing** · targetSdk **36** · Hermes · R8 (minify + shrinkResources) en release.

Marca cada casilla al terminarla. Todo lo que depende de tus cuentas también está en [pendientes-externos.md](./pendientes-externos.md) como **PENDIENTE**.

---

## Paso 0 — Requisitos previos (una sola vez)

- [ ] Cuenta de **Google Play Console** creada y verificada — PENDIENTE (pendientes §1).
- [ ] EAS CLI e inicio de sesión:
  ```bash
  npm i -g eas-cli
  eas login          # cuenta Expo dueña del proyecto (owner: zuriel2026s-team)
  eas whoami         # confirma la sesión
  ```
- [ ] En la carpeta del repo móvil: `npm ci`.
- [ ] Revisión de la configuración (no compila nada):
  ```bash
  npx expo config --type public > /dev/null && echo OK
  npx expo-doctor
  ```

## Paso 1 — Credenciales Android

- [ ] **Llave de subida (upload keystore):** EAS la genera en el primer build y la guarda en sus servidores. Para verla o descargar un respaldo:
  ```bash
  eas credentials --platform android    # perfil production › Keystore
  ```
  Guarda el respaldo fuera del repo.
- [ ] **Push (FCM)** — PENDIENTE (pendientes › Push):
  ```bash
  # google-services.json del proyecto Firebase (app Android com.finisherlegacy.app), fuera del repo
  eas env:create --environment production --name GOOGLE_SERVICES_JSON --type file \
    --value ./secrets/google-services.json --visibility secret
  eas credentials --platform android    # › Google Service Account › FCM V1 › subir la llave JSON
  ```
  Repite `eas env:create` con `--environment preview` si quieres push en los APK de prueba.

## Paso 2 — Versión

- [ ] Si es una versión nueva para usuarios, sube `app.json › expo.version` (hoy `1.0.0` → `1.0.1`, `1.1.0`…).
- [ ] El **versionCode lo incrementa EAS** solo (`eas.json`: `appVersionSource: "remote"` + `autoIncrement: true` en `production`). No lo escribas en `app.json`.
  ```bash
  eas build:version:get --platform android    # consulta el versionCode remoto
  ```

## Paso 3 — Probar el build release antes de la tienda (APK)

El perfil `preview` compila en **release** con R8, igual que producción: es la prueba real de que nada se rompió al minificar.

- [ ] ```bash
  eas build --profile preview --platform android
  ```
- [ ] Instala el APK en un teléfono con NFC y prueba: iniciar sesión · activar un Tag por NFC · tocar un Tag ya activado · entrenamiento con GPS · seguimiento en vivo con pantalla bloqueada · audio de ánimo con pantalla bloqueada · push · subir una foto · eliminar cuenta (abrir el diálogo, sin confirmar). La hoja de compra de «Ampliar espacio» solo funciona instalada desde una pista de Play (Paso 9).
- [ ] Si algo falla **solo** en release (p. ej. «módulo nativo no encontrado»), agrega una regla `-keep` en `app.config.ts › expo-build-properties › extraProguardRules` y vuelve a compilar.

## Paso 4 — Build de producción (AAB)

- [ ] ```bash
  eas build --profile production --platform android
  ```
  Sale un `.aab` con `EXPO_PUBLIC_API_URL=https://finisherlegacy.com/api/v1` y canal de actualizaciones `production`.

## Paso 5 — Crear la app y subir el primer AAB (a mano)

- [ ] Play Console › **Crear app** → nombre `Finisher Legacy`, idioma predeterminado **Español (Latinoamérica)** (o es-MX si aparece), **App**, **Gratis**, aceptar las declaraciones.
- [ ] Google **no permite que la API cree la primera versión**: Prueba y publicación › **Prueba interna** › Crear versión › subir el `.aab` (descárgalo del enlace que imprime EAS o desde expo.dev) › Guardar › Revisar › Implementar.
- [ ] Acepta **Play App Signing** cuando lo pida.
- [ ] Copia la **SHA-256 del certificado de firma de apps**: Prueba y publicación › Configuración › **Integridad de la app** › Firma de apps › «Certificado de la llave de firma de apps». Se usa en el Paso 11.

## Paso 6 — Envíos siguientes con `eas submit`

- [ ] Cuenta de servicio de Google con permiso de publicación — PENDIENTE (pendientes §5). El JSON va en `./secrets/google-play-service-account.json` (ignorado por git). Guía: https://docs.expo.dev/submit/android/
- [ ] ```bash
  eas submit --profile production --platform android --latest     # último build de producción
  eas submit --profile production --platform android --id <BUILD_ID>
  # o compilar y enviar en un paso:
  eas build --profile production --platform android --auto-submit
  ```
  `eas.json` lo deja en la pista **internal** como **borrador** (`releaseStatus: "draft"`); lo promueves en Play Console.

## Paso 7 — Ficha de Play Store (Crecimiento › Presencia en Play Store › Ficha principal)

**Nombre** (≤ 30): `Finisher Legacy`

**Descripción breve** (≤ 80):

| Idioma | Texto | Caracteres |
|---|---|---|
| es | `Entrena, comparte tu carrera en vivo y guarda tus medallas con tu Tag NFC.` | 74 |
| en | `Train, share your race live and keep your medals with your NFC Legacy Tag.` | 74 |

**Descripción completa** (≤ 4000) — español:

```
Finisher Legacy guarda tu historia como corredor en un solo lugar: tus entrenamientos, tus carreras, tus medallas y los recuerdos que hacen que cada meta valga la pena.

ENTRENA
• Registra tus entrenamientos al aire libre con GPS: distancia, tiempo y ritmo.
• Escucha mensajes de ánimo de tu gente mientras corres, incluso con la pantalla bloqueada.

TU LEGADO, ORGANIZADO
• Consulta tus eventos y resultados: distancia, tiempo y posición.
• Registra tus medallas con foto, tiempo, ritmo y la historia detrás de cada una.
• Guarda fotos y videos de cada carrera en tus recuerdos.

FINISHER LEGACY TAG (NFC)
• El Finisher Legacy Tag es una pieza física con chip NFC: placa octagonal con borde metálico y correa tejida, en cuatro diseños (Carmesí, Rosé, Grafito Oro y Carbono Forjado).
• Actívalo acercándolo al teléfono.
• Quien lo toque con su celular abre la historia que tú elijas, con la privacidad que tú decidas.

SEGUIMIENTO EN VIVO
• Comparte un enlace para que tu familia y amigos sigan tu avance durante la carrera.
• Solo se activa cuando tú lo inicias y se detiene cuando terminas.

COMUNIDAD
• Publica momentos de tus entrenamientos y carreras.
• Sigue a otros atletas, reacciona y comenta.
• Tú decides quién ve tu perfil y cada publicación: todos, seguidores o solo tú.
• Reporta contenido y bloquea perfiles en cualquier momento.

TIENDA
• Compra tu Finisher Legacy Tag y otras piezas físicas con pago seguro y envío a domicilio.

Tu cuenta es gratuita. Puedes eliminarla cuando quieras desde la app o en finisherlegacy.com/eliminar-cuenta.
```

**Descripción completa** — inglés (Ficha principal › Administrar traducciones › Inglés (Estados Unidos)):

```
Finisher Legacy keeps your story as a runner in one place: your workouts, your races, your medals and the memories that make every finish line worth it.

TRAIN
• Record your outdoor workouts with GPS: distance, time and pace.
• Listen to cheer messages from your people while you run, even with the screen locked.

YOUR LEGACY, ORGANIZED
• See your events and results: distance, time and position.
• Log your medals with a photo, time, pace and the story behind each one.
• Keep photos and videos of every race in your memories.

FINISHER LEGACY TAG (NFC)
• The Finisher Legacy Tag is a physical keepsake with an NFC chip: an octagonal plate with a metal rim and a woven strap, in four designs (Carmesí, Rosé, Grafito Oro and Carbono Forjado).
• Activate it by holding it near your phone.
• Anyone who taps it with their phone opens the story you choose, with the privacy you decide.

LIVE TRACKING
• Share a link so your family and friends can follow your progress during the race.
• It only starts when you start it and stops when you finish.

COMMUNITY
• Post moments from your workouts and races.
• Follow other athletes, react and comment.
• You decide who sees your profile and each post: everyone, followers or only you.
• Report content and block profiles at any time.

STORE
• Buy your Finisher Legacy Tag and other physical pieces with secure payment and home delivery.

Your account is free. You can delete it at any time from the app or at finisherlegacy.com/eliminar-cuenta.
```

**Categoría:** **Salud y bienestar** (Health & Fitness). Motivo: el uso diario de la app es entrenar (GPS, ritmo, audio de ánimo) y guardar los resultados de las carreras propias; en Play, «Deportes» agrupa sobre todo marcadores, noticias y equipos, y las apps de running están en Salud y bienestar. **Etiquetas:** Correr, Fitness, Seguimiento de actividad.

**Datos de contacto:** correo `hola@finisherlegacy.com` (el que publica la app; PENDIENTE confirmar que recibe — pendientes §8) · sitio `https://finisherlegacy.com` · teléfono: opcional, no lo pongas si no hay uno de soporte.

**Recursos gráficos** (detalle en [screenshots.md](./screenshots.md)):
- [ ] Ícono 512×512 PNG (exportar de `assets/images/icon.png`).
- [ ] Gráfico de funciones 1024×500 JPG/PNG (obligatorio).
- [ ] 2–8 capturas de teléfono (recomendado 4 o más, 1080×1920).

## Paso 8 — Contenido de la app (Política › Contenido de la app)

### 8.1 Política de privacidad
- [ ] `https://finisherlegacy.com/privacy`

### 8.2 Acceso a la app
- [ ] «Todas o algunas funciones están restringidas» → agregar instrucciones:
  - Nombre: `Cuenta de revisión`
  - Usuario / contraseña: los que imprime `php artisan app:review-account revision@finisherlegacy.com` en el **servidor de producción**.
  - Instrucciones: bloque «Google Play — App access» de [review-notes-es-en.md](./review-notes-es-en.md).

### 8.3 Anuncios
- [ ] **No** contiene anuncios (`AD_ID` está bloqueado en `app.config.ts`).

### 8.4 Clasificación de contenido (cuestionario IARC)
- [ ] Categoría: **Todos los demás tipos de apps** (no es juego).

| Pregunta | Respuesta | Motivo |
|---|---|---|
| Violencia, sangre, miedo | No | — |
| Sexualidad, desnudos | No | — |
| Lenguaje soez | No | El contenido de usuarios pasa por un filtro de lenguaje ofensivo. |
| Drogas, alcohol, tabaco | No | — |
| Apuestas / simulación de apuestas | No | — |
| ¿Los usuarios pueden interactuar o intercambiar contenido? | **Sí** | Momentos, comentarios, reacciones, seguir perfiles, mensajes de ánimo de voz. |
| ¿Comparte la ubicación del usuario con otros usuarios? | **Sí** | Seguimiento en vivo, solo si el usuario lo inicia y solo con quien tiene el enlace. |
| ¿Permite comprar bienes digitales? | **Sí** | Ampliación de espacio de fotos de una historia, solo con Google Play Billing. |
| ¿Es navegador web o buscador? | No | — |

Resultado esperado (lo decide IARC): «Mayores de 12 / Adolescentes» con «Los usuarios interactúan», «Comparte ubicación» y «Compras integradas».

### 8.5 Público objetivo
- [ ] Edad objetivo: **18 años o más** (los Términos piden 18+ o autorización del tutor). No marcar rangos de menores (evita el programa de Familias).
- [ ] ¿Podría atraer a niños? **No.**

### 8.6 Seguridad de los datos (Data safety)

- [ ] ¿Recopila o comparte datos de usuario? **Sí.**
- [ ] ¿Todos los datos se cifran en tránsito? **Sí** (solo HTTPS).
- [ ] ¿Ofrecen una forma de solicitar la eliminación? **Sí** → `https://finisherlegacy.com/eliminar-cuenta` (página pública con formulario; también dentro de la app).
- [ ] ¿Comparte datos con terceros? **No** en todos los tipos (proveedores de servicio —hosting, push, correo, paquetería, procesador de pagos— y lo que el usuario decide publicar no cuentan como «compartir» según Google).

| Tipo de dato (Play) | Recopilado | ¿Opcional? | Fines | Dónde lo pide la app |
|---|---|---|---|---|
| Info. personal › Nombre | Sí | No | Funcionalidad, Gestión de cuenta | Registro |
| Info. personal › Correo electrónico | Sí | No | Funcionalidad, Gestión de cuenta, Comunicaciones de la app | Registro, avisos de pedido |
| Info. personal › IDs de usuario | Sí | No | Funcionalidad, Gestión de cuenta | Legacy ID, nombre de usuario |
| Info. personal › Dirección | Sí | Sí | Funcionalidad | Envío de pedidos |
| Info. personal › Número de teléfono | Sí | Sí | Funcionalidad | Datos de entrega |
| Info. financiera › Historial de compras | Sí | Sí | Funcionalidad | Mis pedidos, ampliaciones compradas |
| Ubicación › Ubicación precisa | Sí | Sí | Funcionalidad | Entrenamiento con GPS y seguimiento en vivo, iniciados por el usuario |
| Salud y fitness › Información de fitness | Sí | Sí | Funcionalidad | Entrenamientos, resultados, tiempos, ritmos, medallas |
| Fotos y videos › Fotos, Videos | Sí | Sí | Funcionalidad | Medallas, momentos, recuerdos, foto de perfil |
| Mensajes › Otros mensajes en la app | Sí | Sí | Funcionalidad | Comentarios y mensajes de ánimo |
| Actividad en la app › Otro contenido generado por el usuario | Sí | Sí | Funcionalidad | Momentos, biografía, historias |
| Actividad en la app › Otras acciones | Sí | Sí | Funcionalidad | Seguir, reaccionar, bloquear, reportar |
| ID del dispositivo u otros IDs | Sí | Sí | Funcionalidad | Token de notificaciones push |

**No** se recopila: información de pago (la tarjeta se captura en la página de pago de Stripe en el navegador; los bienes digitales los cobra Google), contactos, calendario, archivos, audio (la app no graba; los mensajes de voz los graban otras personas en la web), historial web, **diagnósticos / fallos** (no hay SDK de analítica ni de crash en `package.json`), ID de publicidad.
Si algún día se agrega Sentry, Firebase Analytics o similar: actualiza esta tabla, la de [app-store.md](./app-store.md) y `app.config.ts › PRIVACY_MANIFEST` a la vez.

### 8.7 Declaraciones de permisos

- [ ] **Servicios en primer plano** (obligatorio con targetSdk ≥ 34):

| Tipo | Caso de uso | Descripción para pegar | Si se interrumpe | Video |
|---|---|---|---|---|
| `location` | User-initiated location sharing / tracking | El atleta inicia un entrenamiento o el seguimiento en vivo de su carrera; la app mide la distancia y comparte su avance con quienes tienen el enlace mientras el teléfono está bloqueado. Hay una notificación permanente y se detiene desde la app. | El entrenamiento queda incompleto y sus seguidores dejan de ver su posición. | YouTube no listado (guion en review-notes) |
| `mediaPlayback` | Media playback | El atleta escucha los mensajes de ánimo y el audio de su entrenamiento con la pantalla bloqueada mientras corre. | El audio se corta a media sesión. | Mismo video |

- [ ] **Ubicación en segundo plano:** no aplica (`ACCESS_BACKGROUND_LOCATION` bloqueado; Android usa servicio en primer plano).
- [ ] **Fotos y videos (`READ_MEDIA_*`):** no aplica (bloqueados; se usa el selector de fotos del sistema).
- [ ] **Apps de salud** (si aparece): «Actividad física y fitness». Sin datos médicos ni Health Connect.
- [ ] Funciones financieras, gobierno, noticias, VPN: **No.**

## Paso 9 — Productos integrados (ampliación de fotos)

Lo único digital que vende la app es **espacio extra de fotos para una historia** («Ampliar espacio»), solo con **Google Play Billing** (`expo-iap`). Los bienes físicos (Tag, tarjeta de ánimo) se pagan con Stripe en el checkout web. Detalle técnico: backend `docs/renovacion/compras-dentro-de-app.md`.

- [ ] **Perfil de pagos** activo (Configuración › Perfil de pagos: banco e información fiscal) — PENDIENTE.
- [ ] Haber subido un AAB con `expo-iap` (Paso 5): Play solo muestra «Monetizar › Productos» si el AAB incluye el permiso `BILLING`.
- [ ] Monetizar › Productos › **Productos únicos** › Crear: ID permanente (sugerido `fotos_10`), nombre y descripción es/en, precio en MXN, estado **Activo**. La app lo **consume** al acreditarlo.
- [ ] Admin web › Límites y tarifas › la ampliación › «ID de producto en Google Play» = el mismo ID.
- [ ] Cuenta de servicio del **servidor** (Google Play Android Developer API) con «Ver información financiera» y «Gestionar pedidos» → `.env` del servidor: `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, `GOOGLE_PLAY_PACKAGE_NAME=com.finisherlegacy.app` — PENDIENTE.
- [ ] Notificaciones en tiempo real (reembolsos): tema Pub/Sub con push a `https://finisherlegacy.com/api/webhooks/google-play` (variables `GOOGLE_PLAY_RTDN_*` del backend) — PENDIENTE.
- [ ] Configuración › **Pruebas de licencias**: agrega los Gmail de prueba. La compra solo funciona con la app instalada desde una pista de Play (no por `adb`).

## Paso 10 — Cuenta personal nueva: 12 testers × 14 días

Solo si la cuenta de Play es **personal** y se creó después del 13-nov-2023. Con cuenta de **organización** no aplica.

- [ ] **Prueba cerrada** con **≥ 12 testers** inscritos **14 días seguidos** (si alguien sale, su conteo se reinicia).
- [ ] Panel › **Solicitar acceso a producción** (Google responde en ~7 días).

Ruta: Prueba interna → Prueba cerrada → Producción (en la pista › **Promover versión**).

## Paso 11 — App Links (`https://finisherlegacy.com/n/…` abre la app)

- [ ] `.env` del servidor de producción: `ANDROID_SHA256_CERT_FINGERPRINTS=<SHA-256 de Play App Signing>` (Paso 5). Puedes añadir, separada por coma, la SHA-256 de la llave de subida de EAS (`eas credentials --platform android`) para que también verifiquen los APK de `preview`.
- [ ] Comprobar que `https://finisherlegacy.com/.well-known/assetlinks.json` responde 200 con el JSON de [pendientes-externos.md](./pendientes-externos.md#archivos-well-known-que-sirve-el-backend).
- [ ] Con la app instalada desde Play: `adb shell pm get-app-links com.finisherlegacy.app` → el dominio debe salir `verified`.

## Paso 12 — Enviar a revisión / publicar

- [ ] Panel › «Configura tu app»: todas las tareas en verde.
- [ ] Justo antes de enviar, en producción: `php artisan app:review-account revision@finisherlegacy.com` y pega las credenciales nuevas en «Acceso a la app».
- [ ] Producción (o la pista elegida) › Crear versión › elegir el AAB › notas de la versión es/en › **Enviar a revisión**.
- [ ] Primera versión de producción: **lanzamiento por etapas** (p. ej. 20 %).

## Después: actualizaciones

- Solo JavaScript / textos / imágenes: `npm run update:production -- "Qué cambió"` ([actualizaciones.md](./actualizaciones.md)). No pasa por revisión.
- Cambios nativos (plugins, permisos, `app.json`, `app.config.ts`, librerías nativas): subir `version` y repetir Pasos 2, 4 y 6.
