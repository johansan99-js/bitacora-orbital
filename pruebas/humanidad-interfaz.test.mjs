// «Humanidad»: los textos de la interfaz (Interfaz), sin DOM.
import { test } from "node:test";
import assert from "node:assert/strict";
import { require } from "./ayuda.mjs";
const Interfaz = require("../humanidad/interfaz.js");
const Partida = require("../poblacion/partida.js");
const REGLAS_HUMANIDAD = require("../humanidad/datos/reglas.js");

const textoAño = año => Partida.textoAño(año, 2026);

test("textoResultado da el nombre de cada resultado", () => {
  assert.equal(Interfaz.textoResultado("victoria"), "Victoria");
  assert.equal(Interfaz.textoResultado("victoria_compartida"), "Victoria compartida");
  assert.equal(Interfaz.textoResultado("derrota_ajustada"), "Derrota ajustada");
  assert.equal(Interfaz.textoResultado("derrota"), "Derrota");
});

test("textoComparacion arma «Tú / La historia real / Por qué» con la fecha real", () => {
  const c = {
    tu: { texto: "Tu pueblo logró: Fuego controlado.", año: -296974 },
    real: { texto: "En Wonderwerk hay restos de fuego.", fecha: [-997974, -997974], fuente: "Berna et al. (2012), PNAS 109" },
    porque: "Nuestra especie heredó el fuego."
  };
  const t = Interfaz.textoComparacion(c, textoAño);
  assert.equal(t.tu, "Tú: Tu pueblo logró: Fuego controlado (hace 299.000 años).");
  assert.equal(t.real, "La historia real: En Wonderwerk hay restos de fuego (hace 1.000.000 años).");
  assert.equal(t.porque, "Por qué: Nuestra especie heredó el fuego.");
  assert.equal(t.fuente, "Fuente: Berna et al. (2012), PNAS 109");
  // Un rango de fechas
  const r = Interfaz.textoComparacion({ ...c, real: { ...c.real, fecha: [-73474, -70474] } }, textoAño);
  assert.equal(r.real, "La historia real: En Wonderwerk hay restos de fuego (entre hace 75.500 y 72.500 años).");
});

test("textoComparacion sin fecha real ni historia real", () => {
  const c = { tu: { texto: "La amenaza pasó y tu pueblo salió ileso.", año: -9000 },
    real: { texto: "No es un evento con fecha.", fecha: null, fuente: "Simplificación del juego" }, porque: "Así es el juego." };
  const t = Interfaz.textoComparacion(c, textoAño);
  assert.equal(t.tu, "Tú: La amenaza pasó y tu pueblo salió ileso (9000 a. C.).");
  assert.equal(t.real, "La historia real: No es un evento con fecha.");
  // real: null → sin línea de historia (ni fuente)
  const s = Interfaz.textoComparacion({ tu: { texto: "Tu pueblo llegó a Europa.", año: null }, real: null, porque: null }, textoAño);
  assert.deepEqual(s, { tu: "Tú: Tu pueblo llegó a Europa.", real: null, porque: null, fuente: null });
});

test("textoProbabilidad muestra la probabilidad y la ventana del aviso", () => {
  assert.equal(Interfaz.textoProbabilidad({ probabilidad: 0.9, desde: -73474, hasta: -70474 }, textoAño),
    "Probabilidad: 90 % · entre hace 75.500 y 72.500 años");
  assert.equal(Interfaz.textoProbabilidad({ probabilidad: 0.8, desde: -6500, hasta: -5900 }, textoAño),
    "Probabilidad: 80 % · entre 6500 y 5900 a. C.");
  // Nunca «0 %»: una amenaza avisada tiene alguna probabilidad
  assert.equal(Interfaz.textoProbabilidad({ probabilidad: 0.001, desde: -20000, hasta: -20000 }, textoAño),
    "Probabilidad: 1 % · hace 22.000 años");
});

test("textoBonos muestra el texto de cada dificultad tal como está en las reglas", () => {
  assert.equal(Interfaz.textoBonos("normal"), "Las mismas reglas para los dos.");
  for (const [id, d] of Object.entries(REGLAS_HUMANIDAD.dificultades)) assert.equal(Interfaz.textoBonos(id), d.texto);
  assert.equal(Interfaz.textoBonos("nada"), "");
});

test("textoVelocidad muestra el multiplicador y ⏩ mientras el reloj va apurado", () => {
  assert.equal(Interfaz.textoVelocidad(1, 1), "×1");
  assert.equal(Interfaz.textoVelocidad(2, 1), "×2");
  assert.equal(Interfaz.textoVelocidad(2, 3.5), "×2 ⏩");
  assert.equal(Interfaz.textoVelocidad(0.5, 1), `×${(0.5).toLocaleString("es")}`);
});
