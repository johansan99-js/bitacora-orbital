# «Humanidad», demo jugable — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un juego aparte, «Humanidad», publicado en `/humanidad/` de GitHub Pages, en el que guías a un pueblo desde hace 300.000 años hasta la primera ciudad (o el 3000 a. C.) contra una IA que juega con las mismas reglas, con descubrimientos, rutas, encuentros, catástrofes con aviso, puntos, comparación con la historia real y momentos ilustrados.

**Architecture:** El motor (`poblacion/motor.js`) pasa de un pueblo guiado a una lista (`pueblos`), con «Tu pueblo» como el caso de uno y el modo Historia sin tocar. Un gestor de efectos compartido (`poblacion/efectos.js`, extraído de `pueblo.js`) combina los modificadores de cada pueblo. La lógica del juego vive en `humanidad/` como módulos sin DOM (datos en `humanidad/datos/`, reglas en un módulo por sistema, `Juego` como orquestador con su propio reloj y guardado por semilla + acciones); la interfaz (`humanidad/index.html`, `app.js`, `globo.js`) reutiliza `VistaTierra` y los datos de `poblacion/`.

**Tech Stack:** JavaScript clásico (scripts con `module.exports` para Node), three.js r128 desde `vendor/`, canvas 2D para las ilustraciones, Node 24 (`node --test`). Sin dependencias ni paso de compilación.

**Spec:** `docs/superpowers/specs/2026-10-18-humanidad-demo-design.md` (contexto: `docs/investigacion/2026-10-18-referencias-juego.md`, `docs/auditoria/2026-10-18-auditoria-completa.md`, Fase 4).

**Punto de partida.** La Tarea 1 empieza en una rama nueva `feat/humanidad-demo` creada desde `main` **después de fusionar los PR #3 (Tu pueblo), #4 (Fase 0) y #5 (Fase 1)**. Antes de empezar, en esa rama:
- `node --test "pruebas/*.test.mjs"` en verde, incluidas las huellas de Historia (`pruebas/motor-historia.test.mjs`: `9d9085d0`, `942c07e7`, la lista de hitos y `196179487.45223558`) y la de Tu pueblo (`pruebas/pueblo-huella.test.mjs`; hoy `08b562be`, 509924, 3806508: si `main` trae otros valores tras el balance, esos son la línea base).
- `node pruebas/calibrar.mjs 30 --comparar` idéntico a `pruebas/referencias/calibrar.txt`.
- Guardar la salida de `node pruebas/jugar.mjs` como línea base de Tu pueblo (se compara en la Tarea 1).
- Existen `vendor/three.min.js`, `vendor/OrbitControls.js`, `Partida.aplazar` y los workflows `pruebas.yml`, `pages.yml`, `nocturnas.yml`.

## Global Constraints

- **Historia idéntica bit a bit** en cada tarea: las cuatro pruebas de `pruebas/motor-historia.test.mjs` pasan sin cambiar sus valores y `node pruebas/calibrar.mjs 30 --comparar` da lo mismo que la referencia. El modo Historia nunca llama a nada nuevo ni consume ningún generador nuevo.
- **Huella de Tu pueblo** (`pruebas/pueblo-huella.test.mjs`): solo puede cambiar en la Tarea 1 (generalizar el motor), regenerada a propósito y explicada en el cuerpo del commit; en todas las demás tareas queda igual.
- Las siete precisiones de la spec, en sustancia:
  1. El mundo sigue simulando a toda la humanidad (tres orígenes, gente sin dueño, arcaicos); encima hay **dos pueblos guiados** (tú e IA) con su parte de la gente, que se mezclan y asimilan con las mismas reglas de Tu pueblo. «Gente» y los puntos cuentan solo lo tuyo. Las ciudades de la humanidad común **no** terminan la partida.
  2. Para los pueblos guiados, agricultura, aldeas y ciudad se **desbloquean con descubrimientos**; la humanidad común sigue con sus reglas. La primera ciudad es un descubrimiento que se elige. Si nadie la funda, la partida termina en el **3000 a. C.** con el mismo recuento.
  3. Solo la infraestructura que la demo necesita (varios pueblos guiados, gestor de efectos, guardado por semilla + acciones), compatible con la Fase 4 de la auditoría. **Sin módulos ES.**
  4. Tu pueblo usa el motor generalizado como el caso de un pueblo guiado.
  5. El saber de los descubrimientos es un **contador aparte** que alimenta el motor; gastarlo no baja el saber del motor (no cierra compuertas de desierto, mar ni arcaicos).
  6. La partida empieza hace 300.000 años; el fuego controlado está en la **primera decisión de descubrimiento, dentro del primer minuto**, y su tarjeta dice que en la realidad ya se usaba antes. El reloj tiene **su propia tabla de velocidades**; Toba y las rutas tempranas caen dentro de la partida.
  7. Resultados: **Victoria** (más puntos), **Victoria compartida** (diferencia ≤ 1 % del mayor), **Derrota ajustada** (la IA te supera por ≤ 25 %), **Derrota** (te supera por más del 25 % o tu pueblo se extingue). La tasa de victorias de la IA = partidas con Derrota o Derrota ajustada.
- Metas de ritmo (las mide la Tarea 11): partida de **60–90 min**; **una decisión cada 20–40 s de reloj** en promedio; tasa de victorias de la IA en Normal **entre 30 % y 60 %** contra el jugador automático razonable.
- Todo el azar del juego sale de generadores con semilla derivados de la semilla de la partida (`Azar`, Tarea 4); `Math.random` solo en efectos visuales. Partida = semilla + origen + dificultad + acciones.
- Mismo stack: scripts clásicos que terminan en `if (typeof module !== "undefined") module.exports = X;`, three.js r128 de `vendor/`, sin dependencias en `package.json`, sin paso de build.
- Web primero: la demo vive en `humanidad/` con rutas **relativas** (`../poblacion/`, `../vendor/`, `../tex/`), se publica en `/humanidad/` copiándola en `pages.yml`. Nada exclusivo del navegador fuera de `Plataforma` y `Almacen` (Tarea 10), para empaquetar después con Electron.
- Textos visibles en **español neutro**; **sin gore** (clasificación 10–12+): la violencia y la muerte se cuentan como cifras de gente, sin detalle físico. «La historia real» en 2–3 frases, sin juzgar al jugador. Toda cita se verifica antes de usarla; si no se confirma, se corrige el texto o se quita.
- Rendimiento (Fase 1): dibujo a demanda, nada pesado al arrancar; jugar una hora en una laptop con gráficos integrados sin que crezca la memoria.
- Teclado en todo; el foco nunca se pierde ni queda detrás de una tarjeta abierta.
- Pruebas: `node --test "pruebas/*.test.mjs"`. Las pruebas de la demo se llaman `pruebas/humanidad-*.test.mjs`.

## Review Focus

1. **Recargar la página a mitad de una decisión:** «Continuar» debe dejar abierta la misma decisión (mismo id, mismas opciones) y la misma partida de ahí en adelante (prueba en la Tarea 10).
2. **Los dos pueblos fundan la ciudad en el mismo paso:** la partida termina una sola vez, con `fundador: "ambos"`, los dos reciben el premio de ciudad y gana quien tenga más puntos (prueba en la Tarea 9).
3. **Una catástrofe y una decisión en el mismo paso, o una catástrofe pendiente con una decisión abierta:** primero la crisis, después la otra; con una decisión abierta no pasa el tiempo y nada golpea (prueba en la Tarea 9).
4. **La IA o el jugador se extinguen pronto:** el jugador → Derrota inmediata y pantalla final; la IA → sus puntos quedan fijos, aviso, la partida sigue; una decisión pendiente del extinto se descarta (prueba en la Tarea 9).
5. **Pestaña oculta o reloj en pausa:** al volver no se recupera el tiempo perdido (como mucho 10 pasos del motor por cuadro), la app se pausa y guarda al ocultarse (prueba en la Tarea 9; verificación en el navegador en la Tarea 12).

---

### Task 1: Motor — varios pueblos guiados

**Files:**
- Modify: `poblacion/motor.js`, `poblacion/pueblo.js` (solo `pueblos()[0]` en vez de `pueblo()` si hace falta; sin cambiar reglas)
- Create: `pruebas/motor-pueblos.test.mjs`
- Modify (solo si la huella cambia): `pruebas/pueblo-huella.test.mjs`

**Interfaces:**
- Consumes: el motor actual (`E.pb`, `migrarConPueblo`, `repartirConPueblo`, `sinBloqueo`, `cruzarMar`, `pueblo(E, dt)`).
- Produces:
  - `Motor.crear(mundo, historia, { ...opciones, pueblos: [{ origen }, ...] })`; `pueblo: { origen }` sigue valiendo y equivale a `pueblos: [{ origen }]`. Dos pueblos con el mismo origen → `Error("Dos pueblos guiados no pueden tener el mismo origen")`.
  - `m.pueblos()` → `[]` sin pueblos; si no, una vista por pueblo `{ indice, tuyos, linaje, total(), herencia(), conLinaje(), mayoria(i), celdas() }` (lo mismo que hoy da `m.pueblo()`). `m.pueblo()` → `m.pueblos()[0] ?? null`.
  - `m.setModificadores(mods, k = 0)`, `m.perderPueblo(fraccion, k = 0)`.
  - Cada pueblo tiene sus `mods`, sus tablas `apt`/`cap` y su generador (`k = 0`: `semilla ^ 0x9e3779b9`, como hoy; `k ≥ 1`: `(semilla ^ (0x9e3779b9 + k * 0x85ebca6b)) >>> 0`).

Reglas con varios pueblos: una celda es «de k» si `tuyos_k[i] > 0.5 × pob[i]` (como mucho una). Al migrar, de una celda con tuyos de varios pueblos sale una parte por pueblo (`sale × t_k × migracion_k`, hacia vecinas vacías o de k, con `evitaArcaicos_k`) y el resto va como siempre; todos llevan cada `linaje_k` de su celda. `asimilarCelda` se aplica a cada pueblo. El `bloqueo` de una celda es el del pueblo dueño. Los cruces propios usan el generador de su pueblo. Todo detrás de `E.pbs !== null`; el camino de Historia (`migrar`) no se toca.

- [ ] **Step 1: Escribir las pruebas** en `pruebas/motor-pueblos.test.mjs` (con `mundoDePrueba`, `historiaDePrueba`):
  - `"pueblo: { origen } equivale a pueblos: [{ origen }]"`: `huella` y `tuyos` iguales tras 2000 años.
  - `"dos pueblos guiados empiezan con la gente de su origen"`: `m.pueblos().map(p => p.total())` = `[personas0, personas1]`.
  - `"con dos pueblos, 0 ≤ Σ tuyos ≤ pob y 0 ≤ linaje ≤ 1 en todo paso"`: tira de estepa de 9 celdas, orígenes en las puntas, 300 pasos de 10 años.
  - `"los tuyos de un pueblo no entran a celdas del otro"`: paso a paso, ninguna celda que era de 1 al inicio del paso recibe tuyos de 0.
  - `"perderPueblo y setModificadores solo actúan sobre su pueblo"`: `perderPueblo(0.5, 1)` baja `pueblos()[1].total()` a la mitad y deja igual `pueblos()[0].total()`.
  - `"el bloqueo de un pueblo no bloquea al otro"`: mundo apto con domesticables y Holoceno; `setModificadores({ bloqueo: AGRICULTURA }, 0)`; tras 5000 años, celdas de 0 sin el bit y celdas de 1 con él.
  - `"dos orígenes iguales lanzan un error"`.
  - `"misma semilla y mismos orígenes, misma partida"`: dos motores con dos pueblos, igual `huella` y `tuyos` de ambos.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/motor-pueblos.test.mjs` — Expected: FAIL (no hay `pueblos`).
- [ ] **Step 3: Implementar** en `poblacion/motor.js`: `E.pbs` (lista; `null` en Historia) en lugar de `E.pb`, con los arreglos por paso de cada pueblo preasignados en `crear`. Conservar las marcas de «bloque copiado» entre `migrar` y `migrarConPueblo`.
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS, incluidas las cuatro de Historia. Si `pueblo-huella` falla, comprobar con `node pruebas/jugar.mjs` que Tu pueblo sigue cumpliendo sus criterios (y su tiempo ≤ 1,15 × Historia), anotar la causa (p. ej. otro orden de suma) y poner los valores nuevos en `pruebas/pueblo-huella.test.mjs`.
- [ ] **Step 5: Commit**

```bash
git add poblacion/motor.js poblacion/pueblo.js pruebas/motor-pueblos.test.mjs pruebas/pueblo-huella.test.mjs
git commit -m "Motor: varios pueblos guiados (Tu pueblo es el caso de uno)" -m "<si cambió la huella de Tu pueblo: valores viejos → nuevos y por qué; Historia idéntica>" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Motor — ganchos de la demo

**Files:**
- Modify: `poblacion/motor.js`
- Modify: `pruebas/motor-pueblos.test.mjs`

**Interfaces:**
- Consumes: Tarea 1.
- Produces (nada de esto corre sin pueblos ni lo llama Historia):
  - `MODS_NEUTROS.rumbo = null`; `rumbo: { lat, lon, peso }`: para los tuyos que salen, las vecinas más cerca (círculo máximo) de `(lat, lon)` que su celda pesan `peso` veces más (como `ecuador`, que se queda).
  - Vista de pueblo: `saberGanado()` → saber acumulado desde el inicio: en cada paso suma `dt × (P.ritmoRec × tuyos/1e6 + P.ritmoSaber × tuyosAgrícolas/1e6) × (1 + P.conexionSaber × fracción de sus celdas con una vecina habitada que no es suya)`, con `PARAMS.conexionSaber = 1`. Solo lee; no cambia `sr` ni `saber`.
  - `m.perderPueblo(fraccion, k = 0, celdas = null)` y `m.soltarPueblo(fraccion, k = 0, celdas = null)`: soltar pasa esa fracción de los tuyos a la gente común (no muere nadie; `linaje` igual) y luego asimila.
  - `m.golpear(celdas, fraccion)`: mueren `fraccion × (pob − Σ tuyos)` en cada celda (la gente común; a los pueblos guiados los golpea `perderPueblo`); vacía las celdas bajo `minimo`. Sin azar.
  - `m.celdasEnCajas(cajas)` → `Int32Array` de celdas de tierra cuyo centro cae en alguna caja.
  - `m.params()` → copia congelada de `P`.

- [ ] **Step 1: Escribir las pruebas** en `pruebas/motor-pueblos.test.mjs`:
  - `"el rumbo lleva a tu pueblo hacia su destino"`: tira vacía de 15 celdas, origen al centro, `rumbo: { lat: 0, lon: 25, peso: 6 }` → tras 1000 años, tus celdas al este > al oeste; sin rumbo, simétrico (±1).
  - `"saberGanado crece con la gente y no toca el saber del motor"`: `saberGanado()` > 0 y estrictamente creciente; `celdas.saberRecolector` idéntico (bytes) a una partida sin llamarlo.
  - `"soltarPueblo pasa gente a los demás sin matar"`: `poblacionTotal()` igual, `total()` × 0,5 con `soltarPueblo(0.5, 0)`.
  - `"perderPueblo y soltarPueblo con celdas solo tocan esas celdas"`.
  - `"golpear mata a la gente común de esas celdas y no a los tuyos"`: `golpear(celdas, 0.4)` → `pob − tuyos` baja 40 % en esas celdas; `tuyos` igual.
  - `"celdasEnCajas devuelve solo tierra dentro de la caja"`.
  - `"params() no se puede cambiar"`: `Object.isFrozen(m.params())`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/motor-pueblos.test.mjs` — Expected: FAIL las nuevas.
- [ ] **Step 3: Implementar.** `saberGanado` se acumula en el paso propio de los pueblos (`pueblo(E, dt)`, que ya recorre las habitadas; quitar su salida temprana para esto). `rumbo` en `repartirConPueblo`, junto a `ecuador`.
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS; las huellas de Historia y de Tu pueblo, iguales.
- [ ] **Step 5: Commit**

```bash
git add poblacion/motor.js pruebas/motor-pueblos.test.mjs
git commit -m "Motor: rumbo, saber ganado, soltar y golpear para la demo Humanidad" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Gestor de efectos compartido

**Files:**
- Create: `poblacion/efectos.js` (global `Efectos`), `pruebas/efectos.test.mjs`
- Modify: `poblacion/pueblo.js` (usa `Efectos`), `index.html` (cargar `poblacion/efectos.js?v=dev` después de `motor.js` y antes de `pueblo-datos.js`)

**Interfaces:**
- Consumes: `Motor.BIOMA`, `ETAPA`, `INNOVACION`, `MODS_NEUTROS`.
- Produces:
  - `Efectos.traducir(mods)` → mods con códigos del motor (lo que hoy es `traducirMods` + `traducirDonde`; lanza con un nombre desconocido).
  - `Efectos.combinar(fuentes, bloqueo)` → mods completos (lo de hoy, más `rumbo`: gana el de la fuente más reciente).
  - `Efectos.crear({ aplicar, bloqueoBase = 0 })` → `{ agregar({ mods?, bloqueo?, extras?, hasta = Infinity, origen }) → id, quitar(id), vencer(año) → boolean, desbloquear(bits), bloqueo() → number, extra(nombre) → number, activos() → [{ id, origen, hasta }], sincronizar() }`. `sincronizar` llama `aplicar(combinar(...))` solo si algo cambió desde la última vez. `extras` son números del juego (`saber`, `perdidaCatastrofe`, …) que no van al motor: `extra(nombre)` es el producto de los activos (1 si ninguno).

- [ ] **Step 1: Escribir las pruebas** en `pruebas/efectos.test.mjs`:
  - `"combinar multiplica, suma y junta como antes"`: `migracion` 2 y 3 → 6; `perdidaArcaicos` 0,1 y 0,2 → 0,3; `epidemia × defensas`; listas concatenadas.
  - `"vencer quita los efectos con hasta ≤ año y avisa si cambió"`.
  - `"sincronizar solo aplica si cambió"`: un espía cuenta 1 llamada tras dos `sincronizar()` seguidos.
  - `"bloqueo = base sin lo desbloqueado, más los bloqueos activos"`.
  - `"extra multiplica solo los activos"`: `extra("saber")` 1,2 × 1,15 = 1,38; tras vencer, 1,15.
  - `"traducir lanza con un bioma desconocido"`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/efectos.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar `poblacion/efectos.js`** y cambiar `pueblo.js` para usarlo (`activos`, `aplicar`, `combinar`, la traducción del catálogo), sin cambiar cuándo se llama `setModificadores` ni con qué.
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS; **huella de Tu pueblo sin cambios**.
- [ ] **Step 5: Commit**

```bash
git add poblacion/efectos.js poblacion/pueblo.js index.html pruebas/efectos.test.mjs
git commit -m "Gestor de efectos compartido, extraído de Tu pueblo (huella igual)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Medidas, azar y árbol de descubrimientos

**Files:**
- Create: `humanidad/azar.js` (global `Azar`), `humanidad/medidas.js` (global `Medidas`), `humanidad/datos/descubrimientos.js` (global `DESCUBRIMIENTOS`), `humanidad/descubrimientos.js` (global `Descubrimientos`)
- Create: `pruebas/humanidad-ayuda.mjs` (mundos y contexto de prueba), `pruebas/humanidad-descubrimientos.test.mjs`

**Interfaces:**
- Consumes: Tareas 1–3 (`m.pueblos()[k]`, `saberGanado`, `celdasEnCajas`, `params`, `Efectos`).
- Produces (tipos que usan todas las tareas siguientes):
  - `Azar.crear(semilla)` → `() => number` (mulberry32); `Azar.derivar(semilla, nombre)` → `number` (semilla ^ FNV-1a de `nombre`). Flujos: `"ia-origen"`, `"rival"`, `"catastrofes"`, `"bot"`.
  - `Medidas.crear(motor, historia, k)` → `{ medir() → Medida }`; `Medida = { total, nCeldas, celdas: Int32Array, regiones: Set<string> (regiones donde alguna vez tuvo ≥ establecida), costa, fria (fracciones de su gente), agricolas (personas en celdas agrícolas), densidadMax (pob/área máxima en sus celdas agrícolas), arcaicoVecino: string | null (especie de un arcaico en o junto a sus celdas), fronteraCon(otra: Medida) → Int32Array (sus celdas con una vecina de la otra) }`.
  - `Ctx = { año, medida: Medida, hechos: Set<string>, añosDe(seg) → number, rng: () => number }`.
  - `Decision = { id, tipo: "descubrir" | "ruta" | "encuentro" | "crisis", pueblo: 0 | 1, titulo, texto, año, opciones: [{ id, texto, detalle, etiquetas: string[] }] }` (ids `"${tipo}-${pueblo}-${n}"`).
  - `Comparacion = { tu: { texto, año }, real: { texto, fecha: [añoA, añoB] | null, fuente }, porque }`.
  - `Consecuencia = { tipo: "saber" | "animo" | "perder" | "soltar", pueblo, valor, celdas? }` (las aplica `Juego`, Tarea 9).
  - `Descubrimientos.crear(catalogo, { motor, k, historia, efectos })` → `{ revisar(ctx) → Decision | null, elegir(decisionId, opcionId) → { opcion }, avanzar(saber, ctx) → { completado: id, comparacion: Comparacion, consecuencias, fin: boolean } | null, estado() → { saber, investigando: { id, costo, progreso } | null, hechos: [{ id, año }], ofertas: string[] } }`.

Reglas: el saber del juego es un contador propio: `avanzar` suma `saber` (lo calcula `Juego`: Δ`saberGanado()` × `reglas.escala` × bonos) y, si hay investigación y alcanza su `costo`, la completa, resta el costo, aplica su efecto (`efectos.agregar`, `desbloquear`, consecuencias de ánimo) y devuelve la comparación. Sin investigación, `revisar` ofrece una decisión con las primeras `reglas.ofrecer` (= 3) disponibles ordenadas por `costo` y después por orden del catálogo; disponible = no hecha, `requiere` hechos, `año ≥ desde` y su `condicion` cumplida (`"densidad_ciudad"`: `medida.densidadMax > params().densidadCiudad`). `bloqueoInicial = ["AGRICULTURA", "CIUDADES", "INDUSTRIA"]` va a `Efectos.crear({ bloqueoBase })`. *(Decisión del plan: la tarjeta «Tú / La historia real / Por qué» de un descubrimiento sale al completarlo, no al elegirlo.)*

Árbol inicial *(decisión del plan; costos y valores se ajustan en la Tarea 11; fuentes a verificar)*:

| id | Nombre | requiere | costo | efecto | real (fecha) — fuente |
|---|---|---|---|---|---|
| `fuego` | Fuego controlado | — | 20 | `capacidad` ×1,1; ánimo +5 | ≈ 1 millón de años (Wonderwerk) — Berna et al. (2012), PNAS 109 |
| `hachas` | Hachas y lascas | — | 20 | `capacidad` ×1,05; `extras.saber` 1,05 | ≈ 320.000 — Brooks et al. (2018), Science 360 |
| `lanzas` | Lanzas con punta | — | 20 | `desplaza` ×1,5; `capacidad` estepa ×1,1 | ≈ 500.000 — Wilkins et al. (2012), Science 338 |
| `intercambio` | Intercambio lejano | hachas | 60 | `extras.saber` 1,2 | ≈ 320.000 (obsidiana) — Brooks et al. (2018) |
| `pigmentos` | Pigmentos y arte | fuego | 50 | ánimo +10 | ≈ 73.000 (Blombos) — Henshilwood et al. (2018), Nature 562 |
| `pieles` | Pieles curtidas | hachas | 60 | `aptitud` frío ×1,2 | ≈ 120.000–90.000 — Hallett et al. (2021), iScience 24 |
| `anzuelos` | Anzuelos y arpones | lanzas | 120 | `aptitud` y `capacidad` costa ×1,3 / ×1,1 | ≈ 90.000 (Katanda) — Yellen et al. (1995), Science 268 |
| `entierros` | Entierros | pigmentos | 120 | ánimo +10; `extras.perdidaCatastrofe` 0,9 | ≈ 78.000 — Martinón-Torres et al. (2021), Nature 593 |
| `canoas` | Balsas y canoas | anzuelos | 250 | `cruce` ×4 | ≈ 65.000–50.000 (Sahul) — Clarkson et al. (2017), Nature 547 |
| `arco` | Arco y flecha | lanzas | 300 | `desplaza` ×1,5; `capacidad` ×1,05 | ≈ 64.000 (Sibudu) — Lombard y Phillipson (2010), Antiquity 84 |
| `aguja` | Ropa cosida | pieles | 300 | `aptitud` frío ×1,4 | ≈ 45.000–40.000 — Gilligan (2010), J. Archaeol. Method Theory 17 |
| `molienda` | Moler semillas | hachas | 500 | `capacidad` ×1,1 | ≈ 30.000 — Revedin et al. (2010), PNAS 107 |
| `perro` | El perro | arco | 600 | `capacidad` ×1,05; ánimo +5 | ≥ 15.000 — Bergström et al. (2020), Science 370 |
| `ceramica` | Cerámica | molienda, fuego | 700 | `capacidad` ×1,05 | ≈ 20.000 (Xianrendong) — Wu et al. (2012), Science 336 |
| `aldea` | Aldeas | molienda; `desde` −13.000 | 1000 | `capacidad` ×1,2; `migracion` ×0,7 | ≈ 12.500 (natufienses) — Bar-Yosef (1998), Evol. Anthropol. 6 |
| `cultivo` | Cultivo | molienda; `desde` −12.000 | 900 | `desbloquea: ["AGRICULTURA"]` | ≈ 11.500 — Larson et al. (2014), PNAS 111 |
| `ganaderia` | Ganadería | cultivo | 1000 | `capacidad` agricultores ×1,15 | ≈ 10.500 — Zeder (2008), PNAS 105 |
| `gobekli` | Göbekli Tepe (maravilla) | aldea, entierros | 1500 | ánimo +25; `maravilla: true` | ≈ 9600 a. C. — Dietrich et al. (2012), Antiquity 86 |
| `riego` | Riego | cultivo, aldea | 1500 | `capacidad` agricultores ×1,3 | ≈ 6000 a. C. (Mesopotamia) — a verificar |
| `ciudad` | La primera ciudad | riego; `condicion: "densidad_ciudad"` | 2500 | `fin: true` | ≈ 4000–3500 a. C. (Uruk) — Algaze (2008) |

Cada nodo lleva además `texto` (≤ 90 caracteres: qué hace), `etiquetas` (de `crecer`, `saber`, `animo`, `migrar`, `mar`, `frio`, `ciudad`), `real: { texto, fecha, fuente }`, `porque` (una o dos frases) y `momento` opcional (Tarea 13). La `real.texto` del fuego dice que en la realidad ya se usaba mucho antes de nuestra especie. `cultivo` no exige el Holoceno para ofrecerse, pero el motor solo da el bit desde `historia.holoceno`: su `texto` lo dice. La ruta recolectora (sin `cultivo`) puede llegar a `aldea` y `gobekli`.

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-descubrimientos.test.mjs`:
  - `"el catálogo es válido"`: ids únicos; todo `requiere` existe; sin ciclos; 18–22 nodos; cada nodo con `real.fuente`, `porque`, `texto.length ≤ 90` y efecto no vacío; exactamente un nodo con `fin: true` (`ciudad`) y uno con `maravilla`.
  - `"los textos no tienen gore"`: ningún texto del catálogo contiene `/sangr|masacr|matanz|cadáver|degoll|tortur/i`.
  - `"la primera oferta es fuego, hachas y lanzas"`: `revisar(ctx)` con año −298.000 → `opciones.map(o => o.id)` = `["fuego", "hachas", "lanzas"]`.
  - `"cada oferta tiene 2 o 3 opciones mientras queden 2 o más disponibles"`: completando siempre la primera, con `año` −3000 y condiciones cumplidas.
  - `"elegir no gasta; completar gasta el costo exacto y aplica el efecto"`: `avanzar(25)` con `fuego` (20) → `completado: "fuego"`, `estado().saber === 5`, `efectos.activos()` incluye `"desc:fuego"`.
  - `"gastar saber no toca el saber del motor"`: bytes de `celdas.saberRecolector` iguales con y sin completar descubrimientos.
  - `"cultivo desbloquea la agricultura solo para ese pueblo"`: `efectos.bloqueo() & AGRICULTURA` = 0 tras completarlo.
  - `"la ciudad solo se ofrece con densidad y termina la partida"`: sin densidad no aparece; con densidad y `riego`, completarla da `fin: true`.
  - `"elegir con un id viejo o una opción que no existe lanza"`.
  - `"Azar.derivar da flujos distintos y repetibles"`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-descubrimientos.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar** los cuatro archivos (cada uno con `require` de sus dependencias en Node, como `pueblo.js`).
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add humanidad/azar.js humanidad/medidas.js humanidad/datos/descubrimientos.js humanidad/descubrimientos.js pruebas/humanidad-ayuda.mjs pruebas/humanidad-descubrimientos.test.mjs
git commit -m "Humanidad: medidas por pueblo y árbol de descubrimientos" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Rutas de migración, encuentros y ánimo

**Files:**
- Create: `humanidad/datos/rutas.js` (`RUTAS`), `humanidad/datos/encuentros.js` (`ENCUENTROS`), `humanidad/datos/reglas.js` (`REGLAS_HUMANIDAD`, aquí con `animo`; las tareas siguientes le agregan secciones)
- Create: `humanidad/rutas.js` (`Rutas`), `humanidad/encuentros.js` (`Encuentros`), `humanidad/animo.js` (`Animo`)
- Create: `pruebas/humanidad-rutas.test.mjs`

**Interfaces:**
- Consumes: Tarea 4 (`Ctx`, `Decision`, `Comparacion`, `Consecuencia`, `Medida`), `Efectos`.
- Produces:
  - `Rutas.crear(catalogo, { motor, k, historia, efectos })` → `{ revisar(ctx) → Decision | null, elegir(decisionId, opcionId) → { comparacion, consecuencias } }`. Ofrece las rutas (hasta 3) cuya `puerta` contiene una celda del pueblo, con `requiere` en `ctx.hechos` y su región destino aún no en `medida.regiones`, más la opción `"solo"` («Moverse solo», sin efecto). Una ruta no elegida vuelve a ofrecerse tras `ctx.añosDe(REGLAS_HUMANIDAD.rutas.reofertaSeg)` años (60 s).
  - `Encuentros.crear(catalogo, { motor, historia, efectos: [e0, e1] })` → `{ revisar(k, ctx, otra: Medida) → Decision | null, elegir(decisionId, opcionId, estado: { saber: [s0, s1] }) → { comparacion, consecuencias } }`.
  - `Animo.crear(reglas)` → `{ valor(), cambiar(delta), revisar(medida, ctx) → { dividido: boolean } }`.

Rutas iniciales *(decisión del plan; cajas aproximadas sobre el mapa de 2°)*. Efecto al tomarla: `mods: { rumbo: { ...destino, peso: 6 }, migracion: 2, cruce? }`, `perder`, `duracion` (años):

| id | Puerta (caja) | Destino | requiere | perder / años / extra | Condición mostrada |
|---|---|---|---|---|---|
| `levante` | [27, 34, 29, 36] | (33, 38) | — | 0,05 / 5000 | Sahara verde o seco (`humedoSahara`) |
| `arabia` | [10, 16, 38, 44] | (20, 50) | — | 0,08 / 5000 / `cruce` ×3 | «El mar está N m más bajo que hoy» |
| `europa` | [34, 42, 26, 40] | (48, 15) | — | 0,05 / 8000 | Neandertales presentes o no |
| `asia_sur` | [12, 30, 44, 62] | (22, 78) | — | 0,05 / 8000 | nivel del mar |
| `asia_oriental` | [15, 32, 75, 100] | (32, 112) | — | 0,05 / 8000 | intensidad glacial |
| `sahul` | [−10, 8, 95, 125] | (−20, 135) | `canoas` | 0,10 / 5000 / `cruce` ×8 | nivel del mar (Sunda seca o no) |
| `beringia` | [55, 72, 130, 180] | (66, −165) | `aguja` | 0,08 / 6000 | puente de Beringia abierto o no |
| `america` | [55, 72, −170, −140] | (40, −100) | — | 0,05 / 8000 | hielo laurentino |

Cada ruta lleva `nombre`, `detalle` con costo y beneficio, `condicion` como plantilla con `{nivel}` u otro dato de `motor.climaActual()`, `region` destino (id de `historia.regiones`), `real` y `porque` (fuentes a verificar: Grün et al. 2005; Lambeck et al. 2011; Hublin et al. 2020; Westaway et al. 2017; Liu et al. 2015, Nature 526; Clarkson et al. 2017; Hoffecker, Elias y O'Rourke 2014, Science 343; Bennett et al. 2021, Science 373).

Encuentros *(decisión del plan)*:
- **Arcaicos** (una vez por especie, cuando `medida.arcaicoVecino`): `evitar` → `evitaArcaicos`, `desplaza` 0,5 por 5000 años · `mezclarse` → `aptitud` frío ×1,15 (neandertales) o caja del Tíbet ×1,4 (denisovanos) permanente, `desplaza` 0,5 por 5000 · `competir` → `desplaza` 3, `perdidaArcaicos` 0,0005 por 5000, ánimo −5. Textos y fuentes reutilizan los del momento `encuentro` de `PUEBLO`.
- **El rival** (cuando `fronteraCon(otra)` no está vacía; como mucho 4 por partida y uno cada `ctx.añosDe(90)` años). Consecuencias unilaterales: `compartir` → cada uno recibe el 15 % del saber del otro (`estado.saber`), ánimo +5 a los dos · `comerciar` → tú: ánimo +10 y saber +5 % del tuyo · `evitar` → tú: ánimo +3 y el siguiente encuentro con el rival espera el doble · `presionar` → tú: `perder` 0,05; el otro: `soltar` 0,5 en sus celdas de `fronteraCon` tuya y ánimo −10. No hay guerra abierta.

Ánimo (`REGLAS_HUMANIDAD.animo`): `{ inicial: 60, max: 100, umbral: 20, tras: 40, parte: 0.3, caidaHambre: 0.2, hambre: -10, recupera: 2 }`: −10 cada vez que la gente cae un 20 % desde su último máximo; +2 por cada minuto de reloj (`ctx.añosDe(60)` años) hasta 60; por debajo de 20 → `{ dividido: true }` (`Juego` hace `soltarPueblo(0.3, k)`) y vuelve a 40. Tomar una ruta resta 5 (migración forzada).

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-rutas.test.mjs`:
  - `"los catálogos de rutas y encuentros son válidos"`: ids únicos, regiones y `requiere` existen, `detalle.length ≤ 90`, fuentes, sin gore (misma expresión que la Tarea 4).
  - `"una ruta se ofrece al llegar a su puerta y trae «Moverse solo»"`: celda del pueblo dentro de la puerta de `levante` → opciones `["levante", "solo"]`.
  - `"Sahul pide canoas"`: sin `canoas` en `hechos`, no aparece.
  - `"tomar una ruta pone el rumbo y lo quita al vencer"`.
  - `"una ruta rechazada vuelve tras 60 s de reloj"`: `añosDe: s => s * 100` → no antes de 6000 años.
  - `"la condición cambia con el clima"`: `condicion` con nivel −80 dice «80 m».
  - `"encuentro con arcaicos, una vez por especie"`.
  - `"presionar suelta gente del otro solo en la frontera"`: `consecuencias` contiene `{ tipo: "soltar", pueblo: 1, valor: 0.5, celdas }` con las celdas de frontera.
  - `"compartir da a cada uno el 15 % del saber del otro"`: `estado.saber = [100, 40]` → saber +6 para 0 y +15 para 1.
  - `"como mucho 4 encuentros con el rival"`.
  - `"el ánimo baja con el hambre, se recupera y divide al pueblo bajo 20"`: tras `{ dividido: true }`, `valor() === 40`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-rutas.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar** datos y módulos.
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add humanidad/datos/rutas.js humanidad/datos/encuentros.js humanidad/datos/reglas.js humanidad/rutas.js humanidad/encuentros.js humanidad/animo.js pruebas/humanidad-rutas.test.mjs
git commit -m "Humanidad: rutas de migración, encuentros y ánimo" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Catástrofes con aviso

**Files:**
- Create: `humanidad/datos/catastrofes.js` (`CATASTROFES`), `humanidad/catastrofes.js` (`Catastrofes`)
- Create: `pruebas/humanidad-catastrofes.test.mjs`

**Interfaces:**
- Consumes: Tareas 2, 4, 5 (`golpear`, `celdasEnCajas`, `Ctx`, `Medida`, `Efectos.extra`).
- Produces: `Catastrofes.crear(catalogo, { motor, historia, rng })` → `{ revisar(ctx, medidas: [m0, m1]) → { avisos: Aviso[], golpes: Golpe[] }, elegir(decisionId, opcionId, k) → { comparacion, consecuencias }, pendientes() → Aviso[] }`.
  - `Aviso = { id, catastrofe, nombre, probabilidad, desde, hasta, afecta: [bool, bool], decisiones: [Decision | null, Decision | null] }` (decisión `"crisis"` para cada pueblo afectado).
  - `Golpe = { id, catastrofe, ocurrio: boolean, perdidas: [f0, f1], comparacion }`.

Reglas *(decisión del plan)*:
- **Fechadas:** el aviso sale cuando `año ≥ fecha − ventana − ctx.añosDe(aviso)`; en ese momento se sortea (con `rng`) si ocurre (`probabilidad`) y cuándo (uniforme en `[fecha − ventana, fecha + ventana]`). **Al azar:** riesgo por paso `1 − e^(−tasa·dt)` dentro de `[desde, hasta]`; al saltar, aviso con la misma regla y ventana desde `año + ctx.añosDe(aviso)`.
- **Golpe:** `motor.golpear(celdas, fraccion)` a la gente común; a cada pueblo guiado, `perderPueblo(f_k, k, celdas)` con `f_k = fraccion × (0.5 + 0.5 × grande_k × disperso_k) × reduce_k × efectos_k.extra("perdidaCatastrofe")`, `grande_k = total_k / max(total_0, total_1)`, `disperso_k = min(1, nCeldas_k / REGLAS_HUMANIDAD.catastrofes.celdasDispersas)` (60). Así golpean más al grande y disperso.
- **Preparación** (decisión `"crisis"`, mismas opciones para todas): `almacenar` → `reduce` 0,5, cuesta 15 % del saber · `migrar` → `reduce` 0,6, `rumbo` hacia el `refugio` de la catástrofe por `duracion`, `perder` 0,03 · `ritos` → `reduce` 0,85, ánimo +15 · `costa` → `reduce = 1 − 0,5 × medida.costa`, `aptitud` costa ×1,4 por 5000 años.
- **Superada:** un pueblo vivo tras el golpe que perdió menos del 50 % suma una crisis superada (Tarea 8). Si no ocurre: aviso «La amenaza pasó» y ánimo +5.

| id | tipo | fecha ± ventana (años) | prob. | zona | fracción |
|---|---|---|---|---|---|
| `toba` | fechada | −71.974 ± 1500 | 0,9 | todo el mundo (0,10); sur de Asia [0, 35, 60, 100] (0,35) | ver zona |
| `maximo_glacial` | fechada | −24.000 ± 2000 | 0,95 | celdas con `|lat| ≥ 40` | 0,25 |
| `dryas_reciente` | fechada | −10.874 ± 300 | 0,85 | `lat ≥ 30` | 0,20 |
| `inundacion_sunda` | fechada | −12.500 ± 1000 | 0,8 | cajas del puente `sunda` | 0,30 |
| `inundacion_doggerland` | fechada | −6200 ± 300 | 0,8 | cajas del puente `doggerland` | 0,40 |
| `sequia_sahara` | al azar | tasa 1/20.000 años, fuera de los tramos húmedos | 0,7 | [15, 32, −17, 35] | 0,30 |
| `sequia_regional` | al azar | tasa 1/15.000 años | 0,6 | caja de la región con más gente guiada | 0,20 |

`aviso` = 25 s de reloj para todas. Cada una lleva `nombre`, `texto`, `refugio` (lat, lon), `real` y `porque` (fuentes a verificar: Lane et al. 2013, PNAS 110; Clark et al. 2009, Science 325; Rasmussen et al. 2006, JGR 111; Hanebuth et al. 2000, Science 288; Weninger et al. 2008, Documenta Praehistorica 35; deMenocal et al. 2000, Quaternary Science Reviews 19), y `momento` opcional (`toba`, `maximo_glacial`).

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-catastrofes.test.mjs`:
  - `"el catálogo es válido"`: ids únicos, `0 < probabilidad ≤ 1`, fuentes, sin gore.
  - `"una catástrofe fechada avisa antes y cae dentro de su ventana"`: 200 semillas → todo golpe con `ocurrio` en `[fecha − ventana, fecha + ventana]`; aviso al menos `añosDe(25)` años antes.
  - `"la probabilidad visible es la real"`: 1000 semillas → fracción que ocurre en `0.9 ± 0.03` para `toba`.
  - `"golpea más al pueblo grande y disperso"`: dos pueblos en la zona, uno con 3× gente y 3× celdas → `perdidas[grande] > perdidas[chico]`.
  - `"prepararse reduce la pérdida"`: `almacenar` → `perdidas[k]` = mitad que sin prepararse (misma semilla).
  - `"una amenaza que no ocurre suma ánimo y no golpea"`.
  - `"el azar de las catástrofes no toca el del motor"`: huella del motor igual con `revisar` llamado y sin golpes.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-catastrofes.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar** datos y módulo (las cajas de la zona se convierten en celdas una vez con `celdasEnCajas`).
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add humanidad/datos/catastrofes.js humanidad/catastrofes.js pruebas/humanidad-catastrofes.test.mjs
git commit -m "Humanidad: catástrofes con aviso, probabilidad visible y preparación" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: La IA rival

**Files:**
- Create: `humanidad/rival.js` (`Rival`)
- Modify: `humanidad/datos/reglas.js` (secciones `rival` y `dificultades`)
- Create: `pruebas/humanidad-rival.test.mjs`

**Interfaces:**
- Consumes: `Decision` (con `etiquetas`), `Azar`.
- Produces:
  - `Rival.crear({ semilla, perfil? })` → `{ perfil, decidir(decision, vista) → opcionId, aviso(decision, opcionId) → string | null }`. `vista = { yo: { gente, saber, animo }, otro: { gente, saber, animo }, medida }`. Sin `perfil`, se sortea con `Azar.derivar(semilla, "rival")` entre `"expansivo"`, `"sabio"` y `"cauto"`. El jugador automático de la Tarea 11 usa `perfil: "equilibrado"`.
  - `REGLAS_HUMANIDAD.rival.perfiles[perfil]` = pesos por etiqueta; `REGLAS_HUMANIDAD.dificultades` = `{ facil: { jugador: { saber: 1.15 }, rival: {}, texto }, normal: { jugador: {}, rival: {}, texto }, dificil: { jugador: {}, rival: { saber: 1.15, capacidad: 1.1 }, texto } }`.

Reglas *(decisión del plan)*: puntaje de cada opción = Σ peso de sus etiquetas + `0.3 × rng()`; gana el mayor. Reglas fijas antes del puntaje: en `"crisis"`, la opción de menor pérdida esperada (`reduce`, con `costa` según `medida.costa`) salvo que su costo deje el ánimo bajo 25; en el encuentro con el rival, `presionar` solo si `yo.gente > 1.3 × otro.gente` y el perfil es `expansivo`; `compartir` si `yo.saber < otro.saber`. Los bonos de dificultad son **visibles** (`texto` de cada nivel: «Tu pueblo gana un 15 % más de saber.», «Las mismas reglas para los dos.», «Tu rival gana un 15 % más de saber y su tierra alimenta un 10 % más.»). *(Decisión del plan: en Fácil el bono es para ti; la IA nunca juega con menos reglas que tú.)* `capacidad` del rival entra como `capacidad: [{ donde: {}, valor: 1.1 }]` permanente en sus efectos. Avisos: «Tu rival tomó la ruta de Arabia», «Tu rival descubrió la cerámica», «Tu rival te presiona en la frontera».

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-rival.test.mjs`:
  - `"misma semilla, mismas decisiones"`: 50 decisiones de prueba → misma secuencia.
  - `"siempre elige una opción que existe"`.
  - `"en una crisis elige la de menor pérdida"`.
  - `"solo presiona siendo expansivo y mucho más grande"`.
  - `"el perfil cambia lo que prefiere"`: `expansivo` elige `migrar` más que `cauto` en 100 decisiones de descubrir (≥ +20 puntos porcentuales).
  - `"los bonos de cada dificultad tienen texto"` y `"en Normal no hay bonos"`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-rival.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add humanidad/rival.js humanidad/datos/reglas.js pruebas/humanidad-rival.test.mjs
git commit -m "Humanidad: IA rival con perfiles y bonos visibles" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Puntos y resultados

**Files:**
- Create: `humanidad/puntos.js` (`Puntos`)
- Modify: `humanidad/datos/reglas.js` (sección `puntos`)
- Create: `pruebas/humanidad-puntos.test.mjs`

**Interfaces:**
- Produces:
  - `Puntos.calcular(v, reglas)` con `v = { descubiertos: [{ id, año, maravilla, real }], regiones: Set<string>, gente, crisisSuperadas, ciudad: boolean, llegadas: [{ region, año }] }` → `{ total, desglose: { descubrimientos, regiones, poblacion, crisis, maravilla, adelanto, ciudad } }`.
  - `Puntos.resultado({ jugador: { puntos, extinto }, rival: { puntos } }, reglas)` → `{ tipo: "victoria" | "victoria_compartida" | "derrota_ajustada" | "derrota", diferencia }`.
  - `REGLAS_HUMANIDAD.puntos = { descubrimiento: 10, maravilla: 30, region: 15, poblacion: 20, crisis: 10, adelanto: 5, ciudad: 25, empate: 0.01, margen: 0.25 }` *(pesos a ajustar en la Tarea 11)*. Población: `round(poblacion × log10(1 + gente / 1000))`. Regiones: las de `historia.regiones` sin `origen`. Adelanto: por cada llegada o descubrimiento con fecha real, si `año < real[0]`.

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-puntos.test.mjs`:
  - `"el desglose suma el total"` y `"la población cuenta en escala logarítmica"`: gente 9000 → `poblacion = 20`.
  - `"adelanto solo si llegas antes que en la realidad"`.
  - `"resultados"` (tabla, `[jugador, rival] → tipo`): `[100, 100.5]` → `victoria_compartida`; `[100, 99]` → `victoria_compartida`; `[100, 98]` → `victoria`; `[100, 120]` → `derrota_ajustada`; `[100, 125]` → `derrota_ajustada`; `[100, 126]` → `derrota`; `[0, 0]` → `victoria_compartida`.
  - `"tu pueblo extinto es derrota aunque tengas más puntos"`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-puntos.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add humanidad/puntos.js humanidad/datos/reglas.js pruebas/humanidad-puntos.test.mjs
git commit -m "Humanidad: puntos de avance y resultados" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Juego — orquestación, reloj y final

**Files:**
- Create: `humanidad/juego.js` (`Juego`)
- Modify: `humanidad/datos/reglas.js` (secciones `reloj`, `prioridad`)
- Create: `pruebas/humanidad-juego.test.mjs`

**Interfaces:**
- Consumes: Tareas 1–8; `Partida.textoAño`, `Partida.MULTIPLICADORES`.
- Produces: `Juego.crear(mundo, historia, { semilla, origen, dificultad = "normal", catalogos?, reloj?, presupuestoMs = 3 })` → `juego` con:
  - Lo que `VistaTierra` usa de `Partida`: `motor()`, `paso(dt)`, `aplazar(dt)`. Además `setReproduciendo(b)`, `reproduciendo()`, `velocidad(i)`, `añosPorSegundo()`, `textoAño(año?)`.
  - `decisionPendiente()` → `Decision | null`; `elegir(decisionId, opcionId)` → `{ comparacion }` (`null` al elegir un descubrimiento: su comparación llega al completarlo; lanza si `decisionId` no es el pendiente); aplica las `consecuencias` y no reanuda.
  - `avanzarSinReloj({ hasta = Infinity, decide })` → `"fin" | "decision" | "hasta"`: da pasos sin reloj; ante una decisión del jugador llama `decide(decision)` y, si devuelve `null`, se detiene con ella pendiente. Lo usan la Tarea 10, la 11 y las pruebas.
  - `estado()` → `{ año, pasos, origenes: [o0, o1], dificultad, bonos: { jugador, rival }, jugador: VistaPueblo, rival: VistaPueblo }`, `VistaPueblo = { gente, saber, animo, puntos, desglose, investigando, descubiertos, regiones, estado: "vivo" | "extinto" }`.
  - `terminado()`, `resultado()` → `{ tipo, motivo: "ciudad" | "fecha" | "extincion", fundador: 0 | 1 | "ambos" | null, puntos: [p0, p1], desglose, linea: [{ año, texto, pueblo }] } | null`.
  - `registro()`, `acciones()` → `[{ paso, decision, opcion }]`, `alEvento(fn)` con `{ tipo: "decision" | "comparacion" | "aviso" | "rival" | "llegada" | "descubrimiento" | "catastrofe" | "momento" | "fin" | "pausa", ... }` (oyentes aislados con `try/catch`, como `Partida`).

Reglas:
- **Inicio:** el rival toma uno de los otros dos orígenes con `Azar.derivar(semilla, "ia-origen")`; motor con `pueblos: [{ origen }, { origen: ia }]`; por pueblo: `Efectos` (con los bonos de la dificultad), `Medidas`, `Descubrimientos`, `Rutas`, `Animo`; uno de `Encuentros` y de `Catastrofes`.
- **Reloj:** como `Partida` (pasos completos del motor, `debe` acotado a `10 × pasoMax`, `aplazar`), con `REGLAS_HUMANIDAD.reloj.velocidades = [[-298000, 400], [-200000, 300], [-100000, 150], [-40000, 80], [-12000, 40], [-10000, 15]]` (años/s; a ajustar en la Tarea 11). `ctx.añosDe(seg) = seg × tramo(velocidades, año)`.
- **Después de cada paso del motor**, en este orden: medir los dos pueblos; sumar saber (Δ`saberGanado` × `escala` × bonos × `extra("saber")`) y completar investigaciones (la ciudad termina la partida al final del paso; si las dos se completan en el mismo paso, `fundador: "ambos"`); catástrofes (avisos → decisiones `"crisis"`; golpes); ánimo (división → `soltarPueblo`); extinciones (`total() < minimo` → `"extinto"`; *decisión del plan: un pueblo disuelto cuenta como extinto en la demo*); decisiones de cada pueblo por prioridad `crisis > encuentro > ruta > descubrir`, respetando `reloj.primeraDecisionSeg = 12` y `reloj.intervaloSeg = 15` entre decisiones que no son crisis; llegadas a regiones nuevas; fin si `año ≥ −3000`.
- **El rival** decide al instante con `Rival.decidir`; su aviso no pausa. **El jugador:** cada decisión entra a una cola, pausa y se emite la de adelante. Pausan también sus llegadas, sus descubrimientos completados (con `comparacion`) y los golpes. Los hitos de la humanidad común no pausan ni terminan nada.
- **Extinción:** el jugador → fin con `tipo: "derrota"`, `motivo: "extincion"`, su cola se descarta. El rival → sus puntos quedan fijos, aviso «Tu rival se extinguió» y la partida sigue. *(Decisión del plan.)*
- **Bitácora:** `registro()` guarda cada decisión de los dos con su `comparacion` y los eventos, para la Bitácora y la línea de tiempo final.

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-juego.test.mjs` (mapa real para las de ritmo; mundos y catálogos de prueba para las demás):
  - `"la primera decisión es de descubrir, ofrece el fuego y llega entre 10 y 60 s de reloj"`: `paso(0.1)` en bucle contando segundos.
  - `"una decisión pausa; elegir no reanuda; setReproduciendo(true) sí"`.
  - `"elegir con un id viejo lanza"`.
  - `"la IA decide sola y su aviso no pausa"`.
  - `"una crisis y otra decisión en el mismo paso: primero la crisis"` y `"con una decisión abierta no pasa el tiempo ni golpea nada"`: `paso(5)` con la decisión abierta → `motor().año()` y `huella` iguales (Review Focus 3).
  - `"los dos fundan la ciudad en el mismo paso"`: catálogo de prueba con ciudad de costo 1 para los dos → `resultado().fundador === "ambos"`, un solo evento `"fin"`, los dos con `desglose.ciudad = 25` (Review Focus 2).
  - `"sin ciudad, la partida termina en el 3000 a. C."`: `motivo: "fecha"`, `año ≥ −3000`.
  - `"las ciudades de la humanidad común no terminan la partida"`: el motor da el hito `primera_ciudad` y `terminado()` sigue `false`.
  - `"tu pueblo se extingue: derrota inmediata"` y `"el rival se extingue: sus puntos quedan fijos y la partida sigue"` (`perderPueblo(1, k)` y un paso; Review Focus 4).
  - `"pestaña oculta: paso(3600) da como mucho 10 pasos del motor"` (Review Focus 5).
  - `"la velocidad del reloj no cambia la partida"`: `paso(0.016)` contra `paso(0.5)` hasta el mismo número de pasos → misma `huella` y mismo `registro()`.
  - `"misma semilla, origen, dificultad y elecciones: misma partida"`.
  - `"el rival toma otro origen, sorteado con la semilla"`.
  - `"la dificultad aplica sus bonos visibles"`: `estado().bonos`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-juego.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar `humanidad/juego.js`.**
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS, huellas de Historia y Tu pueblo iguales.
- [ ] **Step 5: Commit**

```bash
git add humanidad/juego.js humanidad/datos/reglas.js pruebas/humanidad-juego.test.mjs
git commit -m "Humanidad: el juego con su reloj, la cola de decisiones y el final" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Guardado por semilla y acciones

**Files:**
- Create: `humanidad/guardado.js` (`Almacen`, `Guardado`), `humanidad/plataforma.js` (`Plataforma`)
- Create: `pruebas/humanidad-guardado.test.mjs`

**Interfaces:**
- Consumes: `Juego` (Tarea 9: `acciones()`, `estado().pasos`, `avanzarSinReloj`).
- Produces:
  - `Almacen.memoria()` y `Almacen.navegador(storage)` → `{ leer(clave) → string | null, escribir(clave, texto), borrar(clave) }`; el del navegador nunca lanza (todo en `try/catch`; sin almacenamiento, `leer` da `null`).
  - `Guardado.crear(almacen)` → `{ guardar(juego), cargar() → Datos | { error: "version" } | null, hayPartida(), borrar(), restaurar(datos, mundo, historia, opciones?) → juego, galeria: { desbloquear(id), lista() → string[] } }`. `Datos = { v: 1, version: REGLAS_HUMANIDAD.version, semilla, origen, dificultad, pasos, acciones }`; claves `"humanidad.partida"` y `"humanidad.galeria"`.
  - `restaurar` crea el juego y llama `avanzarSinReloj({ hasta: datos.pasos, decide })`, donde `decide` devuelve la acción guardada para ese paso y esa decisión, o `null` si es la última y no tiene acción (queda pendiente). Una acción que no coincide → `Error("La partida guardada no coincide con estas reglas")`.
  - `Plataforma = { almacen, salir() }` (web: `Almacen.navegador(localStorage)`; `salir` va a `../`, la Bitácora Orbital). Electron podrá dar otra `Plataforma` sin tocar el resto.
- Cuándo se guarda (lo hace la app, Tarea 12): tras cada elección del jugador, cada 30 s de reloj y al ocultarse la pestaña. Al terminar, se borra la partida.

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-guardado.test.mjs`:
  - `"guardar a mitad de una decisión y restaurar deja la misma decisión pendiente"`: `deepEqual(restaurado.decisionPendiente(), original.decisionPendiente())` y misma `huella` (Review Focus 1).
  - `"restaurar y seguir con las mismas elecciones da la misma partida"`: hasta el final, mismo `resultado()`.
  - `"otra versión de las reglas no se restaura"`: `cargar()` → `{ error: "version" }`.
  - `"un almacén que lanza no rompe nada"`: `hayPartida() === false` y `guardar` no lanza.
  - `"datos corruptos dan null"`.
  - `"la galería no duplica"`.
  - `"una partida completa guardada pesa menos de 20 KB"`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-guardado.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add humanidad/guardado.js humanidad/plataforma.js pruebas/humanidad-guardado.test.mjs
git commit -m "Humanidad: guardado como semilla y acciones, detrás de una interfaz" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Prueba de juego y ajuste

**Files:**
- Create: `pruebas/humanidad-jugar.mjs`
- Modify (solo valores): `humanidad/datos/*.js`
- Modify: `package.json` (script `"humanidad:jugar": "node pruebas/humanidad-jugar.mjs"`), `.github/workflows/nocturnas.yml` (job informativo `humanidad`, `continue-on-error: true`, `node pruebas/humanidad-jugar.mjs 8`)

**Interfaces:**
- Consumes: `Juego.avanzarSinReloj`, `Rival.crear({ perfil: "equilibrado" })` como jugador automático razonable (semilla `Azar.derivar(s, "bot")`).
- Produces: `node pruebas/humanidad-jugar.mjs [partidas=20]` imprime (formato ✓/✗ de `calibrar.mjs`) por dificultad, con orígenes en rotación, y sale con código 1 si algo falla.

Medidas y criterios *(los que no fija la spec son decisión del plan)*. Los segundos de reloj salen de `velocidades` (a ×1) sobre los años jugados; la duración estimada suma 25 s por decisión del jugador y 8 s por momento ilustrado:

| Medida | Criterio |
|---|---|
| Duración estimada (Normal, mediana) | entre 60 y 90 min |
| Segundos de reloj entre decisiones del jugador (media por partida, mediana) | entre 20 y 40 s |
| Hueco más largo sin decisiones (p90) | ≤ 90 s |
| Primera decisión de descubrir | entre 10 y 60 s, en todas |
| Victorias de la IA en Normal | entre 30 % y 60 % |
| Victorias de la IA por dificultad | Fácil ≤ Normal ≤ Difícil |
| Jugador extinto / IA extinta (Normal) | ≤ 10 % cada uno |
| Alguna ruta ofrecida antes de −50.000 | ≥ 80 % de las partidas |
| Ruta recolectora (bot que nunca elige `cultivo`) | llega al final vivo en ≥ 80 % y con puntos ≥ 60 % de la mediana del bot normal |
| Ninguna opción domina | A/B pareado por semilla (forzar cada opción en su primera aparición): ninguna gana > 80 % de al menos 10 pares |
| Fin por ciudad / por fecha, ms por partida | informativos |

- [ ] **Step 1: Escribir `pruebas/humanidad-jugar.mjs`.**
- [ ] **Step 2: Correrlo** — Run: `node pruebas/humanidad-jugar.mjs` — Expected: la tabla; anotar qué falla.
- [ ] **Step 3: Ajustar solo valores** de `humanidad/datos/*.js` (costos y `escala` del saber, velocidades del reloj, intervalos, tasas y fracciones de catástrofes, pesos de puntos y perfiles, bonos) hasta que todo pase. No se toca `poblacion/`.
- [ ] **Step 4: Verificar** — Run: `node pruebas/humanidad-jugar.mjs`, `node --test "pruebas/*.test.mjs"`, `node pruebas/calibrar.mjs 30 --comparar` — Expected: todo ✓, código 0, huellas iguales.
- [ ] **Step 5: Commit** (el cuerpo resume la tabla final)

```bash
git add pruebas/humanidad-jugar.mjs humanidad/datos package.json .github/workflows/nocturnas.yml
git commit -m "Humanidad: prueba de juego automática y ajuste de valores" -m "<tabla final de humanidad-jugar>" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: La aplicación — título, partida, globo y tarjetas

**Files:**
- Create: `humanidad/index.html`, `humanidad/estilos.css`, `humanidad/dibujo.js` (`Dibujo`: primitivas del estilo B), `humanidad/titulo.js` (`Titulo`), `humanidad/globo.js` (`Globo`), `humanidad/interfaz.js` (`Interfaz`: textos puros), `humanidad/app.js` (`App`)
- Modify: `poblacion/vista.js` (colores por pueblo)
- Create: `pruebas/humanidad-interfaz.test.mjs`, `pruebas/humanidad-pagina.test.mjs`

**Interfaces:**
- Consumes: Tareas 9–10; `VistaTierra`, `Partida.textoAño`, `PUEBLO.momentos[0]` (textos de los tres orígenes).
- Produces:
  - `VistaTierra.crear({ ..., colores = [CELESTE] })`: el color de las celdas de cada pueblo guiado (`colores[k]`); `centroPueblo(k = 0)`. Sin pueblos, todo como hoy. La demo pasa `[CELESTE, [1, 0.54, 0.36]]`.
  - `Globo.crear({ lienzo, juego })` → `{ dibujar(), volarA(lat, lon), mostrarRutas(rutas), destruir() }`: renderer, cámara, `OrbitControls`, `VistaTierra` (con `cargarTextura` de `../tex/earth_day.jpg`, `fondo`, `punto` y `aspectK` propios), flechas de rutas (arcos `THREE.Line`) y **dibujo a demanda** (no dibuja con el reloj en pausa y la cámara quieta); `destruir` libera geometrías y texturas.
  - `Titulo.crear(lienzo, { reduceMotion })` → `{ detener() }`: escena del primer fuego animada (estático con `prefers-reduced-motion`).
  - `Interfaz.textoResultado(tipo)` → `"Victoria" | "Victoria compartida" | "Derrota ajustada" | "Derrota"`; `Interfaz.textoComparacion(c, textoAño)` → `{ tu: "Tú: …", real: "La historia real: …", porque: "Por qué: …" }`; `Interfaz.textoProbabilidad(aviso, textoAño)` → p. ej. `"Probabilidad: 90 % · entre hace 75.500 y 72.500 años"`; `Interfaz.textoBonos(dificultad)`.
  - DOM: `#titulo` (`#titulo-escena`, `#btn-nueva`, `#btn-continuar`, `#btn-galeria`, `#btn-salir`); `#preparar` (`dialog`: orígenes `input[name=origen]` 0–2, `#dificultad` con el texto de bonos, `#semilla`, `#btn-empezar`); `#juego` (`#globo`, `#hud` con `#hud-gente`, `#hud-saber`, `#hud-animo`, `#hud-puntos`, `#hud-rival`, `#hud-bonos`; reloj `#btn-play`, `#btn-lento`, `#btn-rapido`, `#fecha`); `#panel-desc` (árbol: hechos, investigando con progreso, ofertas); `#tarjeta-decision` (`role="dialog"`: `#dec-tipo`, `#dec-titulo`, `#dec-texto`, `#dec-opciones`, y en crisis la probabilidad); `#tarjeta-comparacion` (`#cmp-tu`, `#cmp-real`, `#cmp-porque`, `#cmp-seguir`, `#cmp-bitacora`); `#avisos` (`aria-live="polite"`); `#bitacora` (`dialog`); `#final` (`dialog`: `#fin-titulo`, columnas «Tú / La IA / La historia real», `#fin-linea`, «Tu humanidad está lista para la siguiente era… (próximamente)», `#fin-otra`).

Flujo: título → «Nueva partida» abre `#preparar` → empezar crea `Juego` y `Globo` (perezosos: three y el mundo solo se cargan aquí) → la partida corre; en cada `"decision"` se abre la tarjeta con foco en la primera opción, al elegir sale la comparación y **Seguir** reanuda o muestra lo siguiente de la cola; `"aviso"`/`"rival"` van a `#avisos` sin pausar; `"fin"` abre `#final`. «Continuar» (deshabilitado sin partida) muestra «Retomando partida…» y usa `Guardado.restaurar`; con `{ error: "version" }` avisa que la partida es de otra versión y ofrece una nueva. `visibilitychange` oculto → pausa y guarda. Con una tarjeta abierta, ▶ no reanuda.

- [ ] **Step 1: Escribir las pruebas**:
  - `pruebas/humanidad-interfaz.test.mjs`: los cuatro `textoResultado`; `textoComparacion` con fecha real y sin ella (`real: null` → sin línea de historia); `textoProbabilidad` con los valores de arriba; `textoBonos("normal")` = «Las mismas reglas para los dos.».
  - `pruebas/humanidad-pagina.test.mjs`: los scripts y hojas de `humanidad/index.html` son relativos, existen y llevan `?v=dev`; los dos primeros son `../vendor/three.min.js?v=dev` y `../vendor/OrbitControls.js?v=dev`; `efectos.js` va antes de `juego.js`; cada id de la lista de arriba existe en el HTML una sola vez; ninguna ruta empieza con `/`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-interfaz.test.mjs pruebas/humanidad-pagina.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar** (estilos y tipografía de la app actual; `Dibujo` con cielo en degradado, capas de niebla, siluetas y una luz cálida, para reutilizar en la Tarea 13).
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS (huellas iguales; `vista.js` sin pueblos no cambia).
- [ ] **Step 5: Verificar en el navegador** (`python -m http.server` en la raíz, `http://localhost:8000/humanidad/`; 1280×800 y 1366×768):
  1. El título anima el fuego; con movimiento reducido queda quieto. Todo se recorre con Tab.
  2. Nueva partida → origen, dificultad (se ve su bono), semilla → el globo muestra tu pueblo celeste y el rival naranja.
  3. La primera decisión (con el fuego) llega en menos de 60 s; Tab recorre las opciones, Enter elige, aparece «Tú / La historia real / Por qué», **Seguir** reanuda.
  4. Un aviso de crisis muestra su probabilidad; la catástrofe no cae con la tarjeta abierta.
  5. Ocultar la pestaña 1 min: al volver está en pausa, sin salto de años, y la partida quedó guardada.
  6. Recargar con una decisión abierta → «Continuar» → la misma decisión.
  7. Forzar el fin desde la consola (`App.juego().motor().perderPueblo(1, 0)` y ▶): pantalla final con Derrota; con `localStorage` bloqueado, la app funciona sin guardar.
  8. Con la partida en pausa y la cámara quieta, `renderer.info.render.frame` no sube en 2 s.
- [ ] **Step 6: Verificar Bitácora Orbital**: `index.html` raíz, modo Historia y Tu pueblo como antes (celeste, sin rival).
- [ ] **Step 7: Commit**

```bash
git add humanidad/index.html humanidad/estilos.css humanidad/dibujo.js humanidad/titulo.js humanidad/globo.js humanidad/interfaz.js humanidad/app.js poblacion/vista.js pruebas/humanidad-interfaz.test.mjs pruebas/humanidad-pagina.test.mjs
git commit -m "Humanidad: título, preparación, globo con dos pueblos, tarjetas y final" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Momentos ilustrados y Galería

**Files:**
- Create: `humanidad/momentos.js` (`Momentos`), `pruebas/humanidad-momentos.test.mjs`
- Modify: `humanidad/dibujo.js`, `humanidad/app.js`, `humanidad/index.html` (`#momento` a pantalla completa, `#galeria`)

**Interfaces:**
- Consumes: `Dibujo`, `Guardado.galeria`, eventos `"momento"` de `Juego` (los emite al completar un descubrimiento o una llegada con `momento`, y en los golpes de `toba` y `maximo_glacial`; solo del jugador).
- Produces: `Momentos.LISTA = [{ id, titulo, texto }]` (12: `fuego`, `salida_africa`, `primer_arte`, `sahul`, `neandertales`, `america`, `perro`, `cultivo`, `gobekli`, `ciudad`, `toba`, `glacial`); `Momentos.dibujar(id, ctx, t, ancho, alto)` (determinista, sin `Math.random`); `Momentos.crear({ raiz, galeria, reduceMotion })` → `{ mostrar(id) → Promise<void>, abrirGaleria() }`. `mostrar` pausa, desbloquea en la galería, dura 8 s y se salta con Esc, Enter, Espacio o clic; el foco vuelve a donde estaba. En la Galería, los no vistos salen como silueta con «???».

- [ ] **Step 1: Escribir las pruebas** en `pruebas/humanidad-momentos.test.mjs` (con un `ctx` falso, un `Proxy` que anota cada llamada):
  - `"hay entre 10 y 12 momentos con ids únicos y títulos de hasta 40 caracteres"`.
  - `"cada momento se dibuja sin errores y con al menos 20 trazos"`.
  - `"dibujar es determinista"`: misma secuencia de llamadas para el mismo `(id, t)`.
  - `"todo descubrimiento, ruta o catástrofe con momento apunta a uno que existe"`.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/humanidad-momentos.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Implementar** las 12 escenas en estilo B (luz, niebla, siluetas), solo con canvas.
- [ ] **Step 4: Correr todas las pruebas** — Run: `node --test "pruebas/*.test.mjs"` — Expected: PASS.
- [ ] **Step 5: Verificar en el navegador**: descubrir el fuego muestra su momento; Esc lo salta y el foco vuelve a la tarjeta; la Galería del título lo muestra desbloqueado tras recargar.
- [ ] **Step 6: Commit**

```bash
git add humanidad/momentos.js humanidad/dibujo.js humanidad/app.js humanidad/index.html pruebas/humanidad-momentos.test.mjs
git commit -m "Humanidad: momentos ilustrados a pantalla completa y Galería" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: Publicación, documentación y verificación final

**Files:**
- Modify: `.github/workflows/pages.yml`, `pruebas/pagina.test.mjs`, `README.md`
- Create: `docs/humanidad-probar-con-amigos.md`

- [ ] **Step 1: Escribir las pruebas** en `pruebas/pagina.test.mjs`: el `cp` incluye `humanidad`; hay un `sed` que cambia `?v=dev` por `?v=${version}` en `_site/humanidad/index.html` (atributos `src` y `href`) y una guarda posterior que falla (`exit 1`) si queda algún `?v=dev` allí.
- [ ] **Step 2: Correrlas** — Run: `node --test pruebas/pagina.test.mjs` — Expected: FAIL.
- [ ] **Step 3: Cambiar `pages.yml`**: `cp -r index.html tex renders poblacion vendor humanidad _site/`, el `sed` y la guarda de `humanidad/index.html`.
- [ ] **Step 4: README y nota.** README: sección «Humanidad (demo)» (qué es, cómo abrirla en local y en `/humanidad/`, `npm run humanidad:jugar` y sus criterios, la regla de las huellas). `docs/humanidad-probar-con-amigos.md`: cómo compartir el enlace, qué pedir (una partida completa, en computadora) y las preguntas de la spec (¿se entiende?, ¿dan ganas de otra partida?, ¿qué aburre?), más dónde estuvieron tentados de dejarla y qué decisión sintieron sin efecto.
- [ ] **Step 5: Verificación final** — Run: `node --test "pruebas/*.test.mjs"`, `node pruebas/calibrar.mjs 30 --comparar`, `node pruebas/jugar.mjs`, `node pruebas/humanidad-jugar.mjs` — Expected: PASS y código 0 en todos; huellas de Historia iguales a las del punto de partida. Manual: una hora de partida en una laptop con gráficos integrados (Chrome o Edge) sin cortes; `renderer.info.memory` estable entre el minuto 5 y el 60; jugar las primeras cinco decisiones solo con teclado; la Bitácora Orbital igual que antes.
- [ ] **Step 6: Commit**

```bash
git add .github/workflows/pages.yml pruebas/pagina.test.mjs README.md docs/humanidad-probar-con-amigos.md
git commit -m "Humanidad: publicar en /humanidad/, README y guía para probar con amigos" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 7: Push y PR (pedir permiso antes).** PR de `feat/humanidad-demo` contra `main`; tras el merge, comprobar que `/humanidad/` carga en Pages y que la Bitácora Orbital sigue igual.
