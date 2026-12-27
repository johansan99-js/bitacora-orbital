// Mundos, efectos y contexto de prueba para «Humanidad». Los mundos e historias de mentira vienen de ayuda.mjs.
import { require, mundoDePrueba, historiaDePrueba } from "./ayuda.mjs";
export { require, mundoDePrueba, historiaDePrueba };
const Motor = require("../poblacion/motor.js");
const Efectos = require("../poblacion/efectos.js");
const DESCUBRIMIENTOS = require("../humanidad/datos/descubrimientos.js");

// Sin cruces de mar ni navegación que aparezca al azar
export const SIN_AZAR = { cruce: [0, 0, 0], costera: 0 };

// Tira de 9 celdas de estepa con mar alrededor: los dos pueblos guiados en las puntas y gente común en el medio
export const tira = () => mundoDePrueba(["00000000000", "04444444440", "00000000000"], { lonOeste: -11 });
export const historiaTira = (extra = {}) => historiaDePrueba({ origenes: [
  { nombre: "A", lat: 0, lon: -8, personas: 3000 }, { nombre: "B", lat: 0, lon: 8, personas: 3000 },
  { nombre: "C", lat: 0, lon: 0, personas: 3000 }
], ...extra });
// Motor de la tira con dos pueblos guiados y el saber ganado encendido, como en la demo
export function dosPueblos(opciones = {}) {
  const historia = historiaTira();
  const motor = Motor.crear(tira(), historia, { semilla: 7, params: { ...SIN_AZAR, exploracion: 0.01 }, pueblos: [{ origen: 0 }, { origen: 1 }],
    saberGanado: true, ...opciones });
  return { motor, historia };
}

// Los efectos del pueblo k, con los bloqueos iniciales de la demo
export const efectosDe = (motor, k) => Efectos.crear({ aplicar: mods => motor.setModificadores(mods, k),
  bloqueoBase: Efectos.bits(DESCUBRIMIENTOS.reglas.bloqueoInicial) });

// Una Medida sin motor: todo en cero salvo lo que se pase
export const medidaFalsa = (extra = {}) => ({ total: 0, herencia: 0, nCeldas: 0, celdas: new Int32Array(0), regiones: new Set(), costa: 0, fria: 0,
  agricolas: 0, densidadMax: 0, arcaicoVecino: null, fronteraCon: () => new Int32Array(0), ...extra });

// Contexto de prueba (Ctx): un segundo de reloj = 100 años
export const ctxDePrueba = ({ año = -298000, medida = medidaFalsa(), hechos = new Set(), añosDe = s => s * 100, rng = () => 0.5 } = {}) =>
  ({ año, medida, hechos, añosDe, rng });
