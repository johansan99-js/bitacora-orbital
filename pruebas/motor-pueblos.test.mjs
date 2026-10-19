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
