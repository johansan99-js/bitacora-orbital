// Encuentros de los dos pueblos guiados de «Humanidad»: con los humanos arcaicos (una vez por especie) y entre ellos, cuando sus
// tierras se tocan (como mucho REGLAS_HUMANIDAD.encuentros.maxRival en toda la partida, contando los de los dos pueblos, y
// separados en el reloj; de a uno: mientras uno está abierto no se abre otro). Las consecuencias son
// de quien elige y, en algunas opciones, del otro pueblo; las aplica Juego. No hay guerra abierta. El catálogo viene de
// ENCUENTROS (datos/encuentros.js). No usa el DOM.
const Encuentros = (() => {
  const EfectosRef = typeof Efectos !== "undefined" ? Efectos : require("../poblacion/efectos.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");

  // catalogo: como ENCUENTROS; historia: sus datos (historia.arcaicos); efectos: [e0, e1], los gestores de cada pueblo; reglas:
  // REGLAS_HUMANIDAD (por defecto, la de datos/reglas.js). Si se pasa `motor` (como a Rutas), se ignora: lo que se mira del mapa
  // ya viene en las Medidas
  function crear(catalogo, { historia, efectos, reglas = ReglasRef }) {
    const R = reglas.encuentros, { arcaicos: A, rival: V } = catalogo;
    // Los mods de cada opción y de cada herencia, traducidos una vez
    const temporales = new Map(A.opciones.concat(V.opciones).filter(o => o.efecto.mods).map(o => [o, EfectosRef.traducir(o.efecto.mods)]));
    const especies = new Map(historia.arcaicos.map(a => {
      const e = A.especies[a.id];
      if (!e) throw new Error(`El catálogo de encuentros no tiene la especie "${a.id}"`);
      return [a.id, { nombre: a.nombre, momento: e.momento ?? null, etiquetas: e.etiquetas, herencia: EfectosRef.traducir(e.herencia) }];
    }));

    // --- Estado ---
    // Por pueblo: abierta, la decisión sin elegir (con lo que hace falta para resolverla); vistas, especies ya encontradas;
    // ultimo, el contexto de la última revisión. De la partida: rival, encuentros entre los dos pueblos (ofrecidos); proximo,
    // año desde el que puede haber otro; rivalAbierto, si hay uno sin elegir (de cualquiera de los dos)
    const pueblos = [0, 1].map(() => ({ abierta: null, numero: 0, vistas: new Set(), ultimo: null }));
    let rival = 0, proximo = -Infinity, rivalAbierto = false;

    const decision = (k, P, base, extra, e = null) => ({ id: `encuentro-${k}-${++P.numero}`, tipo: "encuentro", pueblo: k, ...extra,
      año: Math.round(P.ultimo.año),
      opciones: base.opciones.map(o => ({ id: o.id, texto: o.texto, detalle: o.detalle,
        etiquetas: (o.efecto.herencia && e ? e.etiquetas : o.etiquetas).slice() })) });

    // Una decisión de encuentro para el pueblo k, o null. otra: la Medida del otro pueblo (null si no hay). Primero los arcaicos;
    // con una decisión abierta devuelve la misma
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
      const P = pueblos[k], { especie, suFrontera } = P.abierta, base = especie ? A : V;
      const o = base.opciones.find(x => x.id === opcionId);
      if (!o) throw new Error(`La decisión "${decisionId}" no tiene la opción "${opcionId}"`);
      const e = o.efecto, otro = 1 - k, año = P.ultimo.año, ef = efectos[k];
      const consecuencias = [];
      P.abierta = null;
      if (temporales.has(o)) ef.agregar({ mods: temporales.get(o), hasta: año + e.duracion, origen: `encuentro:${o.id}` });
      if (especie) {
        P.vistas.add(especie);
        if (e.herencia) ef.agregar({ mods: especies.get(especie).herencia, rasgo: true, origen: `herencia:${especie}` });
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
      const datos = especie ? A : V;
      return {
        comparacion: {
          tu: { texto: especie ? `Con los ${especies.get(especie).nombre.toLowerCase()}, tu pueblo eligió: ${o.texto}.` : `Con el pueblo rival, tu pueblo eligió: ${o.texto}.`,
                año: Math.round(año) },
          real: { texto: datos.real.texto, fecha: datos.real.fecha ? datos.real.fecha.slice() : null, fuente: datos.real.fuente },
          porque: datos.porque
        },
        consecuencias,
        momento: especie ? especies.get(especie).momento : (V.momento ?? null)
      };
    }

    // Descarta sin elegir la decisión abierta del pueblo k (p. ej. si se extinguió); un encuentro con el rival descartado
    // cuenta para el límite, pero no deja espera
    function descartar(k) {
      const P = pueblos[k];
      if (P.abierta && !P.abierta.especie) rivalAbierto = false;
      P.abierta = null;
    }

    // Para el guardado y la interfaz: lo que lleva cada pueblo
    const estado = () => ({ rival, proximo, pueblos: pueblos.map(P => ({ especies: [...P.vistas], abierta: P.abierta ? P.abierta.decision.id : null })) });

    return { revisar, elegir, descartar, estado };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Encuentros;
