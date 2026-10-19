import { test } from "node:test";
import assert from "node:assert/strict";
import { require } from "./ayuda.mjs";
const Motor = require("../poblacion/motor.js"), Efectos = require("../poblacion/efectos.js");
const { AGRICULTURA, CIUDADES } = Motor.INNOVACION;

const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} ≠ ${b}`);

test("combinar multiplica, suma y junta como antes", () => {
  const a1 = { donde: {}, valor: 2 }, a2 = { donde: {}, valor: 3 }, c1 = { donde: {}, valor: 0.5 };
  const m = Efectos.combinar([
    { migracion: 2, perdidaArcaicos: 0.1, epidemia: 0.2, aptitud: [a1] },
    { migracion: 3, perdidaArcaicos: 0.2, defensas: 0.5, aptitud: [a2], capacidad: [c1], evitaArcaicos: true },
    {}
  ], 5);
  assert.equal(m.migracion, 6);
  cerca(m.perdidaArcaicos, 0.3);
  cerca(m.epidemia, 0.1);   // 0,2 × 0,5 de defensas
  assert.deepEqual(m.aptitud, [a1, a2]);
  assert.equal(m.aptitud[0], a1);   // las mismas entradas
  assert.deepEqual(m.capacidad, [c1]);
  assert.equal(m.evitaArcaicos, true);
  assert.equal(m.bloqueo, 5);
  assert.deepEqual(Object.keys(m).sort(), Object.keys(Motor.MODS_NEUTROS).sort());
  assert.deepEqual(Efectos.combinar([], 0), { ...Motor.MODS_NEUTROS });
});

test("combinar: el rumbo es el de la fuente más reciente que trae uno", () => {
  const r1 = { lat: 0, lon: 0, peso: 2 }, r2 = { lat: 10, lon: 20, peso: 3 };
  assert.equal(Efectos.combinar([{ rumbo: r1 }, { rumbo: r2 }, { migracion: 2 }], 0).rumbo, r2);
  assert.equal(Efectos.combinar([{ migracion: 2 }], 0).rumbo, null);
});

test("vencer quita los efectos con hasta ≤ año y avisa si cambió", () => {
  const ef = Efectos.crear({ aplicar() {} });
  const a = ef.agregar({ mods: { migracion: 2 }, hasta: 100, origen: "a" });
  const b = ef.agregar({ mods: { migracion: 3 }, hasta: 200, origen: "b" });
  const c = ef.agregar({ mods: { migracion: 5 }, origen: "c" });
  assert.equal(ef.vencer(99), false);
  assert.equal(ef.vencer(100), true);
  assert.deepEqual(ef.activos(), [{ id: b, origen: "b", hasta: 200 }, { id: c, origen: "c", hasta: Infinity }]);
  assert.equal(ef.vencer(150), false);
  assert.equal(ef.vencer(1e9), true);
  assert.deepEqual(ef.activos().map(x => x.id), [c]);
  assert.notEqual(a, b);
  assert.equal(ef.quitar(c), true);
  assert.equal(ef.quitar(c), false);
  assert.deepEqual(ef.activos(), []);
});

test("sincronizar solo aplica si cambió", () => {
  const llamadas = [];
  const ef = Efectos.crear({ aplicar: m => llamadas.push(m) });
  ef.agregar({ mods: { migracion: 2 }, hasta: 10 });
  ef.sincronizar();
  ef.sincronizar();
  assert.equal(llamadas.length, 1);
  assert.equal(llamadas[0].migracion, 2);
  ef.vencer(5);
  ef.sincronizar();
  assert.equal(llamadas.length, 1);   // vencer sin quitar nada no cambia nada
  ef.vencer(10);
  ef.sincronizar();
  assert.equal(llamadas.length, 2);
  assert.equal(llamadas[1].migracion, 1);
});

test("sincronizar suma los temporales antes que los rasgos, cada grupo en su orden", () => {
  let ultimo = null;
  const ef = Efectos.crear({ aplicar: m => { ultimo = m; } });
  const e1 = { donde: {}, valor: 1 }, e2 = { donde: {}, valor: 2 }, e3 = { donde: {}, valor: 3 };
  ef.agregar({ mods: { aptitud: [e1] }, rasgo: true });
  ef.agregar({ mods: { aptitud: [e2] }, hasta: 50 });
  ef.agregar({ mods: { aptitud: [e3] } });
  ef.sincronizar();
  assert.deepEqual(ultimo.aptitud, [e2, e3, e1]);
});

test("bloqueo = base sin lo desbloqueado, más los bloqueos activos", () => {
  let ultimo = null;
  const ef = Efectos.crear({ aplicar: m => { ultimo = m; }, bloqueoBase: AGRICULTURA | CIUDADES });
  assert.equal(ef.bloqueo(), AGRICULTURA | CIUDADES);
  ef.desbloquear(AGRICULTURA | CIUDADES);
  assert.equal(ef.bloqueo(), 0);
  const id = ef.agregar({ bloqueo: AGRICULTURA, hasta: 30 });
  assert.equal(ef.bloqueo(), AGRICULTURA);
  ef.sincronizar();
  assert.equal(ultimo.bloqueo, AGRICULTURA);
  ef.quitar(id);
  assert.equal(ef.bloqueo(), 0);
  assert.equal(Efectos.crear({ aplicar() {} }).bloqueo(), 0);
});

test("extra multiplica solo los activos", () => {
  const ef = Efectos.crear({ aplicar() {} });
  assert.equal(ef.extra("saber"), 1);
  ef.agregar({ extras: { saber: 1.2 }, hasta: 100 });
  ef.agregar({ extras: { saber: 1.15, perdidaCatastrofe: 0.5 } });
  cerca(ef.extra("saber"), 1.38);
  assert.equal(ef.extra("perdidaCatastrofe"), 0.5);
  ef.vencer(100);
  assert.equal(ef.extra("saber"), 1.15);
});

test("traducir pasa los nombres a códigos y lanza con un bioma desconocido", () => {
  const { BIOMA, ETAPA } = Motor;
  const t = Efectos.traducir({ migracion: 2, aptitud: [{ donde: { biomas: ["DESIERTO"], etapas: ["AGRICULTORES"], frio: true }, valor: 1.5 }] });
  assert.deepEqual(t, { migracion: 2, aptitud: [{ donde: { biomas: [BIOMA.DESIERTO], etapas: [ETAPA.AGRICULTORES], frio: true }, valor: 1.5 }] });
  assert.equal(Efectos.traducir(null), null);
  assert.throws(() => Efectos.traducir({ capacidad: [{ donde: { biomas: ["PANTANO"] }, valor: 1 }] }), /Bioma desconocido.*PANTANO/);
  assert.throws(() => Efectos.traducir({ capacidad: [{ donde: { etapas: ["NOMADAS"] }, valor: 1 }] }), /Etapa desconocida.*NOMADAS/);
  assert.equal(Efectos.bits(["AGRICULTURA", "CIUDADES"]), AGRICULTURA | CIUDADES);
  assert.throws(() => Efectos.bits(["MAGIA"]), /Innovación desconocida.*MAGIA/);
});
