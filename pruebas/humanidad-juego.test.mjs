// «Humanidad»: el juego entero (reloj, cola de decisiones, IA rival, extinciones y final). El mapa real solo en dos pruebas (la
// primera decisión y una partida completa); las demás, en la tira de prueba con catálogos chicos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require, SIN_AZAR, tira, historiaTira } from "./humanidad-ayuda.mjs";
import { huella } from "./ayuda.mjs";
const Juego = require("../humanidad/juego.js");
const Azar = require("../humanidad/azar.js");
const Puntos = require("../humanidad/puntos.js");
const REGLAS = require("../humanidad/datos/reglas.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");
const CATASTROFES = require("../humanidad/datos/catastrofes.js");
const MUNDO = require("../poblacion/mundo.js"), HISTORIA = require("../poblacion/datos.js");

// --- Catálogos y reglas de prueba ---
const nodo = (id, costo, extra = {}) => ({ id, nombre: id, requiere: [], costo, etiquetas: [], texto: `${id}.`, efecto: {},
  real: { texto: "Real.", fecha: null, fuente: "Prueba" }, porque: "Porque.", ...extra });
// Con una escala propia, el saber es proporcional a la gente (exponente 1), como cuentan esas pruebas
const arbolDe = (nodos, escala) => ({ reglas: escala === undefined ? DESCUBRIMIENTOS.reglas : { ...DESCUBRIMIENTOS.reglas, escala, exponente: 1 }, nodos });
const catastrofesDe = (...lista) => ({ opciones: CATASTROFES.opciones, lista });
const SIN_CATASTROFES = catastrofesDe();
// Las reglas de la demo con otro reloj (y lo que se pase); sin encuentros con el rival salvo que se pidan
const reglasCon = ({ reloj = {}, ...resto } = {}) => ({ ...REGLAS, encuentros: { ...REGLAS.encuentros, maxRival: 0 }, ...resto,
  reloj: { ...REGLAS.reloj, ...reloj } });
const AL_INSTANTE = reglasCon({ reloj: { primeraDecisionSeg: 0, intervaloSeg: 1 } });
// Una sequía fechada que avisa en el primer paso de la tira (−19.990) y cae en todo el mapa
const sequia = { id: "prueba", nombre: "Una sequía", tipo: "fechada", fecha: -19000, ventana: 100, probabilidad: 1,
  zonas: [{ cajas: [[-90, 90, -180, 180]], fraccion: 0.2 }], refugio: null, duracion: 1000, momento: "sequia",
  texto: "Llega una sequía.", real: { texto: "Real.", fecha: null, fuente: "Prueba" }, porque: "Porque." };

// Un juego en la tira (tres orígenes; un paso de 10 años = 0,1 s de reloj)
function chico({ catalogos = {}, ...opciones } = {}) {
  return Juego.crear(tira(), opciones.historia ?? historiaTira(), { semilla: 7, origen: 0, presupuestoMs: Infinity,
    params: { ...SIN_AZAR, exploracion: 0.01 }, velocidades: [[-1e9, 100]], reglas: AL_INSTANTE,
    catalogos: { rutas: [], catastrofes: SIN_CATASTROFES, ...catalogos }, ...opciones });
}
const primera = d => d.opciones[0].id;
const eventosDe = juego => { const lista = []; juego.alEvento(e => lista.push(e)); return lista; };

// --- Ritmo (mapa real) ---

test("la primera decisión es de descubrir, ofrece el fuego y llega entre 10 y 60 s de reloj, desde los tres orígenes", () => {
  for (const origen of [0, 1, 2]) {
    const juego = Juego.crear(MUNDO, HISTORIA, { semilla: 1, origen, presupuestoMs: Infinity });
    let seg = 0;
    while (!juego.decisionPendiente() && seg < 120) { juego.paso(0.1); seg += 0.1; }
    const d = juego.decisionPendiente();
    assert.ok(d, `origen ${origen}: no hubo decisión en dos minutos`);
    assert.equal(d.tipo, "descubrir");
    assert.ok(d.opciones.some(o => o.id === "fuego"));
    assert.ok(seg >= 10 && seg <= 60, `origen ${origen}: llegó a los ${seg.toFixed(1)} s`);
    assert.equal(juego.reproduciendo(), false);
  }
});

// --- Pausa, elegir y la cola ---

test("una decisión pausa; elegir no reanuda; setReproduciendo(true) sí", () => {
  const juego = chico({ catalogos: { descubrimientos: DESCUBRIMIENTOS } });
  const eventos = eventosDe(juego);
  juego.paso(1);
  const d = juego.decisionPendiente();
  assert.equal(d.tipo, "descubrir");
  assert.equal(juego.reproduciendo(), false);
  assert.deepEqual(eventos.filter(e => e.tipo === "decision").map(e => e.decision.id), [d.id]);
  const año = juego.motor().año();
  assert.equal(juego.paso(1), 0);
  assert.equal(juego.motor().año(), año);
  assert.equal(juego.setReproduciendo(true), false, "con una decisión abierta el reloj no arranca");
  assert.deepEqual(juego.elegir(d.id, "fuego"), { comparacion: null });
  assert.equal(juego.decisionPendiente(), null);
  assert.equal(juego.reproduciendo(), false);
  assert.equal(juego.estado().jugador.investigando.id, "fuego");
  assert.deepEqual(juego.acciones(), [{ paso: juego.estado().pasos, decision: d.id, opcion: "fuego" }]);
  assert.equal(juego.setReproduciendo(true), true);
  assert.ok(juego.paso(0.5) > 0);
  assert.ok(juego.motor().año() > año);
});

test("elegir con un id viejo lanza", () => {
  const juego = chico({ catalogos: { descubrimientos: DESCUBRIMIENTOS } });
  juego.paso(1);
  const d = juego.decisionPendiente();
  assert.throws(() => juego.elegir("descubrir-0-99", "fuego"), /no es la pendiente/);
  assert.throws(() => juego.elegir(d.id, "magia"), /no tiene la opción/);
  juego.elegir(d.id, "fuego");
  assert.throws(() => juego.elegir(d.id, "hachas"), /no es la pendiente/);
  assert.equal(juego.acciones().length, 1);
});

test("la IA decide sola y su aviso no pausa", () => {
  // «caro» no se completa nunca y nadie lo elige por gusto (sin etiquetas): el rival hace a y b, y tú esperas
  const todas = ["migrar", "crecer", "saber", "animo", "mar", "frio", "ciudad"];
  const arbol = arbolDe([nodo("a", 1, { etiquetas: todas }), nodo("b", 2, { etiquetas: todas }), nodo("caro", 1e12)], 1e4);
  const juego = chico({ catalogos: { descubrimientos: arbol } });
  const eventos = eventosDe(juego);
  juego.paso(1);
  const d = juego.decisionPendiente();
  assert.equal(d.pueblo, 0);
  assert.equal(juego.estado().rival.investigando !== null, true, "el rival ya eligió");
  assert.ok(eventos.some(e => e.tipo === "rival" && /Tu rival empieza a investigar/.test(e.texto)));
  juego.elegir(d.id, "caro");
  juego.setReproduciendo(true);
  const antes = eventos.length;
  for (let k = 0; k < 100; k++) juego.paso(0.1);
  const despues = eventos.slice(antes);
  assert.ok(despues.some(e => e.tipo === "rival"), "el rival siguió decidiendo");
  assert.ok(!despues.some(e => e.tipo === "decision"));
  assert.equal(juego.reproduciendo(), true);
  assert.deepEqual(juego.estado().rival.descubiertos.map(h => h.id).sort(), ["a", "b"]);
  assert.equal(juego.estado().rival.investigando.id, "caro");
  assert.equal(juego.acciones().length, 1, "las decisiones del rival no son acciones del jugador");
  assert.ok(juego.registro().some(r => r.tipo === "eleccion" && r.pueblo === 1));
});

test("una sola opción de descubrir empieza sola, con un aviso y sin pausa", () => {
  const juego = chico({ catalogos: { descubrimientos: arbolDe([nodo("solo", 1e12)]) } });
  const eventos = eventosDe(juego);
  juego.paso(0.5);
  assert.equal(juego.decisionPendiente(), null);
  assert.equal(juego.reproduciendo(), true);
  assert.equal(juego.estado().jugador.investigando.id, "solo");
  assert.ok(eventos.some(e => e.tipo === "aviso" && /solo/.test(e.texto)));
  assert.deepEqual(juego.acciones(), []);
});

test("una crisis y otra decisión en el mismo paso: primero la crisis", () => {
  const juego = chico({ catalogos: { descubrimientos: DESCUBRIMIENTOS, catastrofes: catastrofesDe(sequia) } });
  const eventos = eventosDe(juego);
  juego.paso(0.1);
  const c = juego.decisionPendiente();
  assert.equal(c.tipo, "crisis");
  assert.ok(eventos.some(e => e.tipo === "aviso" && e.aviso && e.aviso.catastrofe === "prueba"));
  const r = juego.elegir(c.id, "ritos");
  assert.ok(r.comparacion && r.comparacion.tu.texto.includes("Unirse en ritos"));
  assert.equal(juego.reproduciendo(), false);
  const d = juego.decisionPendiente();
  assert.equal(d.tipo, "descubrir");
  assert.equal(eventos.filter(e => e.tipo === "decision").at(-1).decision.id, d.id, "la siguiente se emite al quedar adelante");
  assert.ok(eventos.some(e => e.tipo === "comparacion"));
});

test("con una decisión abierta no pasa el tiempo ni golpea nada", () => {
  const juego = chico({ catalogos: { descubrimientos: DESCUBRIMIENTOS, catastrofes: catastrofesDe(sequia) } });
  const eventos = eventosDe(juego);
  juego.paso(0.1);
  assert.equal(juego.decisionPendiente().tipo, "crisis");
  const año = juego.motor().año(), h = huella(juego.motor()), gente = juego.estado().jugador.gente;
  for (let k = 0; k < 20; k++) juego.paso(5);
  juego.aplazar(5);
  assert.equal(juego.motor().año(), año);
  assert.equal(huella(juego.motor()), h);
  assert.equal(juego.estado().jugador.gente, gente);
  assert.ok(!eventos.some(e => e.tipo === "catastrofe"));
  // Respondidas las dos, el tiempo sigue y la sequía golpea
  juego.elegir(juego.decisionPendiente().id, "ritos");
  juego.elegir(juego.decisionPendiente().id, "fuego");
  juego.setReproduciendo(true);
  for (let k = 0; k < 200 && !eventos.some(e => e.tipo === "catastrofe"); k++) { juego.paso(0.5); juego.setReproduciendo(true); }
  const golpe = eventos.find(e => e.tipo === "catastrofe");
  assert.ok(golpe && golpe.golpe.ocurrio);
  assert.ok(eventos.some(e => e.tipo === "momento" && e.id === "sequia"));
});

test("los eventos llegan después del paso", () => {
  const juego = chico({ catalogos: { descubrimientos: DESCUBRIMIENTOS, catastrofes: catastrofesDe(sequia) } });
  const vistos = [];
  juego.alEvento(e => vistos.push({ tipo: e.tipo, año: juego.motor().año(), pasos: juego.estado().pasos, jugando: juego.reproduciendo(),
    pendiente: juego.decisionPendiente() && juego.decisionPendiente().id }));
  juego.paso(0.1);
  assert.ok(vistos.length >= 3);
  assert.ok(vistos.some(v => v.tipo === "aviso") && vistos.some(v => v.tipo === "rival") && vistos.some(v => v.tipo === "decision"));
  for (const v of vistos) {
    assert.equal(v.año, juego.motor().año());
    assert.equal(v.pasos, 1);
    assert.equal(v.jugando, false);
    assert.equal(v.pendiente, juego.decisionPendiente().id);
  }
});

test("un oyente que lanza no cambia la partida", t => {
  t.mock.method(console, "error", () => {});
  const jugar = roto => {
    const juego = chico({ catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos, 2) } });
    if (roto) juego.alEvento(() => { throw new Error("la interfaz falló"); });
    const tipos = [];
    juego.alEvento(e => tipos.push(e.tipo));
    for (let k = 0; k < 300; k++) {
      const d = juego.decisionPendiente();
      if (d) juego.elegir(d.id, primera(d));
      juego.setReproduciendo(true);
      juego.paso(0.5);
    }
    return { juego, tipos };
  };
  const sano = jugar(false), roto = jugar(true);
  assert.ok(sano.tipos.includes("decision"));
  assert.equal(huella(roto.juego.motor()), huella(sano.juego.motor()));
  assert.deepEqual(roto.juego.registro(), sano.juego.registro());
  assert.deepEqual(roto.tipos, sano.tipos);
});

// --- Final ---

test("los dos fundan la ciudad en el mismo paso", () => {
  const ciudad = nodo("ciudad", 1, { efecto: { fin: true }, momento: "ciudad" });
  const juego = chico({ catalogos: { descubrimientos: arbolDe([ciudad], 1e4) } });
  const eventos = eventosDe(juego);
  for (let k = 0; k < 20 && !juego.terminado(); k++) juego.paso(0.1);
  assert.equal(juego.terminado(), true);
  assert.equal(juego.estado().pasos, 2, "empieza sola en el primer paso y se completa en el segundo");
  const r = juego.resultado();
  assert.equal(r.motivo, "ciudad");
  assert.equal(r.fundador, "ambos");
  assert.equal(r.desglose[0].ciudad, REGLAS.puntos.ciudad);
  assert.equal(r.desglose[1].ciudad, REGLAS.puntos.ciudad);
  assert.equal(eventos.filter(e => e.tipo === "fin").length, 1);
  assert.ok(eventos.some(e => e.tipo === "momento" && e.id === "ciudad"));
  // Gana quien tenga más puntos, los dos con el premio de la ciudad
  assert.equal(r.puntos.length, 2);
  assert.equal(r.tipo, Puntos.resultado({ jugador: { puntos: r.puntos[0], extinto: false }, rival: { puntos: r.puntos[1] } }, REGLAS).tipo);
  assert.ok(r.linea.length > 0 && r.linea.every(x => typeof x.texto === "string" && Number.isFinite(x.año)));
  // Terminada, no se reanuda ni avanza
  assert.equal(juego.setReproduciendo(true), false);
  assert.equal(juego.paso(1), 0);
  assert.equal(juego.decisionPendiente(), null);
  assert.equal(eventos.filter(e => e.tipo === "fin").length, 1);
});

test("un descubrimiento completado pausa con su comparación y su momento", () => {
  const fuego = nodo("fuego", 1, { momento: "fuego" });
  const juego = chico({ catalogos: { descubrimientos: arbolDe([fuego, nodo("caro", 1e12)], 1e4) } });
  const eventos = eventosDe(juego);
  juego.paso(0.1);
  juego.elegir(juego.decisionPendiente().id, "fuego");
  juego.setReproduciendo(true);
  juego.paso(0.1);
  const e = eventos.find(x => x.tipo === "descubrimiento");
  assert.ok(e && e.id === "fuego" && e.comparacion.tu.texto.includes("fuego"));
  assert.ok(eventos.some(x => x.tipo === "momento" && x.id === "fuego"));
  assert.equal(juego.reproduciendo(), false);
  assert.deepEqual(juego.estado().jugador.descubiertos.map(h => h.id), ["fuego"]);
});

test("el saber del juego: el del motor por persona × la gente que lo ganó elevada a exponente × escala", () => {
  for (const exponente of [1, 0.4]) {
    const arbol = { reglas: { ...DESCUBRIMIENTOS.reglas, escala: 3, exponente }, nodos: [nodo("caro", 1e12)] };
    const juego = chico({ catalogos: { descubrimientos: arbol } });
    const pb = juego.motor().pueblos()[0];
    let esperado = 0;
    for (let p = 1; p <= 40; p++) {
      const antes = pb.saberGanado(), gente = pb.total();
      juego.avanzarSinReloj({ hasta: p, decide: primera });
      esperado += 3 * (pb.saberGanado() - antes) * Math.pow(gente, exponente - 1);
    }
    const saber = juego.estado().jugador.saber;
    assert.ok(esperado > 0 && Math.abs(saber - esperado) <= 1e-9 * esperado, `exponente ${exponente}: ${saber} vs ${esperado}`);
  }
});

test("sin ciudad, la partida termina en el 3000 a. C.", () => {
  const juego = chico({ catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos, 1) } });
  const eventos = eventosDe(juego);
  assert.equal(juego.avanzarSinReloj({ decide: primera }), "fin");
  assert.equal(juego.terminado(), true);
  assert.ok(juego.motor().año() >= -3000);
  assert.equal(juego.motor().año(), -3000);
  const r = juego.resultado();
  assert.equal(r.motivo, "fecha");
  assert.equal(r.fundador, null);
  assert.equal(eventos.filter(e => e.tipo === "fin").length, 1);
  assert.equal(juego.avanzarSinReloj({ decide: primera }), "fin");
});

test("las ciudades de la humanidad común no terminan la partida (mapa real)", () => {
  // Sin el descubrimiento de la ciudad nadie la funda: la partida llega a la fecha aunque el motor dé su primera ciudad antes
  const arbol = arbolDe(DESCUBRIMIENTOS.nodos.filter(n => n.id !== "ciudad"));
  // Desde Sudáfrica (origen 2), el que antes del ajuste de la Tarea 11 se extinguía siempre: ahora llega vivo al final
  const juego = Juego.crear(MUNDO, HISTORIA, { semilla: 1, origen: 2, presupuestoMs: Infinity, catalogos: { descubrimientos: arbol } });
  let ciudadComun = null;
  juego.motor().alHito(h => { if (h.id === "primera_ciudad") ciudadComun = h; });
  while (!ciudadComun && juego.avanzarSinReloj({ hasta: juego.estado().pasos + 1, decide: primera }) !== "fin");
  assert.ok(ciudadComun, "el motor no dio su primera ciudad");
  assert.equal(juego.terminado(), false);
  assert.ok(juego.motor().año() < -3000);
  assert.equal(juego.avanzarSinReloj({ decide: primera }), "fin");
  const r = juego.resultado();
  assert.equal(r.motivo, "fecha");
  assert.equal(r.fundador, null);
  assert.ok(r.puntos[0] > 0 && r.puntos[1] > 0);
  assert.equal(juego.estado().jugador.estado, "vivo");
  assert.ok(juego.acciones().length > 10, `solo ${juego.acciones().length} decisiones`);
});

// Tu pueblo no puede extinguirse con una decisión en la cola: las consecuencias (perder, soltar) solo pesan en el paso siguiente,
// y ese paso no corre hasta que la cola se vacía. Por eso esta prueba no lo cubre: no se verificó porque no puede pasar
test("tu pueblo se extingue: derrota inmediata", () => {
  const juego = chico({ catalogos: { descubrimientos: DESCUBRIMIENTOS } });
  const eventos = eventosDe(juego);
  juego.paso(0.1);
  juego.elegir(juego.decisionPendiente().id, "fuego");
  juego.motor().perderPueblo(1, 0);
  juego.setReproduciendo(true);
  juego.paso(0.1);
  assert.equal(juego.terminado(), true);
  assert.equal(juego.estado().pasos, 2);
  const r = juego.resultado();
  assert.deepEqual([r.tipo, r.motivo, r.fundador], ["derrota", "extincion", null]);
  assert.equal(juego.estado().jugador.estado, "extinto");
  assert.equal(juego.decisionPendiente(), null);
  assert.equal(eventos.filter(e => e.tipo === "fin").length, 1);
});

test("el rival se extingue: sus puntos quedan fijos y la partida sigue", () => {
  const juego = chico({ catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos, 2) } });
  const eventos = eventosDe(juego);
  const jugar = n => {
    for (let k = 0; k < n && !juego.terminado(); k++) {
      const d = juego.decisionPendiente();
      if (d) juego.elegir(d.id, primera(d));
      juego.setReproduciendo(true);
      juego.paso(0.5);
    }
  };
  jugar(40);
  const antes = juego.estado().rival.puntos;
  assert.ok(antes > 0);
  juego.motor().perderPueblo(1, 1);
  jugar(1);
  const rival = juego.estado().rival;
  assert.equal(rival.estado, "extinto");
  assert.equal(rival.puntos, antes, "sus puntos son los de antes de extinguirse");
  assert.ok(eventos.some(e => e.tipo === "aviso" && e.texto === "Tu rival se extinguió."));
  jugar(100);
  assert.equal(juego.terminado(), false);
  assert.equal(juego.estado().rival.puntos, antes);
  assert.equal(juego.estado().jugador.estado, "vivo");
  assert.ok(!eventos.slice(-50).some(e => e.tipo === "rival"));
});

// --- Reloj ---

// La prisa de prueba: tras 1 s de reloj sin nada para ti, sube en 1 s hasta ×4; la primera decisión, a los 3 s
const conPrisa = (prisa = { desdeSeg: 1, rampaSeg: 1, max: 4 }, reloj = {}) =>
  reglasCon({ reloj: { primeraDecisionSeg: 3, intervaloSeg: 1, prisa, ...reloj } });
const cerca = (a, b, texto) => assert.ok(Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(b)), `${texto}: ${a} ≠ ${b}`);

test("sin nada para ti el reloj se apura hasta max, y una decisión lo devuelve a 1", () => {
  const juego = chico({ reglas: conPrisa(), catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos) } });
  const base = juego.añosPorSegundo();
  assert.equal(juego.estado().reloj.prisa, 1);
  juego.avanzarSinReloj({ hasta: 15 });   // 1,5 s: a mitad de la rampa
  cerca(juego.estado().reloj.prisa, 2.5, "a mitad de la rampa");
  juego.avanzarSinReloj({ hasta: 25 });   // 2,5 s: arriba
  assert.equal(juego.estado().reloj.prisa, 4);
  cerca(juego.añosPorSegundo(), 4 * base, "años por segundo con prisa");
  const r = juego.estado().reloj;
  assert.ok(r.real < r.seg, `segundos reales ${r.real} < de reloj ${r.seg}`);
  assert.equal(juego.avanzarSinReloj(), "decision");
  assert.equal(juego.estado().reloj.prisa, 1);
  cerca(juego.añosPorSegundo(), base, "años por segundo tras la decisión");
});

test("un aviso para ti (sin pausa) también devuelve la prisa a 1", () => {
  const juego = chico({ reglas: conPrisa(), catalogos: { descubrimientos: arbolDe([nodo("solo", 1e12)]) } });
  const prisas = [];
  juego.alEvento(e => { if (e.tipo === "aviso") prisas.push(juego.estado().reloj.prisa); });
  juego.avanzarSinReloj({ hasta: 25 });
  assert.equal(juego.estado().reloj.prisa, 4);
  juego.avanzarSinReloj({ hasta: 40 });
  assert.equal(juego.decisionPendiente(), null);
  assert.deepEqual(prisas, [1], "el aviso «empieza a investigar» llega con la prisa ya en 1");
  assert.ok(juego.estado().reloj.prisa < 4);
});

test("tras una pausa el reloj vuelve sin prisa", () => {
  const juego = chico({ reglas: conPrisa(), catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos) } });
  juego.avanzarSinReloj({ hasta: 25 });
  assert.equal(juego.prisa(), 4);
  juego.setReproduciendo(true);   // ya iba: no cambia nada
  assert.equal(juego.prisa(), 4);
  juego.setReproduciendo(false);
  juego.setReproduciendo(true);
  assert.equal(juego.prisa(), 1);
});

test("en el navegador la prisa acorta los tramos vacíos: con paso(dt), menos segundos de verdad", () => {
  const juego = chico({ reglas: conPrisa(), catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos) } });
  let real = 0;
  while (!juego.decisionPendiente() && real < 10) { juego.paso(0.01); real += 0.01; }
  assert.ok(juego.decisionPendiente(), "llegó la primera decisión");
  const r = juego.estado().reloj;
  assert.ok(r.seg >= 3 - 1e-9);
  assert.ok(real < 2.6, `llegó a los ${real.toFixed(2)} s de verdad (sin prisa, 3 s)`);
  assert.ok(Math.abs(r.real - real) < 0.1, `reloj.real ${r.real} ≈ ${real.toFixed(2)} s medidos`);
});

test("la prisa no cambia la partida: mismos pasos, registro y resultado; los segundos reales, menos o iguales", () => {
  const jugar = (prisa, conReloj = false) => {
    const juego = chico({ semilla: 11, reglas: conPrisa(prisa, { primeraDecisionSeg: 0 }),
      catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos, 2), catastrofes: CATASTROFES } });
    if (!conReloj) juego.avanzarSinReloj({ decide: primera });
    else while (!juego.terminado()) {
      const d = juego.decisionPendiente();
      if (d) juego.elegir(d.id, primera(d));
      juego.setReproduciendo(true);
      juego.paso(0.05);
    }
    return juego;
  };
  const sin = jugar({ desdeSeg: 1e9, rampaSeg: 1, max: 8 }), con = jugar({ desdeSeg: 0.2, rampaSeg: 0.3, max: 8 });
  const conReloj = jugar({ desdeSeg: 0.2, rampaSeg: 0.3, max: 8 }, true);
  const sinReloj = ({ reloj, ...resto }) => resto;
  for (const otro of [con, conReloj]) {
    assert.equal(huella(otro.motor()), huella(sin.motor()));
    assert.deepEqual(otro.registro(), sin.registro());
    assert.deepEqual(otro.acciones(), sin.acciones());
    assert.deepEqual(otro.resultado(), sin.resultado());
    assert.deepEqual(sinReloj(otro.estado()), sinReloj(sin.estado()));
    assert.equal(otro.estado().reloj.seg, sin.estado().reloj.seg);
  }
  assert.ok(sin.acciones().length > 3);
  assert.equal(sin.estado().reloj.real, sin.estado().reloj.seg, "sin tramos vacíos (prisa que nunca llega), iguales");
  assert.ok(con.estado().reloj.real < con.estado().reloj.seg);
  assert.equal(conReloj.estado().reloj.real, con.estado().reloj.real, "los segundos reales dependen solo de la partida");
});

test("pestaña oculta: paso(3600) da como mucho 10 pasos del motor", () => {
  const juego = chico({ catalogos: { descubrimientos: arbolDe([]) }, reloj: () => 0, presupuestoMs: 3 });
  juego.paso(3600);
  assert.equal(juego.estado().pasos, 10);
  juego.paso(0.01);   // lo que no se dio no queda debiendo
  assert.equal(juego.estado().pasos, 10);
  juego.aplazar(3600);
  juego.paso(0.01);
  assert.equal(juego.estado().pasos, 20);
});

test("la velocidad del reloj no cambia la partida", () => {
  const jugar = dt => {
    const juego = chico({ catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos, 2) }, velocidades: [[-1e9, 1000]] });
    juego.velocidad(4);
    while (!juego.terminado()) {
      const d = juego.decisionPendiente();
      if (d) juego.elegir(d.id, primera(d));
      juego.setReproduciendo(true);
      juego.paso(dt);
    }
    return juego;
  };
  const fino = jugar(0.016), grueso = jugar(0.5);
  assert.equal(grueso.estado().pasos, fino.estado().pasos);
  assert.equal(huella(grueso.motor()), huella(fino.motor()));
  assert.deepEqual(grueso.registro(), fino.registro());
  assert.deepEqual(grueso.acciones(), fino.acciones());
  assert.ok(fino.acciones().length > 3);
});

test("misma semilla, origen, dificultad y elecciones: misma partida", () => {
  const jugar = () => {
    const juego = chico({ semilla: 11, dificultad: "dificil", catalogos: { descubrimientos: arbolDe(DESCUBRIMIENTOS.nodos, 2), catastrofes: CATASTROFES } });
    juego.avanzarSinReloj({ decide: primera });
    return juego;
  };
  const a = jugar(), b = jugar();
  assert.equal(huella(a.motor()), huella(b.motor()));
  assert.deepEqual(a.registro(), b.registro());
  assert.deepEqual(a.acciones(), b.acciones());
  assert.deepEqual(a.resultado(), b.resultado());
  assert.deepEqual(a.estado(), b.estado());
});

test("el rival toma otro origen, sorteado con la semilla", () => {
  const vistos = new Set();
  for (let semilla = 1; semilla <= 12; semilla++) {
    const juego = chico({ semilla, origen: 1 });
    const [o0, o1] = juego.estado().origenes;
    assert.equal(o0, 1);
    assert.notEqual(o1, 1);
    const esperado = [0, 2][Math.floor(Azar.crear(Azar.derivar(semilla, "ia-origen"))() * 2)];
    assert.equal(o1, esperado);
    assert.equal(chico({ semilla, origen: 1 }).estado().origenes[1], o1);
    vistos.add(o1);
  }
  assert.deepEqual([...vistos].sort(), [0, 2]);
});

test("la dificultad aplica sus bonos visibles", () => {
  const saberTras = (dificultad, k) => {
    const juego = chico({ dificultad, reglas: reglasCon({ reloj: { primeraDecisionSeg: 1e9 } }) });
    for (let n = 0; n < 50; n++) juego.paso(0.1);
    return juego.estado()[k].saber;
  };
  const facil = chico({ dificultad: "facil" }).estado().bonos, dificil = chico({ dificultad: "dificil" }).estado().bonos;
  assert.deepEqual(chico().estado().bonos, { jugador: {}, rival: {}, texto: REGLAS.dificultades.normal.texto });
  assert.deepEqual(facil.jugador, REGLAS.dificultades.facil.jugador);
  assert.deepEqual(dificil.rival, REGLAS.dificultades.dificil.rival);
  assert.equal(dificil.texto, REGLAS.dificultades.dificil.texto);
  // La tierra del rival alimenta más en Difícil (y la tuya en Fácil): un efecto permanente, solo suyo
  const conDificultad = (dificultad, k) => chico({ dificultad }).efectos(k).filter(a => a.origen === "dificultad");
  assert.equal(conDificultad("dificil", 1).length, 1);
  assert.equal(conDificultad("dificil", 1)[0].hasta, Infinity);
  assert.deepEqual(conDificultad("dificil", 0), []);
  assert.deepEqual(conDificultad("normal", 1), []);
  assert.equal(conDificultad("facil", 0).length, 1);
  assert.deepEqual(conDificultad("facil", 1), []);
  // Más saber (y, con más tierra, algo más de gente que lo gana)
  assert.ok(saberTras("facil", "jugador") > 0.99 * REGLAS.dificultades.facil.jugador.saber * saberTras("normal", "jugador"));
  assert.ok(saberTras("dificil", "rival") > 0.99 * REGLAS.dificultades.dificil.rival.saber * saberTras("normal", "rival"));
  assert.throws(() => chico({ dificultad: "imposible" }), /dificultad/);
});

// --- Llegadas y puntos ---

test("llegar a una región con hito antes que en la realidad da su adelanto", () => {
  // La punta oeste es de origen; todo lo demás es «Este», con un hito de fecha real futura
  const historia = historiaTira({
    regiones: [{ id: "oeste", nombre: "Oeste", hito: null, origen: true, cajas: [[-90, 90, -180, -7]] },
      { id: "este", nombre: "el Este", hito: "este", cajas: [[-90, 90, -7, 180]] }],
    hitos: [{ id: "este", titulo: "Este", corto: "Este", real: [0, 100], texto: "Real.", fuente: "Prueba" }]
  });
  const juego = chico({ historia, catalogos: { descubrimientos: arbolDe([]) } });
  const eventos = eventosDe(juego);
  for (let k = 0; k < 400 && !eventos.some(e => e.tipo === "llegada"); k++) { juego.setReproduciendo(true); juego.paso(0.5); }
  const e = eventos.find(x => x.tipo === "llegada");
  assert.ok(e, "tu pueblo no llegó al Este");
  assert.equal(e.region, "este");
  assert.deepEqual(e.real, [0, 100]);
  assert.equal(juego.reproduciendo(), false);
  const j = juego.estado().jugador;
  assert.deepEqual(j.regiones.sort(), ["este", "oeste"]);
  assert.equal(j.desglose.regiones, REGLAS.puntos.region);
  assert.equal(j.desglose.adelanto, REGLAS.puntos.adelanto);
  assert.equal(eventos.filter(x => x.tipo === "llegada").length, 1, "el rival no avisa sus llegadas ni el origen cuenta");
});

test("un refugio de crisis manda sobre el rumbo de una ruta", () => {
  // Dos rutas iguales salvo su destino (una hacia el refugio de la crisis): si el refugio manda, da igual cuál se toma
  const ruta = lon => [{ id: "r", nombre: "Ruta", region: "todo", requiere: [], puerta: [-5, 5, -10, -6], destino: { lat: 0, lon },
    llegada: [[-5, 5, 9, 11]], efecto: { perder: 0.01, duracion: 5000 }, etiquetas: ["migrar"], detalle: "Detalle.", condicion: "Sin condición.",
    real: { texto: "Real.", fecha: null, fuente: "Prueba" }, porque: "Porque." }];
  const conRefugio = { ...sequia, refugio: { lat: 0, lon: -10, nombre: "el oeste" } };
  const jugar = (lon, preparacion) => {
    const juego = chico({ catalogos: { descubrimientos: arbolDe([]), rutas: ruta(lon), catastrofes: catastrofesDe(conRefugio) } });
    juego.paso(0.1);
    assert.equal(juego.decisionPendiente().tipo, "crisis");
    juego.elegir(juego.decisionPendiente().id, preparacion);
    assert.equal(juego.decisionPendiente().tipo, "ruta");
    juego.elegir(juego.decisionPendiente().id, "r");
    for (let k = 0; k < 50; k++) { juego.setReproduciendo(true); juego.paso(0.1); }
    return huella(juego.motor());
  };
  assert.equal(jugar(10, "migrar"), jugar(-10, "migrar"));
  assert.notEqual(jugar(10, "ritos"), jugar(-10, "ritos"), "sin refugio, el destino de la ruta sí cuenta");
});

test("un aviso que no toca a ningún pueblo no se muestra", () => {
  const lejos = { ...sequia, zonas: [{ cajas: [[60, 90, -180, 180]], fraccion: 0.2 }] };
  const juego = chico({ catalogos: { descubrimientos: arbolDe([]), catastrofes: catastrofesDe(lejos) } });
  const eventos = eventosDe(juego);
  for (let k = 0; k < 40; k++) juego.paso(0.5);
  assert.equal(juego.estado().pasos > 100, true);
  assert.ok(!eventos.some(e => e.tipo === "aviso" || e.tipo === "catastrofe"));
  assert.equal(juego.decisionPendiente(), null);
});

test("en el paso que termina la partida no salen avisos ni nada junto al fin", () => {
  // Una sequía que avisa justo en el segundo paso (−19.980), el mismo en que los dos fundan la ciudad
  const tarde = { ...sequia, fecha: -17385 };
  const jugar = costo => {
    const juego = chico({ catalogos: { descubrimientos: arbolDe([nodo("ciudad", costo, { efecto: { fin: true } })], 1e4),
      catastrofes: catastrofesDe(tarde) } });
    const eventos = eventosDe(juego);
    juego.paso(0.1); juego.paso(0.1);
    return { juego, eventos };
  };
  const sinFin = jugar(1e12);
  assert.ok(sinFin.eventos.some(e => e.tipo === "aviso" && e.aviso), "la sequía avisa en el segundo paso");
  const { juego, eventos } = jugar(1);
  assert.equal(juego.terminado(), true);
  assert.equal(juego.estado().pasos, 2);
  const delUltimo = juego.registro().filter(x => x.paso === 2).map(x => x.tipo);
  assert.ok(!delUltimo.includes("aviso"), delUltimo.join(","));
  assert.equal(eventos.at(-1).tipo, "fin");
  assert.equal(juego.decisionPendiente(), null);
});

test("un golpe en el último paso se cuenta, pero sin su momento: no tapa el final", () => {
  const jugar = fin => {
    const juego = chico({ reglas: reglasCon({ reloj: { primeraDecisionSeg: 0, intervaloSeg: 1, fin } }),
      catalogos: { descubrimientos: arbolDe([]), catastrofes: catastrofesDe(sequia) } });
    const eventos = eventosDe(juego);
    while (!juego.terminado() && !eventos.some(e => e.tipo === "catastrofe")) juego.avanzarSinReloj({ hasta: juego.estado().pasos + 1, decide: primera });
    return { juego, eventos };
  };
  const antes = jugar(REGLAS.reloj.fin);
  assert.equal(antes.juego.terminado(), false);
  assert.ok(antes.eventos.some(e => e.tipo === "momento" && e.id === "sequia"));
  const { juego, eventos } = jugar(antes.juego.motor().año());
  assert.equal(juego.terminado(), true);
  assert.ok(eventos.some(e => e.tipo === "catastrofe"));
  assert.ok(!eventos.some(e => e.tipo === "momento"));
  assert.equal(eventos.at(-1).tipo, "fin");
  // La línea de tiempo no cuenta como tuyas las elecciones del rival (su comparación dice «tu pueblo»)
  const conTexto = k => juego.registro().filter(x => x.tipo === "eleccion" && x.pueblo === k && x.texto).length;
  assert.ok(conTexto(0) > 0 && conTexto(1) > 0);
  const total = juego.registro().filter(x => x.texto).length;
  assert.equal(juego.resultado().linea.length, total - conTexto(1));
});

test("un golpe que alcanza a tu pueblo se muestra y pausa aunque su aviso no te tocara", () => {
  // La zona (lon −4) está vacía cuando avisa (nadie: el aviso no se muestra); tu gente llega antes del golpe
  const vacia = { ...sequia, zonas: [{ cajas: [[-5, 5, -5, -3]], fraccion: 0.5 }] };
  const juego = chico({ catalogos: { descubrimientos: arbolDe([]), catastrofes: catastrofesDe(vacia) } });
  const eventos = eventosDe(juego);
  juego.paso(0.1);
  assert.ok(!eventos.some(e => e.tipo === "aviso"), "al avisar la zona estaba vacía");
  for (let k = 0; k < 400 && !eventos.some(e => e.tipo === "catastrofe"); k++) juego.paso(0.1);
  const e = eventos.find(x => x.tipo === "catastrofe");
  assert.ok(e, "el golpe no se mostró");
  assert.ok(e.golpe.perdidas[0] > 0);
  assert.equal(e.pueblo, 0);
  assert.equal(juego.reproduciendo(), false);
});

test("una opción única que empieza sola queda en el registro de los dos", () => {
  const juego = chico({ catalogos: { descubrimientos: arbolDe([nodo("solo", 1e12)]) } });
  juego.paso(0.1);
  const solas = juego.registro().filter(x => x.tipo === "eleccion" && x.sola);
  assert.deepEqual(solas.map(x => [x.pueblo, x.opcion.id]).sort(), [[0, "solo"], [1, "solo"]]);
  assert.deepEqual(juego.acciones(), []);
});
