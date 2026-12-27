// Árbol de descubrimientos de un pueblo guiado de «Humanidad»: ofrece qué investigar, lleva su contador de saber y, al
// completar una investigación, aplica su efecto y arma la tarjeta «Tú / La historia real / Por qué». El catálogo viene de
// DESCUBRIMIENTOS (datos/descubrimientos.js). El saber de aquí es un contador propio: gastarlo no toca el saber del motor.
// No usa el DOM.
const Descubrimientos = (() => {
  const EfectosRef = typeof Efectos !== "undefined" ? Efectos : require("../poblacion/efectos.js");
  const CONDICIONES = {
    // Alguna de sus celdas agrícolas pasa la densidad desde la que el motor deja aparecer ciudades
    densidad_ciudad: (ctx, P) => ctx.medida.densidadMax > P.densidadCiudad
  };

  // catalogo: como DESCUBRIMIENTOS; motor: la partida; k: el pueblo (0 tú, 1 la IA); efectos: su gestor (Efectos.crear, con
  // bloqueoBase = Efectos.bits(catalogo.reglas.bloqueoInicial))
  function crear(catalogo, { motor, k, historia, efectos }) {
    const reglas = catalogo.reglas, P = motor.params();
    // El catálogo, revisado y traducido una vez (los mods traducidos se reutilizan: el motor los compara por identidad)
    const nodos = catalogo.nodos.map((n, orden) => {
      const e = n.efecto || {};
      return { n, orden, mods: EfectosRef.traducir(e.mods), desbloquea: EfectosRef.bits(e.desbloquea) };
    });
    const porId = new Map(nodos.map(x => [x.n.id, x]));
    for (const { n } of nodos) {
      for (const r of n.requiere) if (!porId.has(r)) throw new Error(`El descubrimiento "${n.id}" requiere "${r}", que no existe`);
      if (n.condicion && !CONDICIONES[n.condicion]) throw new Error(`Condición desconocida en "${n.id}": ${n.condicion}`);
    }
    // Las más baratas primero; a igual costo, en el orden del catálogo
    const enOrden = nodos.slice().sort((a, b) => a.n.costo - b.n.costo || a.orden - b.orden);

    // --- Estado ---
    let saber = 0, investigando = null, oferta = null, numero = 0;
    const hechos = [], hechosIds = new Set();

    const disponible = ({ n }, ctx) => !hechosIds.has(n.id) && n.requiere.every(r => hechosIds.has(r)) && ctx.año >= (n.desde ?? -Infinity)
      && (!n.condicion || CONDICIONES[n.condicion](ctx, P));

    // Una decisión de descubrir con las primeras `reglas.ofrecer` disponibles, si no hay investigación. Con una oferta abierta
    // devuelve la misma (así quien la pierda no deja el árbol trabado), salvo que alguna de sus opciones ya no esté disponible
    // (la ciudad, si sus celdas bajaron de la densidad): entonces la descarta y arma otra, con otro id
    function revisar(ctx) {
      if (investigando) return null;
      if (oferta) {
        if (oferta.opciones.every(o => disponible(porId.get(o.id), ctx))) return oferta;
        oferta = null;
      }
      const elegibles = [];
      for (const x of enOrden) if (elegibles.length < reglas.ofrecer && disponible(x, ctx)) elegibles.push(x);
      if (!elegibles.length) return null;
      const decision = { id: `descubrir-${k}-${++numero}`, tipo: "descubrir", pueblo: k,
        titulo: "¿Qué descubre tu pueblo?",
        texto: "Tu gente tiene ideas nuevas. Elige en qué poner su saber.",
        año: Math.round(ctx.año),
        opciones: elegibles.map(({ n }) => ({ id: n.id, texto: n.nombre, detalle: `${n.texto} Cuesta ${n.costo} de saber.`, etiquetas: n.etiquetas.slice() })) };
      oferta = decision;
      return decision;
    }

    // Empieza a investigar la opción elegida de la oferta abierta (no gasta saber: se gasta al completarla)
    function elegir(decisionId, opcionId) {
      if (!oferta) throw new Error("No hay ninguna oferta de descubrimientos abierta");
      if (decisionId !== oferta.id) throw new Error(`La decisión "${decisionId}" no es la oferta abierta ("${oferta.id}")`);
      const o = oferta.opciones.find(x => x.id === opcionId);
      if (!o) throw new Error(`La decisión "${decisionId}" no tiene la opción "${opcionId}"`);
      investigando = porId.get(opcionId);
      oferta = null;
      return { opcion: { id: o.id, texto: o.texto } };
    }

    // Suma saber (lo calcula Juego) y, si alcanza, completa la investigación: resta su costo y aplica su efecto
    function avanzar(s, ctx) {
      if (!(s >= 0) || !Number.isFinite(s)) throw new Error(`Saber inválido: ${s}`);
      saber += s;
      if (!investigando || saber < investigando.n.costo) return null;
      const x = investigando, n = x.n, e = n.efecto, año = Math.round(ctx.año);
      saber -= n.costo;
      investigando = null;
      hechos.push({ id: n.id, año });
      hechosIds.add(n.id);
      if (x.mods || e.extras) efectos.agregar({ mods: x.mods, extras: e.extras || null, origen: `desc:${n.id}` });
      if (x.desbloquea) efectos.desbloquear(x.desbloquea);
      efectos.sincronizar();
      const consecuencias = e.animo ? [{ tipo: "animo", pueblo: k, valor: e.animo }] : [];
      return {
        completado: n.id,
        comparacion: {
          tu: { texto: `Tu pueblo logró: ${n.nombre}.`, año },
          real: { texto: n.real.texto, fecha: n.real.fecha ? n.real.fecha.slice() : null, fuente: n.real.fuente },
          porque: n.porque
        },
        consecuencias,
        fin: e.fin === true
      };
    }

    // Resta saber del contador (un costo, como «Almacenar comida»: Juego pasa la fracción ya convertida en cantidad), sin bajar
    // de cero ni tocar la investigación. Devuelve el saber que queda
    function restar(cantidad) {
      if (!(cantidad >= 0) || !Number.isFinite(cantidad)) throw new Error(`Saber inválido: ${cantidad}`);
      saber = Math.max(0, saber - cantidad);
      return saber;
    }

    function estado() {
      return {
        saber,
        investigando: investigando ? { id: investigando.n.id, costo: investigando.n.costo, progreso: Math.min(1, saber / investigando.n.costo) } : null,
        hechos: hechos.map(h => ({ ...h })),
        ofertas: oferta ? oferta.opciones.map(o => o.id) : []
      };
    }

    return { revisar, elegir, avanzar, restar, estado };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Descubrimientos;
