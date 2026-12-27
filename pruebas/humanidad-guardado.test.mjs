// «Humanidad»: el guardado como semilla y acciones (guardado.js) y la plataforma web (plataforma.js). El mapa real solo en una
// prueba (una partida completa, guardada a mitad y restaurada); las demás, en la tira de prueba.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require, SIN_AZAR, tira, historiaTira } from "./humanidad-ayuda.mjs";
import { huella } from "./ayuda.mjs";
const { Almacen, Guardado } = require("../humanidad/guardado.js");
const Plataforma = require("../humanidad/plataforma.js");
const Juego = require("../humanidad/juego.js");
const REGLAS = require("../humanidad/datos/reglas.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");
const CATASTROFES = require("../humanidad/datos/catastrofes.js");
const MUNDO = require("../poblacion/mundo.js"), HISTORIA = require("../poblacion/datos.js");

// Un juego en la tira, como en humanidad-juego.test.mjs: decisiones al instante, catástrofes reales, árbol más barato
const AL_INSTANTE = { ...REGLAS, encuentros: { ...REGLAS.encuentros, maxRival: 0 },
  reloj: { ...REGLAS.reloj, primeraDecisionSeg: 0, intervaloSeg: 1 } };
const OPCIONES_TIRA = { presupuestoMs: Infinity, params: { ...SIN_AZAR, exploracion: 0.01 }, velocidades: [[-1e9, 100]],
  reglas: AL_INSTANTE, catalogos: { rutas: [], catastrofes: { opciones: CATASTROFES.opciones, lista: CATASTROFES.lista },
    descubrimientos: { reglas: { ...DESCUBRIMIENTOS.reglas, escala: 2, exponente: 1 }, nodos: DESCUBRIMIENTOS.nodos } } };
const chico = (extra = {}) => Juego.crear(tira(), historiaTira(), { semilla: 7, origen: 0, ...OPCIONES_TIRA, ...extra });
const restaurarChico = (guardado, datos) => guardado.restaurar(datos, tira(), historiaTira(), OPCIONES_TIRA);
// Un jugador que no siempre toma la primera opción: la última en las decisiones pares
const alternado = d => (d.id.length % 2 ? d.opciones[0] : d.opciones[d.opciones.length - 1]).id;
const primera = d => d.opciones[0].id;

test("guardar a mitad de una decisión y restaurar deja la misma decisión pendiente", () => {
  const original = chico();
  // Hasta la tercera decisión del jugador, que queda abierta
  let vistas = 0;
  original.avanzarSinReloj({ decide: d => (++vistas >= 3 ? null : alternado(d)) });
  assert.ok(original.decisionPendiente(), "no quedó ninguna decisión abierta");
  assert.equal(original.acciones().length, 2);
  const guardado = Guardado.crear(Almacen.memoria());
  assert.equal(guardado.guardar(original), true);
  assert.equal(guardado.hayPartida(), true);
  const datos = guardado.cargar();
  assert.deepEqual(Object.keys(datos).sort(), ["acciones", "dificultad", "origen", "pasos", "semilla", "v", "version"]);
  assert.equal(datos.v, 1);
  assert.equal(datos.version, REGLAS.version);
  assert.equal(datos.semilla, 7);
  assert.equal(datos.origen, 0);
  assert.equal(datos.pasos, original.estado().pasos);
  const restaurado = restaurarChico(guardado, datos);
  assert.deepEqual(restaurado.decisionPendiente(), original.decisionPendiente());
  assert.equal(huella(restaurado.motor()), huella(original.motor()));
  assert.deepEqual(restaurado.estado(), original.estado());
  assert.deepEqual(restaurado.registro(), original.registro());
  assert.deepEqual(restaurado.acciones(), original.acciones());
  // Y de ahí en adelante, la misma partida
  original.avanzarSinReloj({ decide: alternado });
  restaurado.avanzarSinReloj({ decide: alternado });
  assert.deepEqual(restaurado.resultado(), original.resultado());
  assert.equal(huella(restaurado.motor()), huella(original.motor()));
});

test("guardar sin decisión abierta y restaurar sigue en el mismo paso", () => {
  const original = chico({ dificultad: "dificil" });
  original.avanzarSinReloj({ hasta: 40, decide: alternado });
  if (original.decisionPendiente()) original.elegir(original.decisionPendiente().id, alternado(original.decisionPendiente()));
  const guardado = Guardado.crear(Almacen.memoria());
  guardado.guardar(original);
  const restaurado = restaurarChico(guardado, guardado.cargar());
  assert.equal(restaurado.decisionPendiente(), null);
  assert.equal(restaurado.estado().pasos, original.estado().pasos);
  assert.equal(restaurado.estado().dificultad, "dificil");
  assert.equal(huella(restaurado.motor()), huella(original.motor()));
  assert.deepEqual(restaurado.acciones(), original.acciones());
});

test("una acción que no coincide lanza", () => {
  const original = chico();
  let vistas = 0;
  original.avanzarSinReloj({ decide: d => (++vistas >= 3 ? null : primera(d)) });
  const guardado = Guardado.crear(Almacen.memoria());
  guardado.guardar(original);
  const datos = guardado.cargar();
  const error = /no coincide con estas reglas/;
  const con = cambio => () => restaurarChico(guardado, { ...datos, acciones: datos.acciones.map((a, i) => (i === 1 ? { ...a, ...cambio } : a)) });
  assert.throws(con({ decision: "otra" }), error);
  assert.throws(con({ opcion: "ninguna" }), error);
  assert.throws(con({ paso: datos.acciones[1].paso + 1 }), error);
  // Acciones de más o de menos, o una decisión sin acción antes del último paso
  assert.throws(() => restaurarChico(guardado, { ...datos, acciones: [...datos.acciones, datos.acciones[1]] }), error);
  assert.throws(() => restaurarChico(guardado, { ...datos, acciones: datos.acciones.slice(1) }), error);
  assert.throws(() => restaurarChico(guardado, { ...datos, pasos: datos.pasos + 5 }), error);
});

test("otra versión de las reglas no se restaura", () => {
  const almacen = Almacen.memoria();
  const guardado = Guardado.crear(almacen);
  guardado.guardar(chico());
  const datos = JSON.parse(almacen.leer("humanidad.partida"));
  almacen.escribir("humanidad.partida", JSON.stringify({ ...datos, version: REGLAS.version + 1 }));
  assert.deepEqual(guardado.cargar(), { error: "version" });
  almacen.escribir("humanidad.partida", JSON.stringify({ ...datos, v: 2 }));
  assert.deepEqual(guardado.cargar(), { error: "version" });
});

test("un almacén que lanza no rompe nada", () => {
  // El almacén avisa por consola cada escritura que falla; aquí se callan esos avisos
  const warn = console.warn; console.warn = () => {};
  try {
    const lanza = () => { throw new Error("SecurityError"); };
    const storage = { getItem: lanza, setItem: lanza, removeItem: lanza };
    for (const almacen of [Almacen.navegador(storage), Almacen.navegador(lanza), Almacen.navegador(null), Almacen.navegador(undefined)]) {
      assert.equal(almacen.leer("x"), null);
      assert.equal(almacen.escribir("x", "y"), false);
      assert.doesNotThrow(() => almacen.borrar("x"));
      const guardado = Guardado.crear(almacen);
      assert.equal(guardado.hayPartida(), false);
      assert.equal(guardado.cargar(), null);
      assert.equal(guardado.guardar(chico()), false);
      assert.doesNotThrow(() => guardado.borrar());
      assert.doesNotThrow(() => guardado.galeria.desbloquear("fuego"));
      assert.deepEqual(guardado.galeria.lista(), []);
    }
    // Un acceso a la propiedad que lanza (como window.localStorage con las cookies bloqueadas)
    const conGetter = Almacen.navegador(() => { throw new Error("SecurityError"); });
    assert.equal(conGetter.leer("x"), null);
  } finally { console.warn = warn; }
});

test("el almacén del navegador guarda y borra con el storage que recibe", () => {
  const mapa = new Map();
  const storage = { getItem: k => (mapa.has(k) ? mapa.get(k) : null), setItem: (k, v) => mapa.set(k, String(v)), removeItem: k => mapa.delete(k) };
  for (const almacen of [Almacen.navegador(storage), Almacen.navegador(() => storage)]) {
    assert.equal(almacen.leer("a"), null);
    assert.equal(almacen.escribir("a", "uno"), true);
    assert.equal(almacen.leer("a"), "uno");
    almacen.borrar("a");
    assert.equal(almacen.leer("a"), null);
  }
  const guardado = Guardado.crear(Almacen.navegador(storage));
  assert.equal(guardado.guardar(chico()), true);
  assert.equal(guardado.hayPartida(), true);
  assert.ok(mapa.has("humanidad.partida"));
  guardado.borrar();
  assert.equal(guardado.hayPartida(), false);
  assert.equal(guardado.cargar(), null);
});

test("datos corruptos dan null", () => {
  const almacen = Almacen.memoria();
  const guardado = Guardado.crear(almacen);
  guardado.guardar(chico());
  const bueno = JSON.parse(almacen.leer("humanidad.partida"));
  const malos = ["{", "null", "42", "\"texto\"", "[]", "{}", JSON.stringify({ a: 1 }), JSON.stringify({ v: "1", version: "1" }), JSON.stringify({ ...bueno, acciones: "no" }), JSON.stringify({ ...bueno, pasos: -1 }),
    JSON.stringify({ ...bueno, semilla: "7" }), JSON.stringify({ ...bueno, acciones: [{ paso: 1 }] }), JSON.stringify({ ...bueno, dificultad: 3 })];
  for (const texto of malos) {
    almacen.escribir("humanidad.partida", texto);
    assert.equal(guardado.cargar(), null, texto);
    assert.equal(guardado.hayPartida(), false, texto);
  }
  almacen.escribir("humanidad.galeria", "{roto");
  assert.deepEqual(guardado.galeria.lista(), []);
  guardado.galeria.desbloquear("fuego");
  assert.deepEqual(guardado.galeria.lista(), ["fuego"]);
});

test("la galería no duplica", () => {
  const almacen = Almacen.memoria();
  const guardado = Guardado.crear(almacen);
  assert.deepEqual(guardado.galeria.lista(), []);
  guardado.galeria.desbloquear("fuego");
  guardado.galeria.desbloquear("sequia");
  guardado.galeria.desbloquear("fuego");
  assert.deepEqual(guardado.galeria.lista(), ["fuego", "sequia"]);
  // Se guarda aparte de la partida: borrar la partida no la toca, y otro Guardado sobre el mismo almacén la ve
  guardado.borrar();
  assert.deepEqual(Guardado.crear(almacen).galeria.lista(), ["fuego", "sequia"]);
  guardado.galeria.lista().push("trampa");
  assert.deepEqual(guardado.galeria.lista(), ["fuego", "sequia"]);
});

test("la plataforma web carga sin navegador y da un almacén que no lanza", () => {
  assert.equal(typeof Plataforma.salir, "function");
  assert.equal(typeof Plataforma.almacen.leer, "function");
  assert.doesNotThrow(() => Plataforma.almacen.leer("humanidad.partida"));
  assert.doesNotThrow(() => Guardado.crear(Plataforma.almacen).hayPartida());
});

// La única partida del mapa real: origen 2 (Sudáfrica), el que antes del ajuste de la Tarea 11 se extinguía siempre; ahora llega
// vivo al final. Desde el este de África (origen 1) hay unas 40 decisiones en vez de unas 20: el guardado sigue muy por debajo
// de 20 KB (cada acción ocupa unos 60 bytes)
test("restaurar y seguir con las mismas elecciones da la misma partida; una partida completa guardada pesa menos de 20 KB (mapa real)", () => {
  const opciones = { semilla: 1, origen: 2, presupuestoMs: Infinity };
  const original = Juego.crear(MUNDO, HISTORIA, opciones);
  original.avanzarSinReloj({ hasta: 300, decide: primera });
  const almacen = Almacen.memoria();
  const guardado = Guardado.crear(almacen);
  guardado.guardar(original);
  const restaurado = guardado.restaurar(guardado.cargar(), MUNDO, HISTORIA, { presupuestoMs: Infinity });
  assert.equal(huella(restaurado.motor()), huella(original.motor()));
  assert.equal(original.avanzarSinReloj({ decide: primera }), "fin");
  assert.equal(restaurado.avanzarSinReloj({ decide: primera }), "fin");
  assert.deepEqual(restaurado.resultado(), original.resultado());
  assert.equal(huella(restaurado.motor()), huella(original.motor()));
  // Toda la partida guardada
  guardado.guardar(original);
  const texto = almacen.leer("humanidad.partida");
  const bytes = Buffer.byteLength(texto, "utf8");
  console.log(`partida completa guardada: ${bytes} bytes, ${original.acciones().length} acciones, ${original.estado().pasos} pasos, ${original.resultado().motivo}`);
  assert.ok(original.acciones().length > 10, `solo ${original.acciones().length} decisiones`);
  assert.equal(original.estado().jugador.estado, "vivo");
  assert.ok(bytes < 20 * 1024, `pesa ${bytes} bytes`);
});
