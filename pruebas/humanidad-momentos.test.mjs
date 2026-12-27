// «Humanidad»: los momentos ilustrados (Momentos). Se dibujan en un ctx falso, un Proxy que anota cada llamada.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require } from "./ayuda.mjs";
const Momentos = require("../humanidad/momentos.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");
const RUTAS = require("../humanidad/datos/rutas.js");
const ENCUENTROS = require("../humanidad/datos/encuentros.js");
const CATASTROFES = require("../humanidad/datos/catastrofes.js");

// Un contexto 2D de mentira: cada método anota su nombre y sus argumentos; las propiedades se guardan y se anotan al asignarse.
// createLinearGradient y createRadialGradient devuelven un degradado que también anota sus paradas.
function ctxFalso() {
  const llamadas = [], props = {};
  const degradado = nombre => ({ addColorStop: (...a) => llamadas.push([`${nombre}.addColorStop`, ...a]) });
  const ctx = new Proxy({}, {
    get(_, k) {
      if (k in props) return props[k];
      if (k === "createLinearGradient" || k === "createRadialGradient") return (...a) => { llamadas.push([k, ...a]); return degradado(k); };
      if (k === "measureText") return t => { llamadas.push([k, t]); return { width: String(t).length * 7 }; };
      return (...a) => { llamadas.push([String(k), ...a]); };
    },
    set(_, k, v) { props[k] = v; llamadas.push([`=${String(k)}`, typeof v === "object" ? "[obj]" : v]); return true; }
  });
  return { ctx, llamadas };
}
const TRAZOS = new Set(["fill", "stroke", "fillRect", "strokeRect", "fillText"]);

test("hay entre 10 y 12 momentos con ids únicos y títulos de hasta 40 caracteres", () => {
  const L = Momentos.LISTA;
  assert.ok(L.length >= 10 && L.length <= 12, `${L.length} momentos`);
  assert.equal(new Set(L.map(m => m.id)).size, L.length);
  for (const m of L) {
    assert.match(m.id, /^[a-z_]+$/);
    assert.ok(m.titulo.length > 0 && m.titulo.length <= 40, m.titulo);
    assert.ok(typeof m.texto === "string" && m.texto.length > 20 && m.texto.length <= 200, m.id);
  }
  assert.deepEqual(L.map(m => m.id).sort(),
    ["america", "ciudad", "cultivo", "fuego", "glacial", "gobekli", "neandertales", "perro", "primer_arte", "sahul", "salida_africa", "toba"]);
});

test("cada momento se dibuja sin errores y con al menos 20 trazos", () => {
  for (const { id } of Momentos.LISTA) {
    for (const [w, h] of [[1280, 720], [800, 1000]]) {
      const { ctx, llamadas } = ctxFalso();
      Momentos.dibujar(id, ctx, 2.5, w, h);
      const n = llamadas.filter(([k]) => TRAZOS.has(k)).length;
      assert.ok(n >= 20, `${id} (${w}×${h}): ${n} trazos`);
      for (const [, ...args] of llamadas) for (const a of args) if (typeof a === "number") assert.ok(Number.isFinite(a), `${id}: número no finito`);
    }
  }
  assert.throws(() => Momentos.dibujar("no_existe", ctxFalso().ctx, 0, 100, 100));
});

test("dibujar es determinista", () => {
  const random = Math.random;
  Math.random = () => { throw new Error("Math.random no se usa"); };
  try {
    for (const { id } of Momentos.LISTA) {
      const a = ctxFalso(), b = ctxFalso(), c = ctxFalso();
      Momentos.dibujar(id, a.ctx, 3.25, 1000, 600);
      Momentos.dibujar(id, b.ctx, 3.25, 1000, 600);
      Momentos.dibujar(id, c.ctx, 0, 1000, 600);
      assert.deepEqual(a.llamadas, b.llamadas, id);
      assert.ok(c.llamadas.length > 0, id);
    }
  } finally { Math.random = random; }
});

test("todo descubrimiento, ruta o catástrofe con momento apunta a uno que existe", () => {
  // Recorre los datos y junta cada campo `momento` que no sea null
  const usados = new Set();
  const visto = new Set();
  const recorrer = x => {
    if (!x || typeof x !== "object" || visto.has(x)) return;
    visto.add(x);
    if (typeof x.momento === "string") usados.add(x.momento);
    for (const v of Object.values(x)) recorrer(v);
  };
  for (const datos of [DESCUBRIMIENTOS, RUTAS, ENCUENTROS, CATASTROFES]) recorrer(datos);
  const ids = new Set(Momentos.LISTA.map(m => m.id));
  assert.ok(usados.size >= 10, `solo ${usados.size} momentos en los datos`);
  for (const id of usados) assert.ok(ids.has(id), `falta el momento «${id}»`);
  // Y cada momento de la lista lo usa algún dato (ninguno queda inalcanzable)
  for (const id of ids) assert.ok(usados.has(id), `nadie abre «${id}»`);
});
