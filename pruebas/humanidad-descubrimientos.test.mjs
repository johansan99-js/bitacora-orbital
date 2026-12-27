// «Humanidad»: azar con semilla, medidas de cada pueblo y árbol de descubrimientos.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require, mundoDePrueba, historiaDePrueba, SIN_AZAR, dosPueblos, efectosDe, medidaFalsa, ctxDePrueba } from "./humanidad-ayuda.mjs";
const Motor = require("../poblacion/motor.js");
const Efectos = require("../poblacion/efectos.js");
const Azar = require("../humanidad/azar.js");
const Medidas = require("../humanidad/medidas.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");
const Descubrimientos = require("../humanidad/descubrimientos.js");
const { AGRICULTURA, CIUDADES } = Motor.INNOVACION;
const { TUNDRA, HIELO } = Motor.BIOMA;
const NODOS = DESCUBRIMIENTOS.nodos;
const porId = new Map(NODOS.map(n => [n.id, n]));

// Un árbol para el pueblo k de un motor de prueba (con sus efectos, que se devuelven aparte)
function arbol(k = 0, { motor, historia } = dosPueblos(), efectos = efectosDe(motor, k)) {
  return { d: Descubrimientos.crear(DESCUBRIMIENTOS, { motor, k, historia, efectos }), efectos, motor, historia };
}
// Elige la opción (o la primera) de la oferta `dec` (o de una nueva) y le da justo el saber que cuesta; devuelve lo que dio avanzar
function completar(d, ctx, opcion = null, dec = d.revisar(ctx)) {
  assert.ok(dec, "no hubo oferta");
  d.elegir(dec.id, opcion ?? dec.opciones[0].id);
  return d.avanzar(d.estado().investigando.costo, ctx);
}
// Completa descubrimientos (el pedido si se ofrece; si no, el primero de cada oferta) hasta tener `id`
function completarHasta(d, id, ctx) {
  for (let n = 0; n < NODOS.length && !d.estado().hechos.some(h => h.id === id); n++) {
    const dec = d.revisar(ctx);
    assert.ok(dec, `no se llegó a ${id}`);
    completar(d, ctx, dec.opciones.some(o => o.id === id) ? id : null, dec);
  }
  assert.ok(d.estado().hechos.some(h => h.id === id), `no se llegó a ${id}`);
}
const disponibles = (hechos, año) => NODOS.filter(n => !hechos.has(n.id) && n.requiere.every(r => hechos.has(r)) && año >= (n.desde ?? -Infinity));

// --- Azar ---

test("Azar.derivar da flujos distintos y repetibles", () => {
  const flujos = ["ia-origen", "rival", "catastrofes", "bot"].map(n => Azar.derivar(12345, n));
  assert.equal(new Set(flujos).size, 4);
  for (const s of flujos) assert.ok(Number.isInteger(s) && s >= 0 && s < 2 ** 32);
  assert.deepEqual(["ia-origen", "rival", "catastrofes", "bot"].map(n => Azar.derivar(12345, n)), flujos);
  assert.notEqual(Azar.derivar(12346, "rival"), Azar.derivar(12345, "rival"));
  const tirar = s => { const r = Azar.crear(s); return Array.from({ length: 50 }, r); };
  assert.deepEqual(tirar(flujos[1]), tirar(flujos[1]));
  assert.notDeepEqual(tirar(flujos[1]), tirar(flujos[2]));
  const muestra = tirar(99).concat(tirar(0));
  for (const x of muestra) assert.ok(x >= 0 && x < 1);
  const media = muestra.reduce((a, b) => a + b, 0) / muestra.length;
  assert.ok(media > 0.35 && media < 0.65, `media ${media}`);
});

// --- Medidas ---

// Cinco filas de 13 celdas: tierra con mar alrededor; la fila de arriba (46°) es fría
const mundoMedidas = () => mundoDePrueba(["0000000000000", "0444444444440", "0444444444440", "0444444444440", "0000000000000"],
  { latNorte: 49, lonOeste: -13 });
const historiaMedidas = (origenes, extra = {}) => historiaDePrueba({
  regiones: [{ id: "oeste", nombre: "Oeste", hito: null, cajas: [[-90, 90, -180, -1]] }, { id: "este", nombre: "Este", hito: null, cajas: [[-90, 90, 1, 180]] }],
  origenes: origenes.map(([lat, lon, personas], k) => ({ nombre: `O${k}`, lat, lon, personas })), ...extra });

test("medir cuenta tus celdas, tu gente y sus fracciones como contándolas a mano", () => {
  const historia = historiaMedidas([[46, -6, 3000], [44, 6, 3000], [44, 0, 3000]]);
  const motor = Motor.crear(mundoMedidas(), historia, { semilla: 3, params: { ...SIN_AZAR, exploracion: 0.01 }, pueblos: [{ origen: 0 }, { origen: 1 }] });
  motor.avanzar(4000);
  const c = motor.celdas, pob = c.poblacion, [p0] = motor.pueblos();
  // Algunas de sus celdas son agrícolas (el mundo de prueba no cultiva solo)
  const suyas = Array.from(c.tierra).filter(i => p0.tuyos[i] > 0.5 * pob[i]);
  assert.ok(suyas.length >= 3, `solo ${suyas.length} celdas`);
  for (const i of suyas.slice(0, 2)) c.innovaciones[i] |= AGRICULTURA;
  const m = Medidas.crear(motor, historia, 0).medir();
  // A mano, sobre todas las celdas de tierra
  let total = 0, costa = 0, fria = 0, agricolas = 0, densidadMax = 0;
  for (const i of c.tierra) {
    const t = p0.tuyos[i];
    if (!(t > 0)) continue;
    total += t;
    if (c.costa[i]) costa += t;
    if (Math.abs(c.lat[i]) >= 45 || c.bioma[i] === TUNDRA || c.bioma[i] === HIELO) fria += t;
    if (c.innovaciones[i] & AGRICULTURA) {
      agricolas += t;
      if (t > 0.5 * pob[i]) densidadMax = Math.max(densidadMax, pob[i] / c.area[i]);
    }
  }
  const cerca = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  assert.ok(cerca(m.total, total) && cerca(m.total, p0.total()), `total ${m.total} vs ${total}`);
  // La herencia es la del motor (linaje × gente en todas las celdas), y no menos que los suyos
  assert.ok(cerca(m.herencia, p0.herencia()) && m.herencia >= m.total * (1 - 1e-6), `herencia ${m.herencia} vs ${p0.herencia()}`);
  assert.deepEqual(Array.from(m.celdas).sort((a, b) => a - b), suyas.sort((a, b) => a - b));
  assert.equal(m.nCeldas, suyas.length);
  assert.ok(cerca(m.costa, costa / total) && m.costa > 0 && m.costa < 1, `costa ${m.costa}`);
  assert.ok(cerca(m.fria, fria / total) && m.fria > 0 && m.fria < 1, `fría ${m.fria}`);
  assert.ok(cerca(m.agricolas, agricolas) && m.agricolas > 0);
  assert.ok(cerca(m.densidadMax, densidadMax) && m.densidadMax > 0);
});

test("medir: densidad agrícola, regiones que recuerda y sin gente", () => {
  const historia = historiaMedidas([[44, -6, 3000], [44, 6, 3000]]);
  const motor = Motor.crear(mundoMedidas(), historia, { semilla: 3, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const medidas = Medidas.crear(motor, historia, 0), i = motor.celdaDe(44, -6);
  let m = medidas.medir();
  assert.equal(m.total, 3000);
  assert.deepEqual(Array.from(m.celdas), [i]);
  assert.deepEqual([...m.regiones], ["oeste"]);
  assert.equal(m.costa, 0);
  assert.equal(m.fria, 0);
  assert.equal(m.agricolas, 0);
  assert.equal(m.densidadMax, 0);
  motor.celdas.innovaciones[i] |= AGRICULTURA;
  m = medidas.medir();
  assert.equal(m.agricolas, 3000);
  assert.equal(m.densidadMax, 3000 / motor.celdas.area[i]);
  // Sin gente: nada que medir, pero las regiones donde estuvo se recuerdan
  motor.perderPueblo(1, 0);
  m = medidas.medir();
  assert.equal(m.total, 0);
  assert.equal(m.nCeldas, 0);
  assert.equal(m.costa, 0);
  assert.equal(m.fria, 0);
  assert.deepEqual([...m.regiones], ["oeste"]);
  assert.deepEqual([...Medidas.crear(motor, historia, 1).medir().regiones], ["este"]);
});

test("medir: arcaicos en o junto a tus celdas", () => {
  const arcaicos = [{ id: "neandertales", nombre: "Neandertales", hito: null, cajas: [[45, 47, -13, -3]] }];
  const historia = historiaMedidas([[44, -6, 3000], [44, 6, 3000]], { arcaicos });
  const motor = Motor.crear(mundoMedidas(), historia, { semilla: 3, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  assert.ok(motor.celdas.arcaicos[motor.celdaDe(46, -6)] > 0, "los arcaicos no ocupan su caja");
  assert.equal(Medidas.crear(motor, historia, 0).medir().arcaicoVecino, "neandertales");
  assert.equal(Medidas.crear(motor, historia, 1).medir().arcaicoVecino, null);
});

test("fronteraCon da tus celdas junto a las del otro", () => {
  const juntos = historiaMedidas([[44, -2, 3000], [44, 0, 3000]]);
  const motor = Motor.crear(mundoMedidas(), juntos, { semilla: 3, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const m0 = Medidas.crear(motor, juntos, 0).medir(), m1 = Medidas.crear(motor, juntos, 1).medir();
  assert.deepEqual(Array.from(m0.fronteraCon(m1)), [motor.celdaDe(44, -2)]);
  assert.deepEqual(Array.from(m1.fronteraCon(m0)), [motor.celdaDe(44, 0)]);
  const lejos = historiaMedidas([[44, -8, 3000], [44, 8, 3000]]);
  const m2 = Motor.crear(mundoMedidas(), lejos, { semilla: 3, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
  const a = Medidas.crear(m2, lejos, 0).medir(), b = Medidas.crear(m2, lejos, 1).medir();
  assert.equal(a.fronteraCon(b).length, 0);
});

// --- Catálogo ---

test("el catálogo es válido", () => {
  const ids = NODOS.map(n => n.id);
  assert.equal(new Set(ids).size, ids.length, "ids repetidos");
  assert.ok(NODOS.length >= 18 && NODOS.length <= 22, `${NODOS.length} nodos`);
  const ETIQUETAS = new Set(["crecer", "saber", "animo", "migrar", "mar", "frio", "ciudad"]);
  for (const n of NODOS) {
    for (const r of n.requiere) assert.ok(porId.has(r), `${n.id} requiere ${r}, que no existe`);
    assert.ok(n.nombre && n.texto && n.porque, n.id);
    assert.ok(n.texto.length <= 90, `${n.id}: texto de ${n.texto.length} caracteres`);
    assert.ok(n.costo > 0, n.id);
    assert.ok(n.real && n.real.texto && typeof n.real.fuente === "string" && n.real.fuente.length > 0, `${n.id} sin fuente`);
    assert.ok(n.real.fecha === null || (n.real.fecha.length === 2 && n.real.fecha[0] <= n.real.fecha[1]), `${n.id}: fecha`);
    assert.ok(n.etiquetas.length > 0 && n.etiquetas.every(e => ETIQUETAS.has(e)), `${n.id}: etiquetas`);
    assert.ok(n.efecto && Object.keys(n.efecto).length > 0, `${n.id} sin efecto`);
    if (n.efecto.mods) Efectos.traducir(n.efecto.mods);
    if (n.efecto.desbloquea) Efectos.bits(n.efecto.desbloquea);
  }
  // Sin ciclos: se pueden ordenar de modo que cada uno venga después de lo que requiere
  const hechos = new Set();
  for (let cambio = true; cambio;) {
    cambio = false;
    for (const n of NODOS) if (!hechos.has(n.id) && n.requiere.every(r => hechos.has(r))) { hechos.add(n.id); cambio = true; }
  }
  assert.equal(hechos.size, NODOS.length, "hay un ciclo");
  assert.deepEqual(NODOS.filter(n => n.efecto.fin).map(n => n.id), ["ciudad"]);
  assert.equal(NODOS.filter(n => n.efecto.maravilla).length, 1);
  assert.deepEqual(DESCUBRIMIENTOS.reglas.bloqueoInicial, ["AGRICULTURA", "CIUDADES", "INDUSTRIA"]);
  assert.equal(DESCUBRIMIENTOS.reglas.ofrecer, 3);
  assert.ok(DESCUBRIMIENTOS.reglas.escala > 0);
  // La ruta recolectora (sin cultivo) llega a las aldeas y a Göbekli Tepe
  const sinCultivo = id => !porId.get(id).requiere.some(r => r === "cultivo" || !sinCultivo(r));
  assert.ok(sinCultivo("aldea") && sinCultivo("gobekli"));
});

test("los textos no tienen gore", () => {
  const textos = [];
  const juntar = x => { if (typeof x === "string") textos.push(x); else if (x && typeof x === "object") Object.values(x).forEach(juntar); };
  juntar(DESCUBRIMIENTOS);
  assert.ok(textos.length > 100);
  for (const t of textos) assert.doesNotMatch(t, /sangr|masacr|matanz|cadáver|degoll|tortur/i);
});

// --- Árbol ---

test("la primera oferta es fuego, hachas y lanzas", () => {
  const { d } = arbol();
  const dec = d.revisar(ctxDePrueba({ año: -298000 }));
  assert.deepEqual(dec.opciones.map(o => o.id), ["fuego", "hachas", "lanzas"]);
  assert.equal(dec.tipo, "descubrir");
  assert.equal(dec.pueblo, 0);
  assert.equal(dec.id, "descubrir-0-1");
  assert.equal(dec.año, -298000);
  assert.ok(dec.titulo && dec.texto);
  for (const o of dec.opciones) assert.ok(o.texto && o.detalle && o.etiquetas.length > 0);
  assert.deepEqual(d.estado().ofertas, ["fuego", "hachas", "lanzas"]);
  // Con una oferta abierta, revisar devuelve la misma (con su id), y se puede elegir con ella
  const otra = d.revisar(ctxDePrueba({ año: -297000 }));
  assert.equal(otra, dec);
  assert.equal(otra.id, "descubrir-0-1");
  assert.deepEqual(d.estado().ofertas, ["fuego", "hachas", "lanzas"]);
  d.elegir(otra.id, "hachas");
  assert.equal(d.estado().investigando.id, "hachas");
  // Las del rival llevan su número
  assert.equal(arbol(1).d.revisar(ctxDePrueba()).id, "descubrir-1-1");
});

test("cada oferta tiene 2 o 3 opciones mientras queden 2 o más disponibles", () => {
  const { d, motor } = arbol();
  const ctx = ctxDePrueba({ año: -3000, medida: medidaFalsa({ densidadMax: motor.params().densidadCiudad * 2 }) });
  const hechos = new Set();
  for (;;) {
    const dec = d.revisar(ctx);
    const quedan = disponibles(hechos, ctx.año);
    if (!dec) { assert.equal(quedan.length, 0); break; }
    if (quedan.length >= 2) assert.ok(dec.opciones.length >= 2 && dec.opciones.length <= 3, `${dec.opciones.length} opciones con ${quedan.length}`);
    // Las más baratas primero, y a igual costo en el orden del catálogo
    const orden = quedan.slice().sort((a, b) => a.costo - b.costo || NODOS.indexOf(a) - NODOS.indexOf(b)).slice(0, 3).map(n => n.id);
    assert.deepEqual(dec.opciones.map(o => o.id), orden);
    d.elegir(dec.id, dec.opciones[0].id);
    const r = d.avanzar(porId.get(dec.opciones[0].id).costo, ctx);
    assert.equal(r.completado, dec.opciones[0].id);
    hechos.add(r.completado);
  }
  assert.equal(hechos.size, NODOS.length);
});

test("elegir no gasta; completar gasta el costo exacto y aplica el efecto", () => {
  const { d, efectos } = arbol();
  const ctx = ctxDePrueba({ año: -297000 });
  // Sin investigación, el saber se junta
  assert.equal(d.avanzar(7, ctx), null);
  const dec = d.revisar(ctx);
  assert.deepEqual(d.elegir(dec.id, "fuego").opcion, { id: "fuego", texto: porId.get("fuego").nombre });
  assert.deepEqual(d.estado().investigando, { id: "fuego", costo: 20, progreso: 7 / 20 });
  assert.equal(d.estado().saber, 7);
  assert.deepEqual(d.estado().ofertas, []);
  assert.equal(d.revisar(ctx), null, "con una investigación en curso no hay oferta");
  assert.ok(!efectos.activos().some(a => a.origen === "desc:fuego"));
  const r = d.avanzar(18, ctx);
  assert.equal(r.completado, "fuego");
  assert.equal(r.fin, false);
  assert.equal(d.estado().saber, 5);
  assert.equal(d.estado().investigando, null);
  assert.deepEqual(d.estado().hechos, [{ id: "fuego", año: -297000 }]);
  assert.ok(efectos.activos().some(a => a.origen === "desc:fuego"));
  assert.deepEqual(r.consecuencias, [{ tipo: "animo", pueblo: 0, valor: 5 }]);
  // La tarjeta «Tú / La historia real / Por qué»
  const f = porId.get("fuego");
  assert.equal(r.comparacion.tu.año, -297000);
  assert.ok(r.comparacion.tu.texto.includes(f.nombre));
  assert.deepEqual(r.comparacion.real, f.real);
  assert.equal(r.comparacion.porque, f.porque);
  assert.match(f.real.texto, /antes de nuestra especie/);
  // Sin llegar al costo no se completa, y un descubrimiento con números del juego los suma a los efectos
  const dec2 = d.revisar(ctx);
  d.elegir(dec2.id, "hachas");
  assert.equal(d.avanzar(14, ctx), null);
  assert.equal(d.estado().investigando.progreso, 19 / 20);
  assert.equal(efectos.extra("saber"), 1);
  assert.equal(d.avanzar(1, ctx).completado, "hachas");
  assert.equal(d.estado().saber, 0);
  assert.equal(efectos.extra("saber"), porId.get("hachas").efecto.extras.saber);
});

test("gastar saber no toca el saber del motor", () => {
  // Los efectos no llegan al motor (aplicar no hace nada): así solo se prueba que gastar el contador no lo cambia
  const sinMotor = () => Efectos.crear({ aplicar: () => {}, bloqueoBase: Efectos.bits(DESCUBRIMIENTOS.reglas.bloqueoInicial) });
  const a = dosPueblos(), b = dosPueblos();
  const { d } = arbol(0, b, sinMotor());
  const pb = b.motor.pueblos()[0];
  let antes = 0;
  for (let s = 0; s < 100; s++) {
    a.motor.avanzar(100); b.motor.avanzar(100);
    const ctx = ctxDePrueba({ año: b.motor.año() });
    // Mucho saber por unidad, para completar varios en una partida corta
    d.avanzar((pb.saberGanado() - antes) * 1e4, ctx);
    antes = pb.saberGanado();
    const dec = d.revisar(ctx);
    if (dec) d.elegir(dec.id, dec.opciones[0].id);
  }
  assert.ok(d.estado().hechos.length >= 3, `solo ${d.estado().hechos.length} descubrimientos`);
  const bytes = m => Buffer.from(m.celdas.saberRecolector.buffer).toString("hex");
  assert.equal(bytes(b.motor), bytes(a.motor));
  assert.equal(pb.saberGanado(), a.motor.pueblos()[0].saberGanado());
});

test("cultivo desbloquea la agricultura solo para ese pueblo", () => {
  const juego = dosPueblos();
  const e0 = efectosDe(juego.motor, 0), e1 = efectosDe(juego.motor, 1);
  const { d } = arbol(0, juego, e0);
  arbol(1, juego, e1);
  assert.ok(e0.bloqueo() & AGRICULTURA && e1.bloqueo() & AGRICULTURA);
  // Se ofrece antes del Holoceno (el motor da el bit desde historia.holoceno), pero no antes de su `desde`
  const ctx = ctxDePrueba({ año: -11000 });
  completarHasta(d, "cultivo", ctx);
  assert.equal(e0.bloqueo() & AGRICULTURA, 0);
  assert.ok(e0.bloqueo() & CIUDADES, "la ciudad sigue bloqueada");
  assert.ok(e1.bloqueo() & AGRICULTURA, "el otro pueblo sigue bloqueado");
  // Antes de su `desde`, el cultivo no aparece aunque esté todo lo que requiere
  const temprano = arbol();
  const ctxT = ctxDePrueba({ año: -20000 });
  completarHasta(temprano.d, "molienda", ctxT);
  for (let dec; (dec = temprano.d.revisar(ctxT));) {
    assert.ok(!dec.opciones.some(o => o.id === "cultivo" || o.id === "aldea"));
    completar(temprano.d, ctxT, null, dec);
  }
});

test("la ciudad solo se ofrece con densidad y termina la partida", () => {
  const { d, motor } = arbol();
  const umbral = motor.params().densidadCiudad;
  const ctx = ctxDePrueba({ año: -3000, medida: medidaFalsa({ densidadMax: umbral }) });
  // Sin densidad (en el umbral no alcanza) se termina todo lo demás y la ciudad nunca aparece
  for (let dec; (dec = d.revisar(ctx));) {
    assert.ok(!dec.opciones.some(o => o.id === "ciudad"));
    assert.equal(completar(d, ctx, null, dec).fin, false);
  }
  assert.ok(d.estado().hechos.some(h => h.id === "riego"));
  assert.equal(d.estado().hechos.length, NODOS.length - 1);
  const denso = ctxDePrueba({ año: -3000, medida: medidaFalsa({ densidadMax: umbral * 1.01 }) });
  const dec = d.revisar(denso);
  assert.deepEqual(dec.opciones.map(o => o.id), ["ciudad"]);
  d.elegir(dec.id, "ciudad");
  const r = d.avanzar(porId.get("ciudad").costo, denso);
  assert.equal(r.completado, "ciudad");
  assert.equal(r.fin, true);
  assert.equal(d.revisar(denso), null);
});

test("una oferta cuya opción dejó de estar disponible se rehace", () => {
  const { d, motor } = arbol();
  const umbral = motor.params().densidadCiudad;
  const ralo = ctxDePrueba({ año: -3000, medida: medidaFalsa({ densidadMax: 0 }) });
  const denso = ctxDePrueba({ año: -3000, medida: medidaFalsa({ densidadMax: umbral * 2 }) });
  for (let dec; (dec = d.revisar(ralo));) completar(d, ralo, null, dec);
  const conCiudad = d.revisar(denso);
  assert.deepEqual(conCiudad.opciones.map(o => o.id), ["ciudad"]);
  assert.equal(d.revisar(denso), conCiudad);
  // La densidad bajó: la oferta se descarta (no queda nada que ofrecer) y su id ya no sirve
  assert.equal(d.revisar(ralo), null);
  assert.deepEqual(d.estado().ofertas, []);
  assert.throws(() => d.elegir(conCiudad.id, "ciudad"), /ninguna oferta/);
  // Vuelve la densidad: otra oferta, con otro id
  const nueva = d.revisar(denso);
  assert.deepEqual(nueva.opciones.map(o => o.id), ["ciudad"]);
  assert.notEqual(nueva.id, conCiudad.id);
  assert.throws(() => d.elegir(conCiudad.id, "ciudad"), /no es la oferta abierta/);
  d.elegir(nueva.id, "ciudad");
  assert.equal(d.avanzar(porId.get("ciudad").costo, denso).fin, true);
});

test("elegir con un id viejo o una opción que no existe lanza", () => {
  const { d } = arbol();
  const ctx = ctxDePrueba();
  assert.throws(() => d.elegir("descubrir-0-1", "fuego"), /ninguna oferta/);
  const dec = d.revisar(ctx);
  assert.throws(() => d.elegir(dec.id, "magia"), /no tiene la opción/);
  assert.throws(() => d.elegir(dec.id, "ciudad"), /no tiene la opción/);
  assert.throws(() => d.elegir("descubrir-0-9", "fuego"), /no es la oferta abierta/);
  d.elegir(dec.id, "lanzas");
  assert.throws(() => d.elegir(dec.id, "fuego"), /ninguna oferta/);
  d.avanzar(20, ctx);
  const dec2 = d.revisar(ctx);
  assert.equal(dec2.id, "descubrir-0-2");
  assert.throws(() => d.elegir(dec.id, "fuego"), /no es la oferta abierta/);
  assert.throws(() => d.avanzar(-1, ctx), /Saber inválido/);
});

test("restar quita saber sin bajar de cero ni completar nada", () => {
  const { d } = arbol();
  const ctx = ctxDePrueba();
  d.avanzar(10, ctx);
  assert.equal(d.restar(4), 6);
  assert.equal(d.estado().saber, 6);
  assert.equal(d.restar(100), 0, "nunca por debajo de cero");
  assert.equal(d.estado().saber, 0);
  assert.equal(d.restar(0), 0);
  assert.throws(() => d.restar(-1), /Saber inválido/);
  assert.throws(() => d.restar(NaN), /Saber inválido/);
});
