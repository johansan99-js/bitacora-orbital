// «Humanidad»: los textos que muestra la interfaz, armados a partir de lo que da Juego. Puro: sin DOM ni estado.
// textoAño: la función que convierte un año en texto (Juego.textoAño o Partida.textoAño con el presente).
const Interfaz = (() => {
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");
  const PuebloRef = typeof PUEBLO !== "undefined" ? PUEBLO : require("../poblacion/pueblo-datos.js");

  const RESULTADOS = { victoria: "Victoria", victoria_compartida: "Victoria compartida", derrota_ajustada: "Derrota ajustada", derrota: "Derrota" };
  const TIPOS = { descubrir: "Descubrimiento", ruta: "Ruta", encuentro: "Encuentro", crisis: "Crisis" };

  const textoResultado = tipo => RESULTADOS[tipo] ?? "";
  const textoTipo = tipo => TIPOS[tipo] ?? "Decisión";
  const porcentaje = p => (p >= 0.995 ? Math.round(p * 100) : Math.max(1, Math.round(p * 100)));

  // Un año o un rango de años: «hace 1.000.000 años», «entre hace 75.500 y 72.500 años», «entre 6500 y 5900 a. C.»
  function textoRango(desde, hasta, textoAño) {
    const a = textoAño(desde), b = textoAño(hasta);
    if (a === b) return a;
    const hace = /^hace (.+) años$/, ac = /^(.+) a\. C\.$/;
    if (hace.test(a) && hace.test(b)) return `entre hace ${a.match(hace)[1]} y ${b.match(hace)[1]} años`;
    if (ac.test(a) && ac.test(b)) return `entre ${a.match(ac)[1]} y ${b.match(ac)[1]} a. C.`;
    return `entre ${a} y ${b}`;
  }

  // El texto con la fecha entre paréntesis antes del punto final: «Logró el fuego (hace 299.000 años).»
  function conFecha(texto, fecha) {
    if (!fecha) return texto;
    const sinPunto = texto.replace(/\.\s*$/, "");
    return `${sinPunto} (${fecha}).`;
  }

  // c = { tu: { texto, año }, real: { texto, fecha: [desde, hasta] | null, fuente } | null, porque } (la comparación de Juego)
  function textoComparacion(c, textoAño) {
    const año = c.tu && Number.isFinite(c.tu.año) ? textoAño(c.tu.año) : null;
    const real = c.real && c.real.texto ? c.real : null;
    return {
      tu: `Tú: ${conFecha(c.tu.texto, año)}`,
      real: real ? `La historia real: ${conFecha(real.texto, real.fecha ? textoRango(real.fecha[0], real.fecha[1], textoAño) : null)}` : null,
      porque: c.porque ? `Por qué: ${c.porque}` : null,
      fuente: real && real.fuente ? `Fuente: ${real.fuente}` : null
    };
  }

  // aviso = { probabilidad, desde, hasta } (un aviso de catástrofe o su decisión de crisis)
  const textoProbabilidad = (aviso, textoAño) =>
    `Probabilidad: ${porcentaje(aviso.probabilidad)} % · ${textoRango(aviso.desde, aviso.hasta, textoAño)}`;

  // Los bonos de una dificultad, tal como están en las reglas (en Fácil, el bono es para el jugador)
  const textoBonos = dificultad => (ReglasRef.dificultades[dificultad] ? ReglasRef.dificultades[dificultad].texto : "");

  // Los tres orígenes (en el orden de historia.origenes): los textos del primer momento de Tu pueblo
  const origenes = () => PuebloRef.momentos[0].opciones.map(o => ({ texto: o.texto, detalle: o.detalle }));

  // Números para el panel: «12.300», «1,2 millones»
  function textoGente(n) {
    const x = Math.max(0, Math.round(n));
    if (x >= 1e6) return `${(x / 1e6).toLocaleString("es", { maximumFractionDigits: 1 })} millones`;
    return x.toLocaleString("es");
  }

  // La velocidad del reloj: «×2», y «×2 ⏩» mientras va apurado porque no hay nada que decidir (prisa > 1)
  const textoVelocidad = (mult, prisa = 1) => `×${mult.toLocaleString("es")}${prisa > 1 ? " ⏩" : ""}`;

  return { textoResultado, textoTipo, textoComparacion, textoProbabilidad, textoBonos, textoRango, textoGente, textoVelocidad, origenes };
})();
if (typeof module !== "undefined") module.exports = Interfaz;
