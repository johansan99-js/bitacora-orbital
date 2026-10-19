// Catástrofes de «Humanidad»: no las elige nadie. Cada una avisa antes, con su probabilidad y su ventana visibles, y ofrece a
// cada pueblo afectado una decisión «crisis» para prepararse; después ocurre (o no) y golpea a la gente común y a los dos pueblos
// guiados en su zona, más fuerte al grande y disperso. Las fechadas caen en una ventana alrededor de su fecha real; las demás saltan
// al azar. Todo su azar sale de `rng` (el flujo "catastrofes"): no toca el del motor. El catálogo viene de CATASTROFES
// (datos/catastrofes.js) y los números de REGLAS_HUMANIDAD.catastrofes. No usa el DOM.
const Catastrofes = (() => {
  const EfectosRef = typeof Efectos !== "undefined" ? Efectos : require("../poblacion/efectos.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");

  // catalogo: como CATASTROFES; rng: () => [0, 1) con semilla; efectos: [e0, e1], los gestores de cada pueblo (su
  // extra("perdidaCatastrofe") multiplica sus pérdidas); reglas: REGLAS_HUMANIDAD (por defecto, la de datos/reglas.js)
  function crear(catalogo, { motor, historia, rng, efectos, reglas = ReglasRef }) {
    const R = reglas.catastrofes, minimo = motor.params().minimo;
    const { region, habitadas: hab } = motor.celdas;
    const opciones = catalogo.opciones;
    const ids = new Set(catalogo.lista.map(c => c.id));
    if (ids.size !== catalogo.lista.length) throw new Error("Hay catástrofes con el mismo id");

    // Las celdas de cada zona fija, una vez (sin repetir: una celda cuenta solo en la primera zona que la incluye)
    function zonasFijas(c) {
      const vistas = new Set();
      return c.zonas.map(z => {
        if (z.region) return null;
        let cajas = z.cajas;
        if (z.puente) { const p = historia.puentes.find(b => b.id === z.puente); cajas = p ? p.cajas : []; }
        const celdas = Int32Array.from(Array.from(motor.celdasEnCajas(cajas)).filter(i => !vistas.has(i)));
        for (const i of celdas) vistas.add(i);
        return { celdas, fraccion: z.fraccion };
      });
    }
    const cats = catalogo.lista.map(c => ({ c, zonas: zonasFijas(c) }));
    // Las celdas de cada región (por su índice en historia.regiones), cuando se necesitan
    const celdasRegion = new Map();
    function deRegion(r) {
      if (!celdasRegion.has(r)) celdasRegion.set(r, Int32Array.from(Array.from(motor.celdasEnCajas(historia.regiones[r].cajas)).filter(i => region[i] === r)));
      return celdasRegion.get(r);
    }
    // La región con más gente de los pueblos guiados (−1 si no hay nadie)
    function regionMasGente() {
      const suma = new Float64Array(historia.regiones.length), pbs = motor.pueblos(), n = motor.nHabitadas();
      for (let h = 0; h < n; h++) {
        const i = hab[h];
        if (region[i] < 0) continue;
        for (const pb of pbs) suma[region[i]] += pb.tuyos[i];
      }
      let mejor = -1;
      for (let r = 0; r < suma.length; r++) if (suma[r] > 0 && (mejor < 0 || suma[r] > suma[mejor])) mejor = r;
      return mejor;
    }
    // Los mods de cada opción y de cada refugio, traducidos una vez (el motor los compara por identidad)
    const modsOpcion = new Map(opciones.filter(o => o.efecto.mods).map(o => [o.id, EfectosRef.traducir(o.efecto.mods)]));
    const modsRefugio = new Map(cats.map(({ c }) => [c.id, EfectosRef.traducir(c.refugio
      ? { rumbo: { lat: c.refugio.lat, lon: c.refugio.lon, peso: R.refugio.peso }, migracion: R.refugio.migracion }
      : { migracion: R.refugio.migracion })]));

    // --- Estado ---
    // activas: los avisos sin resolver, en orden; avisadas: las fechadas que ya avisaron (avisan una sola vez)
    const activas = [], avisadas = new Set();
    let anterior = null, numero = 0, ultimas = null;
    const decisionesN = efectos.map(() => 0);

    // Cuánto reduce la pérdida esa opción para un pueblo con esa Medida
    const reduceDe = (o, medida) => (o.efecto.costa !== undefined ? 1 - o.efecto.costa * (medida ? medida.costa : 0) : o.efecto.reduce);
    const costoDe = o => (o.efecto.saber ? { saber: o.efecto.saber } : o.efecto.perder ? { perder: o.efecto.perder } : null);
    const porcentaje = p => (p >= 0.995 ? Math.round(p * 100) : Math.max(1, Math.round(p * 100)));

    function decisionCrisis(x, k, ctx) {
      const { c } = x;
      return { id: `crisis-${k}-${++decisionesN[k]}`, tipo: "crisis", pueblo: k, catastrofe: c.id,
        titulo: x.nombre,
        texto: `${c.texto} Hay un ${porcentaje(c.probabilidad)} % de probabilidad de que ocurra. ¿Cómo se prepara tu pueblo?`,
        año: Math.round(ctx.año), probabilidad: c.probabilidad, desde: x.desde, hasta: x.hasta,
        opciones: opciones.map(o => ({ id: o.id, texto: o.texto,
          detalle: o.id === "migrar" && c.refugio ? `${o.detalle} Rumbo: ${c.refugio.nombre}.` : o.detalle,
          etiquetas: o.etiquetas.slice(), reduce: reduceDe(o, ultimas && ultimas[k]), costo: costoDe(o) })) };
    }

    // Avisa ahora: sortea si ocurre y cuándo (siempre dos números de rng, ocurra o no), y arma la decisión de cada afectado
    function avisar(cx, ctx) {
      const { c } = cx, año = ctx.año, plazo = ctx.añosDe(R.avisoSeg);
      const desde = c.tipo === "fechada" ? c.fecha - c.ventana : año + plazo;
      const hasta = c.tipo === "fechada" ? c.fecha + c.ventana : desde + 2 * c.ventana;
      const ocurre = rng() < c.probabilidad;
      // Nunca antes de que pase el plazo del aviso (solo importa si el paso del reloj es grueso o la partida empezó tarde)
      const cuando = Math.max(desde + rng() * (hasta - desde), año + plazo);
      let zonas = cx.zonas, nombre = c.nombre;
      if (c.zonas.some(z => z.region)) {
        const r = regionMasGente();
        if (r < 0) return null;
        nombre = c.nombre.replace("{region}", historia.regiones[r].nombre);
        zonas = c.zonas.map((z, j) => (z.region ? { celdas: deRegion(r), fraccion: z.fraccion } : cx.zonas[j]));
      }
      const pbs = motor.pueblos();
      const afecta = efectos.map((e, k) => !!pbs[k] && zonas.some(z => z.celdas.some(i => pbs[k].tuyos[i] > 0)));
      const x = { id: `catastrofe-${++numero}`, c, nombre, zonas, ocurre, cuando, desde, hasta, afecta, preparado: efectos.map(() => null) };
      x.decisiones = afecta.map((a, k) => (a ? decisionCrisis(x, k, ctx) : null));
      activas.push(x);
      return { id: x.id, catastrofe: c.id, nombre, probabilidad: c.probabilidad, desde, hasta, afecta: afecta.slice(), decisiones: x.decisiones.slice() };
    }

    // Resuelve un aviso: golpea si ocurre, o «La amenaza pasó»
    function resolver(x, ctx, medidas) {
      const { c } = x, año = Math.round(ctx.año), pbs = motor.pueblos();
      if (!x.ocurre) {
        const consecuencias = [];
        x.afecta.forEach((a, k) => { if (a) consecuencias.push({ tipo: "animo", pueblo: k, valor: R.animoPaso }); });
        return { id: x.id, catastrofe: c.id, nombre: x.nombre, año, cuando: x.cuando, ocurrio: false,
          texto: `La amenaza pasó: ${x.nombre.charAt(0).toLowerCase()}${x.nombre.slice(1)} no llegó.`,
          perdidas: efectos.map(() => 0), superada: efectos.map(() => false), consecuencias, momento: null,
          comparacion: comparacion(x, `La amenaza pasó y tu pueblo salió ileso.`, año) };
      }
      const antes = efectos.map((e, k) => (pbs[k] ? pbs[k].total() : 0));
      const enZona = efectos.map((e, k) => !!pbs[k] && x.zonas.some(z => z.celdas.some(i => pbs[k].tuyos[i] > 0)));
      const mayor = Math.max(0, ...medidas.map(m => m.total));
      const factor = efectos.map((e, k) => {
        const m = medidas[k], grande = mayor > 0 ? m.total / mayor : 0, disperso = Math.min(1, m.nCeldas / R.celdasDispersas);
        const reduce = x.preparado[k] ? x.preparado[k].reduce : 1;
        return (0.5 + 0.5 * grande * disperso) * reduce * e.extra("perdidaCatastrofe");
      });
      for (const z of x.zonas) {
        if (!z.celdas.length) continue;
        motor.golpear(z.celdas, z.fraccion);
        factor.forEach((f, k) => { if (enZona[k] && f > 0) motor.perderPueblo(Math.min(1, z.fraccion * f), k, z.celdas); });
      }
      const despues = efectos.map((e, k) => (pbs[k] ? pbs[k].total() : 0));
      const perdidas = antes.map((a, k) => (a > 0 ? (a - despues[k]) / a : 0));
      const superada = perdidas.map((p, k) => enZona[k] && despues[k] >= minimo && p < R.superada);
      return { id: x.id, catastrofe: c.id, nombre: x.nombre, año, cuando: x.cuando, ocurrio: true, texto: `${x.nombre}: ocurrió.`,
        perdidas, superada, consecuencias: [], momento: c.momento ?? null,
        comparacion: comparacion(x, enZona[0] ? `Tu pueblo perdió el ${Math.round(perdidas[0] * 100)} % de su gente.` : "Tu pueblo estaba lejos y no perdió a nadie.", año) };
    }
    const comparacion = (x, texto, año) => ({
      tu: { texto, año },
      real: { texto: x.c.real.texto, fecha: x.c.real.fecha ? x.c.real.fecha.slice() : null, fuente: x.c.real.fuente },
      porque: x.c.porque
    });

    // Después de cada paso, con las Medidas de los dos pueblos: primero resuelve los avisos cuyo momento llegó (o cuya ventana
    // terminó sin que ocurrieran), después avisa las nuevas, en el orden del catálogo
    function revisar(ctx, medidas) {
      ultimas = medidas;
      const golpes = [], avisos = [];
      for (let j = 0; j < activas.length;) {
        const x = activas[j];
        if (ctx.año >= (x.ocurre ? x.cuando : Math.max(x.hasta, x.cuando))) { activas.splice(j, 1); golpes.push(resolver(x, ctx, medidas)); }
        else j++;
      }
      const dt = anterior === null ? 0 : ctx.año - anterior;
      anterior = ctx.año;
      for (const cx of cats) {
        const c = cx.c;
        if (activas.some(x => x.c === c)) continue;
        let toca = false;
        if (c.tipo === "fechada") toca = !avisadas.has(c.id) && ctx.año >= c.fecha - c.ventana - ctx.añosDe(R.avisoSeg);
        else if (dt > 0 && ctx.año >= (c.desde ?? -Infinity) && ctx.año <= (c.hasta ?? Infinity) && !(c.soloSeco && motor.climaActual().humedoSahara))
          toca = rng() < 1 - Math.exp(-c.tasa * dt);
        if (!toca) continue;
        if (c.tipo === "fechada") avisadas.add(c.id);
        const aviso = avisar(cx, ctx);
        if (aviso) avisos.push(aviso);
      }
      return { avisos, golpes };
    }

    // El pueblo k se prepara para la crisis con esa decisión. estado.saber: [s0, s1], el saber del juego de cada pueblo (solo
    // hace falta para «Almacenar comida»). Las consecuencias (saber negativo, perder, ánimo) las aplica Juego
    function elegir(decisionId, opcionId, k, estado = null) {
      const x = activas.find(a => a.decisiones[k] && a.decisiones[k].id === decisionId && !a.preparado[k]);
      if (!x) throw new Error(`No hay ninguna decisión de crisis abierta con el id "${decisionId}" para el pueblo ${k}`);
      const o = opciones.find(p => p.id === opcionId);
      if (!o) throw new Error(`La decisión "${decisionId}" no tiene la opción "${opcionId}"`);
      const e = o.efecto, año = anterior;   // el de la última revisión: Juego no deja pasar el tiempo con una decisión abierta
      const consecuencias = [];
      if (e.saber) {
        if (!estado || !Number.isFinite(estado.saber?.[k])) throw new Error("Almacenar comida necesita estado.saber");
        consecuencias.push({ tipo: "saber", pueblo: k, valor: -e.saber * estado.saber[k] });
      }
      if (e.perder) consecuencias.push({ tipo: "perder", pueblo: k, valor: e.perder });
      if (e.animo) consecuencias.push({ tipo: "animo", pueblo: k, valor: e.animo });
      if (e.rumbo) efectos[k].agregar({ mods: modsRefugio.get(x.c.id), hasta: año + x.c.duracion, origen: `crisis:${o.id}` });
      if (modsOpcion.has(o.id)) efectos[k].agregar({ mods: modsOpcion.get(o.id), hasta: año + e.duracion, origen: `crisis:${o.id}` });
      efectos[k].sincronizar();
      x.preparado[k] = { opcion: o.id, reduce: reduceDe(o, ultimas && ultimas[k]) };
      return {
        comparacion: comparacion(x, `Ante ${x.nombre.charAt(0).toLowerCase()}${x.nombre.slice(1)}, tu pueblo eligió: ${o.texto}.`, Math.round(año)),
        consecuencias
      };
    }

    // Los avisos sin resolver (para la interfaz y el guardado)
    const pendientes = () => activas.map(x => ({ id: x.id, catastrofe: x.c.id, nombre: x.nombre, probabilidad: x.c.probabilidad,
      desde: x.desde, hasta: x.hasta, afecta: x.afecta.slice(), decisiones: x.decisiones.slice(),
      preparado: x.preparado.map(p => (p ? p.opcion : null)) }));

    return { revisar, elegir, pendientes };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Catastrofes;
