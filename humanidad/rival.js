// La IA rival de «Humanidad»: elige una opción de las mismas Decisiones que ve el jugador (descubrir, ruta, encuentro, crisis)
// y arma el aviso breve de lo que hizo. Decide con unas reglas fijas y, si ninguna aplica, por puntaje: la suma de los pesos de
// las etiquetas de cada opción según su perfil (REGLAS_HUMANIDAD.rival.perfiles) más un poco de azar con semilla (flujo "rival").
// Aplicar lo elegido es cosa de Juego. No usa el DOM.
const Rival = (() => {
  const AzarRef = typeof Azar !== "undefined" ? Azar : require("./azar.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");
  // Los perfiles que puede tocar en suerte (equilibrado es el del jugador automático)
  const SORTEABLES = ["expansivo", "sabio", "cauto"];
  // Un encuentro entre los dos pueblos guiados (no con arcaicos ni en un lugar de África)
  const conElOtro = d => d.tipo === "encuentro" && !d.especie && !d.lugar;

  // semilla: la de la partida; perfil: uno de REGLAS_HUMANIDAD.rival.perfiles (sin él, se sortea entre SORTEABLES)
  function crear({ semilla, perfil, reglas = ReglasRef }) {
    const R = reglas.rival, A = reglas.animo;
    const rng = AzarRef.crear(AzarRef.derivar(semilla, "rival"));
    if (perfil === undefined) perfil = SORTEABLES[Math.floor(rng() * SORTEABLES.length)];
    const pesos = R.perfiles[perfil];
    if (!pesos) throw new Error(`No hay ningún perfil de rival "${perfil}"`);

    // Cuánto ánimo costaría un costo de crisis. Solo `perder` toca el ánimo, y solo a través del hambre (animo.js): cada caída
    // de `caidaHambre` de la herencia cuesta `hambre`, y perder esa fracción de su gente baja la herencia como mucho en la misma
    // fracción. Se cuenta esa fracción entera, desde el último máximo (la vista no trae ese máximo). Perderla toda cuenta como
    // caer bajo cualquier mínimo. Con las opciones de hoy (perder 3 %) nunca llega a una caída, así que la regla del ánimo
    // mínimo no salta; queda por si cambian
    function animoDe(costo) {
      if (!costo || !costo.perder) return 0;
      const resto = 1 - costo.perder, piso = 1 - A.caidaHambre;
      if (resto <= 0) return -Infinity;
      let nivel = 1, caidas = 0;
      while (resto <= nivel * piso) { caidas++; nivel *= piso; }
      return caidas * A.hambre;
    }

    // Crisis: la de menor pérdida esperada (`reduce`, que ya trae la costa según la Medida del pueblo), salvo las que dejarían el
    // ánimo bajo el mínimo; si todas lo harían, la de menor pérdida igual
    function crisis(opciones, vista) {
      const aguanta = opciones.filter(o => vista.yo.animo + animoDe(o.costo) >= R.animoMinimo);
      const candidatas = aguanta.length ? aguanta : opciones;
      return candidatas.reduce((m, o) => (o.reduce < m.reduce ? o : m)).id;
    }

    // Puntaje: Σ peso de las etiquetas + ruido; gana el mayor (un número de rng por opción, siempre)
    function puntaje(opciones) {
      let mejor = null, max = -Infinity;
      for (const o of opciones) {
        const p = o.etiquetas.reduce((s, e) => s + (pesos[e] ?? 0), 0) + R.ruido * rng();
        if (p > max) { max = p; mejor = o; }
      }
      return mejor.id;
    }

    // vista: { yo: { gente, saber, animo }, otro: { gente, saber, animo }, medida }. Devuelve el id de la opción elegida
    function decidir(decision, vista) {
      const opciones = decision.opciones;
      if (!opciones || !opciones.length) throw new Error(`La decisión "${decision.id}" no tiene opciones`);
      if (decision.tipo === "crisis") return crisis(opciones, vista);
      // Encuentro con el otro pueblo (los de arcaicos traen `especie`; los de los lugares de África, `lugar`): presiona solo
      // si es expansivo y mucho más grande; si sabe menos, comparte; si no, por puntaje sin presionar
      if (conElOtro(decision)) {
        const { yo, otro } = vista, hay = id => opciones.some(o => o.id === id);
        if (perfil === "expansivo" && yo.gente > R.presionar * otro.gente && hay("presionar")) return "presionar";
        if (yo.saber < otro.saber && hay("compartir")) return "compartir";
        const sinPresionar = opciones.filter(o => o.id !== "presionar");
        return puntaje(sinPresionar.length ? sinPresionar : opciones);
      }
      return puntaje(opciones);
    }

    // El aviso breve para el jugador de lo que eligió el rival, con los nombres de los datos; null si no lo merece (moverse
    // solo, los arcaicos y los lugares de África, la preparación ante una crisis: esa la ve el jugador en la suya)
    function aviso(decision, opcionId) {
      const o = decision.opciones.find(x => x.id === opcionId);
      if (!o) throw new Error(`La decisión "${decision.id}" no tiene la opción "${opcionId}"`);
      if (decision.tipo === "ruta") return opcionId === "solo" ? null : `Tu rival tomó la ruta: ${o.texto}.`;
      if (decision.tipo === "descubrir") return `Tu rival empieza a investigar: ${o.texto}.`;
      if (conElOtro(decision)) {
        return opcionId === "presionar" ? "Tu rival te presiona en la frontera." : `Tu rival eligió: ${o.texto}.`;
      }
      return null;
    }

    return { perfil, decidir, aviso };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Rival;
