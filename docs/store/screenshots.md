# Capturas de pantalla — paso a paso

Las capturas deben salir de la **app real** en un teléfono real o simulador (no maquetas). Usa la **cuenta de revisión** (datos «[DEMO]») o una cuenta real con permiso de las personas que aparezcan. Nunca muestres correos, tokens ni datos de terceros. — PENDIENTE: tomarlas (pendientes §10).

## Paso 1 — Qué pantallas (en este orden)

| # | Pantalla | Cómo llegar | Texto sugerido encima (opcional) |
|---|---|---|---|
| 1 | Inicio | Pestaña Inicio | «Tu historia como corredor, en un lugar» |
| 2 | Entrenamiento en curso | Inicio › tarjeta de entrenamiento › empezar (GPS) | «Entrena con GPS y ánimo en tus audífonos» |
| 3 | Recuerdos | Pestaña Recuerdos | «Tus medallas y recuerdos» |
| 4 | Detalle de medalla o historia | Recuerdos › una medalla | «La historia detrás de cada meta» |
| 5 | Activar el Tag | Recuerdos › «Activar una pieza con NFC» | «Activa tu Finisher Legacy Tag con NFC» |
| 6 | Seguimiento en vivo | Una carrera propia › Seguimiento en vivo (si no hay participación real, omítela) | «Tu gente te sigue en vivo» |
| 7 | Comunidad | Pestaña Comunidad | «Comparte tus momentos» |
| 8 | Colecciones | Pestaña Colecciones (los 4 diseños del Tag) | «Carmesí, Rosé, Grafito Oro, Carbono Forjado» |

Play: 2–8 capturas. App Store: 3–10 por tamaño (6.9"). Usa las mismas en es y en si no traduces la interfaz.

## Paso 2 — Tamaños

| Tienda | Tamaño | Reglas |
|---|---|---|
| Google Play (teléfono) | **1080×1920** (9:16) recomendado | PNG o JPG, 320–3840 px por lado, **el lado largo no puede medir más del doble del corto** (máx. 2:1). Una captura directa de un teléfono 1080×2400 (2.22:1) **se rechaza**: recórtala a 1080×1920 o 1080×2160. |
| Google Play (gráfico de funciones) | **1024×500** | JPG o PNG sin transparencia. Obligatorio. |
| Google Play (ícono) | **512×512** | PNG 32 bits. |
| App Store iPhone 6.9" | **1320×2868** (o 1290×2796 / 1260×2736) | PNG o JPG **sin transparencia**. Cubre también 6.5". |
| App Store iPhone 6.5" | 1284×2778 / 1242×2688 | Solo si no subes 6.9". |
| App Store iPad | — | No se piden (`supportsTablet: false`). |

## Paso 3 — Android con `adb` (teléfono por USB)

```bash
adb devices                                    # debe aparecer como "device"
# Barra de estado limpia (9:41, batería llena, sin notificaciones)
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false

# Navega en el teléfono y captura cada pantalla:
mkdir -p shots/android
adb exec-out screencap -p > shots/android/01-inicio.png

# Al terminar
adb shell am broadcast -a com.android.systemui.demo -e command exit
```

Guárdalas fuera del repo (o en una carpeta ignorada). Recorta a 1080×1920 antes de subir a Play.

## Paso 4 — iPhone

- **Simulador (tamaño exacto, requiere Mac):** build de simulador (`eas build --profile development --platform ios` con `ios.simulator: true`, o `npx expo run:ios`), simulador **iPhone 16 Pro Max** (1320×2868):
  ```bash
  xcrun simctl status_bar booted override --time 9:41 --batteryLevel 100 --cellularBars 4
  xcrun simctl io booted screenshot 01-inicio.png
  ```
  NFC no funciona en el simulador: la pantalla «Acerca tu tag» se puede capturar igualmente.
- **iPhone real (sin Mac):** botón lateral + subir volumen en un iPhone 15/16 Pro Max (1290×2796 / 1320×2868). Las capturas del sistema no tienen transparencia.

## Paso 5 — Gráfico de funciones (solo Play)

1024×500 px, fondo claro de marca `#F8F7F3`, monograma FL y el Tag. Sin texto pequeño ni información importante en los bordes (Play lo recorta en algunos lugares). — PENDIENTE: diseñarlo.

## Paso 6 — Subir

- Play Console › Presencia en Play Store › Ficha principal › Recursos gráficos (y en cada traducción).
- App Store Connect › la versión › Vista previa y capturas de pantalla › iPhone 6.9" (en cada localización).
