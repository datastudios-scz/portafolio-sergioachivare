# Rendimiento

Skill: `web-perf`. Medido sobre el sitio publicado (GitHub Pages, con compresión real), Lighthouse 12.

## Presupuesto y estado (2026-12-28)

| Métrica | Meta | Medido |
|---|---|---|
| Peso total de la carga inicial (comprimido) | ≤ 300 KB | **158 KB** |
| JS propio sin comprimir | ≤ 60 KB | ~58 KB (18 KB transferidos). Al límite: otra escena con guion propio pide partir el módulo |
| LCP móvil | ≤ 2,0 s | **1,6–1,8 s** |
| CLS | ≤ 0,02 | **0** |
| TBT móvil | ≤ 100 ms | **30 ms** de mediana (3 corridas; ver nota) |
| Lighthouse móvil | 95 / 95 / 100 / 100 | **100 / 100 / 100 / 100** de mediana |
| Lighthouse escritorio | — | **100 / 100 / 100 / 100** |

Carga inicial por tipo (transferido, 2026-12-28): HTML 26 KB · fuente 52 KB · imágenes 34 KB · CSS 24 KB · JS 19 KB.
Las dos ilustraciones del caso real (29 y 17 KB) se descargan recién al llegar a la diapositiva de al lado.
Estas medidas son con tres diapositivas del caso. Una se quitó el mismo día y la página quedó unos 3 KB más liviana;
no se volvió a medir.

**Nota sobre la TBT.** Lighthouse móvil usa throttling *simulado*: multiplica por 4 lo que dura cada tarea en el
equipo que mide. Con el equipo ocupado aparecen tareas largas que un celular real no tendría: en 5 corridas seguidas
la TBT fue 170, 30, 50, 490 y 0 ms. Un perfil local con la CPU frenada ×4 de verdad (Playwright + CDP,
`Emulation.setCPUThrottlingRate`) da solo dos tareas de 51 y 57 ms (TBT ≈ 8 ms). Lo más costoso del arranque es el
retrato de puntos (`renderPortrait`: ~420 ms repartidos en ~200 cuadros de 2 ms con CPU ×4). Si algún día hace
falta bajar más: menos puntos en móvil o 30 cuadros por segundo durante los 3 s del armado.
Las capturas de cada diapositiva se descargan cuando esa diapositiva queda al lado de la actual.

## Mediciones

| Fecha | Cambio | Móvil Perf/A11y/BP/SEO | LCP móvil | TBT | Peso |
|---|---|---|---|---|---|
| 2026-11-13 | Primera publicación | 100 / 96 / 100 / 100 | 1,2 s | 50 ms | 159 KB |
| 2026-11-13 | Fuente recortada (90 → 53 KB) | 98 / 95 / 100 / 100 | 1,7 s | 140 ms | 123 KB |
| 2026-11-13 | Sin layout forzado al arrancar + arreglos de A11y | **100 / 100 / 100 / 100** | 1,4–1,6 s | 0–20 ms | 123 KB |
| 2026-11-13 | Rediseño v2: 17 diapositivas, 4 maquetas animadas, íconos SVG (HTML 91 KB sin comprimir) | 99 / 100 / 100 / 100 | 1,6 s | 80 ms | 134 KB |
| 2026-11-13 | Tercera ronda: login y visor con chat como el producto real, pestañas guiadas, mapa de IA; se quitan 6 capturas (HTML 96 KB, JS 47 KB sin comprimir) | 98 / 100 / 100 / 100 (mediana de 5; Perf 88–100) | 1,3–1,6 s | 50 ms (mediana; 0–490) | 142 KB |
| 2026-12-28 | Quinta ronda: el caso real, 3 diapositivas y 3 escenas (HTML 114 KB, CSS 104 KB, JS 59 KB sin comprimir) | 100 / 100 / 100 / 100 (mediana de 3; Perf 99–100) | 1,6–1,8 s | 30 ms (mediana; 20–30) | 158 KB |

(La variación de LCP entre corridas en vivo es de ±0,3 s por la red; se toman dos corridas.)

**Fluidez de las escenas** (2026-12-28, Chrome con la placa integrada, 1440×900 y 1920×1080): la fábrica y los
agentes corren a 58–59 cuadros por segundo, con 16,7 ms de mediana. En la primera visita quedan dos tirones: ~200 ms en
la fábrica, a propósito cuando la escena está a oscuras y nada se mueve, y ~100 ms al empezar a entrar a los agentes.

## Qué se hizo y por qué

- **Imágenes** (`npm run img`): AVIF + WebP en 640 / 1080 / hasta 1920 px; el HTML ofrece AVIF solo cuando pesa menos
  que WebP (en capturas con mucho texto a veces no). Calidad AVIF 60 con croma 4:4:4 y WebP 82 para que los números
  se lean. Fondo borroso de 16 px mientras cargan. 8,2 MB de originales → cada visitante baja solo la variante que necesita.
- **Márgenes recortados** en 10 tableros: más dato visible por píxel.
- **Fuente**: Archivo variable de Google Fonts (90 KB) → instanciada a ancho 62–100 y peso 400–850, recortada a los
  caracteres del español (`fontTools`): **53 KB**. Con `preload` y `font-display: swap`.

  ```bash
  python -m fontTools.varLib.instancer fuente.woff2 wdth=62:100 wght=400:850 -o inst.ttf
  python -m fontTools.subset inst.ttf --flavor=woff2 --output-file=archivo-es.woff2 \
    --unicodes="U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20AC,U+2122,U+2190-2193" \
    --layout-features="kern,liga,calt,tnum,lnum,case,ccmp,locl,mark,mkmk" --no-hinting
  ```
- **Portada sin imagen pesada**: el retrato de puntos sale de un PNG de 10 KB; la foto real (13 KB AVIF) carga con
  prioridad baja. El LCP es texto.
- **JS**: un módulo diferido, sin frameworks. Al arrancar no fuerza layout (se movió `scrollTop` y la medición del
  riel al cuadro siguiente): la tarea larga de 111 ms con CPU ×4 desapareció.
- **Caché**: `app.css` y `app.js` con `?v=<hash>` (los pone `tools/build.mjs`).

## Cómo medir de nuevo

```bash
export CHROME_PATH="/c/Program Files/Google/Chrome/Application/chrome.exe"
npx --yes lighthouse@12 https://datastudios-scz.github.io/portafolio-sergioachivare/ --quiet \
  --chrome-flags="--headless=new" --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output-path=.lh/mobile.json
node .claude/skills/web-perf/scripts/lh_summary.mjs .lh/mobile.json
```
