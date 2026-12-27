// «Humanidad»: rutas de migración, encuentros (arcaicos y rival) y ánimo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require, mundoDePrueba, historiaDePrueba, SIN_AZAR, tira, medidaFalsa, ctxDePrueba } from "./humanidad-ayuda.mjs";
const Motor = require("../poblacion/motor.js");
const Efectos = require("../poblacion/efectos.js");
const HISTORIA = require("../poblacion/datos.js");
const Medidas = require("../humanidad/medidas.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");
const RUTAS = require("../humanidad/datos/rutas.js");
const ENCUENTROS = require("../humanidad/datos/encuentros.js");
const REGLAS_HUMANIDAD = require("../humanidad/datos/reglas.js");
const Rutas = require("../humanidad/rutas.js");
const Encuentros = require("../humanidad/encuentros.js");
const Animo = require("../humanidad/animo.js");
const rutaPorId = new Map(RUTAS.map(r => [r.id, r]));

// Un mundo de tierra de 3 × 8 celdas en (lat, lon) de su esquina noroeste, con dos pueblos guiados
function mundoEn(latNorte, lonOeste, origenes, extra = {}) {
  const historia = historiaDePrueba({ origenes: origenes.map(([lat, lon], k) => ({ nombre: `O${k}`, lat, lon, personas: 3000 })), ...extra });
  const motor = Motor.crear(mundoDePrueba(["44444444", "44444444", "44444444"], { latNorte, lonOeste }), historia,
    { semilla: 5, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  return { motor, historia };
}
// Junto al Sinaí: latitudes 32, 30, 28 y longitudes 28…42 (la puerta del Levante y su llegada, en Siria)
const levante = (extra = {}) => mundoEn(33, 27, [[30, 32], [28, 40]], extra);
// Efectos que recuerdan lo último que mandaron al motor
function efectosQueAnotan(motor, k) {
  const anotado = { mods: null };
  const efectos = Efectos.crear({ aplicar: mods => { anotado.mods = mods; motor.setModificadores(mods, k); } });
  return { efectos, anotado };
}
function rutasDe({ motor, historia }, k = 0) {
  const { efectos, anotado } = efectosQueAnotan(motor, k);
  return { rutas: Rutas.crear(RUTAS, { motor, k, historia, efectos }), efectos, anotado };
}
const en = (motor, ...puntos) => medidaFalsa({ celdas: Int32Array.from(puntos.map(([la, lo]) => motor.celdaDe(la, lo))) });
const GORE = /sangr|masacr|matanz|cadáver|degoll|tortur/i;

// --- Catálogos y reglas ---

test("los catálogos de rutas y encuentros son válidos", () => {
  const ids = RUTAS.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length, "ids de ruta repetidos");
  assert.deepEqual(ids, ["levante", "arabia", "europa", "asia_sur", "asia_oriental", "sahul", "beringia", "america",
    "costa_norte", "sahara_verde", "nilo", "costa_oriental", "interior_lagos", "cuerno"]);
  const regiones = new Map(HISTORIA.regiones.map(r => [r.id, r]));
  const descubrimientos = new Set(DESCUBRIMIENTOS.nodos.map(n => n.id));
  const caja = c => c.length === 4 && c[0] < c[1] && c[2] < c[3];
  const dentro = (la, lo, [a, b, c, d]) => la >= a && la <= b && lo >= c && lo <= d;
  for (const r of RUTAS) {
    assert.ok(r.nombre && r.porque && r.condicion, r.id);
    assert.ok(regiones.has(r.region), `${r.id}: región ${r.region}`);
    for (const q of r.requiere) assert.ok(descubrimientos.has(q) || rutaPorId.has(q), `${r.id} requiere ${q}, que no existe`);
    assert.ok(caja(r.puerta) && r.llegada.length > 0 && r.llegada.every(caja), `${r.id}: cajas`);
    // El destino cae en una caja de llegada y en su región; la llegada no toca la puerta
    assert.ok(r.llegada.some(c => dentro(r.destino.lat, r.destino.lon, c)), `${r.id}: destino fuera de la llegada`);
    assert.ok(regiones.get(r.region).cajas.some(c => dentro(r.destino.lat, r.destino.lon, c)), `${r.id}: destino fuera de su región`);
    const [a, b, c, d] = r.puerta;
    for (const [e, f, g, h] of r.llegada) assert.ok(b < e || f < a || d < g || h < c, `${r.id}: la llegada toca la puerta`);
    assert.ok(r.detalle.length <= 90, `${r.id}: detalle de ${r.detalle.length} caracteres`);
    assert.ok(r.efecto.perder > 0 && r.efecto.duracion > 0, r.id);
    assert.ok(r.etiquetas.length > 0 && r.etiquetas.includes("migrar"), r.id);
    assert.ok(r.real.texto && typeof r.real.fuente === "string" && r.real.fuente.length > 0, `${r.id} sin fuente`);
    assert.ok(r.real.fecha === null || (r.real.fecha.length === 2 && r.real.fecha[0] <= r.real.fecha[1]), `${r.id}: fecha`);
    assert.ok(r.momento === undefined || typeof r.momento === "string", r.id);
  }
  assert.deepEqual(rutaPorId.get("sahul").requiere, ["canoas"]);
  assert.deepEqual(rutaPorId.get("beringia").requiere, ["aguja"]);
  assert.deepEqual(RUTAS.filter(r => r.momento).map(r => [r.id, r.momento]),
    [["levante", "salida_africa"], ["arabia", "salida_africa"], ["sahul", "sahul"], ["america", "america"]]);
  // Encuentros: opciones únicas, detalles cortos, fuentes, una herencia por especie de la historia real
  const { arcaicos, rival } = ENCUENTROS;
  for (const e of [arcaicos, rival]) {
    assert.ok(e.titulo && e.texto && e.porque, e.titulo);
    assert.ok(e.real.texto && e.real.fuente, `${e.titulo} sin fuente`);
    const ops = e.opciones.map(o => o.id);
    assert.equal(new Set(ops).size, ops.length);
    for (const o of e.opciones) {
      // (las de «Mezclarse» vienen de la especie)
      assert.ok(o.texto && o.detalle && (o.etiquetas.length > 0 || o.efecto.herencia), o.id);
      assert.ok(o.detalle.length <= 90, `${o.id}: detalle de ${o.detalle.length} caracteres`);
      if (o.efecto.mods) Efectos.traducir(o.efecto.mods);
    }
  }
  assert.deepEqual(arcaicos.opciones.map(o => o.id), ["evitar", "mezclarse", "competir"]);
  assert.deepEqual(rival.opciones.map(o => o.id), ["compartir", "comerciar", "evitar", "presionar"]);
  assert.deepEqual(Object.keys(arcaicos.especies).sort(), HISTORIA.arcaicos.map(a => a.id).sort());
  // Lugares de África: ids únicos, cajas, fechas en orden, fuentes y tres opciones cortas que se pueden aplicar
  const MOMENTOS = require("../humanidad/momentos.js");
  const lugares = ENCUENTROS.lugares;
  assert.ok(lugares.length >= 10);
  assert.equal(new Set(lugares.map(l => l.id)).size, lugares.length, "ids de lugar repetidos");
  // Cada lugar empieza su línea de la Bitácora de otra manera (dos en la misma cueva no se confunden)
  assert.equal(new Set(lugares.map(l => l.tu)).size, lugares.length, "líneas «tu» repetidas");
  for (const l of lugares) {
    assert.ok(l.tu && l.titulo && l.texto && l.porque, l.id);
    assert.ok(l.cajas.length > 0 && l.cajas.every(caja), `${l.id}: cajas`);
    assert.ok((l.desde ?? -Infinity) < (l.hasta ?? Infinity) && (Number.isFinite(l.desde) || Number.isFinite(l.hasta)), `${l.id}: fechas`);
    assert.ok(l.real.texto && l.real.fuente && /\(\d{4}\)/.test(l.real.fuente), `${l.id} sin fuente`);
    assert.ok(l.real.fecha === null || (l.real.fecha.length === 2 && l.real.fecha[0] <= l.real.fecha[1]), `${l.id}: fecha`);
    // Se ofrece desde la fecha real más antigua (un grupo) o hasta la más reciente (otra especie)
    if (l.real.fecha) assert.ok(l.desde === l.real.fecha[0] || l.hasta === l.real.fecha[1], `${l.id}: ventana fuera de su fecha real`);
    assert.ok(l.momento === null || MOMENTOS.LISTA.some(m => m.id === l.momento), `${l.id}: momento`);
    assert.equal(l.opciones.length, 3, l.id);
    assert.equal(new Set(l.opciones.map(o => o.id)).size, 3, l.id);
    for (const o of l.opciones) {
      assert.ok(o.texto && o.detalle && o.etiquetas.length > 0, `${l.id}/${o.id}`);
      assert.ok(o.detalle.length <= 90, `${l.id}/${o.id}: detalle de ${o.detalle.length} caracteres`);
      assert.ok(!o.efecto.mods || o.efecto.duracion > 0, `${l.id}/${o.id}: mods sin duración`);
      if (o.efecto.mods) Efectos.traducir(o.efecto.mods);
      for (const k of Object.keys(o.efecto)) assert.ok(["mods", "duracion", "animo", "saber", "perder"].includes(k), `${l.id}/${o.id}: ${k}`);
    }
  }
  for (const [id, e] of Object.entries(arcaicos.especies)) {
    assert.ok(e.fuente && e.etiquetas.length > 0, `${id} sin fuente o sin etiquetas`);
    Efectos.traducir(e.herencia);
  }
  assert.equal(arcaicos.especies.neandertales.momento, "neandertales");
  // Los textos de los arcaicos son los de Tu pueblo
  const PUEBLO = require("../poblacion/pueblo-datos.js");
  const base = PUEBLO.momentos.find(m => m.id === "encuentro");
  assert.equal(arcaicos.texto, base.texto);
  assert.equal(arcaicos.real.fuente, base.real.fuente);
  // Sin gore en ningún texto
  const textos = [];
  const juntar = x => { if (typeof x === "string") textos.push(x); else if (x && typeof x === "object") Object.values(x).forEach(juntar); };
  juntar(RUTAS); juntar(ENCUENTROS);
  assert.ok(textos.length > 60);
  for (const t of textos) assert.doesNotMatch(t, GORE);
});

test("en el mapa real, las puertas tienen tierra y cada llegada cae entera en la región de su ruta", () => {
  const MUNDO = require("../poblacion/mundo.js");
  const motor = Motor.crear(MUNDO, HISTORIA, { semilla: 1, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const region = motor.celdas.region;
  for (const r of RUTAS) {
    assert.ok(motor.celdasEnCajas([r.puerta]).length > 0, `${r.id}: puerta sin tierra`);
    const llegada = motor.celdasEnCajas(r.llegada);
    assert.ok(llegada.length > 0, `${r.id}: llegada sin tierra`);
    const fuera = Array.from(llegada).filter(i => HISTORIA.regiones[region[i]]?.id !== r.region)
      .map(i => `(${motor.celdas.lat[i]}, ${motor.celdas.lon[i]}) ${HISTORIA.regiones[region[i]]?.id}`);
    assert.deepEqual(fuera, [], `${r.id}: celdas de llegada fuera de ${r.region}`);
  }
  // Llegar a Nueva Guinea también cierra Sahul
  const sahul = rutaPorId.get("sahul");
  assert.ok(motor.celdasEnCajas(sahul.llegada).includes(motor.celdaDe(-5, 141)));
});

test("cada origen tiene al menos 2 rutas que salen de su celda, y las de África llevan a otra puerta sin cerrarse al empezar", () => {
  const MUNDO = require("../poblacion/mundo.js");
  const motor = Motor.crear(MUNDO, HISTORIA, { semilla: 1, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const origenes = HISTORIA.origenes.map(o => motor.celdaDe(o.lat, o.lon));
  HISTORIA.origenes.forEach((o, k) => {
    const desde = RUTAS.filter(r => r.requiere.length === 0 && motor.celdasEnCajas([r.puerta]).includes(origenes[k])).map(r => r.id);
    assert.ok(desde.length >= 2, `${o.nombre}: solo ${desde.join(", ") || "ninguna"}`);
  });
  const africanas = RUTAS.filter(r => r.region === "africa");
  assert.deepEqual(africanas.map(r => r.id), ["costa_norte", "sahara_verde", "nilo", "costa_oriental", "interior_lagos", "cuerno"]);
  for (const r of africanas) {
    const llegada = new Set(motor.celdasEnCajas(r.llegada));
    const siguen = RUTAS.filter(x => x !== r && Array.from(motor.celdasEnCajas([x.puerta])).some(i => llegada.has(i)));
    assert.ok(siguen.length > 0, `${r.id}: su llegada no toca ninguna otra puerta`);
    for (const i of origenes) assert.ok(!llegada.has(i), `${r.id}: un origen cae en su llegada (se cerraría al empezar)`);
  }
  // Las cadenas: del Magreb al Nilo y de ahí al Levante; del sur por la costa al Cuerno y de ahí a Arabia
  const toca = (id, otra) => { const p = new Set(motor.celdasEnCajas([rutaPorId.get(otra).puerta])); return Array.from(motor.celdasEnCajas(rutaPorId.get(id).llegada)).some(i => p.has(i)); };
  assert.ok(toca("costa_norte", "levante"));
  assert.ok(toca("sahara_verde", "nilo"));
  assert.ok(toca("nilo", "levante"));
  assert.ok(toca("costa_oriental", "cuerno"));
  assert.ok(toca("interior_lagos", "cuerno"));
  assert.ok(toca("cuerno", "arabia"));
});

test("en una partida real temprana, cada origen recibe de verdad la oferta de cada ruta que sale de su celda (y los del este y el sur, la de Kabwe)", () => {
  // Que la celda de origen esté en la puerta y fuera de la llegada no basta: si la gente llega a la caja de llegada antes de la
  // primera oferta, la ruta se cierra sin mostrarse. Se juega hasta hace unos 200.000 años, eligiendo siempre «Moverse solo».
  // Kabwe solo se ofrece hasta hace 274.000 años: los pueblos del este y del sur tienen que alcanzarla a tiempo
  const MUNDO = require("../poblacion/mundo.js");
  const Juego = require("../humanidad/juego.js"), Rival = require("../humanidad/rival.js"), Azar = require("../humanidad/azar.js");
  HISTORIA.origenes.forEach((o, origen) => {
    const juego = Juego.crear(MUNDO, HISTORIA, { semilla: 3, origen, dificultad: "normal", presupuestoMs: Infinity });
    const motor = juego.motor(), celda = motor.celdaDe(o.lat, o.lon);
    const suyas = RUTAS.filter(r => r.requiere.length === 0 && motor.celdasEnCajas([r.puerta]).includes(celda)).map(r => r.id);
    const bot = Rival.crear({ semilla: Azar.derivar(3, "bot"), perfil: "equilibrado" });
    const ofrecidas = new Set(), lugares = new Set();
    const decide = dec => {
      if (dec.tipo === "ruta") { dec.opciones.forEach(x => ofrecidas.add(x.id)); return "solo"; }
      if (dec.lugar) lugares.add(dec.lugar);
      const e = juego.estado(), v = x => ({ gente: x.gente, saber: x.saber, animo: x.animo });
      return bot.decidir(dec, { yo: v(e.jugador), otro: v(e.rival), medida: null });
    };
    for (let p = 1; motor.año() < -200000 && juego.avanzarSinReloj({ hasta: p, decide }) !== "fin"; p++);
    assert.ok(suyas.length >= 2, `${o.nombre}: ${suyas}`);
    assert.deepEqual(suyas.filter(id => !ofrecidas.has(id)), [], `${o.nombre}: rutas de su celda que no se ofrecieron (ofrecidas: ${[...ofrecidas]})`);
    if (origen > 0) assert.ok(lugares.has("kabwe"), `${o.nombre}: no se encontró con los de Kabwe (lugares: ${[...lugares]})`);
  });
});

test("en el mapa real, cada lugar de África tiene tierra y Marruecos y Sudáfrica tienen varios a lo largo de la partida", () => {
  const MUNDO = require("../poblacion/mundo.js");
  const motor = Motor.crear(MUNDO, HISTORIA, { semilla: 1, pueblos: [{ origen: 0 }, { origen: 1 }] });
  for (const l of ENCUENTROS.lugares) assert.ok(motor.celdasEnCajas(l.cajas).length > 0, `${l.id}: sin tierra`);
  for (const k of [0, 2]) {
    const o = HISTORIA.origenes[k], i = motor.celdaDe(o.lat, o.lon);
    const cerca = ENCUENTROS.lugares.filter(l => motor.celdasEnCajas(l.cajas).includes(i));
    assert.ok(cerca.length >= 5, `${o.nombre}: ${cerca.map(l => l.id).join(", ")}`);
    // Repartidos: alguno antes de hace 100.000 años, alguno entre 100.000 y 40.000, alguno después
    const años = cerca.map(l => (Number.isFinite(l.desde) ? l.desde : l.hasta));
    assert.ok(años.some(a => a < -100000) && años.some(a => a >= -100000 && a < -40000) && años.some(a => a >= -40000), `${o.nombre}: ${años}`);
  }
});

test("las reglas de ánimo, rutas y encuentros", () => {
  const { animo, rutas, encuentros } = REGLAS_HUMANIDAD;
  for (const [k, v] of Object.entries({ inicial: 60, max: 100, umbral: 20, tras: 40, parte: 0.3, caidaHambre: 0.2, hambre: -10, recupera: 2 }))
    assert.equal(animo[k], v, `animo.${k}`);
  assert.equal(animo.recuperaSeg, 60);
  assert.equal(rutas.reofertaSeg, 60);
  assert.equal(rutas.ofrecer, 3);
  assert.equal(rutas.peso, 6);
  assert.equal(rutas.migracion, 2);
  assert.equal(rutas.animo, -5);
  assert.equal(encuentros.maxRival, 4);
  assert.equal(encuentros.esperaSeg, 90);
});

// --- Rutas ---

test("una ruta se ofrece al llegar a su puerta y trae «Moverse solo»", () => {
  const juego = levante(), { motor } = juego;
  const { rutas } = rutasDe(juego);
  // Fuera de toda puerta, nada
  assert.equal(rutas.revisar(ctxDePrueba({ medida: en(motor, [28, 40]) })), null);
  const ctx = ctxDePrueba({ año: -120000, medida: en(motor, [30, 32]) });
  const dec = rutas.revisar(ctx);
  assert.deepEqual(dec.opciones.map(o => o.id), ["levante", "solo"]);
  assert.equal(dec.tipo, "ruta");
  assert.equal(dec.pueblo, 0);
  assert.equal(dec.id, "ruta-0-1");
  assert.equal(dec.año, -120000);
  assert.ok(dec.titulo && dec.texto);
  const [lev, solo] = dec.opciones;
  assert.equal(lev.texto, rutaPorId.get("levante").nombre);
  assert.ok(lev.detalle.startsWith(rutaPorId.get("levante").detalle));
  assert.ok(lev.condicion && lev.detalle.endsWith(lev.condicion), "la condición va en el detalle");
  assert.deepEqual(lev.etiquetas, ["migrar"]);
  assert.equal(solo.texto, "Moverse solo");
  // Con la oferta abierta, revisar devuelve la misma
  assert.equal(rutas.revisar(ctx), dec);
  // El rival lleva su número
  assert.equal(rutasDe(juego, 1).rutas.revisar(ctx).id, "ruta-1-1");
});

test("Sahul pide canoas", () => {
  // Junto a Sunda: latitudes 2, 0, −2 y longitudes 106…120
  const juego = mundoEn(3, 105, [[0, 110], [-2, 118]]), { motor } = juego;
  const medida = en(motor, [0, 110]);
  assert.equal(rutasDe(juego).rutas.revisar(ctxDePrueba({ medida })), null);
  assert.equal(rutasDe(juego).rutas.revisar(ctxDePrueba({ medida, hechos: new Set(["anzuelos", "aguja"]) })), null);
  const dec = rutasDe(juego).rutas.revisar(ctxDePrueba({ medida, hechos: new Set(["canoas"]) }));
  assert.deepEqual(dec.opciones.map(o => o.id), ["sahul", "solo"]);
});

test("tomar una ruta pone el rumbo y lo quita al vencer", () => {
  const juego = levante(), { motor } = juego;
  const { rutas, efectos, anotado } = rutasDe(juego);
  const ctx = ctxDePrueba({ año: -120000, medida: en(motor, [30, 32]) });
  const dec = rutas.revisar(ctx);
  const r = rutas.elegir(dec.id, "levante");
  const L = rutaPorId.get("levante");
  // El rumbo, la migración y su plazo
  assert.deepEqual(anotado.mods.rumbo, { lat: 33, lon: 38, peso: 6 });
  assert.equal(anotado.mods.migracion, 2);
  assert.equal(anotado.mods.cruce, 1);
  assert.deepEqual(efectos.activos(), [{ id: 1, origen: "ruta:levante", hasta: -115000 }]);
  // Lo que Juego aplica y la tarjeta
  assert.deepEqual(r.consecuencias, [{ tipo: "perder", pueblo: 0, valor: 0.05 }, { tipo: "animo", pueblo: 0, valor: -5 }]);
  assert.equal(r.momento, "salida_africa");
  assert.equal(r.comparacion.tu.año, -120000);
  assert.ok(r.comparacion.tu.texto.includes(L.nombre));
  assert.deepEqual(r.comparacion.real, L.real);
  assert.equal(r.comparacion.porque, L.porque);
  // Tomada, no se vuelve a ofrecer
  assert.equal(rutas.revisar(ctxDePrueba({ año: -100000, medida: en(motor, [30, 32]) })), null);
  // Al vencer, el motor vuelve a no tener rumbo
  efectos.vencer(-115001);
  efectos.sincronizar();
  assert.deepEqual(anotado.mods.rumbo, { lat: 33, lon: 38, peso: 6 });
  efectos.vencer(-115000);
  efectos.sincronizar();
  assert.equal(anotado.mods.rumbo, null);
  assert.equal(anotado.mods.migracion, 1);
  // Arabia trae su cruce de mar
  const arabia = mundoEn(15, 37, [[12, 40], [10, 50]]);
  const ra = rutasDe(arabia);
  const da = ra.rutas.revisar(ctxDePrueba({ medida: en(arabia.motor, [12, 40]) }));
  assert.deepEqual(da.opciones.map(o => o.id), ["arabia", "solo"]);
  ra.rutas.elegir(da.id, "arabia");
  assert.equal(ra.anotado.mods.cruce, 3);
});

test("moverse solo no tiene efecto", () => {
  const juego = levante(), { motor } = juego;
  const { rutas, efectos, anotado } = rutasDe(juego);
  const dec = rutas.revisar(ctxDePrueba({ medida: en(motor, [30, 32]) }));
  const r = rutas.elegir(dec.id, "solo");
  assert.deepEqual(r, { comparacion: null, consecuencias: [], momento: null });
  assert.deepEqual(efectos.activos(), []);
  assert.equal(anotado.mods, null);
  assert.throws(() => rutas.elegir(dec.id, "solo"), /ninguna oferta/);
});

test("una ruta rechazada vuelve tras 60 s de reloj", () => {
  const juego = levante(), { motor } = juego;
  const { rutas } = rutasDe(juego);
  const ctx = año => ctxDePrueba({ año, medida: en(motor, [30, 32]), añosDe: s => s * 100 });
  const dec = rutas.revisar(ctx(-120000));
  rutas.elegir(dec.id, "solo");
  assert.equal(rutas.revisar(ctx(-120000)), null);
  assert.equal(rutas.revisar(ctx(-114001)), null);
  const otra = rutas.revisar(ctx(-114000));
  assert.deepEqual(otra.opciones.map(o => o.id), ["levante", "solo"]);
  assert.equal(otra.id, "ruta-0-2");
});

test("una ruta se cierra al llegar a su destino, aunque no se haya tomado", () => {
  const juego = levante(), { motor } = juego;
  const { rutas } = rutasDe(juego);
  // Una celda en la puerta y otra ya en Siria (su caja de llegada): ya no se ofrece, ni aunque la gente de Siria se vaya
  assert.equal(rutas.revisar(ctxDePrueba({ medida: en(motor, [30, 32], [32, 38]) })), null);
  assert.equal(rutas.revisar(ctxDePrueba({ medida: en(motor, [30, 32]) })), null);
  assert.deepEqual(rutas.estado(), { tomadas: [], llegadas: ["levante", "costa_norte", "nilo"], ofertas: [] });
  // Una oferta abierta cuya ruta se cerró se descarta
  const otras = rutasDe(juego).rutas;
  const dec = otras.revisar(ctxDePrueba({ medida: en(motor, [30, 32]) }));
  assert.ok(dec);
  assert.equal(otras.revisar(ctxDePrueba({ medida: en(motor, [30, 32], [32, 38]) })), null);
  assert.throws(() => otras.elegir(dec.id, "levante"), /ninguna oferta/);
});

test("como mucho 3 rutas a la vez, en el orden del catálogo", () => {
  // Una celda en cada una de cuatro puertas (de mentira: las cajas no tocan la tira)
  const juego = levante(), { motor } = juego;
  const celda = motor.celdaDe(30, 32);
  const puerta = [30, 30, 32, 32];
  const catalogo = ["a", "b", "c", "d"].map(id => ({ ...rutaPorId.get("levante"), id, puerta, llegada: [[-60, -50, 0, 1]] }));
  const { efectos } = efectosQueAnotan(motor, 0);
  const rutas = Rutas.crear(catalogo, { motor, k: 0, historia: juego.historia, efectos });
  const dec = rutas.revisar(ctxDePrueba({ medida: medidaFalsa({ celdas: Int32Array.of(celda) }) }));
  assert.deepEqual(dec.opciones.map(o => o.id), ["a", "b", "c", "solo"]);
  // Tomar una deja fuera a las otras de esa oferta hasta la reoferta, y la cuarta aparece sola
  rutas.elegir(dec.id, "b");
  const dec2 = rutas.revisar(ctxDePrueba({ medida: medidaFalsa({ celdas: Int32Array.of(celda) }) }));
  assert.deepEqual(dec2.opciones.map(o => o.id), ["d", "solo"]);
});

test("la condición cambia con el clima", () => {
  const cond = nivel => {
    const juego = mundoEn(15, 37, [[12, 40], [10, 50]], { nivelMar: [[-1e7, nivel], [3000, nivel]] });
    const dec = rutasDe(juego).rutas.revisar(ctxDePrueba({ medida: en(juego.motor, [12, 40]) }));
    return dec.opciones[0].condicion;
  };
  assert.equal(cond(-80), "El mar está 80 m más bajo que hoy.");
  assert.equal(cond(-35.4), "El mar está 35 m más bajo que hoy.");
  assert.equal(cond(0), "El mar está 0 m más bajo que hoy.");
  // Datos de sí o no: el Sahara húmedo y un puente de tierra
  const sahara = humedo => {
    const juego = levante({ humedos: { cajas: [], tramos: humedo ? [[-1e7, 3000]] : [] } });
    return rutasDe(juego).rutas.revisar(ctxDePrueba({ medida: en(juego.motor, [30, 32]) })).opciones[0].condicion;
  };
  assert.match(sahara(true), /Sahara está verde/);
  assert.match(sahara(false), /Sahara está seco/);
  // Beringia (con ropa cosida): puente abierto con el mar bajo, cerrado con el mar de hoy
  const beringia = nivel => {
    const juego = mundoEn(67, 159, [[64, 164], [62, 172]], { nivelMar: [[-1e7, nivel], [3000, nivel]],
      puentes: [{ id: "beringia", nombre: "Beringia", umbral: -50, bioma: 2, cajas: [[60, 72, 165, 180]] }] });
    return rutasDe(juego).rutas.revisar(ctxDePrueba({ medida: en(juego.motor, [64, 164]), hechos: new Set(["aguja"]) })).opciones[0].condicion;
  };
  assert.equal(beringia(-100), "El puente de Beringia está abierto.");
  assert.equal(beringia(0), "El puente de Beringia está bajo el mar.");
  assert.throws(() => Rutas.crear([{ ...rutaPorId.get("arabia"), condicion: "{magia}" }],
    { motor: levante().motor, k: 0, historia: historiaDePrueba(), efectos: Efectos.crear({ aplicar: () => {} }) }), /magia/);
});

test("las rutas del norte de África solo se ofrecen con el Sahara verde", () => {
  // En el Magreb: latitudes 34, 32, 30 y longitudes −10…4
  const magreb = humedo => mundoEn(35, -11, [[32, -8], [30, 2]], { humedos: { cajas: [], tramos: humedo ? [[-1e7, 3000]] : [] } });
  const seco = magreb(false);
  assert.equal(rutasDe(seco).rutas.revisar(ctxDePrueba({ medida: en(seco.motor, [32, -8]) })), null);
  const verde = magreb(true);
  const dec = rutasDe(verde).rutas.revisar(ctxDePrueba({ medida: en(verde.motor, [32, -8]) }));
  assert.deepEqual(dec.opciones.map(o => o.id), ["costa_norte", "sahara_verde", "solo"]);
  assert.match(dec.opciones[1].condicion, /Sahara está verde/);
  assert.deepEqual(RUTAS.filter(r => r.abre).map(r => [r.id, r.abre]), [["costa_norte", "sahara"], ["sahara_verde", "sahara"]]);
  assert.throws(() => Rutas.crear([{ ...rutaPorId.get("nilo"), abre: "magia" }],
    { motor: seco.motor, k: 0, historia: historiaDePrueba(), efectos: Efectos.crear({ aplicar: () => {} }) }), /magia/);
});

test("elegir con un id viejo o una opción que no existe lanza", () => {
  const juego = levante(), { motor } = juego;
  const { rutas } = rutasDe(juego);
  assert.throws(() => rutas.elegir("ruta-0-1", "levante"), /ninguna oferta/);
  const dec = rutas.revisar(ctxDePrueba({ medida: en(motor, [30, 32]) }));
  assert.throws(() => rutas.elegir(dec.id, "sahul"), /no tiene la opción/);
  assert.throws(() => rutas.elegir("ruta-0-9", "levante"), /no es la oferta abierta/);
});

// --- Encuentros ---

// La tira con los dos pueblos guiados juntos (en −2 y 0) y gente común lejos
function vecinos(catalogo = ENCUENTROS) {
  const historia = historiaDePrueba({ origenes: [{ nombre: "A", lat: 0, lon: -2, personas: 3000 }, { nombre: "B", lat: 0, lon: 0, personas: 3000 },
    { nombre: "C", lat: 0, lon: 8, personas: 3000 }] });
  const motor = Motor.crear(tira(), historia, { semilla: 7, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const e = [0, 1].map(k => efectosQueAnotan(motor, k));
  const conArcaicos = { ...historia, arcaicos: [{ id: "neandertales", nombre: "Neandertales", hito: null, cajas: [] },
    { id: "denisovanos", nombre: "Denisovanos", hito: null, cajas: [] }] };
  const encuentros = Encuentros.crear(catalogo, { motor, historia: conArcaicos, efectos: e.map(x => x.efectos) });
  const m = [0, 1].map(k => Medidas.crear(motor, historia, k).medir());
  return { motor, historia, encuentros, e, m };
}

test("encuentro con arcaicos, una vez por especie", () => {
  const { encuentros, e } = vecinos();
  const ctx = (arcaicoVecino, año = -60000) => ctxDePrueba({ año, medida: medidaFalsa({ arcaicoVecino }) });
  assert.equal(encuentros.revisar(0, ctx(null), null), null);
  const dec = encuentros.revisar(0, ctx("neandertales"), null);
  assert.equal(dec.tipo, "encuentro");
  assert.equal(dec.id, "encuentro-0-1");
  assert.equal(dec.pueblo, 0);
  assert.equal(dec.especie, "neandertales");
  assert.match(dec.titulo, /neandertales/);
  assert.deepEqual(dec.opciones.map(o => o.id), ["evitar", "mezclarse", "competir"]);
  assert.deepEqual(dec.opciones[1].etiquetas, ["frio"]);
  // Abierta, la misma; elegirla deja la herencia para siempre y lo demás 5.000 años
  assert.equal(encuentros.revisar(0, ctx("neandertales"), null), dec);
  const r = encuentros.elegir(dec.id, "mezclarse", { saber: [0, 0] });
  assert.deepEqual(r.consecuencias, []);
  assert.equal(r.momento, "neandertales");
  assert.deepEqual(r.comparacion.real, ENCUENTROS.arcaicos.real);
  assert.deepEqual(e[0].efectos.activos().map(a => [a.origen, a.hasta]), [["encuentro:mezclarse", -55000], ["herencia:neandertales", Infinity]]);
  assert.equal(e[0].anotado.mods.desplaza, 0.5);
  assert.equal(e[0].anotado.mods.aptitud.length, 1);
  assert.equal(e[0].anotado.mods.aptitud[0].valor, 1.15);
  assert.equal(e[1].anotado.mods, null, "el otro pueblo no cambia");
  // La misma especie no vuelve; otra especie sí, y el otro pueblo tiene sus propios encuentros
  assert.equal(encuentros.revisar(0, ctx("neandertales", -40000), null), null);
  const den = encuentros.revisar(0, ctx("denisovanos"), null);
  assert.equal(den.especie, "denisovanos");
  assert.equal(den.id, "encuentro-0-2");
  assert.deepEqual(den.opciones[1].etiquetas, ["crecer"], "la herencia denisovana no es de frío");
  const r2 = encuentros.elegir(den.id, "competir", { saber: [0, 0] });
  assert.deepEqual(r2.consecuencias, [{ tipo: "animo", pueblo: 0, valor: -5 }]);
  assert.equal(r2.momento, null);
  assert.equal(e[0].anotado.mods.perdidaArcaicos, 0.0005);
  assert.equal(encuentros.revisar(1, ctx("neandertales"), null).id, "encuentro-1-1");
  // Evitar: los esquiva y les gana tierra más despacio
  const v = vecinos();
  const d3 = v.encuentros.revisar(0, ctx("denisovanos"), null);
  v.encuentros.elegir(d3.id, "evitar", { saber: [0, 0] });
  assert.equal(v.e[0].anotado.mods.evitaArcaicos, true);
  assert.deepEqual(v.e[0].anotado.mods.aptitud, []);
});

test("presionar suelta gente del otro solo en la frontera", () => {
  const { motor, encuentros, m } = vecinos();
  const ctx = ctxDePrueba({ medida: m[0] });
  const dec = encuentros.revisar(0, ctx, m[1]);
  assert.equal(dec.tipo, "encuentro");
  assert.equal(dec.especie, undefined);
  assert.deepEqual(dec.opciones.map(o => o.id), ["compartir", "comerciar", "evitar", "presionar"]);
  const r = encuentros.elegir(dec.id, "presionar", { saber: [10, 10] });
  const celdas = Int32Array.of(motor.celdaDe(0, 0));
  assert.deepEqual(r.consecuencias, [
    { tipo: "perder", pueblo: 0, valor: 0.05 },
    { tipo: "soltar", pueblo: 1, valor: 0.5, celdas },
    { tipo: "animo", pueblo: 1, valor: -10 }
  ]);
  assert.deepEqual(r.comparacion.real, ENCUENTROS.rival.real);
  // Sin frontera no hay encuentro con el rival
  const lejos = vecinos();
  assert.equal(lejos.encuentros.revisar(0, ctxDePrueba({ medida: medidaFalsa() }), lejos.m[1]), null);
});

test("compartir da a cada uno el 15 % del saber del otro", () => {
  const { encuentros, m } = vecinos();
  const dec = encuentros.revisar(0, ctxDePrueba({ medida: m[0] }), m[1]);
  const r = encuentros.elegir(dec.id, "compartir", { saber: [100, 40] });
  const cerca = (a, b) => Math.abs(a - b) < 1e-12;
  const saber = r.consecuencias.filter(c => c.tipo === "saber");
  assert.equal(saber.length, 2);
  assert.ok(cerca(saber.find(c => c.pueblo === 0).valor, 6));
  assert.ok(cerca(saber.find(c => c.pueblo === 1).valor, 15));
  assert.deepEqual(r.consecuencias.filter(c => c.tipo === "animo"), [{ tipo: "animo", pueblo: 0, valor: 5 }, { tipo: "animo", pueblo: 1, valor: 5 }]);
  // Comerciar: solo tú, con un 5 % de tu saber
  const otro = vecinos();
  const d2 = otro.encuentros.revisar(1, ctxDePrueba({ medida: otro.m[1] }), otro.m[0]);
  assert.equal(d2.id, "encuentro-1-1");
  assert.deepEqual(otro.encuentros.elegir(d2.id, "comerciar", { saber: [100, 40] }).consecuencias,
    [{ tipo: "saber", pueblo: 1, valor: 2 }, { tipo: "animo", pueblo: 1, valor: 10 }]);
  assert.throws(() => otro.encuentros.elegir("encuentro-1-1", "comerciar", { saber: [1, 1] }), /ninguna decisión abierta/);
});

test("como mucho 4 encuentros con el rival en toda la partida, de a uno y separados", () => {
  const { encuentros, m } = vecinos();
  // Un segundo de reloj = 100 años: entre dos encuentros cualesquiera, al menos 9.000 años
  const ctx = (k, año) => ctxDePrueba({ año, medida: m[k] });
  const ver = (k, año) => encuentros.revisar(k, ctx(k, año), m[1 - k]);
  const elegidos = [];
  // El primero, del pueblo 0: mientras está abierto, el pueblo 1 no recibe otro
  const d0 = ver(0, -100000);
  assert.equal(ver(1, -100000), null, "dos abiertos a la vez");
  encuentros.elegir(d0.id, "evitar", { saber: [0, 0] });
  elegidos.push([0, -100000]);
  // Tras «Evitar», la espera es el doble, también para el otro pueblo
  assert.equal(ver(1, -82001), null);
  assert.equal(ver(0, -82001), null);
  // Se alternan: el que mira primero se lo lleva
  for (let año = -82000; año < 0; año += 100) for (const k of [1, 0]) {
    const d = ver(k, año);
    if (!d) continue;
    elegidos.push([k, año]);
    encuentros.elegir(d.id, "comerciar", { saber: [10, 10] });
    assert.equal(ver(1 - k, año + 8999), null, "antes de 90 s, el otro tampoco");
    assert.equal(ver(k, año + 8999), null, "antes de 90 s");
  }
  assert.deepEqual(elegidos, [[0, -100000], [1, -82000], [1, -73000], [1, -64000]]);
  assert.equal(encuentros.estado().rival, 4);
  // Llegado el límite, ninguno de los dos tiene más
  assert.equal(ver(0, 0), null);
  assert.equal(ver(1, 0), null);
});

test("descartar un encuentro con el rival deja abrir otro", () => {
  const { encuentros, m } = vecinos();
  const d = encuentros.revisar(0, ctxDePrueba({ medida: m[0] }), m[1]);
  assert.equal(encuentros.revisar(1, ctxDePrueba({ medida: m[1] }), m[0]), null);
  encuentros.descartar(0);
  assert.throws(() => encuentros.elegir(d.id, "evitar", { saber: [0, 0] }), /ninguna decisión abierta/);
  assert.equal(encuentros.revisar(1, ctxDePrueba({ medida: m[1] }), m[0]).id, "encuentro-1-1");
  assert.equal(encuentros.estado().rival, 2);
});

test("encuentros: los arcaicos van antes que el rival y los errores se avisan", () => {
  const { encuentros, m } = vecinos();
  const medida = { ...m[0], arcaicoVecino: "neandertales" };
  const dec = encuentros.revisar(0, ctxDePrueba({ medida }), m[1]);
  assert.equal(dec.especie, "neandertales");
  assert.throws(() => encuentros.elegir(dec.id, "comerciar", { saber: [0, 0] }), /no tiene la opción/);
  assert.throws(() => encuentros.elegir("encuentro-0-7", "evitar", { saber: [0, 0] }), /ninguna decisión abierta/);
  encuentros.elegir(dec.id, "evitar", { saber: [0, 0] });
  assert.equal(encuentros.revisar(0, ctxDePrueba({ medida }), m[1]).especie, undefined);
  assert.throws(() => Encuentros.crear(ENCUENTROS, { motor: null, historia: historiaDePrueba({ arcaicos: [{ id: "floresiensis", nombre: "Floresiensis", hito: null, cajas: [] }] }),
    efectos: [] }), /floresiensis/);
});

// Blombos, puesto en la punta oeste de la tira (lon −2) entre −100.000 y −50.000
const blombosEnLaTira = () => {
  const base = ENCUENTROS.lugares.find(l => l.id === "blombos");
  return { base, catalogo: { ...ENCUENTROS, lugares: [{ ...base, cajas: [[-1, 1, -3, -1]], desde: -100000, hasta: -50000 }] } };
};

test("un lugar de África se ofrece una vez a cada pueblo, con su gente en la caja y dentro de sus fechas", () => {
  const { base, catalogo } = blombosEnLaTira();
  const { motor, encuentros, e } = vecinos(catalogo);
  const ctx = (año, ...puntos) => ctxDePrueba({ año, medida: en(motor, ...puntos) });
  assert.equal(encuentros.revisar(0, ctx(-120000, [0, -2]), null), null, "antes de su fecha");
  assert.equal(encuentros.revisar(0, ctx(-90000, [0, 4]), null), null, "fuera de su caja");
  const dec = encuentros.revisar(0, ctx(-90000, [0, 4], [0, -2]), null);
  assert.equal(dec.tipo, "encuentro");
  assert.equal(dec.lugar, "blombos");
  assert.equal(dec.especie, undefined);
  assert.equal(dec.titulo, base.titulo);
  assert.equal(dec.texto, base.texto);
  assert.deepEqual(dec.opciones.map(o => o.id), base.opciones.map(o => o.id));
  assert.deepEqual(dec.opciones.map(o => o.etiquetas), base.opciones.map(o => o.etiquetas));
  assert.equal(encuentros.revisar(0, ctx(-90000, [0, -2]), null), dec, "abierta, la misma");
  // Elegir: sus mods por su duración y sus consecuencias, solo para quien elige
  const o = base.opciones.find(x => x.efecto.mods);
  const r = encuentros.elegir(dec.id, o.id, { saber: [200, 50] });
  assert.deepEqual(e[0].efectos.activos().map(a => [a.origen, a.hasta]), [[`lugar:blombos:${o.id}`, -90000 + o.efecto.duracion]]);
  assert.equal(e[1].anotado.mods, null, "el otro pueblo no cambia");
  const esperadas = [];
  if (o.efecto.saber) esperadas.push({ tipo: "saber", pueblo: 0, valor: o.efecto.saber * 200 });
  if (o.efecto.perder) esperadas.push({ tipo: "perder", pueblo: 0, valor: o.efecto.perder });
  if (o.efecto.animo) esperadas.push({ tipo: "animo", pueblo: 0, valor: o.efecto.animo });
  assert.deepEqual(r.consecuencias, esperadas);
  assert.deepEqual(r.comparacion.real, base.real);
  assert.equal(r.comparacion.porque, base.porque);
  assert.equal(r.comparacion.tu.texto, `${base.tu}, tu pueblo eligió: ${o.texto}.`);
  assert.equal(r.momento, base.momento);
  // Una vez por pueblo: el otro tiene el suyo
  assert.equal(encuentros.revisar(0, ctx(-80000, [0, -2]), null), null);
  assert.deepEqual(encuentros.estado().pueblos.map(p => p.lugares), [["blombos"], []]);
  assert.equal(encuentros.revisar(1, ctx(-80000, [0, -2]), null).id, "encuentro-1-1");
  // Pasada su fecha, ya no
  const tarde = vecinos(catalogo);
  assert.equal(tarde.encuentros.revisar(0, ctx(-40000, [0, -2]), null), null);
  // Una opción sin mods no deja efectos
  const otra = vecinos(catalogo), sinMods = base.opciones.find(x => !x.efecto.mods);
  const d2 = otra.encuentros.revisar(0, ctx(-90000, [0, -2]), null);
  otra.encuentros.elegir(d2.id, sinMods.id, { saber: [100, 0] });
  assert.deepEqual(otra.e[0].efectos.activos(), []);
});

test("encuentros: los arcaicos van antes que los lugares, y los lugares antes que el rival", () => {
  const { catalogo } = blombosEnLaTira();
  const { motor, encuentros, m } = vecinos(catalogo);
  const medida = { ...m[0], celdas: Int32Array.of(motor.celdaDe(0, -2)), arcaicoVecino: "neandertales" };
  const ctx = ctxDePrueba({ año: -90000, medida });
  const d1 = encuentros.revisar(0, ctx, m[1]);
  assert.equal(d1.especie, "neandertales");
  encuentros.elegir(d1.id, "evitar", { saber: [0, 0] });
  const d2 = encuentros.revisar(0, ctx, m[1]);
  assert.equal(d2.lugar, "blombos");
  encuentros.elegir(d2.id, d2.opciones[0].id, { saber: [0, 0] });
  const d3 = encuentros.revisar(0, ctx, m[1]);
  assert.ok(d3 && !d3.especie && !d3.lugar, "después, el rival");
  assert.equal(encuentros.estado().rival, 1);
  // Sin motor no se pueden mirar las cajas de los lugares
  assert.throws(() => Encuentros.crear(ENCUENTROS, { historia: HISTORIA, efectos: [] }), /motor/);
});

// --- Ánimo ---

test("el ánimo baja con el hambre, se recupera y divide al pueblo bajo 20", () => {
  const animo = Animo.crear(REGLAS_HUMANIDAD.animo);
  assert.equal(animo.valor(), 60);
  const ctx = año => ctxDePrueba({ año, añosDe: s => s * 100 });
  // El hambre mira la herencia (la gente de su linaje)
  const gente = herencia => medidaFalsa({ herencia });
  assert.deepEqual(animo.revisar(gente(1000), ctx(-100000)), { dividido: false });
  // Sube la herencia: el máximo sube con ella. Una caída del 20 % desde ahí cuesta 10
  animo.revisar(gente(2000), ctx(-100000));
  animo.revisar(gente(1700), ctx(-100000));
  assert.equal(animo.valor(), 60);
  animo.revisar(gente(1600), ctx(-100000));
  assert.equal(animo.valor(), 50);
  // Otra caída del 20 %, ahora desde 1600
  animo.revisar(gente(1300), ctx(-100000));
  assert.equal(animo.valor(), 50);
  animo.revisar(gente(1280), ctx(-100000));
  assert.equal(animo.valor(), 40);
  // Una caída grande de golpe cuenta varias veces (1280 → 600: 0,8³ = 0,512): 40 − 30 = 10, bajo 20, así que el pueblo se
  // divide y el ánimo vuelve a 40
  assert.deepEqual(animo.revisar(gente(600), ctx(-100000)), { dividido: true });
  assert.equal(animo.valor(), 40);
  // Recupera 2 por minuto de reloj (6.000 años aquí), en pasos de cualquier tamaño
  animo.cambiar(-10);
  assert.equal(animo.valor(), 30);
  animo.revisar(gente(600), ctx(-97000));
  assert.equal(animo.valor(), 30);
  animo.revisar(gente(600), ctx(-94000));
  assert.equal(animo.valor(), 32);
  animo.revisar(gente(600), ctx(-70000));
  assert.equal(animo.valor(), 40);
  // Hasta 60, no más
  animo.revisar(gente(600), ctx(0));
  assert.equal(animo.valor(), 60);
  animo.cambiar(30);
  animo.revisar(gente(600), ctx(60000));
  assert.equal(animo.valor(), 90);
  // Entre 0 y el máximo
  animo.cambiar(50);
  assert.equal(animo.valor(), 100);
  // Bajo 20: el pueblo se divide y el ánimo vuelve a 40
  animo.cambiar(-81);
  assert.equal(animo.valor(), 19);
  assert.deepEqual(animo.revisar(gente(600), ctx(60000)), { dividido: true });
  assert.equal(animo.valor(), 40);
  assert.deepEqual(animo.revisar(gente(600), ctx(60000)), { dividido: false });
  animo.cambiar(-100);
  assert.equal(animo.valor(), 0);
  // La parte que se va al dividirse sigue en su linaje (la herencia no baja): no es hambre…
  const a3 = Animo.crear(REGLAS_HUMANIDAD.animo);
  a3.revisar(gente(1000), ctx(0));
  a3.cambiar(-41);
  assert.deepEqual(a3.revisar(gente(1000), ctx(0)), { dividido: true });
  assert.deepEqual(a3.revisar(gente(1000), ctx(0)), { dividido: false });
  assert.equal(a3.valor(), 40);
  // …pero una caída del 20 % de la herencia, sí
  a3.revisar(gente(800), ctx(0));
  assert.equal(a3.valor(), 30);
  // Los suyos que se asimilan a la gente común no son hambre: baja su gente (total), no su herencia
  const a4 = Animo.crear(REGLAS_HUMANIDAD.animo);
  a4.revisar(medidaFalsa({ total: 300000, herencia: 300000 }), ctx(0));
  a4.revisar(medidaFalsa({ total: 9000, herencia: 280000 }), ctx(0));
  assert.equal(a4.valor(), 60);
  // Exactamente en 20 no se divide; sin gente no cuenta caídas
  const a2 = Animo.crear(REGLAS_HUMANIDAD);
  a2.cambiar(-40);
  assert.deepEqual(a2.revisar(gente(0), ctx(0)), { dividido: false });
  assert.equal(a2.valor(), 20);
  assert.throws(() => a2.cambiar(NaN), /inválido/);
});
