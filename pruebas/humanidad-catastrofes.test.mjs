// «Humanidad»: catástrofes con aviso, probabilidad visible y preparación.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require, dosPueblos, efectosDe, medidaFalsa, ctxDePrueba, historiaDePrueba, mundoDePrueba, SIN_AZAR } from "./humanidad-ayuda.mjs";
const Motor = require("../poblacion/motor.js");
import { huella } from "./ayuda.mjs";
const Azar = require("../humanidad/azar.js");
const HISTORIA = require("../poblacion/datos.js");
const CATASTROFES = require("../humanidad/datos/catastrofes.js");
const REGLAS_HUMANIDAD = require("../humanidad/datos/reglas.js");
const Catastrofes = require("../humanidad/catastrofes.js");

const GORE = /sangr|masacr|matanz|cadáver|degoll|tortur/i;
const porId = id => CATASTROFES.lista.find(c => c.id === id);
// Un catálogo con solo esas catástrofes (y las mismas opciones)
const soloCon = (...cs) => ({ opciones: CATASTROFES.opciones, lista: cs });
const AVISO = s => s * 100;   // ctxDePrueba: un segundo de reloj = 100 años

function partida(catalogo, semilla = 1) {
  const { motor, historia } = dosPueblos();
  const efectos = [efectosDe(motor, 0), efectosDe(motor, 1)];
  const rng = Azar.crear(Azar.derivar(semilla, "catastrofes"));
  return { motor, historia, efectos, cat: Catastrofes.crear(catalogo, { motor, historia, rng, efectos }) };
}
const medidasIguales = () => [medidaFalsa({ total: 3000, nCeldas: 1 }), medidaFalsa({ total: 3000, nCeldas: 1 })];

// Llama revisar de `desde` a `hasta` cada `paso` años; devuelve los avisos y los golpes con el año en que salieron
function recorrer(cat, desde, hasta, paso, { medidas = medidasIguales, alAviso = null } = {}) {
  const avisos = [], golpes = [];
  for (let año = desde; año <= hasta; año += paso) {
    const r = cat.revisar(ctxDePrueba({ año }), medidas());
    for (const a of r.avisos) { avisos.push({ año, a }); if (alAviso) alAviso(a, año); }
    for (const g of r.golpes) golpes.push({ año, g });
  }
  return { avisos, golpes };
}

// --- Catálogo ---

test("el catálogo es válido", () => {
  const ids = CATASTROFES.lista.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, "ids repetidos");
  assert.deepEqual(ids, ["toba", "maximo_glacial", "dryas_reciente", "inundacion_sunda", "inundacion_doggerland", "sequia_sahara", "sequia_regional"]);
  const puentes = new Set(HISTORIA.puentes.map(p => p.id));
  for (const c of CATASTROFES.lista) {
    assert.ok(c.probabilidad > 0 && c.probabilidad <= 1, `${c.id}: probabilidad`);
    assert.ok(c.nombre && c.texto && c.porque, `${c.id}: textos`);
    assert.ok(c.real && c.real.texto && c.real.fuente, `${c.id}: real y fuente`);
    assert.ok(c.real.fecha === null || (c.real.fecha.length === 2 && c.real.fecha[0] <= c.real.fecha[1]), `${c.id}: fecha real`);
    assert.ok(c.ventana > 0 && c.duracion > 0, `${c.id}: ventana y duración`);
    if (c.tipo === "fechada") assert.ok(Number.isFinite(c.fecha), `${c.id}: fecha`);
    else { assert.equal(c.tipo, "azar", c.id); assert.ok(c.tasa > 0, `${c.id}: tasa`); }
    assert.ok(c.zonas.length > 0, `${c.id}: zonas`);
    for (const z of c.zonas) {
      assert.ok(z.fraccion > 0 && z.fraccion < 1, `${c.id}: fracción`);
      if (z.puente) assert.ok(puentes.has(z.puente), `${c.id}: puente ${z.puente}`);
    }
    if (c.refugio) assert.ok(c.refugio.nombre && (c.refugio.ecuador === true || (Math.abs(c.refugio.lat) <= 90 && Math.abs(c.refugio.lon) <= 180)), `${c.id}: refugio`);
    for (const t of [c.nombre, c.texto, c.real.texto, c.porque]) assert.doesNotMatch(t, GORE, c.id);
  }
  // El frío global lleva hacia el ecuador; las regionales, a un punto
  for (const id of ["maximo_glacial", "dryas_reciente"]) assert.equal(porId(id).refugio.ecuador, true, id);
  for (const id of ["toba", "inundacion_sunda", "inundacion_doggerland", "sequia_sahara"]) assert.ok(Number.isFinite(porId(id).refugio.lat), id);
  // Las del momento ilustrado
  assert.equal(porId("toba").momento, "toba");
  assert.equal(porId("maximo_glacial").momento, "glacial");
  // Opciones de preparación: las mismas para todas
  assert.deepEqual(CATASTROFES.opciones.map(o => o.id), ["almacenar", "migrar", "ritos", "costa"]);
  for (const o of CATASTROFES.opciones) for (const t of [o.texto, o.detalle]) assert.doesNotMatch(t, GORE, o.id);
  assert.equal(REGLAS_HUMANIDAD.catastrofes.celdasDispersas, 60);
  assert.equal(REGLAS_HUMANIDAD.catastrofes.avisoSeg, 25);
});

// --- Fechadas ---

test("una catástrofe fechada avisa antes y cae dentro de su ventana", () => {
  const toba = porId("toba"), { fecha, ventana } = toba, paso = 10;
  const desde = fecha - ventana - AVISO(25) - 200, hasta = fecha + ventana + 200;
  let ocurridas = 0;
  for (let semilla = 1; semilla <= 200; semilla++) {
    const { cat } = partida(soloCon(toba), semilla);
    const { avisos, golpes } = recorrer(cat, desde, hasta, paso);
    assert.equal(avisos.length, 1, `semilla ${semilla}: un aviso`);
    assert.equal(golpes.length, 1, `semilla ${semilla}: se resuelve una vez`);
    const { a, año: añoAviso } = avisos[0], { g, año: añoGolpe } = golpes[0];
    assert.equal(a.catastrofe, "toba");
    assert.equal(a.probabilidad, 0.9);
    assert.ok(a.desde === fecha - ventana && a.hasta === fecha + ventana, "la ventana visible es la real");
    assert.ok(añoAviso >= fecha - ventana - AVISO(25) && añoAviso < fecha - ventana - AVISO(25) + paso, "avisa al empezar su plazo");
    assert.equal(g.id, a.id);
    if (!g.ocurrio) continue;
    ocurridas++;
    assert.ok(g.cuando >= fecha - ventana && g.cuando <= fecha + ventana, `semilla ${semilla}: ${g.cuando} fuera de la ventana`);
    assert.ok(g.año >= g.cuando && g.año < g.cuando + paso, "golpea en el primer paso desde su momento");
    assert.ok(añoGolpe - añoAviso >= AVISO(25), `semilla ${semilla}: avisó solo ${añoGolpe - añoAviso} años antes`);
    assert.equal(g.momento, "toba");
  }
  assert.ok(ocurridas > 150, `ocurrieron ${ocurridas} de 200`);
});

test("la probabilidad visible es la real", () => {
  const toba = porId("toba"), { fecha, ventana } = toba;
  const { motor, historia, efectos } = partida(soloCon(toba));
  let ocurre = 0;
  for (let semilla = 1; semilla <= 1000; semilla++) {
    const cat = Catastrofes.crear(soloCon(toba), { motor, historia, efectos, rng: Azar.crear(Azar.derivar(semilla, "catastrofes")) });
    const { golpes } = recorrer(cat, fecha - ventana - AVISO(25), fecha + ventana + 100, 100);
    assert.equal(golpes.length, 1);
    if (golpes[0].g.ocurrio) ocurre++;
  }
  assert.ok(Math.abs(ocurre / 1000 - 0.9) <= 0.03, `ocurrió ${ocurre / 10} %`);
});

// --- Golpe ---

// Una catástrofe que siempre ocurre, en todo el mundo, con su momento al empezar la ventana
const segura = (extra = {}) => ({ ...porId("toba"), id: "prueba", momento: undefined, probabilidad: 1, fecha: -15000, ventana: 0.5,
  zonas: [{ cajas: [[-90, 90, -180, 180]], fraccion: 0.4 }], ...extra });
// Avisa, (opcionalmente) prepara, y golpea; devuelve el golpe
function golpeSeguro(cat, medidas, preparar = null) {
  const r = cat.revisar(ctxDePrueba({ año: -17500 }), medidas);
  assert.equal(r.avisos.length, 1);
  if (preparar) preparar(r.avisos[0]);
  const { golpes } = cat.revisar(ctxDePrueba({ año: -14000 }), medidas);
  assert.equal(golpes.length, 1);
  assert.equal(golpes[0].ocurrio, true);
  return golpes[0];
}

test("golpea más al pueblo grande y disperso", () => {
  const { motor, cat } = partida(soloCon(segura()));
  const total = k => motor.pueblos()[k].total();
  assert.equal(total(0), total(1));
  // El 0 con 3 veces la gente y las celdas del 1 (las Medidas deciden quién es grande y disperso)
  const medidas = [medidaFalsa({ total: 9000, nCeldas: 30 }), medidaFalsa({ total: 3000, nCeldas: 10 })];
  const g = golpeSeguro(cat, medidas);
  assert.ok(g.perdidas[0] > g.perdidas[1], `grande ${g.perdidas[0]} vs chico ${g.perdidas[1]}`);
  // f_k = 0,4 × (0,5 + 0,5 × grande × disperso): 0,4 × (0,5 + 0,5 × 1 × 0,5) = 0,3 y 0,4 × (0,5 + 0,5 × ⅓ × ⅙) ≈ 0,2111
  assert.ok(Math.abs(g.perdidas[0] - 0.3) < 1e-9, String(g.perdidas[0]));
  assert.ok(Math.abs(g.perdidas[1] - 0.4 * (0.5 + 0.5 / 18)) < 1e-9, String(g.perdidas[1]));
  // Superada si perdió menos de `superada` de su gente (0,3 y 0,21: ninguno con 0,15)
  assert.deepEqual(g.superada, g.perdidas.map(p => p < REGLAS_HUMANIDAD.catastrofes.superada));
  assert.deepEqual(g.superada, [false, false]);
});

test("prepararse reduce la pérdida", () => {
  const medidas = medidasIguales();
  const sin = golpeSeguro(partida(soloCon(segura()), 3).cat, medidas);
  const { cat } = partida(soloCon(segura()), 3);
  let elegido = null;
  const con = golpeSeguro(cat, medidas, aviso => {
    assert.deepEqual(aviso.afecta, [true, true]);
    const d = aviso.decisiones[0];
    assert.equal(d.tipo, "crisis");
    assert.equal(d.pueblo, 0);
    assert.match(d.id, /^crisis-0-\d+$/);
    assert.deepEqual(d.opciones.map(o => o.id), ["almacenar", "migrar", "ritos", "costa"]);
    assert.equal(d.probabilidad, 1);
    elegido = cat.elegir(d.id, "almacenar", 0);
  });
  assert.ok(Math.abs(con.perdidas[0] - sin.perdidas[0] / 2) < 1e-12, `${con.perdidas[0]} vs ${sin.perdidas[0]}`);
  assert.equal(con.perdidas[1], sin.perdidas[1], "el otro pueblo no cambia");
  // Prepararse es lo que la deja superada: sin almacenar se pierde un 20 % (más que `superada`), almacenando, un 10 %
  assert.deepEqual(sin.superada, [false, false]);
  assert.deepEqual(con.superada, [true, false]);
  // Almacenar cuesta el 15 % del saber
  assert.deepEqual(elegido.consecuencias, [{ tipo: "saber", pueblo: 0, fraccion: 0.15 }]);
  assert.ok(elegido.comparacion.real.fuente && elegido.comparacion.tu.texto);
});

test("las otras preparaciones: migrar, ritos y costa", () => {
  const { motor, efectos, cat } = partida(soloCon(segura()));
  const medidas = [medidaFalsa({ total: 3000, nCeldas: 1, costa: 0.6 }), medidaFalsa({ total: 3000, nCeldas: 1 })];
  const { avisos: [a] } = cat.revisar(ctxDePrueba({ año: -17500 }), medidas);
  const [d0, d1] = a.decisiones;
  // El costo y la reducción viajan en las opciones (para el rival); la de costa depende de su gente en la costa
  assert.equal(d0.opciones.find(o => o.id === "costa").reduce, 1 - 0.5 * 0.6);
  assert.equal(d1.opciones.find(o => o.id === "costa").reduce, 1);
  assert.equal(d0.opciones.find(o => o.id === "almacenar").reduce, 0.5);
  const m = cat.elegir(d0.id, "migrar", 0);
  assert.deepEqual(m.consecuencias, [{ tipo: "perder", pueblo: 0, valor: 0.03 }]);
  assert.ok(efectos[0].activos().some(x => x.origen === "crisis:migrar" && x.hasta === -17500 + segura().duracion));
  assert.deepEqual(motor.pueblos().length, 2);
  assert.throws(() => cat.elegir(d0.id, "ritos", 0), /no hay|abierta/i, "ya elegida");
  const r = cat.elegir(d1.id, "ritos", 1);
  assert.deepEqual(r.consecuencias, [{ tipo: "animo", pueblo: 1, valor: 15 }]);
  assert.equal(cat.pendientes().length, 1);
  const { golpes: [g] } = cat.revisar(ctxDePrueba({ año: -14000 }), medidas);
  // 0,4 × 0,5 × reduce (iguales, grande 1 y disperso 1/60): migrar 0,6 y ritos 0,85
  const base = 0.4 * (0.5 + 0.5 / 60);
  assert.ok(Math.abs(g.perdidas[0] - base * 0.6) < 1e-9 && Math.abs(g.perdidas[1] - base * 0.85) < 1e-9, String(g.perdidas));
  assert.equal(cat.pendientes().length, 0);
  // Costa en otra partida: aptitud costera por 5000 años
  const p2 = partida(soloCon(segura()));
  const { avisos: [b] } = p2.cat.revisar(ctxDePrueba({ año: -17500 }), medidas);
  assert.deepEqual(p2.cat.elegir(b.decisiones[0].id, "costa", 0).consecuencias, []);
  assert.ok(p2.efectos[0].activos().some(x => x.origen === "crisis:costa" && x.hasta === -17500 + 5000));
});

test("una amenaza que no ocurre suma ánimo y no golpea", () => {
  const nunca = segura({ probabilidad: 1e-9 });
  const { motor, cat } = partida(soloCon(nunca));
  const antes = huella(motor), gente = [0, 1].map(k => motor.pueblos()[k].total());
  const { golpes, avisos } = recorrer(cat, -20000, -14000, 100);
  assert.equal(avisos.length, 1);
  assert.equal(golpes.length, 1);
  const g = golpes[0].g;
  assert.equal(g.ocurrio, false);
  assert.deepEqual(g.perdidas, [0, 0]);
  assert.deepEqual(g.superada, [false, false]);
  assert.match(g.texto, /La amenaza pasó/);
  assert.deepEqual(g.consecuencias, [{ tipo: "animo", pueblo: 0, valor: 5 }, { tipo: "animo", pueblo: 1, valor: 5 }]);
  assert.equal(huella(motor), antes);
  assert.deepEqual([0, 1].map(k => motor.pueblos()[k].total()), gente);
});

// --- Al azar ---

test("una al azar avisa antes, cae en su ventana y no salta en un tramo húmedo", () => {
  const sahara = porId("sequia_sahara");
  // Con una tasa enorme salta en el primer paso con dt; nunca si todo el tiempo es húmedo
  const rapida = { ...sahara, tasa: 1, probabilidad: 1 };
  const { cat } = partida(soloCon(rapida));
  let r = cat.revisar(ctxDePrueba({ año: -50000 }), medidasIguales());
  assert.equal(r.avisos.length, 0, "sin paso previo no hay riesgo");
  r = cat.revisar(ctxDePrueba({ año: -49990 }), medidasIguales());
  assert.equal(r.avisos.length, 1);
  const a = r.avisos[0];
  assert.equal(a.desde, -49990 + AVISO(25));
  assert.equal(a.hasta, a.desde + 2 * sahara.ventana);
  // La zona del Sahara no toca la tira (lat 0): nadie está avisado
  assert.deepEqual(a.afecta, [false, false]);
  assert.deepEqual(a.decisiones, [null, null]);
  // No vuelve a avisar mientras está pendiente
  assert.equal(cat.revisar(ctxDePrueba({ año: -49980 }), medidasIguales()).avisos.length, 0);
  const { golpes } = recorrer(cat, -49970, a.hasta + 10, 10);
  assert.equal(golpes.length, 1);
  assert.ok(golpes[0].g.cuando >= a.desde && golpes[0].g.cuando <= a.hasta);
  // Húmedo siempre: nunca salta
  const { motor, historia, efectos } = partida(soloCon(rapida));
  const humedo = { ...motor, climaActual: () => ({ ...motor.climaActual(), humedoSahara: true }) };
  const cat2 = Catastrofes.crear(soloCon(rapida), { motor: humedo, historia, efectos, rng: Azar.crear(1) });
  assert.equal(recorrer(cat2, -50000, -40000, 100).avisos.length, 0);
});

test("la sequía regional cae en la región con más gente guiada", () => {
  const regional = { ...porId("sequia_regional"), tasa: 1, probabilidad: 1 };
  const { cat } = partida(soloCon(regional));
  cat.revisar(ctxDePrueba({ año: -50000 }), medidasIguales());
  const { avisos: [a] } = cat.revisar(ctxDePrueba({ año: -49990 }), medidasIguales());
  // La historia de prueba tiene una sola región, "todo": los dos pueblos están en ella
  assert.deepEqual(a.afecta, [true, true]);
  assert.match(a.nombre, /Todo/);
});

// --- Azar aparte ---

test("el azar de las catástrofes no toca el del motor", () => {
  const nunca = soloCon(segura({ probabilidad: 1e-9 }), { ...porId("sequia_regional"), probabilidad: 1e-9, tasa: 1 / 50 });
  const a = partida(nunca), b = partida(nunca);
  let golpes = 0, avisos = 0;
  for (let n = 0; n < 40; n++) {
    a.motor.avanzar(50);
    b.motor.avanzar(50);
    const r = a.cat.revisar(ctxDePrueba({ año: -18000 + 100 * n }), medidasIguales());
    avisos += r.avisos.length;
    golpes += r.golpes.filter(g => g.ocurrio).length;
  }
  assert.ok(avisos > 0, "hubo avisos");
  assert.equal(golpes, 0);
  assert.equal(huella(a.motor), huella(b.motor));
});

test("una fechada no avisa después de su ventana", () => {
  const toba = porId("toba");
  const { cat } = partida(soloCon({ ...toba, probabilidad: 1 }));
  const { avisos, golpes } = recorrer(cat, toba.fecha + toba.ventana + 1, toba.fecha + toba.ventana + 20000, 100);
  assert.equal(avisos.length, 0);
  assert.equal(golpes.length, 0);
});

test("buscar refugio del frío lleva hacia el ecuador", () => {
  // Estepa entre las latitudes 50 y 22: los dos pueblos empiezan en las latitudes medias del norte
  const historia = historiaDePrueba({ origenes: [{ nombre: "A", lat: 44, lon: -4, personas: 3000 }, { nombre: "B", lat: 44, lon: 6, personas: 3000 }] });
  const filas = Array.from({ length: 15 }, () => "44444444");
  const glacial = soloCon({ ...porId("maximo_glacial"), probabilidad: 1e-9, fecha: -15000, ventana: 0.5 });
  function latMedia(conRefugio) {
    const motor = Motor.crear(mundoDePrueba(filas, { latNorte: 50, lonOeste: -7 }), historia,
      { semilla: 3, params: SIN_AZAR, pueblos: [{ origen: 0 }, { origen: 1 }] });
    const efectos = [efectosDe(motor, 0), efectosDe(motor, 1)];
    const cat = Catastrofes.crear(glacial, { motor, historia, efectos, rng: Azar.crear(1) });
    const { avisos: [a] } = cat.revisar(ctxDePrueba({ año: -17500 }), medidasIguales());
    assert.equal(a.afecta[0], true);
    const migrar = a.decisiones[0].opciones.find(o => o.id === "migrar");
    assert.match(migrar.detalle, /ecuador/);
    if (conRefugio) cat.elegir(a.decisiones[0].id, "migrar", 0);
    motor.avanzar(3000);
    const tu = motor.pueblos()[0].tuyos, lat = motor.celdas.lat;
    let s = 0, t = 0;
    for (let i = 0; i < tu.length; i++) if (tu[i] > 0) { s += tu[i] * lat[i]; t += tu[i]; }
    return s / t;
  }
  const sin = latMedia(false), con = latMedia(true);
  assert.ok(con < sin - 0.5, `con refugio ${con.toFixed(2)}°, sin ${sin.toFixed(2)}°`);
});
