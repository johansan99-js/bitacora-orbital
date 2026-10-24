// Puntos de avance de un pueblo guiado de «Humanidad» y el resultado de la partida. Puro: recibe los valores ya armados (los arma
// Juego) y no mira el estado de otros módulos. No usa el DOM.
const Puntos = (() => {
  // Las regiones que cuentan salen de historia.regiones (sin `origen`). En la página HISTORIA es global; en Node se lee el módulo
  const HistoriaRef = typeof HISTORIA !== "undefined" ? HISTORIA : require("../poblacion/datos.js");

  // Las regiones sin `origen` de cada historia, calculadas una vez
  const contables = new WeakMap();
  function regionesQueCuentan(historia) {
    let ids = contables.get(historia);
    if (!ids) { ids = new Set(historia.regiones.filter(r => !r.origen).map(r => r.id)); contables.set(historia, ids); }
    return ids;
  }

  // La fecha real [desde, hasta] de un descubrimiento o una llegada: un par, o el `real` del catálogo ({ texto, fecha, fuente }).
  // null si no tiene
  function fechaReal(x) {
    const r = x.real;
    if (Array.isArray(r)) return r;
    if (r && Array.isArray(r.fecha)) return r.fecha;
    return null;
  }

  // v = { descubiertos: [{ id, año, maravilla, real }], regiones: Set<id>, gente, crisisSuperadas, ciudad, llegadas: [{ region,
  // año, real }] }; reglas: REGLAS_HUMANIDAD.puntos (o REGLAS_HUMANIDAD entera); historia: la de las regiones (por omisión la del
  // juego). Adelanto: +1 por cada descubrimiento o llegada con fecha real cuyo año es anterior al inicio de esa fecha
  function calcular(v, reglas, historia = HistoriaRef) {
    const R = reglas.puntos ?? reglas;
    const cuentan = regionesQueCuentan(historia);
    let nRegiones = 0;
    for (const id of v.regiones) if (cuentan.has(id)) nRegiones++;
    let nAdelanto = 0;
    for (const x of [...v.descubiertos, ...v.llegadas]) {
      const real = fechaReal(x);
      if (real && x.año < real[0]) nAdelanto++;
    }
    const desglose = {
      descubrimientos: v.descubiertos.length * R.descubrimiento,
      regiones: nRegiones * R.region,
      poblacion: Math.round(R.poblacion * Math.log10(1 + Math.max(0, v.gente) / 1000)),
      crisis: v.crisisSuperadas * R.crisis,
      maravilla: v.descubiertos.filter(d => d.maravilla).length * R.maravilla,
      adelanto: nAdelanto * R.adelanto,
      ciudad: v.ciudad ? R.ciudad : 0
    };
    let total = 0;
    for (const p of Object.values(desglose)) total += p;
    return { total, desglose };
  }

  // Resultado para el jugador. diferencia = puntos del jugador − puntos del rival (positiva si vas ganando). Victoria compartida
  // si la diferencia es a lo sumo `empate` del mayor (con [0, 0] también); derrota si el rival saca más de (1 + margen) veces
  // tus puntos o tu pueblo se extinguió; si no, victoria o derrota ajustada según quién tenga más
  function resultado({ jugador, rival }, reglas) {
    const R = reglas.puntos ?? reglas;
    const j = jugador.puntos, r = rival.puntos, diferencia = j - r;
    let tipo;
    if (jugador.extinto) tipo = "derrota";
    else if (Math.abs(diferencia) <= R.empate * Math.max(j, r)) tipo = "victoria_compartida";
    else if (r > (1 + R.margen) * j) tipo = "derrota";
    else tipo = j > r ? "victoria" : "derrota_ajustada";
    return { tipo, diferencia };
  }

  return { calcular, resultado };
})();
if (typeof module !== "undefined") module.exports = Puntos;
