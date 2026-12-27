// «Humanidad»: la página humanidad/index.html carga todo con rutas relativas y con versión, en un orden fijo (cada script
// encuentra cargado lo que usa), y tiene cada elemento que usa la aplicación una sola vez.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const carpeta = new URL("../humanidad/", import.meta.url);
const html = readFileSync(new URL("index.html", carpeta), "utf8");
const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]);
const hojas = [...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*>/g)].map(m => m[0].match(/\bhref="([^"]+)"/)[1]);
// Las fuentes de Google son la única excepción: sin red, la página usa las de respaldo del sistema
const FUENTES = "https://fonts.googleapis.com/";
const locales = [...scripts, ...hojas.filter(h => !h.startsWith(FUENTES))];

test("los scripts y las hojas son relativos, existen y llevan ?v=dev", () => {
  assert.ok(scripts.length >= 20);
  assert.ok(hojas.includes("estilos.css?v=dev"));
  for (const ruta of locales) {
    assert.match(ruta, /^(\.\.\/)?[\w./-]+\.(js|css)\?v=dev$/, ruta);
    assert.ok(!/^[a-z]+:/i.test(ruta), `${ruta} no es relativa`);
    assert.ok(existsSync(new URL(ruta.split("?")[0], carpeta)), `falta ${ruta}`);
  }
  for (const h of hojas.filter(x => x.startsWith(FUENTES))) assert.match(h, /^https:\/\/fonts\.googleapis\.com\/css2\?/);
});

test("ninguna ruta empieza con /", () => {
  const rutas = [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)].map(m => m[1]);
  assert.ok(rutas.length > 0);
  for (const r of rutas) assert.ok(!r.startsWith("/"), r);
});

test("los scripts van en el orden fijo: vendor, poblacion y humanidad", () => {
  assert.deepEqual(scripts.slice(0, 2), ["../vendor/three.min.js?v=dev", "../vendor/OrbitControls.js?v=dev"]);
  const sinVersion = scripts.map(s => s.replace("?v=dev", ""));
  assert.deepEqual(sinVersion, [
    "../vendor/three.min.js", "../vendor/OrbitControls.js",
    "../poblacion/mundo.js", "../poblacion/datos.js", "../poblacion/motor.js", "../poblacion/efectos.js",
    "../poblacion/pueblo-datos.js", "../poblacion/pueblo.js", "../poblacion/partida.js", "../poblacion/vista.js",
    "azar.js", "datos/reglas.js", "datos/descubrimientos.js", "datos/rutas.js", "datos/encuentros.js", "datos/catastrofes.js",
    "medidas.js", "descubrimientos.js", "rutas.js", "encuentros.js", "catastrofes.js", "animo.js", "rival.js", "puntos.js",
    "juego.js", "guardado.js", "plataforma.js", "interfaz.js", "dibujo.js", "titulo.js", "globo.js", "momentos.js", "app.js"
  ]);
  const i = n => sinVersion.indexOf(n);
  assert.ok(i("../poblacion/efectos.js") < i("juego.js"));
  assert.ok(i("../poblacion/datos.js") < i("puntos.js"));
  assert.equal(i("momentos.js"), i("app.js") - 1);
});

test("cada script encuentra cargado lo que usa (en el navegador no hay require)", () => {
  // Lo que declara cada script arriba de todo (const X = …) y lo que pide con `typeof X !== "undefined" ? X : require(…)`
  const declarados = new Set(["THREE"]);
  for (const s of scripts) {
    const fuente = readFileSync(new URL(s.split("?")[0], carpeta), "utf8");
    for (const [, nombre] of fuente.matchAll(/typeof (\w+) !== "undefined" \? \1 : require\(/g)) {
      assert.ok(declarados.has(nombre), `${s} usa ${nombre} antes de que se cargue`);
    }
    for (const [, nombre] of fuente.matchAll(/^(?:const|let|var|function) (\w+)/gm)) declarados.add(nombre);
    if (/OrbitControls/.test(s)) declarados.add("OrbitControls");
  }
});

test("cada elemento que usa la aplicación existe una sola vez", () => {
  const ids = ["titulo", "titulo-escena", "btn-nueva", "btn-continuar", "btn-galeria", "btn-salir",
    "preparar", "dificultad", "semilla", "btn-empezar",
    "juego", "globo", "hud", "hud-gente", "hud-saber", "hud-animo", "hud-puntos", "hud-rival", "hud-bonos",
    "btn-play", "btn-lento", "btn-rapido", "fecha", "panel-desc",
    "tarjeta-decision", "dec-tipo", "dec-titulo", "dec-texto", "dec-opciones",
    "tarjeta-comparacion", "cmp-tu", "cmp-real", "cmp-porque", "cmp-seguir", "cmp-bitacora",
    "avisos", "bitacora", "final", "fin-titulo", "fin-linea", "fin-otra",
    "momento", "momento-escena", "momento-titulo", "momento-texto", "momento-seguir",
    "galeria", "galeria-cuenta", "galeria-lista", "galeria-cerrar"];
  for (const id of ids) {
    const n = [...html.matchAll(new RegExp(`\\bid="${id}"`, "g"))].length;
    assert.equal(n, 1, `id="${id}" aparece ${n} veces`);
  }
  const etiqueta = id => html.match(new RegExp(`<(\\w+)\\b[^>]*\\bid="${id}"[^>]*>`));
  for (const id of ["preparar", "bitacora", "final", "momento", "galeria"]) assert.equal(etiqueta(id)[1], "dialog", id);
  assert.match(etiqueta("tarjeta-decision")[0], /role="dialog"/);
  assert.match(etiqueta("avisos")[0], /aria-live="polite"/);
  // Los tres orígenes
  const origenes = [...html.matchAll(/<input\b[^>]*\bname="origen"[^>]*>/g)].map(m => m[0].match(/\bvalue="(\d)"/)[1]);
  assert.deepEqual(origenes.sort(), ["0", "1", "2"]);
  assert.match(html, /Tu humanidad está lista para la siguiente era… \(próximamente\)/);
  assert.match(html, /<html lang="es">/);
});
