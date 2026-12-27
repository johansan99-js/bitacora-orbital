// Encuentros de los dos pueblos guiados de «Humanidad»: con los humanos arcaicos (una vez por especie), en los lugares de África
// (una vez por lugar, con su gente en sus cajas y dentro de sus fechas) y entre ellos, cuando sus
// tierras se tocan (como mucho REGLAS_HUMANIDAD.encuentros.maxRival en toda la partida, contando los de los dos pueblos, y
// separados en el reloj; de a uno: mientras uno está abierto no se abre otro). Las consecuencias son
// de quien elige y, en algunas opciones, del otro pueblo; las aplica Juego. No hay guerra abierta. El catálogo viene de
// ENCUENTROS (datos/encuentros.js). No usa el DOM.
const Encuentros = (() => {
  const EfectosRef = typeof Efectos !== "undefined" ? Efectos : require("../poblacion/efectos.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");

  // catalogo: como ENCUENTROS; historia: sus datos (historia.arcaicos); efectos: [e0, e1], los gestores de cada pueblo; reglas:
  // REGLAS_HUMANIDAD (por defecto, la de datos/reglas.js); motor: la partida, para las cajas de los lugares (hace falta si el
  // catálogo tiene lugares)
  function crear(catalogo, { motor, historia, efectos, reglas = ReglasRef }) {
    const R = reglas.encuentros, { arcaicos: A, rival: V, lugares: L = [] } = catalogo;
    // Los mods de cada opción y de cada herencia, traducidos una vez
    const temporales = new Map(A.opciones.concat(V.opciones, ...L.map(l => l.opciones)).filter(o => o.efecto.mods)
      .map(o => [o, EfectosRef.traducir(o.efecto.mods)]));
    const especies = new Map(historia.arcaicos.map(a => {
      const e = A.especies[a.id];
      if (!e) throw new Error(`El catálogo de encuentros no tiene la especie "${a.id}"`);
      return [a.id, { nombre: a.nombre, momento: e.momento ?? null, etiquetas: e.etiquetas, herencia: EfectosRef.traducir(e.herencia) }];
    }));
    // Cada lugar con sus celdas marcadas
    if (L.length && !motor) throw new Error("Los lugares de los encuentros necesitan el motor para mirar sus cajas");
    const N = motor ? motor.celdas.ancho * motor.celdas.alto : 0;
    const lugares = L.map(l => {
      const caja = new Uint8Array(N);
      for (const i of motor.celdasEnCajas(l.cajas)) caja[i] = 1;
      return { l, caja, desde: l.desde ?? -Infinity, hasta: l.hasta ?? Infinity };
    });
    const lugarPorId = new Map(lugares.map(x => [x.l.id, x]));
    if (lugarPorId.size !== lugares.length) throw new Error("Hay lugares de encuentro con el mismo id");

    // --- Estado ---
    // Por pueblo: abierta, la decisión sin elegir (con lo que hace falta para resolverla); vistas, especies ya encontradas;
    // visitados, lugares ya ofrecidos; ultimo, el contexto de la última revisión. De la partida: rival, encuentros entre los dos
    // pueblos (ofrecidos); proximo, año desde el que puede haber otro; rivalAbierto, si hay uno sin elegir (de cualquiera de los dos)
    const pueblos = [0, 1].map(() => ({ abierta: null, numero: 0, vistas: new Set(), visitados: new Set(), ultimo: null }));
    let rival = 0, proximo = -Infinity, rivalAbierto = false;

    const decision = (k, P, base, extra, e = null) => ({ id: `encuentro-${k}-${++P.numero}`, tipo: "encuentro", pueblo: k, ...extra,
      año: Math.round(P.ultimo.año),
      opciones: base.opciones.map(o => ({ id: o.id, texto: o.texto, detalle: o.detalle,
        etiquetas: (o.efecto.herencia && e ? e.etiquetas : o.etiquetas).slice() })) });

    // Una decisión de encuentro para el pueblo k, o null. otra: la Medida del otro pueblo (null si no hay). Primero los arcaicos,
    // después los lugares (en el orden del catálogo) y al final el rival; con una decisión abierta devuelve la misma
    function revisar(k, ctx, otra) {
      const P = pueblos[k];
      P.ultimo = ctx;
      if (P.abierta) return P.abierta.decision;
      const especie = ctx.medida.arcaicoVecino;
      if (especie !== null && especie !== undefined && !P.vistas.has(especie) && especies.has(especie)) {
        const e = especies.get(especie);
        const d = decision(k, P, A, { especie, titulo: `${A.titulo}: los ${e.nombre.toLowerCase()}`, texto: A.texto }, e);
        P.abierta = { decision: d, especie };
        return d;
      }
      const x = lugares.find(c => !P.visitados.has(c.l.id) && ctx.año >= c.desde && ctx.año <= c.hasta && ctx.medida.celdas.some(i => c.caja[i]));
      if (x) {
        P.visitados.add(x.l.id);
        const d = decision(k, P, x.l, { lugar: x.l.id, titulo: x.l.titulo, texto: x.l.texto });
        P.abierta = { decision: d, especie: null, lugar: x.l.id };
        return d;
      }
      if (otra && !rivalAbierto && rival < R.maxRival && ctx.año >= proximo) {
        const frontera = ctx.medida.fronteraCon(otra);
        if (frontera.length > 0) {
          rival++;
          rivalAbierto = true;
          const d = decision(k, P, V, { titulo: V.titulo, texto: V.texto });
          // Las celdas del otro que tocan las tuyas, por si presionas
          P.abierta = { decision: d, especie: null, suFrontera: otra.fronteraCon(ctx.medida) };
          return d;
        }
      }
      return null;
    }

    // Resuelve la decisión abierta con ese id. estado.saber: [s0, s1], el saber del juego de cada pueblo
    function elegir(decisionId, opcionId, estado) {
      const k = pueblos.findIndex(P => P.abierta && P.abierta.decision.id === decisionId);
      if (k < 0) throw new Error(`No hay ninguna decisión abierta de encuentro con el id "${decisionId}"`);
      const P = pueblos[k], { especie, lugar, suFrontera } = P.abierta, base = especie ? A : lugar ? lugarPorId.get(lugar).l : V;
      const o = base.opciones.find(x => x.id === opcionId);
      if (!o) throw new Error(`La decisión "${decisionId}" no tiene la opción "${opcionId}"`);
      const e = o.efecto, otro = 1 - k, año = P.ultimo.año, ef = efectos[k];
      const consecuencias = [];
      P.abierta = null;
      if (temporales.has(o)) ef.agregar({ mods: temporales.get(o), hasta: año + e.duracion, origen: lugar ? `lugar:${lugar}:${o.id}` : `encuentro:${o.id}` });
      if (especie) {
        P.vistas.add(especie);
        if (e.herencia) ef.agregar({ mods: especies.get(especie).herencia, rasgo: true, origen: `herencia:${especie}` });
        if (e.animo) consecuencias.push({ tipo: "animo", pueblo: k, valor: e.animo });
      } else if (lugar) {
        if (e.saber) consecuencias.push({ tipo: "saber", pueblo: k, valor: e.saber * estado.saber[k] });
        if (e.perder) consecuencias.push({ tipo: "perder", pueblo: k, valor: e.perder });
        if (e.animo) consecuencias.push({ tipo: "animo", pueblo: k, valor: e.animo });
      } else {
        const saber = estado.saber;
        if (e.compartir) consecuencias.push({ tipo: "saber", pueblo: k, valor: e.compartir * saber[otro] }, { tipo: "saber", pueblo: otro, valor: e.compartir * saber[k] });
        if (e.saber) consecuencias.push({ tipo: "saber", pueblo: k, valor: e.saber * saber[k] });
        if (e.perder) consecuencias.push({ tipo: "perder", pueblo: k, valor: e.perder });
        if (e.soltar) consecuencias.push({ tipo: "soltar", pueblo: otro, valor: e.soltar, celdas: suFrontera });
        if (e.animo) consecuencias.push({ tipo: "animo", pueblo: k, valor: e.animo });
        if (e.animoOtro) consecuencias.push({ tipo: "animo", pueblo: otro, valor: e.animoOtro });
        proximo = año + P.ultimo.añosDe(R.esperaSeg) * (e.espera ?? 1);
        rivalAbierto = false;
      }
      ef.sincronizar();
      const tu = especie ? `Con los ${especies.get(especie).nombre.toLowerCase()}, tu pueblo eligió: ${o.texto}.`
        : lugar ? `${base.tu}, tu pueblo eligió: ${o.texto}.` : `Con el pueblo rival, tu pueblo eligió: ${o.texto}.`;
      return {
        comparacion: {
          tu: { texto: tu, año: Math.round(año) },
          real: { texto: base.real.texto, fecha: base.real.fecha ? base.real.fecha.slice() : null, fuente: base.real.fuente },
          porque: base.porque
        },
        consecuencias,
        momento: especie ? especies.get(especie).momento : (base.momento ?? null)
      };
    }

    // Descarta sin elegir la decisión abierta del pueblo k (p. ej. si se extinguió); un encuentro con el rival descartado
    // cuenta para el límite, pero no deja espera
    function descartar(k) {
      const P = pueblos[k];
      if (P.abierta && !P.abierta.especie && !P.abierta.lugar) rivalAbierto = false;
      P.abierta = null;
    }

    // Para el guardado y la interfaz: lo que lleva cada pueblo
    const estado = () => ({ rival, proximo, pueblos: pueblos.map(P => ({ especies: [...P.vistas], lugares: [...P.visitados], abierta: P.abierta ? P.abierta.decision.id : null })) });

    return { revisar, elegir, descartar, estado };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Encuentros;
