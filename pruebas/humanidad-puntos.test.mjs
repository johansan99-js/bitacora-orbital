// «Humanidad»: puntos de avance y resultado de la partida.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require } from "./humanidad-ayuda.mjs";
const HISTORIA = require("../poblacion/datos.js");
const REGLAS_HUMANIDAD = require("../humanidad/datos/reglas.js");
const Puntos = require("../humanidad/puntos.js");
const P = REGLAS_HUMANIDAD.puntos;

// Valores de un pueblo: todo en cero salvo lo que se pase
const valores = (extra = {}) => ({ descubiertos: [], regiones: new Set(), gente: 0, crisisSuperadas: 0, ciudad: false, llegadas: [], ...extra });

test("las reglas de puntos están completas", () => {
  assert.deepEqual(Object.keys(P).sort(),
    ["adelanto", "ciudad", "crisis", "descubrimiento", "empate", "margen", "maravilla", "poblacion", "region"].sort());
});

test("el desglose suma el total", () => {
  const v = valores({
    descubiertos: [
      { id: "fuego", año: -290000, maravilla: false, real: [-1000000, -400000] },
      { id: "gobekli", año: -10000, maravilla: true, real: [-9600, -8200] }
    ],
    // africa y arabia son de origen: no cuentan; "atlantida" no existe en la historia: tampoco
    regiones: new Set(["africa", "arabia", "europa", "asia", "atlantida"]),
    gente: 9000, crisisSuperadas: 2, ciudad: true,
    llegadas: [{ region: "europa", año: -50000, real: [-45000, -40000] }]
  });
  const { total, desglose } = Puntos.calcular(v, REGLAS_HUMANIDAD);
  assert.deepEqual(Object.keys(desglose).sort(), ["adelanto", "ciudad", "crisis", "descubrimientos", "maravilla", "poblacion", "regiones"].sort());
  assert.equal(total, Object.values(desglose).reduce((a, b) => a + b, 0));
  assert.equal(desglose.descubrimientos, 2 * P.descubrimiento);
  assert.equal(desglose.maravilla, P.maravilla);
  assert.equal(desglose.regiones, 2 * P.region);
  assert.equal(desglose.crisis, 2 * P.crisis);
  assert.equal(desglose.ciudad, P.ciudad);
  assert.equal(desglose.adelanto, 2 * P.adelanto); // gobekli y europa antes que en la realidad; el fuego no
});

test("la población cuenta en escala logarítmica", () => {
  assert.equal(Puntos.calcular(valores({ gente: 9000 }), REGLAS_HUMANIDAD).desglose.poblacion, 20);
  assert.equal(Puntos.calcular(valores({ gente: 0 }), REGLAS_HUMANIDAD).desglose.poblacion, 0);
  assert.equal(Puntos.calcular(valores({ gente: 99000 }), REGLAS_HUMANIDAD).desglose.poblacion, 40);
  // También con solo la sección de puntos
  assert.equal(Puntos.calcular(valores({ gente: 9000 }), P).total, 20);
});

test("solo cuentan las regiones de la historia que no son de origen", () => {
  const sinOrigen = HISTORIA.regiones.filter(r => !r.origen).map(r => r.id);
  const todas = new Set(HISTORIA.regiones.map(r => r.id));
  assert.equal(Puntos.calcular(valores({ regiones: todas }), REGLAS_HUMANIDAD).desglose.regiones, sinOrigen.length * P.region);
  // Con otra historia (de prueba), sus propias regiones
  const otra = { regiones: [{ id: "x", origen: true }, { id: "y" }] };
  assert.equal(Puntos.calcular(valores({ regiones: new Set(["x", "y", "europa"]) }), REGLAS_HUMANIDAD, otra).desglose.regiones, P.region);
});

test("adelanto solo si llegas antes que en la realidad", () => {
  const adelanto = extra => Puntos.calcular(valores(extra), REGLAS_HUMANIDAD).desglose.adelanto;
  const real = [-11500, -10000];
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -12000, real }] }), P.adelanto);
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -11500, real }] }), 0); // la misma fecha no es antes
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -10500, real }] }), 0); // dentro de la ventana real
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -12000 }] }), 0);       // sin fecha real
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -12000, real: null }] }), 0);
  // La fecha real también puede venir como el `real` del catálogo ({ texto, fecha, fuente })
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -12000, real: { texto: "…", fecha: real, fuente: "…" } }] }), P.adelanto);
  assert.equal(adelanto({ descubiertos: [{ id: "cultivo", año: -12000, real: { texto: "…", fecha: null } }] }), 0);
  // Llegadas: con fecha real (la pone Juego desde historia.hitos) cuentan; sin ella, no
  assert.equal(adelanto({ llegadas: [{ region: "sahul", año: -70000, real: [-65000, -50000] }] }), P.adelanto);
  assert.equal(adelanto({ llegadas: [{ region: "sahul", año: -60000, real: [-65000, -50000] }] }), 0);
  assert.equal(adelanto({ llegadas: [{ region: "sahul", año: -70000 }] }), 0);
});

test("resultados", () => {
  const casos = [
    [[100, 100.5], "victoria_compartida"], [[100, 99], "victoria_compartida"], [[100, 98], "victoria"],
    [[100, 120], "derrota_ajustada"], [[100, 125], "derrota_ajustada"], [[100, 126], "derrota"], [[0, 0], "victoria_compartida"],
    [[0, 5], "derrota"], [[5, 0], "victoria"]
  ];
  for (const [[j, r], tipo] of casos) {
    const res = Puntos.resultado({ jugador: { puntos: j, extinto: false }, rival: { puntos: r } }, REGLAS_HUMANIDAD);
    assert.equal(res.tipo, tipo, `[${j}, ${r}]`);
    assert.equal(res.diferencia, j - r, `[${j}, ${r}]`);
  }
});

test("tu pueblo extinto es derrota aunque tengas más puntos", () => {
  const res = Puntos.resultado({ jugador: { puntos: 500, extinto: true }, rival: { puntos: 100 } }, REGLAS_HUMANIDAD);
  assert.equal(res.tipo, "derrota");
  assert.equal(res.diferencia, 400);
});
