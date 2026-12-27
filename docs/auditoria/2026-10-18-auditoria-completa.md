# Auditoría completa de Bitácora Orbital

**Fecha:** 18 de octubre de 2026
**Versión auditada:** `874727e` (rama `feat/tu-pueblo`, PR #3 apilado sobre el PR #2). Solo lo confirmado en git; no se miraron los cambios sin confirmar de la sesión de balance (`motor.js`, `pueblo.js`, `pueblo-datos.js`, `jugar.mjs`, `motor-pueblo.test.mjs`).
**Fuentes:** cuatro auditorías especializadas (arquitectura, diseño de juego, rendimiento, UX y calidad), consolidadas y deduplicadas aquí. Algunas afirmaciones se comprobaron de nuevo contra `HEAD` (workflow de Pages, carga de three.js desde dos CDN, `asimila: 0.35`, regla de migración de `motor.js:442`, intervalo de decisiones en años, salto del cuestionario a otra escala, bucle de `Partida.paso`, `main` con solo 3 commits).

**Escalas usadas en todo el documento**
- Severidad: **Crítico** (rompe la experiencia o deja la publicación sin protección), **Alto**, **Medio**, **Bajo**.
- Esfuerzo: **S** (medio día o menos), **M** (1 a 3 días), **L** (una semana o más).
- **[BALANCE]** marca un hallazgo que se cruza con la sesión que está rebalanceando Tu pueblo (refugio de ~221 personas, «Huir al sur» frente a «Inventar abrigo», asimilación). No hay que hacerlo dos veces: se deja a esa sesión o se coordina con ella.

---

## 1. Veredicto en 10 líneas

1. El proyecto está **sano en su núcleo y frágil en sus bordes**: funciona bien en un escritorio moderno, pero tiene poca protección ante fallos, móviles y cambios.
2. Fortaleza real: el **motor de población es puro, determinista y está muy bien probado** (120 pruebas, huellas bit a bit). Historia calibra y es reproducible.
3. Fortaleza real: los textos son claros, citan fuentes, respetan `prefers-reduced-motion`, y la gestión de foco de las tarjetas de la partida está muy trabajada.
4. Fortaleza real: el contenido de Tu pueblo ya es **datos** (`pueblo-datos.js`), así que la mayoría de los arreglos de diseño son cambios de datos y reglas, no reescrituras.
5. **Problema 1, red de seguridad:** `main` se publica sin correr pruebas y no está protegida. Si cae un CDN o no hay WebGL, la página queda muda (ni el cuestionario funciona).
6. **Problema 2, arranque:** el hilo principal se bloquea **~4 s en escritorio y ~22 s en un móvil medio**, y la mitad de ese trabajo se tira (texturas que se reemplazan, un motor que nadie usa).
7. **Problema 3, ritmo de Tu pueblo:** el 23 % de las decisiones llega en el **primer segundo** y después hay **~4 minutos sin decidir nada**. El pueblo queda encerrado y el **origen decide el resultado** más que las decisiones.
8. **Problema 4, decisiones sin peso visible:** hay opciones que no hacen nada o que dominan, las consecuencias no se ven en pantalla y algunas tarjetas «En la realidad» llegan 200.000 años fuera de época.
9. **Problema 5, arquitectura en los bordes:** la interfaz corre **dentro** del paso del motor (un error de DOM apaga «La Tierra»), `Space` es dueño de la partida e `index.html` tiene 2.388 líneas. Eso frena las fases 2 y 4.
10. Recomendación: **primero la red de seguridad** (CI y página robusta, días), luego arranque y móvil, después el juego junto con la sesión de balance, luego UX, y la reestructuración al final, con Historia idéntica bit a bit en cada paso.

---

## 2. Puntuación por área

| Área | Nota | Por qué |
|---|:---:|---|
| Arquitectura | **6/10** | El motor puro y determinista es de calidad alta, pero el cableado con la vista y la interfaz, la propiedad del estado y el monolito `index.html` no escalan a las fases 2 y 4. |
| Diseño de juego | **5/10** | Historia es un buen modelo; Tu pueblo todavía no cumple sus propias reglas de «sin decisiones de adorno» y «sin opción obvia», y no tiene metas. |
| Rendimiento | **5/10** | En marcha va a 60 fps en escritorio y no tiene fugas, pero el arranque es muy lento y en móvil la simulación y el render dan tirones. |
| UX / accesibilidad | **6/10** | Buen cuidado del foco en la partida y del movimiento reducido; fallan el celular acostado, los modales, el descubrimiento de «La Tierra» y el cuestionario que te saca del juego. |
| Calidad / pruebas / despliegue | **5/10** | Las pruebas del motor son excelentes, pero no corren en CI, `main` no está protegida, `calibrar.mjs` falla por tiempo de reloj y la interfaz no tiene ninguna prueba. |

---

## 3. Hallazgos deduplicados

Prefijos: **Q** calidad, pruebas, despliegue y robustez · **R** rendimiento · **D** diseño de juego · **U** UX y accesibilidad · **A** arquitectura. Cada hallazgo indica de qué informes viene (1 arquitectura, 2 diseño, 3 rendimiento, 4 UX y calidad).

### 3.1 Calidad, pruebas, despliegue y robustez (Q)

**Q1. Se publica sin pruebas y `main` no está protegida** · Crítico · S · (1-A2, 4-6.1)
- Evidencia: `.github/workflows/pages.yml` solo copia y publica en cada push a `main`. No hay otro workflow, ni `package.json`. Los PR #2 y #3 no tienen checks. La API de GitHub responde «Branch not protected» para `main`.
- Por qué importa: las huellas son la única garantía de que Historia sigue idéntica bit a bit. Hoy un merge con una huella rota sale a producción igual.
- Arreglo: workflow `pruebas.yml` (`pull_request` y `push` a `main`; `setup-node` 24; `node --test "pruebas/*.test.mjs"`). En `pages.yml`, un job `pruebas` y `publicar: needs: pruebas`. Después, proteger `main` exigiendo PR y el check `pruebas` (lo hace el dueño en Settings → Branches). Ojo: `main` hoy no tiene la carpeta `pruebas/` (solo 3 commits), así que el workflow tiene sentido a partir del merge del PR #2.

**Q2. Sin WebGL o con un CDN caído, la página queda rota y sin mensaje** · Crítico · S · (1-A4, 3-9, 4-1.1)
- Evidencia: `index.html:1173-1174` carga three r128 de cdnjs y OrbitControls de jsDelivr, sin `integrity`. `index.html:1334` crea el `WebGLRenderer` sin `try`. La interfaz usa `Space` en su primera línea útil (`:2022`). Probado con Edge: bloqueando los CDN o con `--disable-3d-apis` sale `THREE is not defined` / `Space is not defined` y el botón «Pon a prueba» no abre.
- Por qué importa: equipos escolares con GPU bloqueada o redes que filtran jsDelivr. El cuestionario y las misiones no necesitan 3D.
- Arreglo: copiar `three.min.js` y `OrbitControls.js` r128 a `vendor/` y añadir `vendor` al `cp` de `pages.yml` (un solo origen, sin SRI, sin avisos de *Tracking Prevention*). Envolver la creación de `Space` en `try` y, si falla, mostrar un aviso `role="alert"` («Tu navegador no puede mostrar la vista 3D; puedes usar el cuestionario y las misiones») con un `Space` nulo de la misma API para que la interfaz siga viva. Añadir `<noscript>`.

**Q3. Los oyentes de la interfaz corren dentro del paso del motor** · Alto · S · (1-A1)
- Evidencia: `motor.js:620-626` llama a los oyentes en el momento del hito, desde `innovar`, `desplazar` y `revisarHitos`; `partida.js` (`motor.alHito` → `emitir`) llega a `panel.js:294-305` y a `fill(current)` de `index.html:2246-2251`. `emitir` no protege a cada oyente.
- Por qué importa: si un oyente lanza, el paso del motor queda a medias (el hito registrado pero sin el bit de innovación) y la excepción sube hasta `Space`, que desactiva «La Tierra» para siempre (`index.html:1979-1982`). Reproducido en Node. Aunque nada falle, la interfaz pinta un estado a medio paso.
- Arreglo, sin tocar el motor: en `Partida`, el oyente de `alHito` solo encola y pausa; los eventos `hito`, `decision` y `fin` se emiten **después** de `motor.avanzar(d)`. `emitir` envuelve cada oyente en `try/catch`. Prueba nueva: un oyente que lanza no cambia la huella.

**Q4. El bucle de render solo protege la escala activa** · Medio · S · (1-A6)
- Evidencia: `index.html:1983-1986`: `controls.update`, `renderer.render`, `updateLabels` y `updateCosmosLabels` están fuera del `try`.
- Por qué importa: una excepción ahí corta `requestAnimationFrame` y congela toda la app.
- Arreglo: pedir `requestAnimationFrame(frame)` al principio de `frame`, o `try/finally`, con un contador para no inundar la consola.

**Q5. Sin control de caché de los scripts** · Medio · S · (1-A5, 4-6.2)
- Evidencia: `index.html:1322-1329` carga `poblacion/*.js` sin versión; Pages sirve con `max-age=600`.
- Por qué importa: tras publicar, un visitante puede mezclar un `index.html` nuevo con un `panel.js` viejo. En esta rama las APIs entre `partida.js`, `pueblo.js` y `panel.js` cambian juntas.
- Arreglo: en `pages.yml`, después de copiar, `sed` que añada `?v=${GITHUB_SHA::8}` a cada `poblacion/*.js` (y a `vendor/` cuando exista).

**Q6. La huella no cubre los hitos** · Medio · S · (1-A3)
- Evidencia: `pruebas/ayuda.mjs` (`huella`) no incluye `motor.hitos()` (id y año) ni la población total ni el saber agrícola.
- Por qué importa: el arreglo de Q3 hecho mal, o un refactor que mueva `revisarHitos`, cambiaría el orden o el año de los hitos y pasaría las huellas.
- Arreglo: añadir `JSON.stringify(m.hitos())` y el total a la huella, con los valores esperados sacados **una vez de `HEAD` antes de cualquier refactor**. Guardar también la salida de `calibrar.mjs` (30 semillas) como archivo de referencia.

**Q7. Criterios de tiempo de reloj que dan falsos rojos** · Alto · S · (4-5.3, 4-5.5) · **[BALANCE]** (toca `jugar.mjs`)
- Evidencia: `calibrar.mjs:52` exige una mediana de menos de 2.000 ms por partida y **falla en `HEAD`** en la máquina de auditoría (2.369 ms) con todos los criterios de comportamiento en verde. `jugar.mjs:114` exige que Tu pueblo no tarde más de 1,15× Historia; su primera ronda dio 1,25×. `jugar.mjs` tarda 27 minutos.
- Por qué importa: en un runner de GitHub compartido darán rojos falsos, y el equipo aprenderá a ignorar el rojo.
- Arreglo: opción `--sin-tiempo` (o `CI=1`) que vuelve informativos los criterios de tiempo. `calibrar.mjs` y `jugar.mjs 8` solo en `workflow_dispatch` o cada noche, nunca como compuerta de cada push. La parte de `jugar.mjs` se coordina con la sesión de balance, que tiene ese archivo abierto.

**Q8. Pérdida del contexto WebGL sin aviso** · Medio · S · (3-12, 4-1.2)
- Evidencia: no hay oyentes de `webglcontextlost` ni `webglcontextrestored`. three r128 sí se recupera cuando el navegador restaura el contexto (probado), pero si no lo restaura (habitual en iOS sin memoria) el lienzo queda negro.
- Arreglo: escuchar `webglcontextlost`, pausar la partida y, si no llega `restored` en ~3 s, mostrar «La vista 3D se reinició; toca para recargar».

**Q9. La interfaz no tiene ninguna prueba** · Medio · M · (4-5.2, 1-B6)
- Evidencia: las ~1.000 líneas de lógica de `index.html`, `vista.js` y `PanelTierra.iniciar` (`panel.js:87-374`, la máquina de estados más enredada) no tienen pruebas. Nada comprueba que cada `go` de `QUIZ` o `MISSIONS` exista, ni que existan los 42 ids que usa `panel.js`. Q2, U3 y U5 estaban justamente ahí.
- Arreglo, por orden de rendimiento: (1) humo con Playwright (cargar sin errores de consola, recorrer las 5 escalas, abrir y cerrar modales comprobando el foco, empezar Tu pueblo y elegir, capturas a 1280×800, 375×812 y 844×390, más `axe-core`); (2) prueba de `PanelTierra.iniciar` con jsdom y una partida falsa; (3) validación de referencias cruzadas de los datos de `index.html`.

**Q10. Herramientas mínimas ausentes** · Medio · S · (1-B10, 4-6.4)
- Evidencia: no hay `package.json`, linter, `.editorconfig` ni `.gitattributes`; el repositorio se trabaja en Windows con `core.autocrlf=true`.
- Arreglo: `package.json` privado, sin dependencias de ejecución, con `engines.node >= 24` y scripts `test`, `test:rapido`, `calibrar`, `jugar`, `servir`. `.gitattributes` con `* text=auto eol=lf` y binarios marcados. ESLint con reglas mínimas (`no-undef`, `no-unused-vars`) más adelante; Prettier solo con `--check`, sin reformatear todo de golpe.

**Q11. Higiene de git y de los PR** · Medio · S · (4-6.5, 1-B10)
- Evidencia: PR #2 (+6.019 líneas, 22 archivos) y PR #3 apilado (+3.105, 19 archivos). Hay restos `.git/worktrees/{base,head,old,pre}` huérfanos. El plan `docs/superpowers/plans/2026-10-15-poblacion-historia.md` pesa 156 KB y sus fragmentos de código ya están desactualizados.
- Por qué importa: si el PR #2 se fusiona con *squash*, el #3 queda con 27 commits duplicados y conflictos.
- Arreglo: fusionar el #2 con **merge commit** (no *squash*), cambiar la base del #3 a `main` y comprobar que su diff quede solo con Tu pueblo. `git worktree prune -v` (lo ejecuta el dueño). Marcar los planes como históricos en su cabecera. Próximos PR más chicos, por capa.

**Q12. Detalles de la suite y de las acciones** · Bajo · S · (4-5.4, 4-6.3)
- Evidencia: la suite tarda entre 7,5 s y 17 s según la máquina; el 70 % son tres huellas. Las acciones de `pages.yml` van fijadas por etiqueta mayor.
- Arreglo: `npm run test:rapido` (sin las huellas largas, < 2 s) para el día a día; `npm test` completo en CI. Fijar acciones por SHA y activar Dependabot para `github-actions`.

### 3.2 Rendimiento (R)

**R1. El arranque bloquea 4 s en escritorio y ~22 s en móvil, y la mitad se tira** · Crítico · S–M · (3-1, 4-1.3, 1-A8)
- Evidencia (Edge con GPU real): tarea larga única de 4,0–4,2 s en escritorio y 21,7 s en móvil emulado (CPU ×4). Las texturas procedurales cuestan 2,76 s, de las que **1,50 s** son de cuerpos que enseguida reciben su JPG real (`index.html:1413`, `:1431`, `:1494-1529`). `rock()` (`:1245-1271`) recorre 90 cráteres por píxel (≈ 11,8 M iteraciones por luna). Además se construyen al arrancar todas las nubes de puntos (110.000 de la Vía Láctea, ~90.000 del Grupo Local, 20.600 estrellas) y `Partida.crear` + `VistaTierra.crear` (150–405 ms) aunque nadie entre a «La Tierra». Como `loadTex` se llama al final del mismo bloque, **las 17 imágenes no empiezan a bajar hasta que termina el bloqueo**. No hay indicador de carga: la pantalla queda negra.
- Por qué importa: en un móvil medio la app tarda medio minuto en responder; muchos usuarios se van antes.
- Arreglo, de menor a mayor esfuerzo: (1) lanzar las descargas antes de generar nada (`loadTex` arriba o `<link rel="preload">`); (2) no generar la textura procedural de los cuerpos con JPG real, solo en el `onError`; (3) limitar `rock()` a la caja de cada cráter u hornear las 7 procedurales restantes como WebP; (4) crear `Partida`, `VistaTierra` y las escenas de estrellas, galaxia y grupo al primer uso o en `requestIdleCallback`; (5) un `#cargando` con «Preparando el universo…» que se quita en el primer cuadro. Meta: < 1 s en escritorio y 3–5 s en móvil.

**R2. Un paso de la simulación no cabe en el presupuesto de 3 ms** · Alto · M–L · (3-2, 1-C.4)
- Evidencia: `partida.js` mira el presupuesto **después** de cada paso, así que no limita el coste de uno solo. Desde −78.000 un paso cuesta p50 2,4–4,5 ms y p99 ~11 ms en escritorio; en móvil emulado, p50 24 ms y máximo 67 ms. Con la partida en marcha, el móvil da 43,5 fps con el 23 % de los cuadros por encima de 33 ms. `migrar` es el 60 % del paso e `innovar` el 30 %.
- Arreglo: ya, una mitigación barata (no dar un paso en un cuadro que ya va tarde). Después, **perfilar** `migrar` y `migrarConPueblo`. Solo si «La Tierra» en móvil pasa a ser central, mover la simulación a un Web Worker (ver Fase 4 y la sección 5).

**R3. En móvil cada cuadro es caro aunque la escena esté quieta** · Alto · S · (3-3)
- Evidencia: `antialias: true` con `setPixelRatio(min(dpr, 2))` (`index.html:1334-1335`, verificado) da un lienzo de 824×1830 con MSAA 4× (≈ 48 MB de framebuffer). Seis paneles usan `backdrop-filter: blur`, que se recalcula en cada cuadro sobre un lienzo que siempre cambia. Sin interacción, 440–630 ms de JS por segundo en móvil emulado.
- Arreglo: DPR máximo 1,5 en pantallas táctiles (luego adaptativo), valorar `antialias: false` con DPR ≥ 1,5, quitar `backdrop-filter` en `@media (pointer: coarse)` (fondo opaco al 85 %), `will-change: transform` en `.tag`. Hay que confirmarlo en un teléfono real, porque la GPU del emulador era de escritorio.

**R4. Se dibuja siempre aunque no cambie nada** · Medio · S–M · (3-4)
- Evidencia: `frame()` (`index.html:1954-1987`) renderiza en cada `requestAnimationFrame` en todas las escalas, también con un modal a pantalla completa delante; en pantallas de 120 Hz son 120 renders por segundo.
- Arreglo: dibujar solo si hay vuelo, amortiguamiento de los controles, animación de la escala, una textura nueva o un cambio de tamaño. Versión simple: 30 fps en escalas quietas y nada con un modal abierto.

**R5. Texturas duplicadas en la GPU y sin `dispose`** · Medio · S · (3-5)
- Evidencia: `earth_day.jpg` y `earth_spec.jpg` se suben dos veces (`index.html:1505` y `vista.js:59-60`), ≈ 14 MB. Las `CanvasTexture` procedurales reemplazadas (`:1501`) nunca se liberan, ≈ 12 MB. Total estimado ≈ 100 MB de VRAM, más 48 MB de framebuffer en móvil: cerca del límite en que iOS descarta el contexto.
- Arreglo: `cargarTextura` memoriza por nombre y comparte la textura; `dispose()` de la anterior al reemplazar (con R1 la mayoría ni se crea). No destruir las escenas al cambiar de escala: recrearlas cuesta más.

**R6. Tirones al subir texturas grandes** · Medio · S–M · (3-6)
- Evidencia: tareas largas de 100–250 ms en escritorio y de ~760–785 ms en móvil justo al llegar los JPG (decodificación y mipmaps en el hilo principal).
- Arreglo: `THREE.ImageBitmapLoader` (existe en r128) con `flipY = false`; recomprimir las imágenes **publicadas** a WebP (de 1,7 MB a ~0,9 MB). Atención: `poblacion/mundo.js` se genera desde `tex/earth_spec.jpg` y `earth_day.jpg`. Recomprimir esas dos y regenerar el mundo cambiaría las huellas. Conservar los originales como insumo (`herramientas/insumos/`) y no regenerar `mundo.js`.

**R7. El picking hace raycast contra una esfera de 16.384 triángulos en cada movimiento** · Medio · S · (3-7)
- Evidencia: en «La Tierra», `LV.tierra.hits` incluye el globo `SphereGeometry(R, 128, 64)`; 2,2 ms por `pointermove` en escritorio. `getBoundingClientRect()` en cada evento puede forzar layout.
- Arreglo: oclusor analítico (`ray.intersectSphere`) o esfera de 32×16 invisible; guardar el rectángulo del lienzo en `resize()`; procesar el puntero una vez por cuadro dentro de `frame()`.

**R8. Trabajo innecesario en cada cuadro o cada 250 ms** · Medio · S · (3-8, 1-A9, 4-7)
- Evidencia: `pintarTarjeta` rehace la lista de continentes con `replaceChildren` cada 250 ms (`panel.js:306`); `updateCosmosLabels` copia y ordena en cada cuadro; `place()` calcula la posición de los 17 cuerpos también fuera de la escala solar; `tickDate` cada 200 ms.
- Arreglo: pintar solo cuando cambia la firma (como ya se hace con los rasgos, `panel.js:121`); ordenar etiquetas solo si cambia el foco; `place()` solo en «solar». La sustitución de los sondeos por eventos va en A8.

**R9. Fuentes que bloquean el primer pintado** · Medio · S · (3-9, 4-7)
- Evidencia: `index.html:9` carga 3 familias y 7 estilos de Google Fonts en el `<head>`; en móvil el primer pintado llega a los 2,4 s.
- Arreglo: cargar sin bloquear (`media="print" onload`) o autoalojarlas con solo los pesos usados (también mejora la privacidad en contexto escolar).

**R10. Compilación de shaders al entrar a cada escala** · Medio · M · (3-10)
- Evidencia: cuadro de 50 ms al entrar a «La Tierra» en escritorio y de 50–84 ms en móvil al entrar a galaxia y estrellas.
- Arreglo: `renderer.compile(escena, camara)` en `requestIdleCallback` o durante el fundido de `setLevel`, que ya tapa la pantalla.

**R11. «Estrellas vecinas» con 52 llamadas de dibujo** · Bajo · S · (3-11)
- Evidencia: dos `Sprite` por estrella (`index.html:1707-1708`); 82 ms/s de render contra 13 ms/s en la galaxia, que tiene 106.000 puntos.
- Arreglo: un solo `THREE.Points` con tamaño y color por vértice, como `luces` en `vista.js:145`.

### 3.3 Diseño de juego de «La Tierra» (D)

Los datos vienen de 48 partidas de Tu pueblo (12 semillas × 4 políticas), más A/B pareados y 3 partidas de Historia, sobre `HEAD`. La muestra es pequeña, pero los patrones se repiten casi de forma determinista.

**D1. Ritmo invertido: decisiones en el primer segundo y luego 4 minutos de silencio** · Crítico · S · (2-1.1, 2-6.4)
- Evidencia: el 23 % de las decisiones (96 de 418) ocurre antes de −290.000, todas en menos de 1 s de reloj; tres tarjetas modales en el primer segundo. Mediana del hueco más largo sin decisiones: **257 s de 324**. Causa: el intervalo mínimo es de 2.000 años (`pueblo-datos.js:10`, verificado), que a 10.000 años/s son 0,2 s; el Cuello de botella no respeta intervalo (`pueblo.js:281-286`).
- Por qué importa: el jugador decide antes de entender el globo y después mira sin poder hacer nada.
- Arreglo: medir el intervalo en **segundos de reloj** (≥ 15–20 s), convertido a años con `tramo(historia.velocidades, año)`; intervalo también para el Cuello; presupuesto por era (como mucho 1 decisión antes de −100.000, al menos 1 por tramo); primera decisión tras ~10–15 s de ver crecer al pueblo. No cambia Historia: solo afecta a `Pueblo`.

**D2. Tu pueblo queda encerrado y se asimila** · Crítico · S–M · (2-2.1, 2-7.1) · **[BALANCE]**
- Evidencia: los tuyos solo emigran a celdas vacías o donde ya son mayoría (`motor.js:442`, verificado); por debajo del 35 % se asimilan (`asimila: 0.35`, `motor.js:62`). África se llena en ~10.000 años con los otros orígenes y tu pueblo queda rodeado: s1 Norte, 6 celdas de −287.800 a −78.000; s2 Este, de 200 a 9 celdas. Esa caída gasta los dos Cuellos del origen Este en los primeros 5 s.
- Arreglo (para la sesión de balance): bajar `asimila` (~0,15), permitir entrar a celdas donde eres ≥ 25 %, que la aptitud pese en la migración, y que el Cuello no cuente la caída por asimilación. Todo detrás de `E.pb`, así que la huella de Historia no cambia; la de Tu pueblo se regenera a propósito.

**D3. El «refugio zombi» de 221 personas cuenta como victoria** · Alto · S · (2-2.2) · **[BALANCE]**
- Evidencia: 4 de las 10 partidas «vivas» con la política «primera» son exactamente 221 personas en 1 celda (semillas 3, 6, 9, 12, origen Sur), sin cambiar desde el año 0. `jugar.mjs:40,99` las cuenta como vivas, así que el criterio de 30–85 % de supervivencia se cumple con derrotas.
- Arreglo: estado **«relicto»** (menos de N celdas o menos del 0,01 % de la humanidad), contado aparte en `jugar.mjs`, con su propia tarjeta final («como los hadza o los san, un pueblo pequeño que perduró»).

**D4. El origen decide la partida** · Crítico · M · (2-2.3, 2-3.3) · **[BALANCE]** (parcial)
- Evidencia: origen Sur, 12 de 12 partidas terminan en relicto de 221 o disueltas entre −6260 y −4460, con picos casi idénticos y solo 4–5 decisiones. Origen Este, 10 de 12 vivas con hasta 28 millones. El momento Frío solo se ofrece al Norte. La herencia final depende casi solo del origen.
- Arreglo: equilibrar las cunas (el Sur con costa rica, la Sequía «Vivir del mar»); mostrar en el Nacimiento la dificultad y lo que ofrece cada cuna; medir la supervivencia **por origen** en `jugar.mjs`. El equilibrio numérico es de la sesión de balance; el texto del Nacimiento es de la Fase 2 de este plan.

**D5. Opciones que no hacen nada o llegan cuando no pueden pasar** · Alto · S · (2-2.4, 2-4.1)
- Evidencia: «Cruzar ya» (Frontera) se ofrece a 0,2 s en 48 de 48 partidas con las compuertas de mar y desierto cerradas: su único efecto real es perder un 10 %. «Competir» hacia −292.000 da un resultado idéntico al bit a «Evitar» (ventaja de saber 0). La Sequía aparece 2 veces en 418 decisiones. «Mar abierto» se dispara en mediana hacia −8.660, a veces en Sudáfrica.
- Arreglo: detectores con condiciones reales: Frontera solo con la compuerta de quien cruzaría cerca de abrirse; Encuentro solo con tu saber cerca de `saberArcaico`; Mar con navegación de altura, región del Pacífico o año > −4000; Sequía con `sequiaCaida` ~0,12 o por periodos áridos (MIS 6). Añadir un `peso` o prioridad al catálogo: hoy gana el primero de la lista (`pueblo.js:288-293`).

**D6. Opciones dominantes** · Alto · S · (2-2.5) · **[BALANCE]** (abrigo frente a sur)
- Evidencia: «Inventar abrigo» le gana a «Huir al sur» en 3 de 3 (15 M frente a 13,6 mil; 259 mil frente a disuelto), y «Huir al sur» no mueve a nadie al sur: aplica aptitud 0,7 en celdas frías durante 3.000 años, lo que acelera la asimilación. «Mezclarse» le gana a «Competir» en 3 de 3 (hasta 8,2 M frente a 162 personas).
- Arreglo: «Huir al sur» que de verdad mueva gente a celdas cálidas y garantice sobrevivir; un riesgo para «Abrigo» (perder 10 % → 20 %); un premio claro para «Competir» (territorio inmediato, rasgo «Guerreros»). Medir la dominancia en `jugar.mjs` (A/B pareado por momento; marcar opciones que ganan > 80 %). La pareja abrigo/sur es de la sesión de balance; Mezclarse/Competir y la métrica de dominancia, de la Fase 2.

**D7. Caos: la misma decisión temprana da finales opuestos sin causa visible** · Alto · M · (2-2.6)
- Evidencia: cambiando solo la Frontera inicial, s1 Norte tiene 19.080 frente a 19.098 personas a −100.000, y en 2026 termina con 15 millones o disuelto. El azar posterior depende de qué celdas son tuyas (`motor.js:536`).
- Por qué importa: el jugador atribuye a su decisión lo que es ruido. Enseña algo falso.
- Arreglo: decisiones más cerca de sus consecuencias (menos en el Pleistoceno temprano, más cerca de −80.000; lo resuelve en parte D1) y efectos grandes y directos en lugar de multiplicadores débiles. `jugar.mjs` debe exigir que el efecto de una política supere la referencia de ruido que ya calcula (`jugar.mjs:111`).

**D8. Después de elegir no se ve ninguna consecuencia** · Alto · M · (2-3.1, 2-6.3)
- Evidencia: la tarjeta (`panel.js:156-186`) muestra lo elegido y el texto «En la realidad», pero no el efecto activo, su duración ni qué pasó después. El «antes → después» solo está en la Bitácora, entre decisiones que pueden estar a 60.000 años.
- Arreglo: fila «Efectos activos» con cuenta atrás («Dispersarse · 2.400 años»); un informe automático N segundos después («Desde que cruzaste: +34 celdas, llegaste a Arabia, −10 % de gente»); la cámara vuela a tu pueblo al abrir la tarjeta (`centroPueblo` ya existe, `vista.js:225`); una línea de predicción al elegir. Es el bucle «predigo → veo → comparo».

**D9. Tarjetas «En la realidad» fuera de época y repetidas** · Alto · S · (2-4.1, 2-4.2)
- Evidencia: la Frontera «El umbral de África» se ofrece hacia −296.000 con un texto sobre salidas de hace 120.000 y 70.000–50.000 años; el Encuentro con neandertales, hacia −292.000; el Cuello citando a Li y Durbin, hacia −270.000. Las tarjetas que se repiten muestran el mismo texto y la misma fuente cada vez.
- Arreglo: cada tarjeta muestra «Tu pueblo: hace 296.000 años · Pueblos reales: hace 70.000–50.000», con la función `comparar` que ya usan los hitos (`panel.js:39`): el anacronismo se vuelve aprendizaje. `real` como lista por vez, región o especie.

**D10. No hay metas ni puntuación clara** · Alto · M · (2-6.1, 2-3.3)
- Evidencia: sobrevivir cuenta igual con 221 personas que con 28 millones; la tarjeta de modo solo dice «Guía a un grupo humano» (`index.html:566`).
- Arreglo: tres metas visibles desde el Nacimiento (Perdurar con N celdas, Explorar K regiones, Legado: que tu linaje llegue al X % de la humanidad), con calificación final y «los pueblos reales que lo lograron». Depende de D3 (relicto) para definir «perdurar».

**D11. `jugar.mjs` mide lo que no importa** · Alto · S · (2-5.1) · **[BALANCE]** (archivo abierto en esa sesión)
- Evidencia: mide número de decisiones, porcentaje de vivos y que las políticas difieran (`jugar.mjs:93-115`). No mide ritmo en segundos, dominancia, relictos, resultado por origen, momentos que nunca aparecen ni efecto frente a ruido.
- Arreglo: añadir esas seis métricas. Son baratas y convierten el balance en un trabajo con datos. Conviene que la sesión de balance añada al menos relicto y resultado por origen, que necesita para su propio trabajo.

**D12. Tramos largos sin nada que hacer, en Historia y tras disolverse** · Alto · M · (2-1.2, 2-1.3, 2-6.2)
- Evidencia: en Historia, ningún hito entre los 86 s y los ~220 s (de 3940 a. C. a 1700 d. C.). En Tu pueblo, 22 de 48 partidas terminan disueltas hacia el 4000 a. C. (70–90 s) y el reloj sigue 4 minutos sin agencia.
- Arreglo: comprimir la era vacía de `velocidades` (por ejemplo 40.000 años/s hasta −130.000) y dar más tiempo a −80.000…−10.000. Esto **no cambia Historia**: `velocidades` solo decide años por segundo de reloj; los pasos del motor los fija `pasos` (`datos.js:27-29`, verificado), que no se toca. Hitos «de color» entre −3000 y 1500 (Bronce, imperios, Peste Negra) solo como texto de la interfaz, sin que el motor los cause. Al disolverse, «Seguir tu herencia» con reloj ×4 y un epílogo, o «Renacer en un pueblo hijo». Dos o tres momentos tardíos (epidemia, imperio, colapso).

**D13. Rasgos y aptitud sin efecto visible** · Medio · S · (2-2.7)
- Evidencia: la aptitud solo reparte el crecimiento dentro de una celda mezclada (`motor.js:215-221`); en una celda 100 % tuya no cambia nada. «Resistentes a la sed» no abre el desierto.
- Arreglo: cada rasgo con un efecto que se vea (capacidad ×1,2 en su bioma, compuerta algo más baja) y un texto honesto («tu pueblo resiste mejor la mezcla en…»).

**D14. En el globo, tu pueblo es una mancha chica y tu linaje no se ve** · Medio · S · (2-3.2)
- Arreglo: capa «Tu linaje» (tinte suave por `linaje[i]`) y rastro de las celdas que fueron tuyas, para que la disolución se vea como dispersión.

**D15. Historia: agricultura simultánea y Nueva Zelanda antes que la Polinesia** · Medio · M · (2-4.3, 2-4.4)
- Evidencia: en 3 de 3 semillas, cuatro centros agrícolas nacen casi en el mismo paso (−9660 a −9580) y Nueva Zelanda se puebla antes que la Polinesia. La calibración no lo ve porque no tiene ventanas para eso.
- Arreglo: **solo comprobaciones de orden** en `calibrar.mjs` y una explicación en la Bitácora («tu mundo se adelantó porque…»). Corregirlo en el motor cambia Historia: queda fuera de este plan salvo decisión explícita, con huellas nuevas.

**D16. Fallos sin aviso y poca rejugabilidad** · Medio · S · (2-5.2, 2-5.3)
- Arreglo: alerta en la tarjeta cuando tu pueblo cae por debajo del 50 % de su máximo; una decisión de rescate con límite 1. Variantes de era al azar solo **en Tu pueblo** (las opciones `intensidadGlacial` y `puentesDeTierra` del motor ya existen), nunca en Historia.

### 3.4 UX y accesibilidad (U)

**U1. Celular acostado: la interfaz se tapa a sí misma** · Alto · M · (4-3.1)
- Evidencia (844×390, medido con `getBoundingClientRect`): las reglas móviles dependen solo del ancho (`max-width: 760px`), así que un teléfono acostado recibe el diseño de escritorio. El muelle tapa la escalera (101×61 px) y la ficha. Con una decisión, la tarjeta tapa `#t-card` entera, las herramientas y su propio título, porque el foco a la primera opción la desplaza.
- Arreglo: `@media (max-height: 500px)` con diseño compacto: sin subtítulo de la marca, escalera sin subtítulos (ya existe para 420 px), ficha lateral más angosta, `#t-card` plegable, tarjeta de decisión con `max-height: calc(100dvh - 24px)`, título fijo arriba y `scrollIntoView({block: "start"})` en vez de enfocar una opción que no cabe.

**U2. Celular vertical: la decisión tapa el globo y la tarjeta** · Medio · S · (4-3.2, 4-3.3)
- Arreglo: con una decisión o un hito abiertos, ocultar o plegar `#t-card` y mostrar la tarjeta como hoja inferior que deja ver la mitad del globo; agrupar «Escala» y «Misiones» en «Más»; «40 mil a/s» para que el reloj no se parta. En escritorio, bajar un poco `.t-card` para que no roce el subtítulo.

**U3. Modales sin trampa de foco, fondo no inerte y foco perdido al cerrar** · Alto · S · (4-4.1)
- Evidencia: `openModal`/`closeModal` (`index.html:2264-2265`) solo cambian `hidden`. Con «Escala» abierto, 3 Tab sacan el foco del modal; al cerrar el cuestionario, el foco queda en `BODY`. La Bitácora y «Partida nueva» sí lo hacen bien (`panel.js:277-292, 354-363`). `Escape` cierra todos los modales a la vez.
- Arreglo: pasar a `<dialog>` con `showModal()` (trampa de foco, `Escape` y fondo inerte nativos) o generalizar el patrón de `panel.js`: `inert` en los hermanos, guardar y devolver el foco, `Escape` solo cierra el de arriba. Al hacerlo, `closeModal` emite un evento y se quitan los dos `MutationObserver` de `panel.js` (ver A8).

**U4. «La Tierra» y sus modos no se descubren ni se explican** · Alto · M · (4-2.1, 2-6.4)
- Evidencia: el planeta Tierra (`index.html:622`) no tiene `enter: "tierra"`, aunque la app abre con su ficha. La escalera la presenta como «La Tierra · miles de km». En celular se ocultan el subtítulo y la pista de gestos: no hay ninguna instrucción. Si se cierra «Partida nueva» sin elegir, queda una partida en pausa mirando a América y sin indicación de tocar ▶. «Tu humanidad», «Tu pueblo» y «Tu herencia» no se explican. «Partida nueva» está escondida en la fecha del reloj.
- Arreglo: `enter: "tierra"` y chip «Entrar a: La Tierra habitada»; `span` «300.000 años de humanidad»; subtítulo por escala; pista táctil que desaparece con el primer gesto; al cerrar «Partida nueva», empezar Historia o mostrar «Toca ▶ para empezar»; la cámara vuela a la cuna; un ⓘ con los tres conceptos; tarjeta 0 de Tu pueblo («Tu pueblo es lo celeste; tu herencia, los genes que dejas»); botón visible «Partida nueva» en `#t-card`.

**U5. Responder el cuestionario te saca de la partida** · Alto · S · (4-1.4)
- Evidencia: `index.html:2351`: `if (q.go) go(q.go);` (verificado). Con una partida en «La Tierra», responder una pregunta sobre la Luna cambia a la escala solar detrás del modal; la partida se congela sin que el jugador lo vea.
- Arreglo: no mover la cámara desde el cuestionario; poner en la explicación un botón «Verlo en 3D →». Mínimo: `if (q.go && Space.level() !== "tierra") go(q.go)`.

**U6. `aria-live` sobre toda la ficha** · Medio · S · (4-4.2, 4-4.6)
- Evidencia: `<aside id="sheet" aria-live="polite">` (`index.html:424`). En «La Tierra», la ficha de un continente se rellena en cada evento de la partida y el lector de pantalla la relee entera. La explicación del cuestionario no se anuncia.
- Arreglo: quitar `aria-live` de la ficha y usar un `<p class="sr-only" aria-live="polite">` con anuncios cortos («Ficha: Marte», «Hito: Agricultura…»); `aria-describedby` de «Siguiente» hacia la explicación.

**U7. Teclado** · Medio · M · (4-4.3, 4-4.6)
- Evidencia: el lienzo no es enfocable, OrbitControls no escucha teclas (en r128 hay que llamar a `listenToKeyEvents`), las 10 constelaciones solo se alcanzan con ratón o dedo, y el menú de capas usa `role="menu"` sin flechas.
- Arreglo: lienzo con `tabindex="0"` y teclas (`+`/`−` para el zoom); constelaciones en el menú «Capas»; flechas en el menú o `button aria-pressed`; mover la escalera después de las herramientas en el DOM.

**U8. Blancos táctiles pequeños** · Medio · S · (4-4.4)
- Evidencia: botones de la escalera de 116×22 px en celular (por debajo de 24 px, WCAG 2.5.8), etiquetas de constelación de 17 px.
- Arreglo: en `@media (pointer: coarse)`, mínimo 36 px de alto, `.icon-btn` de 40 px y área de toque ampliada en `.tag`.

**U9. Contraste** · Bajo · S · (4-4.5)
- Evidencia: `.tag.deco` ≈ 4,0:1 a 10 px; borde `--line` ≈ 1,5:1 en campos y chips (WCAG 1.4.11 pide 3:1).
- Arreglo: opacidad 0,75 en `.tag.deco`; `--line` a 0,35 en `input` y `.chip`.

**U10. Textos** · Bajo · S · (4-2.2)
- Arreglo: «Origen» en vez de «Decisión» en la tarjeta del Nacimiento ya elegida; «6 mil» o agrupación siempre junto a «20.000»; «Bitácora de tu humanidad» en el chip; «Ver todo el globo» en «La Tierra»; `t-nota` a 12 px.

**U11. Menores** · Bajo · S · (4-1.5, 4-4.6, 4-7)
- El reloj solar sigue corriendo mientras estás en «La Tierra»; con `prefers-reduced-motion`, empezar el tiempo solar en pausa; si `PanelTierra.iniciar` falla, mostrar el mismo aviso de `scale-pill` en vez de un `confirm()` nativo; favicon (hoy da 404), `meta description` y Open Graph; reservar el espacio del retrato mientras carga.

### 3.5 Arquitectura (A)

**A1. `Space` es dueño de la partida, hay tres relojes y la simulación solo avanza si se ve** · Alto · M · (1-B1)
- Evidencia: `index.html:1777-1791` crea la `Partida` dentro del motor 3D; la interfaz la recibe por `Space.tierra.partida`. `partida.paso` se llama desde `VistaTierra.update`. Hay tres pares de «jugando/velocidad»: `Space`, la interfaz y `Partida`. Las retrollamadas `onPick/onLevel/onConsts` admiten un solo suscriptor.
- Arreglo: una raíz de composición (`app/main.js`) que crea la `Partida` (perezosa), `Espacio` e `Interfaz` y las conecta con un emisor de eventos de ~15 líneas con `try/catch` por oyente. `main.js` decide si la partida avanza (hoy, solo con la escala activa: se conserva).

**A2. Datos «solo lectura» que modifican cuatro módulos** · Alto · M · (1-B2)
- Evidencia: `HISTORIA.continentes` lo modifican `vista.js:194-197`, `panel.js:100-107` (pisa `stats` con `defineProperty`), `index.html:2022` y `Space`; `BODIES` y `COSMOS` reciben `mesh`, `_tag`, `lv`, etc.
- Por qué importa: el orden de inicialización es parte del contrato; no se pueden congelar ni reutilizar en un Worker o en pruebas.
- Arreglo: datos inmutables (`Object.freeze` profundo en desarrollo); el estado derivado en `Map` por id dentro de cada módulo; la ficha pide `statsContinente(id)`; los textos de los continentes, a su propio archivo.

**A3. Monolito `index.html` de 2.388 líneas** · Alto · M · (1-B3, 4-5.2)
- Evidencia: CSS, marcado, datos, texturas, motor 3D e interfaz en un solo archivo de 165 KB.
- Arreglo: repartir sin paso de build (ver Fase 4): `estilos/*.css`, `datos/*.js`, `escena/*.js`, `interfaz/*.js`, primero como scripts clásicos con los mismos nombres globales.

**A4. El «modo» no se compone: no está lista para las fases 2 y 4** · Alto · L · (1-C.4, 1-B7, 2-8.1, 2-8.2)
- Evidencia: el modo vive como ramas `E.pb !== null` en 9 funciones del motor y como `pueblo` fijo en `Partida`. `natalidad`, `intensidadGlacial`, `puentesDeTierra` y `cruceDeMar` existen en `Motor.crear` pero `Partida.nueva` no los pasa y ninguna prueba los usa. `tuyos` y `linaje` son de un solo pueblo. No hay forma de guardar una partida.
- Arreglo: (1) un **gestor de efectos** genérico extraído de `pueblo.js` (`combinar`, `activos`, `aplicar`, con plazo), que usarán Tu pueblo y los poderes de la fase 2; (2) una API de intervención (`setCondiciones`, `intervenir`) con estado propio (`E.lab`, `null` en Historia) y generador derivado de la semilla, que Historia nunca llama; (3) `Partida` con una lista de modos; (4) guardar como registro de repetición `{semilla, modo, origen, condiciones, acciones}`; (5) para la fase 4, capas con ganchos y `paso = capas.length ? pasoConCapas : pasoHistoria`, de modo que el camino de Historia siga sin ganchos.

**A5. Espacio de nombres global y doble patrón con `require`** · Medio · M · (1-B4)
- Evidencia: 19 `const` globales; `PUEBLO` y `Pueblo` solo se diferencian por mayúsculas; `typeof X !== "undefined" ? X : require(...)`; `Motor.PARAMS` se exporta mutable y `Pueblo` recalcula sus propios parámetros.
- Arreglo: ya, `Object.freeze(PARAMS)` y `MODS_NEUTROS` (no cambia ningún número) y `motor.params()` para `Pueblo`; renombrar `PUEBLO` → `CATALOGO_PUEBLO`. Más adelante, módulos ES en un solo commit.

**A6. Duplicación** · Medio · S–M · (1-B5)
- Evidencia: `migrar` y `migrarConPueblo` comparten ~35 líneas copiadas, más la poda en 3 lugares (`motor.js:263-289, 339-370, 418-423`); la grilla de vecinas, «cultivable» y «frío» duplicados entre `motor.js` y `pueblo.js`; mulberry32 tres veces; el bucle de paso copiado en `partida.js`, `jugar.mjs` y una prueba.
- Arreglo: **no** fusionar `migrar` y `migrarConPueblo` (es una decisión de rendimiento documentada): marcar los bloques y añadir una prueba que compare su texto. Exponer `vecinasDe`, `apta` y `esFria` desde el motor para `Pueblo`. Un `Partida.correrSinPausa({decide})` o `jugadores.js` común para pruebas, `jugar.mjs` y la futura IA.

**A7. Contratos implícitos** · Medio · M · (1-B6)
- Evidencia: el objeto «escala» (`{scene, minD, maxD, objs, update?, fallo?, …}`) no está documentado y `Space` le agrega campos desde fuera; `panel.js` depende de 42 ids de `index.html`.
- Arreglo: `@typedef Escala` en JSDoc con `// @ts-check` (lo comprueba el editor, sin build); `PanelTierra.iniciar({raiz})`; prueba de humo que verifica los ids (cubierta por Q9).

**A8. Sondeos y observers en vez de eventos** · Bajo · S · (1-A9, 4-7)
- Evidencia: `setInterval` de 200, 250 y 500 ms (`index.html:2252, 2255`, `panel.js:306`) y dos `MutationObserver` usados como bus para saber cuándo se cerró un modal.
- Arreglo: `Space` emite `onFallo`; `closeModal` emite `modal-cerrado`; `pintarTarjeta` corre solo cuando cambia el año.

**A9. `Pueblo.elegir` puede aplicar efectos a medias** · Medio · S · (1-A7) · **[BALANCE]** (toca `pueblo.js`)
- Evidencia: `pueblo.js:305` mata gente **antes** de validar el rasgo (`308-310`); al crear solo se validan los rasgos por especie, no los de cada opción. Con un id mal escrito, la elección mata, cierra el registro y lanza.
- Arreglo: validar el catálogo entero al crear y resolver todo antes de mutar. Hoy los datos son correctos: el riesgo aparece en cuanto se edite `pueblo-datos.js`, que es justo lo que hace la sesión de balance. Hacerlo cuando esa sesión confirme sus cambios.

**A10. Nombres y mezcla de idiomas** · Bajo · S · (1-B8)
- Evidencia: `index.html` mezcla inglés y español; `nivel` significa nivel del mar, de navegación y del cuestionario; `pueblo` tiene seis significados; los códigos de bioma son números en `datos.js` y nombres en `pueblo-datos.js`; `vista.js` compara etapas con literales.
- Arreglo: glosario en `docs/arquitectura.md`; regla «el código del juego en español, three.js como está»; renombres mínimos solo de nombres locales.

**A11. Código vestigial y documentación** · Bajo · S · (1-B9, 1-B10)
- Evidencia: `escrituraSaber = 1` «sin efecto», `P.difusionSaber * 1`, `module.exports` de `vista.js` que no funciona en Node, casos especiales con datos en el código (`b.id === "sol-g"`). El README no explica la arquitectura (orden de carga, quién crea qué, la regla «el motor no toca DOM ni THREE», la regla de las huellas). La spec de la fase 3 sigue como «borrador».
- Arreglo: `docs/arquitectura.md` corto; quitar lo vestigial con las huellas como prueba (multiplicar por 1 es exacto); avisar en README y `generar_mundo.py` que `mundo.js` sale de las texturas.

---

## 4. Plan de arreglo por fases

### Reglas para todas las fases
- **Historia idéntica bit a bit en cada PR.** Control: `node --test` en verde, huellas de Historia sin cambios, salida de `calibrar.mjs` (sin el criterio de tiempo) igual a la guardada y un recorrido manual de humo: abrir, recorrer las 5 escalas, una ficha, el cuestionario, las misiones, 1 minuto de Historia, Tu pueblo hasta la primera decisión y la Bitácora.
- La huella de **Tu pueblo** solo cambia en los PR de la Fase 2 que lo buscan, regenerada a propósito y explicada en el mensaje del commit.
- La app funciona al final de cada PR. Nada de cambios grandes mezclados con funciones nuevas.

### Orden respecto a los PR #2 y #3 y a la sesión de balance
1. La sesión de balance termina y confirma sus cambios en `feat/tu-pueblo`.
2. Fusionar el **PR #2 con merge commit** (no *squash*). Cambiar la base del **PR #3 a `main`** y comprobar su diff.
3. La **Fase 0a** (CI) entra a `main` justo después del #2, para que el #3 se fusione ya con el check en verde. Luego se protege `main`.
4. Fusionar el #3. Desde ahí, las fases 0b a 4 son PR contra `main`.

No conviene empezar antes de esos merges nada que toque `index.html`, `partida.js` o `panel.js` en profundidad (Fase 0b, Fase 1 y Fase 3), porque los PR #2 y #3 los cambian y cada rebase sería caro. Nada de la Fase 4 antes de que ambos estén en `main`.

### Fase 0: red de seguridad (S, 1–2 días en total, dos PR)
**PR 0a · CI y referencias** · hallazgos Q1, Q6, Q7 (solo la opción `--sin-tiempo`, coordinada con la sesión de balance), Q10 (`package.json` y `.gitattributes`), Q12.
- Contenido: `pruebas.yml` con `node --test`; `publicar: needs: pruebas`; huella ampliada a hitos y total (valores tomados de `HEAD` antes de cualquier otro cambio); salida de `calibrar.mjs` guardada; `calibrar.mjs` y `jugar.mjs 8` en ejecución nocturna sin criterio de tiempo. Después, el dueño protege `main` (PR y check obligatorios).
- Riesgo: ninguno para la app (solo pruebas y CI). Verificación: el check corre en verde en un PR de prueba y un commit que rompe una huella queda en rojo y no se publica.

**PR 0b · Página robusta** · hallazgos Q2, Q3, Q4, Q5, Q8, U11 (aviso de fallo de `PanelTierra` en vez de `confirm`), A5 (solo congelar `PARAMS` y `MODS_NEUTROS`).
- Contenido: three y OrbitControls r128 en `vendor/` y en el `cp` del workflow; `try` alrededor de `Space` con aviso y `Space` nulo; `<noscript>`; eventos de `Partida` emitidos después del paso y oyentes protegidos; `requestAnimationFrame` siempre pedido; aviso de contexto WebGL perdido; versión `?v=SHA` en los scripts.
- Riesgo: bajo. El motor no cambia; Q3 cambia **cuándo** se notifica, no qué se calcula. Verificación: las huellas (ya con hitos) iguales; nueva prueba «un oyente que lanza no cambia la huella»; Edge con `--disable-3d-apis` y con los CDN bloqueados muestra el aviso y el cuestionario abre.

### Fase 1: arranque y móvil (S–M, 3–5 días, dos o tres PR)
Depende de la Fase 0 (CI y `vendor/`). No toca el motor.

**PR 1a · Arranque** · R1, R9, R10.
- Descargas antes de generar; procedurales solo en el `onError`; `rock()` acotado u horneado; `Partida` y `VistaTierra` perezosas (una versión mínima dentro de `Space`, que la Fase 4 moverá a `main.js`); escenas cósmicas al primer uso o en idle; `#cargando`; fuentes sin bloqueo; `renderer.compile` en idle.
- Riesgo: medio-bajo. La partida perezosa cambia cuándo se crea, no con qué semilla. Cuidar que `panel.js` reciba la partida cuando exista. Verificación: mismas huellas; medir de nuevo con el mismo método (meta < 1 s en escritorio, 3–5 s en móvil emulado); recorrido de humo con atención al primer ingreso a «La Tierra».

**PR 1b · Cuadro por cuadro y memoria** · R3, R4, R5, R6, R7, R8, R11, R2 (solo la mitigación barata).
- DPR 1,5 y sin `backdrop-filter` en táctil; render a demanda o 30 fps en escalas quietas y nada con modal; texturas compartidas y `dispose`; `ImageBitmapLoader`; WebP **solo de las copias publicadas** (los insumos de `mundo.js` no se tocan); picking analítico; `pintarTarjeta` incremental; sprites a `Points`; saltar el paso de simulación en cuadros tardíos.
- Riesgo: bajo para Historia; algo de riesgo visual (texturas, antialias). Verificación: huellas iguales; capturas antes y después en las 5 escalas; fps y VRAM medidos; **prueba en un teléfono real** (Android medio y, si se puede, iPhone).

### Fase 2: diseño de juego de Tu pueblo (M, 1–2 semanas, varios PR)
Depende de que la sesión de balance haya terminado y del PR 0a (CI). Puede ir en paralelo con la Fase 1. Todo detrás de `E.pb` o en `Pueblo`, `panel.js` y datos: la huella de Historia no se mueve; la de Tu pueblo se regenera a propósito en cada PR que cambie reglas.

**Lo que hace la sesión de balance (no repetir aquí):** D2 (encierro y asimilación), D3 (relicto 221), equilibrio numérico de D4 (origen Sur) y la pareja abrigo/sur de D6. Lo ideal es que también deje en `jugar.mjs` las métricas de relicto y por origen (parte de D11).

**PR 2a · Medir antes de cambiar** · D11 (lo que falte: ritmo en segundos, dominancia por momento, momentos que nunca aparecen, efecto frente a ruido).
- Riesgo: ninguno. Verificación: `jugar.mjs` muestra las métricas sobre la versión actual; esa salida es la línea base.

**PR 2b · Ritmo y momentos posibles** · D1, D5, D12 (compresión de `velocidades` y aceleración tras disolverse).
- Intervalo en segundos de reloj, intervalo para el Cuello, presupuesto por era, detectores con condiciones reales, prioridad en el catálogo; `velocidades` comprimida (no `pasos`).
- Riesgo: medio para el balance (cambia qué decisiones aparecen). Verificación: huella de Historia igual (esto confirma que `velocidades` no toca la simulación); mediana del hueco sin decisiones < 60 s; 0 decisiones en el primer segundo; Sequía > 5 %.

**PR 2c · Opciones con peso** · D6 (Mezclarse/Competir), D7, D13, D16 (alerta y rescate).
- Riesgo: medio. Verificación: ninguna opción gana > 80 % en el A/B pareado; el efecto de cada política supera el ruido.

**PR 2d · Consecuencias visibles y comparación con fecha** · D8, D9, D14, texto del Nacimiento de D4.
- Riesgo: bajo (interfaz y datos). Verificación: Playwright o recorrido manual de una partida; cada tarjeta muestra «Tu pueblo: hace X · Reales: hace Y».

**PR 2e · Metas y contenido tardío** · D10, momentos tardíos de D12, D15 (solo comprobaciones de orden y texto).
- Riesgo: medio (contenido nuevo). Verificación: las metas se calculan en `Pueblo.resumen` con pruebas; `jugar.mjs` reporta el reparto bronce/plata/oro.

### Fase 3: UX y accesibilidad (S–M, 3–5 días, dos PR)
Puede empezar tras el merge del PR #3. Las partes de la tarjeta de decisión conviene hacerlas después del PR 2d, que cambia esa tarjeta.

**PR 3a · Accesibilidad y modales** · U3, U6, U7, U8, U9, A8 (evento `modal-cerrado` en vez de observers).
- Riesgo: bajo. Verificación: Playwright con `axe-core` sin errores graves; Tab no sale de ningún modal; el foco vuelve al botón que lo abrió; `Escape` cierra solo el de arriba.

**PR 3b · Celular y onboarding** · U1, U2, U4, U5, U10, resto de U11.
- Riesgo: bajo. Verificación: capturas a 1280×800, 375×812 y 844×390 sin superposiciones (mismo script de rectángulos de la auditoría); con una partida en «La Tierra», responder el cuestionario no cambia de escala; desde la ficha inicial de la Tierra se llega a «La Tierra» en un toque.

Con esta fase entra el humo de Playwright de Q9 como check de CI (rápido, sin `jugar.mjs`).

### Fase 4: arquitectura (M–L, 2–4 semanas, un PR por paso)
Solo con los PR #2 y #3 en `main`, la Fase 0 hecha y, de preferencia, la Fase 2 estable, porque toca los mismos archivos. Cada paso deja la app funcionando y Historia idéntica.

| Paso | Contenido | Hallazgos | Riesgo para Historia |
|---|---|---|---|
| 4.1 | CSS a `estilos/*.css` y bloques de datos a `datos/*.js` como **scripts clásicos** con los mismos nombres globales | A3 | ninguno |
| 4.2 | `Tex`, `Space` e interfaz a archivos clásicos; `@typedef Escala` con `@ts-check`; quitar mutaciones de datos compartidos (`Map` por id, `statsContinente`); `PanelTierra.iniciar({raiz})`; prueba de humo de ids y orden de carga | A2, A3, A7, Q9 | ninguno |
| 4.3 | Raíz de composición (`app.js`, aún clásico): la `Partida` sale de `Space`; `registrarEscala`; emisor de eventos; un solo dueño por reloj; sin sondeos | A1, A8 | ninguno (solo cambia quién crea la partida) |
| 4.4 | Gestor de efectos extraído de `pueblo.js` y usado por Tu pueblo; `Partida.nueva(semilla, {modo, origen, condiciones})` con pruebas de que cada condición neutra deja la huella igual | A4 (1 y 3) | ninguno; la huella de Tu pueblo tampoco debe cambiar |
| 4.5 | Deduplicar: `vecinasDe`, `apta`, `esFria`, `azar.js` común, prueba de «copia idéntica» de `migrar`/`migrarConPueblo`, bucle de paso común; renombres mínimos; `docs/arquitectura.md` | A5, A6, A10, A11 | bajo, cubierto por las huellas |
| 4.6 | Todo a módulos ES **en un solo commit** con import map y `vendor/three.module.js` r128; despliegue en carpeta versionada | A5, Q5 | ninguno (no cambia ninguna operación numérica) |
| 4.7 | Evaluar el Web Worker: perfilar `migrar` primero; si sigue haciendo falta, Worker con instantáneas transferidas y decisiones asíncronas | R2 | ninguno si el motor no cambia; la interfaz pasa a asíncrona |
| 4.8 | Al empezar la fase 2 del roadmap: API de intervención (`setCondiciones`, `intervenir`, `E.lab`), registro de repetición para guardar | A4 (2 y 4) | ninguno: Historia nunca la llama |

Las capas con ganchos y los K linajes (A4, punto 5) son el primer trabajo de la fase 4 del roadmap, con sus propias huellas; no entran en este plan.

### Dependencias en una línea
Sesión de balance → merge PR #2 → **0a** → merge PR #3 → **0b** → (**1** y **2** en paralelo) → **3** (después de 2d para la tarjeta de decisión) → **4** (al final, paso a paso).

---

## 5. Lo que NO recomiendo hacer

- **Actualizar three.js ahora.** De r128 a r16x cambian la gestión de color (r152), las luces (r155 y r165) y desaparece `examples/js` (r148). Habría que recalibrar los 6 `ShaderMaterial` propios y la luz de todos los planetas, y no daría mejoras de rendimiento medibles: los cuellos de botella son el arranque, el motor y el DPR. Quedarse en r128 copiado en `vendor/` y actualizar solo si hace falta una función nueva.
- **Mover la simulación a un Web Worker antes de la Fase 4.** Hoy la vista y el panel leen el motor en vivo; el Worker obliga a rehacer esa API y a volver asíncronas las decisiones. Primero la mitigación barata, luego perfilar `migrar`, y el Worker solo si los números lo piden.
- **Fusionar `migrar` y `migrarConPueblo`.** La copia es una decisión de rendimiento que mantiene el camino de Historia rápido y sin ramas. Mejor una prueba que garantice que el bloque copiado es idéntico.
- **Regenerar `mundo.js` o recomprimir sus texturas de origen.** Cambiaría el mundo y todas las huellas. Las optimizaciones de imágenes solo sobre las copias que se publican.
- **Corregir en el motor los anacronismos de Historia** (agricultura simultánea, Nueva Zelanda antes que la Polinesia) dentro de este plan. Rompe la regla de Historia idéntica. Primero comprobaciones de orden y una explicación en la Bitácora; un cambio del modelo, en su propio proyecto con huellas nuevas.
- **Añadir eventos aleatorios a Historia** (Toba, megasequías). Mejor como variantes de era en Tu pueblo o como poderes de la fase 2.
- **Introducir un bundler, TypeScript o un framework.** Módulos ES nativos, JSDoc con `@ts-check` e import map dan lo mismo sin paso de build y sin cambiar cómo se publica.
- **Migrar a módulos ES por partes.** Los módulos son diferidos y un script clásico en línea correría antes que ellos: es todo en un commit o nada.
- **Partir `index.html` a la vez que se añaden funciones.** Cada paso de la Fase 4 en su propio PR, sin cambios de comportamiento.
- **Usar `jugar.mjs` o `calibrar.mjs` como compuerta de cada push**, o mantener criterios de tiempo de reloj como compuerta. Tardan minutos y dan falsos rojos.
- **Reformatear todo el código de golpe con Prettier.** Arruina el historial y los rebases; solo `--check` sobre archivos nuevos o tocados.
- **Pasar a texturas KTX2 o generalizar a K linajes ahora.** Son trabajo L con beneficio que solo aparece en fases futuras.
- **Proteger `main` antes de tener el check de CI.** Bloquearía el merge del PR #2 sin dar ninguna garantía a cambio.
