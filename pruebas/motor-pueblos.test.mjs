// Varios pueblos guiados en el mismo motor (Humanidad: tú y la IA). Tu pueblo es el caso de uno.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require, mundoDePrueba, historiaDePrueba, huella } from "./ayuda.mjs";
const Motor = require("../poblacion/motor.js");
const SIN_AZAR = { cruce: [0, 0, 0], costera: 0 };
// Tira de 9 celdas de estepa; los dos pueblos guiados en las puntas y gente sin dueño en el medio
const tira = () => mundoDePrueba(["00000000000", "04444444440", "00000000000"], { lonOeste: -11 });
const tres = (personas = [3000, 3000, 3000]) => historiaDePrueba({ origenes: [
  { nombre: "A", lat: 0, lon: -8, personas: personas[0] }, { nombre: "B", lat: 0, lon: 8, personas: personas[1] },
  { nombre: "C", lat: 0, lon: 0, personas: personas[2] }
] });
const dos = (opciones = {}) => Motor.crear(tira(), tres(), { params: { ...SIN_AZAR, exploracion: 0.01 }, pueblos: [{ origen: 0 }, { origen: 1 }], ...opciones });

test("pueblo: { origen } equivale a pueblos: [{ origen }]", () => {
  const isla = () => mundoDePrueba(["000000000", "044404440", "000000000"], { lonOeste: -9 });
  const h = historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: -6, personas: 3000 }, { nombre: "B", lat: 0, lon: 6, personas: 3000 }] });
  const params = { cruce: [0.002, 0.002, 0.002], saberMar: 0, exploracion: 0.01 };
  const a = Motor.crear(isla(), h, { semilla: 11, params, pueblo: { origen: 0 } });
  const b = Motor.crear(isla(), h, { semilla: 11, params, pueblos: [{ origen: 0 }] });
  for (const m of [a, b]) m.setModificadores({ cruce: 50, aptitud: [{ donde: {}, valor: 2 }] });
  a.avanzar(2000); b.avanzar(2000);
  assert.equal(huella(a), huella(b));
  assert.deepEqual(Array.from(a.pueblo().tuyos), Array.from(b.pueblo().tuyos));
  assert.deepEqual(Array.from(a.pueblo().linaje), Array.from(b.pueblo().linaje));
  assert.equal(b.pueblo(), b.pueblos()[0]);
});

test("dos pueblos guiados empiezan con la gente de su origen", () => {
  const m = Motor.crear(tira(), tres([1000, 2500, 400]), { params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  assert.deepEqual(m.pueblos().map(p => p.total()), [1000, 2500]);
  assert.deepEqual(m.pueblos().map(p => p.indice), [0, 1]);
  assert.deepEqual(Array.from(m.pueblos()[1].celdas()), [m.celdaDe(0, 8)]);
  assert.equal(m.pueblos()[0].mayoria(m.celdaDe(0, -8)), true);
  // Sin pueblos: lista vacía y pueblo() null
  const h = Motor.crear(tira(), tres(), { params: SIN_AZAR });
  assert.deepEqual(h.pueblos(), []);
  assert.equal(h.pueblo(), null);
});

test("con dos pueblos, 0 ≤ Σ tuyos ≤ pob y 0 ≤ linaje ≤ 1 en todo paso", () => {
  const m = dos(), pob = m.celdas.poblacion, [p0, p1] = m.pueblos();
  // Uno con selección a favor, para que la parte de cada uno cambie también al crecer
  m.setModificadores({ aptitud: [{ donde: {}, valor: 3 }], migracion: 2 }, 1);
  let mixtas = 0;
  for (let s = 0; s < 300; s++) {
    m.avanzar(10);
    for (let i = 0; i < pob.length; i++) {
      const t0 = p0.tuyos[i], t1 = p1.tuyos[i];
      assert.ok(t0 >= 0 && t1 >= 0 && t0 + t1 <= pob[i] * (1 + 1e-12), `tuyos ${t0} + ${t1} con pob ${pob[i]} en ${i}, paso ${s}`);
      for (const l of [p0.linaje[i], p1.linaje[i]]) assert.ok(l >= 0 && l <= 1, `linaje ${l} en ${i}`);
      if (p0.linaje[i] > 0 && p1.linaje[i] > 0) mixtas++;
    }
  }
  assert.ok(p0.total() > 0 && p1.total() > 0);
  assert.ok(mixtas > 0, "los linajes nunca se mezclaron");
});

test("los tuyos de un pueblo no entran a celdas del otro", () => {
  // Una celda de un pueblo sin tuyos del otro al empezar el paso termina el paso sin tuyos del otro (y al revés). Sin crecer y
  // con el pueblo 1 mucho más chico: los grupos del 0 que le llegaran como suyos no alcanzarían a asimilarse
  const h = historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: -8, personas: 30000 }, { nombre: "B", lat: 0, lon: -4, personas: 400 }] });
  const m = Motor.crear(tira(), h, { params: { ...SIN_AZAR, exploracion: 0.01, crecimiento: [0, 0, 0, 0, 0] },
    pueblos: [{ origen: 0 }, { origen: 1 }] });
  const pob = m.celdas.poblacion, N = pob.length, pbs = m.pueblos();
  m.setModificadores({ migracion: 3 }, 0);
  m.setModificadores({ migracion: 3 }, 1);
  const vigilar = new Int8Array(N);
  let vistas = 0;
  for (let s = 0; s < 300; s++) {
    for (let i = 0; i < N; i++) {
      vigilar[i] = -1;
      for (const [k, otro] of [[0, 1], [1, 0]]) if (pob[i] > 0 && pbs[k].mayoria(i) && pbs[otro].tuyos[i] === 0) vigilar[i] = otro;
    }
    m.avanzar(10);
    for (let i = 0; i < N; i++) if (vigilar[i] >= 0) {
      vistas++;
      assert.equal(pbs[vigilar[i]].tuyos[i], 0, `la celda ${i} recibió tuyos del pueblo ${vigilar[i]} en el paso ${s}`);
    }
  }
  assert.ok(vistas > 0);
});

test("por mar tampoco: los que desembarcan donde el otro es mayoría llegan como de los demás", () => {
  // Dos islas, una de cada pueblo, sin crecer y con muchos cruces (los de la celda y los propios). La del pueblo 1 es chica:
  // un grupo de 500 del pueblo 0 que llegara como suyo no se asimilaría y la haría del pueblo 0
  const h = historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: -2, personas: 10000 }, { nombre: "B", lat: 0, lon: 2, personas: 300 }] });
  const m = Motor.crear(mundoDePrueba(["00000", "04040", "00000"]), h, { semilla: 3, pueblos: [{ origen: 0 }, { origen: 1 }],
    params: { costera: 0, cruce: [0.01, 0.01, 0.01], saberMar: 0, crecimiento: [0, 0, 0, 0, 0] } });
  for (const k of [0, 1]) m.setModificadores({ cruce: 20 }, k);
  const pbs = m.pueblos(), pob = m.celdas.poblacion;
  let llegadas = 0;
  for (let s = 0; s < 300; s++) {
    const vigilar = [m.celdaDe(0, -2), m.celdaDe(0, 2)].map(i => {
      for (const [k, otro] of [[0, 1], [1, 0]]) if (pob[i] > 0 && pbs[k].mayoria(i) && pbs[otro].tuyos[i] === 0) return [i, otro, pob[i]];
      return null;
    }).filter(Boolean);
    m.avanzar(10);
    for (const [i, otro, antes] of vigilar) {
      if (pob[i] > antes) llegadas++;
      assert.equal(pbs[otro].tuyos[i], 0, `la celda ${i} recibió tuyos del pueblo ${otro} por mar en el paso ${s}`);
    }
  }
  assert.ok(llegadas > 0, "nadie cruzó a una celda del otro pueblo");
});

test("perderPueblo y setModificadores solo actúan sobre su pueblo", () => {
  const m = Motor.crear(tira(), tres([4000, 6000, 3000]), { params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const [p0, p1] = m.pueblos();
  m.perderPueblo(0.5, 1);
  assert.equal(p1.total(), 3000);
  assert.equal(p0.total(), 4000);
  m.perderPueblo(0.25);   // sin índice, el primero
  assert.equal(p0.total(), 3000);
  assert.equal(p1.total(), 3000);
  // Sin migrar, el pueblo 1 se queda en su celda; el 0 sigue saliendo
  const q = dos();
  q.setModificadores({ migracion: 0 }, 1);
  q.avanzar(1000);
  assert.equal(q.pueblos()[1].celdas().length, 1);
  assert.ok(q.pueblos()[0].celdas().length > 1);
});

test("el bloqueo de un pueblo no bloquea al otro", () => {
  const { AGRICULTURA } = Motor.INNOVACION;
  const h = historiaDePrueba({ inicio: -9600, domesticables: [{ id: "todo", nombre: "Todo", riqueza: 1, cajas: [[-90, 90, -180, 180]] }],
    origenes: [{ nombre: "A", lat: 0, lon: -8, personas: 3000 }, { nombre: "B", lat: 0, lon: 8, personas: 3000 }] });
  const params = { ...SIN_AZAR, exploracion: 0.01, agricultura: 1, contagio: { 1: 0, 2: 0.01, 4: 0, 8: 0, 16: 0, 32: 0 } };
  const m = Motor.crear(tira(), h, { params, pueblos: [{ origen: 0 }, { origen: 1 }] });
  m.setModificadores({ bloqueo: AGRICULTURA }, 0);
  m.avanzar(5000);
  const v = m.celdas.innovaciones, [p0, p1] = m.pueblos();
  const de = pb => Array.from(pb.celdas()).filter(i => pb.mayoria(i));
  assert.ok(de(p0).length > 0 && de(p1).length > 0);
  for (const i of de(p0)) assert.equal(v[i] & AGRICULTURA, 0, `la celda ${i} del pueblo 0 cultiva`);
  for (const i of de(p1)) assert.ok(v[i] & AGRICULTURA, `la celda ${i} del pueblo 1 no cultiva`);
});

test("dos orígenes iguales lanzan un error", () => {
  assert.throws(() => Motor.crear(tira(), tres(), { pueblos: [{ origen: 1 }, { origen: 1 }] }),
    { message: "Dos pueblos guiados no pueden tener el mismo origen" });
});

test("misma semilla y mismos orígenes, misma partida", () => {
  const jugar = () => {
    const m = dos({ semilla: 9, params: { cruce: [0.002, 0.002, 0.002], saberMar: 0, exploracion: 0.01 } });
    m.setModificadores({ cruce: 30 }, 0);
    m.setModificadores({ cruce: 30 }, 1);
    m.avanzar(3000);
    return m;
  };
  const a = jugar(), b = jugar();
  assert.equal(huella(a), huella(b));
  for (const k of [0, 1]) assert.deepEqual(Array.from(a.pueblos()[k].tuyos), Array.from(b.pueblos()[k].tuyos));
});

// --- Ganchos de la demo Humanidad ---
// Tira de 15 celdas de estepa centrada en (0, 0), con un solo pueblo en el centro y nadie más
const tira15 = () => mundoDePrueba(["0".repeat(17), "0" + "4".repeat(15) + "0", "0".repeat(17)], { lonOeste: -17 });
const solo = (personas = 3000) => historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: 0, personas }] });

test("el rumbo lleva a tu pueblo hacia su destino", () => {
  const lados = rumbo => {
    const m = Motor.crear(tira15(), solo(), { params: SIN_AZAR, pueblos: [{ origen: 0 }] });
    if (rumbo) m.setModificadores({ rumbo });
    m.avanzar(1000);
    const lon = m.celdas.lon, cs = Array.from(m.pueblo().celdas());
    return { este: cs.filter(i => lon[i] > 0).length, oeste: cs.filter(i => lon[i] < 0).length };
  };
  const con = lados({ lat: 0, lon: 25, peso: 6 }), sin = lados(null);
  // (sin rumbo ya puede salir 6 y 5: la poda de grupos chicos recorre las vecinas en orden)
  assert.ok(con.este >= con.oeste + 3 && con.oeste < sin.oeste, `con rumbo: ${con.este} al este y ${con.oeste} al oeste`);
  assert.ok(Math.abs(sin.este - sin.oeste) <= 1, `sin rumbo: ${sin.este} al este y ${sin.oeste} al oeste`);
});

test("saberGanado crece con la gente y no toca el saber del motor", () => {
  const jugar = leer => {
    const m = Motor.crear(tira15(), solo(), { params: SIN_AZAR, pueblos: [{ origen: 0 }], saberGanado: leer });
    const vistos = [];
    for (let s = 0; s < 50; s++) { m.avanzar(10); if (leer) vistos.push(m.pueblo().saberGanado()); }
    return { m, vistos };
  };
  const a = jugar(true), b = jugar(false);
  assert.ok(a.vistos[0] > 0);
  for (let s = 1; s < a.vistos.length; s++) assert.ok(a.vistos[s] > a.vistos[s - 1], `paso ${s}: ${a.vistos[s]} ≤ ${a.vistos[s - 1]}`);
  assert.deepEqual(new Uint8Array(a.m.celdas.saberRecolector.buffer), new Uint8Array(b.m.celdas.saberRecolector.buffer));
  assert.equal(b.m.pueblo().saberGanado(), 0);   // sin la opción no se cuenta
  // La cuenta exacta en una celda que no cambia: sola, dt · ritmoRec · tuyos / 1e6 por paso; con una vecina habitada que no es
  // suya, el doble (conexionSaber = 1)
  const quieta = { ...SIN_AZAR, exploracion: 0, presion: 0, crecimiento: [0, 0, 0, 0, 0] };
  const isla = () => mundoDePrueba(["00000", "04440", "00000"]);
  const aislada = Motor.crear(isla(), historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: -2, personas: 3000 }] }), { params: quieta, pueblos: [{ origen: 0 }], saberGanado: true });
  const vecina = Motor.crear(isla(), historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: -2, personas: 3000 }, { nombre: "B", lat: 0, lon: 0, personas: 500 }] }),
    { params: quieta, pueblos: [{ origen: 0 }], saberGanado: true });
  aislada.avanzar(100); vecina.avanzar(100);
  assert.ok(Math.abs(aislada.pueblo().saberGanado() - 0.3) < 1e-12, `${aislada.pueblo().saberGanado()}`);
  assert.ok(Math.abs(vecina.pueblo().saberGanado() - 0.6) < 1e-12, `${vecina.pueblo().saberGanado()}`);
});

test("soltarPueblo pasa gente a los demás sin matar", () => {
  const m = Motor.crear(tira(), tres(), { params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const antes = m.poblacionTotal(), linaje = Array.from(m.pueblo().linaje);
  m.soltarPueblo(0.5, 0);
  assert.equal(m.poblacionTotal(), antes);
  assert.equal(m.pueblo().total(), 1500);
  assert.equal(m.pueblos()[1].total(), 3000);
  assert.deepEqual(Array.from(m.pueblo().linaje), linaje);
  // Lo que queda bajo la fracción `asimila` se integra a los demás enseguida
  m.soltarPueblo(0.5, 0);
  assert.equal(m.pueblo().total(), 0);
  assert.equal(m.poblacionTotal(), antes);
});

test("perderPueblo y soltarPueblo con celdas solo tocan esas celdas", () => {
  const m = dos();
  m.avanzar(1000);
  const pb = m.pueblo(), pob = m.celdas.poblacion, mias = Array.from(pb.celdas()).filter(i => pb.mayoria(i));
  assert.ok(mias.length >= 2);
  const [a, b] = mias, otro = m.pueblos()[1];
  const copia = () => ({ t: Array.from(pb.tuyos), l: Array.from(pb.linaje), p: Array.from(pob), o: Array.from(otro.tuyos) });
  const antes = copia();
  m.perderPueblo(0.1, 0, [a]);
  const tras = copia();
  for (let i = 0; i < pob.length; i++) {
    if (i === a) continue;
    assert.equal(tras.t[i], antes.t[i], `perder tocó los tuyos de ${i}`);
    assert.equal(tras.p[i], antes.p[i], `perder tocó la gente de ${i}`);
  }
  assert.ok(Math.abs(tras.t[a] - 0.9 * antes.t[a]) < 1e-9 && tras.p[a] < antes.p[a]);
  m.soltarPueblo(0.1, 0, Int32Array.of(b));
  const fin = copia();
  for (let i = 0; i < pob.length; i++) {
    assert.equal(fin.p[i], tras.p[i]);
    assert.equal(fin.l[i], tras.l[i]);
    assert.equal(fin.o[i], tras.o[i]);
    if (i !== b) assert.equal(fin.t[i], tras.t[i], `soltar tocó los tuyos de ${i}`);
  }
  assert.ok(Math.abs(fin.t[b] - 0.9 * tras.t[b]) < 1e-9);
});

test("golpear mata a la gente común de esas celdas y no a los tuyos", () => {
  const m = dos();
  m.avanzar(1000);
  const pob = m.celdas.poblacion, [p0, p1] = m.pueblos();
  const comun = i => pob[i] - p0.tuyos[i] - p1.tuyos[i];
  const golpeadas = Array.from(m.celdas.tierra).filter(i => pob[i] > 0 && comun(i) > 100).slice(0, 3);
  assert.ok(golpeadas.length === 3);
  const antes = Array.from(pob, (_, i) => comun(i)), t0 = Array.from(p0.tuyos), t1 = Array.from(p1.tuyos), pAntes = Array.from(pob);
  m.golpear(golpeadas, 0.4);
  for (const i of golpeadas) assert.ok(Math.abs(comun(i) - 0.6 * antes[i]) < 1e-9 * pAntes[i], `celda ${i}: ${comun(i)} y antes ${antes[i]}`);
  assert.deepEqual(Array.from(p0.tuyos), t0);
  assert.deepEqual(Array.from(p1.tuyos), t1);
  for (let i = 0; i < pob.length; i++) if (!golpeadas.includes(i)) assert.equal(pob[i], pAntes[i]);
  // Una celda que queda bajo `minimo` se vacía; sin pueblos también funciona
  const h = Motor.crear(tira(), tres([20, 3000, 3000]), { params: SIN_AZAR });
  const i = h.celdaDe(0, -8);
  h.golpear([i], 0.6);
  assert.equal(h.celdas.poblacion[i], 0);
  assert.equal(h.poblacionTotal(), 6000);
});

test("celdasEnCajas devuelve solo tierra dentro de la caja", () => {
  const m = Motor.crear(mundoDePrueba(["04440", "04040", "04440"]), historiaDePrueba(), { params: SIN_AZAR });
  const { lat, lon, tierra } = m.celdas;
  const r = m.celdasEnCajas([[-1, 3, -3, 1]]);   // filas de lat 2 y 0, columnas de lon −2 y 0
  assert.ok(r instanceof Int32Array);
  const esperadas = tierra.filter(i => lat[i] >= -1 && lat[i] <= 3 && lon[i] >= -3 && lon[i] <= 1);
  assert.equal(esperadas.length, 3);   // la celda (0, 0) es mar
  assert.deepEqual(Array.from(r), esperadas);
  assert.equal(m.celdasEnCajas([]).length, 0);
});

test("params() no se puede cambiar", () => {
  const m = Motor.crear(tira(), tres(), { params: { minimo: 12 } });
  const P = m.params();
  assert.ok(Object.isFrozen(P) && Object.isFrozen(P.densidad) && Object.isFrozen(P.densidad[1]) && Object.isFrozen(P.contagio));
  assert.equal(P.minimo, 12);
  assert.equal(P.conexionSaber, 1);
  assert.throws(() => { P.minimo = 0; });
  assert.throws(() => { P.densidad[1][4] = 0; });
  assert.equal(m.params().minimo, 12);
  assert.equal(Motor.PARAMS.densidad[1][4], 0.08);
});

test("el desplaza de las vecinas no depende de su orden", () => {
  // Arcaicos en la celda del medio, un pueblo a cada lado y nadie se mueve: cuenta el mayor desplaza de los dueños
  const h = historiaDePrueba({ arcaicos: [{ id: "x", nombre: "X", cajas: [[-1, 1, -1, 1]], hito: null }],
    origenes: [{ nombre: "A", lat: 0, lon: -2, personas: 3000 }, { nombre: "B", lat: 0, lon: 2, personas: 3000 }] });
  const arc = mods => {
    const m = Motor.crear(mundoDePrueba(["00000", "04440", "00000"]), h, { pueblos: [{ origen: 0 }, { origen: 1 }],
      params: { ...SIN_AZAR, exploracion: 0, presion: 0, crecimiento: [0, 0, 0, 0, 0], saberArcaico: 0 } });
    mods.forEach((x, k) => m.setModificadores(x, k));
    m.avanzar(100);
    return m.celdas.arcaicos[m.celdaDe(0, 0)];
  };
  const neutro = arc([{}, {}]), oeste = arc([{ desplaza: 5 }, {}]), este = arc([{}, { desplaza: 5 }]);
  assert.ok(oeste < neutro, `${oeste} y ${neutro}`);
  assert.equal(este, oeste);
});
