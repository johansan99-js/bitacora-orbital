// Rutas de migración de un pueblo guiado de «Humanidad»: cuando su gente llega a la puerta de una ruta, la ofrece con su costo,
// su condición del clima de ahora y la opción de moverse solo; tomarla dirige su migración hacia el destino durante un tiempo.
// El catálogo viene de RUTAS (datos/rutas.js) y los números de REGLAS_HUMANIDAD.rutas. No usa el DOM.
const Rutas = (() => {
  const EfectosRef = typeof Efectos !== "undefined" ? Efectos : require("../poblacion/efectos.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");
  const SOLO = { id: "solo", texto: "Moverse solo", detalle: "Sin rumbo fijo: tu gente se mueve por su cuenta, sin costo.", etiquetas: [] };

  // Los datos que puede usar la plantilla de una condición: números ({nivel}) o sí/no ({dato?texto si|texto no}). Cada uno es
  // una función de la ruta ya preparada (x, con las celdas de su llegada) que lee el clima de ahora (motor.climaActual())
  function datoDe(nombre, motor, historia) {
    if (nombre === "nivel") return () => Math.round(Math.max(0, -motor.climaActual().nivelMar));
    if (nombre === "glacial") return () => Math.round(100 * motor.climaActual().intensidadGlacial);
    if (nombre === "sahara") return () => motor.climaActual().humedoSahara;
    if (nombre.startsWith("puente_")) {
      // Sin ese puente en la historia (mundos de prueba), siempre bajo el mar
      const p = historia.puentes.findIndex(b => b.id === nombre.slice(7));
      return () => p >= 0 && motor.climaActual().puentesAbiertos[p] === true;
    }
    if (nombre.startsWith("arcaicos_")) {
      const e = historia.arcaicos.findIndex(a => a.id === nombre.slice(9));
      const { arcaicos: arc, especie } = motor.celdas;
      return x => e >= 0 && x.llegadaCeldas.some(i => arc[i] > 0 && especie[i] === e);
    }
    return null;
  }
  // La plantilla, compilada a una función de la ruta
  function compilar(plantilla, motor, historia, id) {
    const partes = [];
    let resto = plantilla;
    for (let m; (m = /\{([a-z_]+)(?:\?([^|}]*)\|([^}]*))?\}/i.exec(resto));) {
      const dato = datoDe(m[1], motor, historia);
      if (!dato) throw new Error(`La condición de la ruta "${id}" usa un dato desconocido: ${m[1]}`);
      partes.push(resto.slice(0, m.index));
      const si = m[2], no = m[3];
      partes.push(si === undefined ? x => String(dato(x)) : x => (dato(x) ? si : no));
      resto = resto.slice(m.index + m[0].length);
    }
    partes.push(resto);
    return x => partes.map(p => (typeof p === "string" ? p : p(x))).join("");
  }

  // catalogo: como RUTAS; motor: la partida; k: el pueblo (0 tú, 1 la IA); efectos: su gestor (Efectos.crear);
  // reglas: REGLAS_HUMANIDAD (por defecto, la de datos/reglas.js)
  function crear(catalogo, { motor, k, historia, efectos, reglas = ReglasRef }) {
    const R = reglas.rutas, N = motor.celdas.ancho * motor.celdas.alto;
    const mascara = cajas => { const m = new Uint8Array(N); for (const i of motor.celdasEnCajas(cajas)) m[i] = 1; return m; };
    const rutas = catalogo.map(r => {
      const x = { r, puerta: mascara([r.puerta]), llegada: mascara(r.llegada), llegadaCeldas: Array.from(motor.celdasEnCajas(r.llegada)),
        mods: EfectosRef.traducir({ rumbo: { lat: r.destino.lat, lon: r.destino.lon, peso: R.peso }, migracion: R.migracion,
          ...(r.efecto.cruce ? { cruce: r.efecto.cruce } : {}) }) };
      x.condicion = compilar(r.condicion, motor, historia, r.id);
      // abre: un dato de sí o no (como los de la condición) que debe ser verdadero para que la ruta se ofrezca
      if (r.abre) {
        x.abre = datoDe(r.abre, motor, historia);
        if (!x.abre) throw new Error(`La ruta "${r.id}" se abre con un dato desconocido: ${r.abre}`);
      }
      return x;
    });
    const porId = new Map(rutas.map(x => [x.r.id, x]));
    if (porId.size !== rutas.length) throw new Error("Hay rutas con el mismo id");

    // --- Estado ---
    // tomadas y llegadas (con gente en sus cajas de llegada) ya no se ofrecen; vuelve: id → año desde el que se puede volver a ofrecer
    const tomadas = new Set(), llegadas = new Set(), vuelve = new Map();
    let oferta = null, numero = 0, ultimo = null;

    const tocaCaja = (m, celdas) => { for (const i of celdas) if (m[i]) return true; return false; };
    function disponible(x, ctx) {
      if (tomadas.has(x.r.id) || llegadas.has(x.r.id)) return false;
      if (tocaCaja(x.llegada, ctx.medida.celdas)) { llegadas.add(x.r.id); return false; }
      return ctx.año >= (vuelve.get(x.r.id) ?? -Infinity) && x.r.requiere.every(q => ctx.hechos.has(q)) && (!x.abre || x.abre(x)) &&
        tocaCaja(x.puerta, ctx.medida.celdas);
    }

    // Una decisión de ruta con las primeras `R.ofrecer` disponibles (en el orden del catálogo) y «Moverse solo». Con una oferta
    // abierta devuelve la misma, salvo que alguna de sus rutas ya no esté disponible: entonces la descarta y arma otra
    function revisar(ctx) {
      ultimo = ctx;
      const elegibles = rutas.filter(x => disponible(x, ctx));
      if (oferta) {
        if (oferta.opciones.every(o => o.id === "solo" || elegibles.includes(porId.get(o.id)))) return oferta;
        oferta = null;
      }
      if (!elegibles.length) return null;
      const decision = { id: `ruta-${k}-${++numero}`, tipo: "ruta", pueblo: k,
        titulo: "Una ruta hacia tierras nuevas",
        texto: "Tu gente llegó a un paso hacia otras tierras. ¿La guías por él o dejas que se mueva sola?",
        año: Math.round(ctx.año),
        opciones: elegibles.slice(0, R.ofrecer).map(x => {
          const condicion = x.condicion(x);
          return { id: x.r.id, texto: x.r.nombre, detalle: `${x.r.detalle} ${condicion}`, condicion, etiquetas: x.r.etiquetas.slice() };
        }).concat({ ...SOLO, etiquetas: [] }) };
      oferta = decision;
      return decision;
    }

    // Toma la opción elegida de la oferta abierta. Las rutas de la oferta que no se tomaron vuelven tras `R.reofertaSeg` de reloj
    function elegir(decisionId, opcionId) {
      if (!oferta) throw new Error("No hay ninguna oferta de rutas abierta");
      if (decisionId !== oferta.id) throw new Error(`La decisión "${decisionId}" no es la oferta abierta ("${oferta.id}")`);
      if (!oferta.opciones.some(o => o.id === opcionId)) throw new Error(`La decisión "${decisionId}" no tiene la opción "${opcionId}"`);
      const año = ultimo.año, hasta = año + ultimo.añosDe(R.reofertaSeg);
      for (const o of oferta.opciones) if (o.id !== "solo" && o.id !== opcionId) vuelve.set(o.id, hasta);
      oferta = null;
      if (opcionId === "solo") return { comparacion: null, consecuencias: [], momento: null };
      const x = porId.get(opcionId), r = x.r;
      tomadas.add(r.id);
      efectos.agregar({ mods: x.mods, hasta: año + r.efecto.duracion, origen: `ruta:${r.id}` });
      efectos.sincronizar();
      return {
        comparacion: {
          tu: { texto: `Tu pueblo tomó la ruta: ${r.nombre}.`, año: Math.round(año) },
          real: { texto: r.real.texto, fecha: r.real.fecha ? r.real.fecha.slice() : null, fuente: r.real.fuente },
          porque: r.porque
        },
        consecuencias: [{ tipo: "perder", pueblo: k, valor: r.efecto.perder }, { tipo: "animo", pueblo: k, valor: R.animo }],
        momento: r.momento ?? null
      };
    }

    // tomadas: las rutas elegidas, en orden (Juego las suma a ctx.hechos); llegadas: las cerradas porque su gente ya llegó
    const estado = () => ({ tomadas: [...tomadas], llegadas: [...llegadas], ofertas: oferta ? oferta.opciones.map(o => o.id) : [] });

    return { revisar, elegir, estado };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Rutas;
