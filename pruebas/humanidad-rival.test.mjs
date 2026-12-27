// «Humanidad»: la IA rival, con perfiles y bonos de dificultad visibles.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require } from "./humanidad-ayuda.mjs";
const Rival = require("../humanidad/rival.js");
const REGLAS_HUMANIDAD = require("../humanidad/datos/reglas.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");
const RUTAS = require("../humanidad/datos/rutas.js");
const ENCUENTROS = require("../humanidad/datos/encuentros.js");
const CATASTROFES = require("../humanidad/datos/catastrofes.js");

// Decisiones con la misma forma que arman descubrimientos.js, rutas.js, encuentros.js y catastrofes.js, con sus datos
const nodo = id => DESCUBRIMIENTOS.nodos.find(n => n.id === id);
const descubrir = (...ids) => ({ id: "descubrir-1-1", tipo: "descubrir", pueblo: 1, titulo: "¿Qué descubre tu pueblo?",
  opciones: ids.map(id => ({ id, texto: nodo(id).nombre, detalle: "", etiquetas: nodo(id).etiquetas.slice() })) });
const ruta = (...ids) => ({ id: "ruta-1-1", tipo: "ruta", pueblo: 1, titulo: "Una ruta hacia tierras nuevas",
  opciones: ids.map(id => { const r = RUTAS.find(x => x.id === id); return { id, texto: r.nombre, detalle: "", etiquetas: r.etiquetas.slice() }; })
    .concat({ id: "solo", texto: "Moverse solo", detalle: "", etiquetas: [] }) });
const encuentroRival = () => ({ id: "encuentro-1-1", tipo: "encuentro", pueblo: 1, titulo: ENCUENTROS.rival.titulo,
  opciones: ENCUENTROS.rival.opciones.map(o => ({ id: o.id, texto: o.texto, detalle: o.detalle, etiquetas: o.etiquetas.slice() })) });
const encuentroArcaico = () => ({ id: "encuentro-1-2", tipo: "encuentro", pueblo: 1, especie: "neandertales", titulo: "Encuentro",
  opciones: ENCUENTROS.arcaicos.opciones.map(o => ({ id: o.id, texto: o.texto, detalle: o.detalle, etiquetas: o.etiquetas.slice() })) });
const encuentroLugar = () => { const l = ENCUENTROS.lugares.find(x => x.id === "blombos");
  return { id: "encuentro-1-3", tipo: "encuentro", pueblo: 1, lugar: l.id, titulo: l.titulo,
    opciones: l.opciones.map(o => ({ id: o.id, texto: o.texto, detalle: o.detalle, etiquetas: o.etiquetas.slice() })) }; };
// Una crisis: reduce y costo como los calcula catastrofes.js (costa según la Medida del pueblo)
const crisis = (costa = 0, cambiar = {}) => ({ id: "crisis-1-1", tipo: "crisis", pueblo: 1, catastrofe: "toba", titulo: "La erupción del Toba",
  opciones: CATASTROFES.opciones.map(o => ({ id: o.id, texto: o.texto, detalle: o.detalle, etiquetas: o.etiquetas.slice(),
    reduce: o.efecto.costa !== undefined ? 1 - o.efecto.costa * costa : o.efecto.reduce,
    costo: o.efecto.saber ? { saber: o.efecto.saber } : o.efecto.perder ? { perder: o.efecto.perder } : null, ...cambiar[o.id] })) });
const vista = (yo = {}, otro = {}) => ({ yo: { gente: 1000, saber: 100, animo: 60, ...yo }, otro: { gente: 1000, saber: 100, animo: 60, ...otro }, medida: null });

const variadas = () => [descubrir("fuego", "hachas", "lanzas"), ruta("levante", "arabia", "europa"), encuentroRival(), encuentroArcaico(), encuentroLugar(),
  crisis(0.3), descubrir("pieles", "intercambio", "pigmentos")];

test("misma semilla, mismas decisiones", () => {
  const secuencia = semilla => {
    const r = Rival.crear({ semilla }), ds = variadas();
    return [r.perfil].concat(Array.from({ length: 50 }, (_, i) => r.decidir(ds[i % ds.length], vista({ saber: 100 + i }, { gente: 500 + 30 * i }))));
  };
  for (const semilla of [1, 2, 99]) assert.deepEqual(secuencia(semilla), secuencia(semilla));
});

test("siempre elige una opción que existe", () => {
  for (let semilla = 0; semilla < 30; semilla++) {
    for (const perfil of [undefined, "expansivo", "sabio", "cauto", "equilibrado"]) {
      const r = Rival.crear({ semilla, perfil });
      for (const d of variadas()) {
        for (const v of [vista(), vista({ gente: 5000, saber: 10 }), vista({ gente: 100, saber: 900, animo: 10 })]) {
          const id = r.decidir(d, v);
          assert.ok(d.opciones.some(o => o.id === id), `${d.tipo}: "${id}"`);
        }
      }
    }
  }
});

test("sin perfil se sortea entre expansivo, sabio y cauto, nunca equilibrado", () => {
  const vistos = new Set();
  for (let semilla = 0; semilla < 200; semilla++) vistos.add(Rival.crear({ semilla }).perfil);
  assert.deepEqual([...vistos].sort(), ["cauto", "expansivo", "sabio"]);
  assert.throws(() => Rival.crear({ semilla: 1, perfil: "loco" }), /perfil/);
});

test("el perfil equilibrado es válido y decide", () => {
  const P = REGLAS_HUMANIDAD.rival.perfiles;
  const etiquetas = new Set(Object.keys(P.expansivo));
  for (const nombre of ["expansivo", "sabio", "cauto", "equilibrado"]) {
    assert.deepEqual(new Set(Object.keys(P[nombre])), etiquetas, nombre);
    for (const v of Object.values(P[nombre])) assert.ok(Number.isFinite(v) && v >= 0, nombre);
  }
  const r = Rival.crear({ semilla: 3, perfil: "equilibrado" });
  assert.equal(r.perfil, "equilibrado");
  assert.ok(["fuego", "hachas", "lanzas"].includes(r.decidir(descubrir("fuego", "hachas", "lanzas"), vista())));
});

test("en una crisis elige la de menor pérdida", () => {
  for (let semilla = 0; semilla < 20; semilla++) {
    for (const perfil of ["expansivo", "sabio", "cauto", "equilibrado"]) {
      const r = Rival.crear({ semilla, perfil });
      // Sin costa: almacenar (0,5) pierde menos que migrar (0,6), ritos (0,85) y costa (1)
      assert.equal(r.decidir(crisis(0), vista()), "almacenar");
      // Si «Vivir de la costa» pierde menos (mucha gente en la costa), elige esa
      assert.equal(r.decidir(crisis(1, { costa: { reduce: 0.45 } }), vista()), "costa");
      // Una opción cuyo costo bajaría el ánimo de 25 se salta: perder el 25 % de la gente cuesta un hambre (−10) y deja 20
      const cara = crisis(0, { almacenar: { costo: { perder: 0.25 } } });
      assert.equal(r.decidir(cara, vista({ animo: 30 })), "migrar");
      assert.equal(r.decidir(cara, vista({ animo: 60 })), "almacenar");
      // Perder toda la gente termina (sin quedarse contando caídas) y se salta con cualquier ánimo
      const todo = crisis(0, { almacenar: { costo: { perder: 1 } } });
      assert.equal(r.decidir(todo, vista({ animo: 100 })), "migrar");
    }
  }
});

test("solo presiona siendo expansivo y mucho más grande", () => {
  for (let semilla = 0; semilla < 40; semilla++) {
    for (const perfil of ["expansivo", "sabio", "cauto", "equilibrado"]) {
      const r = Rival.crear({ semilla, perfil });
      for (const gente of [500, 1000, 1300, 1301, 5000]) {
        for (const saber of [50, 100, 200]) {
          const id = r.decidir(encuentroRival(), vista({ gente, saber }, { gente: 1000, saber: 100 }));
          const debe = perfil === "expansivo" && gente > 1300;
          assert.equal(id === "presionar", debe, `${perfil} con ${gente} de gente y ${saber} de saber eligió ${id}`);
          if (!debe && saber < 100) assert.equal(id, "compartir");
        }
      }
    }
  }
});

test("el perfil cambia lo que prefiere", () => {
  const ofertas = [["fuego", "hachas", "lanzas"], ["pieles", "intercambio", "lanzas"], ["pigmentos", "arco", "molienda"], ["aguja", "entierros", "ceramica"]];
  const migra = perfil => {
    let n = 0;
    for (let i = 0; i < 100; i++) {
      const r = Rival.crear({ semilla: i, perfil }), d = descubrir(...ofertas[i % ofertas.length]);
      const id = r.decidir(d, vista());
      if (d.opciones.find(o => o.id === id).etiquetas.includes("migrar")) n++;
    }
    return n;
  };
  const exp = migra("expansivo"), cauto = migra("cauto");
  assert.ok(exp - cauto >= 20, `expansivo ${exp} %, cauto ${cauto} %`);
});

test("los avisos usan los nombres de los datos", () => {
  const r = Rival.crear({ semilla: 1 });
  assert.equal(r.aviso(ruta("arabia"), "arabia"), "Tu rival tomó la ruta: Arabia, por Bab el-Mandeb.");
  assert.equal(r.aviso(ruta("arabia"), "solo"), null);
  assert.equal(r.aviso(descubrir("ceramica", "fuego"), "ceramica"), "Tu rival empieza a investigar: Cerámica.");
  assert.equal(r.aviso(encuentroRival(), "presionar"), "Tu rival te presiona en la frontera.");
  assert.equal(r.aviso(encuentroRival(), "compartir"), "Tu rival eligió: Compartir saber.");
  assert.equal(r.aviso(encuentroArcaico(), "mezclarse"), null);
  assert.equal(r.aviso(encuentroLugar(), encuentroLugar().opciones[0].id), null, "los lugares de África, como los arcaicos, no se avisan");
  assert.equal(r.aviso(crisis(0), "almacenar"), null);
  assert.throws(() => r.aviso(ruta("arabia"), "nada"), /opción/);
  assert.throws(() => r.decidir({ ...ruta("arabia"), opciones: [] }, vista()), /opciones/);
});

test("los bonos de cada dificultad tienen texto", () => {
  const D = REGLAS_HUMANIDAD.dificultades;
  assert.deepEqual(Object.keys(D), ["facil", "normal", "dificil"]);
  for (const [nivel, d] of Object.entries(D)) {
    assert.ok(typeof d.texto === "string" && d.texto.length > 0, nivel);
    assert.equal(typeof d.jugador, "object", nivel);
    assert.equal(typeof d.rival, "object", nivel);
  }
  assert.deepEqual(D.facil.jugador, { saber: 1.3, capacidad: 1.3 });
  assert.deepEqual(D.facil.rival, {});
  assert.equal(D.facil.texto, "Tu pueblo gana un 30 % más de saber y su tierra alimenta un 30 % más.");
  assert.deepEqual(D.dificil.jugador, {});
  assert.deepEqual(D.dificil.rival, { saber: 1.3, capacidad: 1.3 });
  assert.equal(D.dificil.texto, "Tu rival gana un 30 % más de saber y su tierra alimenta un 30 % más.");
  // La IA nunca juega con menos reglas que tú: ningún bono suyo es menor que 1
  for (const d of Object.values(D)) for (const v of Object.values(d.rival)) assert.ok(v >= 1);
});

test("en Normal no hay bonos", () => {
  const N = REGLAS_HUMANIDAD.dificultades.normal;
  assert.deepEqual(N.jugador, {});
  assert.deepEqual(N.rival, {});
  assert.equal(N.texto, "Las mismas reglas para los dos.");
});
