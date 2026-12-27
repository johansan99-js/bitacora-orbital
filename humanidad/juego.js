// «Humanidad»: la partida entera. Une el motor (con dos pueblos guiados: tú y la IA) con las reglas de la demo (descubrimientos,
// rutas, encuentros, catástrofes, ánimo, la IA rival y los puntos), lleva su propio reloj, la cola de decisiones del jugador, el
// registro para la Bitácora y el final. Todo su azar sale de la semilla (Azar). No usa three.js ni el DOM.
const Juego = (() => {
  const MotorRef = typeof Motor !== "undefined" ? Motor : require("../poblacion/motor.js");
  const EfectosRef = typeof Efectos !== "undefined" ? Efectos : require("../poblacion/efectos.js");
  const PartidaRef = typeof Partida !== "undefined" ? Partida : require("../poblacion/partida.js");
  const AzarRef = typeof Azar !== "undefined" ? Azar : require("./azar.js");
  const MedidasRef = typeof Medidas !== "undefined" ? Medidas : require("./medidas.js");
  const DescubrimientosRef = typeof Descubrimientos !== "undefined" ? Descubrimientos : require("./descubrimientos.js");
  const RutasRef = typeof Rutas !== "undefined" ? Rutas : require("./rutas.js");
  const EncuentrosRef = typeof Encuentros !== "undefined" ? Encuentros : require("./encuentros.js");
  const CatastrofesRef = typeof Catastrofes !== "undefined" ? Catastrofes : require("./catastrofes.js");
  const AnimoRef = typeof Animo !== "undefined" ? Animo : require("./animo.js");
  const RivalRef = typeof Rival !== "undefined" ? Rival : require("./rival.js");
  const PuntosRef = typeof Puntos !== "undefined" ? Puntos : require("./puntos.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");
  const catalogosBase = () => ({
    descubrimientos: typeof DESCUBRIMIENTOS !== "undefined" ? DESCUBRIMIENTOS : require("./datos/descubrimientos.js"),
    rutas: typeof RUTAS !== "undefined" ? RUTAS : require("./datos/rutas.js"),
    encuentros: typeof ENCUENTROS !== "undefined" ? ENCUENTROS : require("./datos/encuentros.js"),
    catastrofes: typeof CATASTROFES !== "undefined" ? CATASTROFES : require("./datos/catastrofes.js")
  });
  const MULTIPLICADORES = PartidaRef.MULTIPLICADORES;
  // Los eventos que no entran al registro: la decisión ya queda como «eleccion», la comparación va con ella y la pausa es del reloj
  const SIN_REGISTRO = new Set(["decision", "comparacion", "pausa"]);

  // opciones: semilla, origen (el tuyo: índice de historia.origenes), dificultad ("facil" | "normal" | "dificil"), catalogos
  // ({ descubrimientos, rutas, encuentros, catastrofes }, por omisión los de datos/), reloj (la función de tiempo en ms, como en
  // Partida), presupuestoMs, velocidades (por omisión REGLAS_HUMANIDAD.reloj.velocidades); para las pruebas, reglas y params (del motor)
  function crear(mundo, historia, opciones = {}) {
    const { semilla = 1, origen = 0, dificultad = "normal" } = opciones;
    const R = opciones.reglas ?? ReglasRef;
    const cat = { ...catalogosBase(), ...(opciones.catalogos || {}) };
    const presupuestoMs = opciones.presupuestoMs ?? 3;
    const reloj = opciones.reloj ?? (() => performance.now());
    const velocidades = opciones.velocidades ?? R.reloj.velocidades;
    const FIN = Math.min(R.reloj.fin, historia.presente);
    const dif = R.dificultades[dificultad];
    if (!dif) throw new Error(`No hay ninguna dificultad "${dificultad}"`);
    if (!historia.origenes[origen]) throw new Error(`No hay origen ${origen}`);

    // --- Inicio: el rival toma otro origen, sorteado con la semilla ---
    const otros = historia.origenes.map((o, i) => i).filter(i => i !== origen);
    if (!otros.length) throw new Error("Hace falta otro origen para el rival");
    const origenes = [origen, otros[Math.floor(AzarRef.crear(AzarRef.derivar(semilla, "ia-origen"))() * otros.length)]];
    const motor = MotorRef.crear(mundo, historia, { semilla, params: opciones.params, pueblos: origenes.map(o => ({ origen: o })), saberGanado: true });
    const minimo = motor.params().minimo;
    const bonos = [dif.jugador || {}, dif.rival || {}];
    const bloqueoBase = EfectosRef.bits(cat.descubrimientos.reglas.bloqueoInicial);
    const efectos = [0, 1].map(k => EfectosRef.crear({ aplicar: mods => motor.setModificadores(mods, k), bloqueoBase }));
    // La tierra que alimenta más (Difícil, para el rival) es un rasgo permanente
    bonos.forEach((b, k) => {
      if (!b.capacidad) return;
      efectos[k].agregar({ mods: EfectosRef.traducir({ capacidad: [{ donde: {}, valor: b.capacidad }] }), rasgo: true, origen: "dificultad" });
    });
    efectos.forEach(e => e.sincronizar());
    // Un refugio de crisis manda sobre el rumbo de una ruta (Efectos usa el rumbo del último agregado): Catastrofes agrega con
    // estos envoltorios, que anotan sus rumbos para volver a ponerlos al final si después se toma una ruta (ver refugioPrimero)
    const refugios = [[], []];
    const efectosCrisis = efectos.map((e, k) => ({ ...e,
      agregar(a) { const id = e.agregar(a); if (a.mods && a.mods.rumbo != null) refugios[k].push({ id, a }); return id; } }));
    const medidas = [0, 1].map(k => MedidasRef.crear(motor, historia, k));
    const arboles = [0, 1].map(k => DescubrimientosRef.crear(cat.descubrimientos, { motor, k, historia, efectos: efectos[k] }));
    const rutas = [0, 1].map(k => RutasRef.crear(cat.rutas, { motor, k, historia, efectos: efectos[k], reglas: R }));
    const animos = [0, 1].map(() => AnimoRef.crear(R));
    const encuentros = EncuentrosRef.crear(cat.encuentros, { motor, historia, efectos, reglas: R });
    const catastrofes = CatastrofesRef.crear(cat.catastrofes, { motor, historia, rng: AzarRef.crear(AzarRef.derivar(semilla, "catastrofes")),
      efectos: efectosCrisis, reglas: R });
    const rival = RivalRef.crear({ semilla, reglas: R });
    const nodos = new Map(cat.descubrimientos.nodos.map(n => [n.id, n]));
    const regiones = new Map(historia.regiones.map(r => [r.id, r]));
    const hitosReales = new Map((historia.hitos || []).map(h => [h.id, h.real]));
    // El saber del juego crece con la gente, pero menos que en proporción (ver datos/descubrimientos.js): sin `exponente`, 1
    const { escala, exponente = 1 } = cat.descubrimientos.reglas;

    // --- Estado ---
    // Por pueblo: medida (la del último paso) y genteAntes (la gente del paso anterior, para congelar los puntos de un extinto);
    // saberVisto: el saberGanado del motor ya sumado; pendiente: saber ganado en una decisión que se suma en el paso siguiente;
    // ultimaSeg: segundos de reloj de su última decisión que no es crisis; ofrecio: si ya tuvo una oferta de descubrir;
    // conocidas: regiones a las que llegó; congelado: sus puntos al extinguirse
    const pueblos = [0, 1].map(k => {
      const medida = medidas[k].medir();
      return { k, vivo: true, medida, genteAntes: medida.total, saberVisto: 0, pendiente: 0, ultimaSeg: -Infinity, ofrecio: false,
        conocidas: new Set(medida.regiones), llegadas: [], crisis: 0, ciudad: false, congelado: null };
    });
    let pasos = 0, seg = 0, jugando = true, mult = 2, debe = 0, fin = null;
    // La prisa (R.reloj.prisa): pasados `desdeSeg` de reloj sin nada para ti (quietoSeg: los segundos de reloj de lo último que
    // te llegó), el reloj de verdad se apura en `rampaSeg` de reloj hasta `max`. Solo cambia cuánto dura en tiempo real: los
    // segundos de reloj (seg) y la partida no cambian. segReal: los segundos de verdad a ×1 que llevaría la partida con la prisa
    const prisaR = R.reloj.prisa ?? { desdeSeg: Infinity, rampaSeg: 1, max: 1 };
    let quietoSeg = 0, segReal = 0;
    const prisa = () => {
      const x = (seg - quietoSeg - prisaR.desdeSeg) / prisaR.rampaSeg;
      return x <= 0 ? 1 : 1 + (prisaR.max - 1) * Math.min(1, x);
    };
    // Lo que te llega (lo que pausa o te muestra algo) y vuelve la prisa a 1: decisiones, llegadas, tus descubrimientos, tus
    // golpes y momentos (el de un golpe tuyo llega junto al golpe) y los avisos que te afectan (los del rival y los de crisis que
    // no te tocan, no)
    const paraTi = e => e.tipo === "decision" || e.tipo === "llegada" ||
      ((e.tipo === "descubrimiento" || e.tipo === "catastrofe" || e.tipo === "momento") && e.pueblo === 0) ||
      (e.tipo === "aviso" && (e.pueblo === 0 || !!(e.aviso && e.aviso.afecta[0])));
    const cola = [], registro = [], acciones = [];
    // avisoDe: decisión de crisis → su aviso; mostrados: aviso → a quién afecta (los que no afectan a nadie no se muestran)
    const avisoDe = new Map(), mostrados = new Map();

    // --- Eventos: como en Partida, cada oyente aislado y, durante un paso, todos esperan a que termine ---
    const oyentes = [];
    const emitir = e => {
      for (const fn of oyentes.slice()) {
        try { fn(e); } catch (err) { console.error(`Un oyente del evento "${e.tipo}" del juego falló:`, err); }
      }
    };
    let enPaso = false, porEmitir = [];
    const anotar = x => registro.push({ paso: pasos, año: Math.round(motor.año()), ...x });
    const avisar = e => {
      if (paraTi(e)) quietoSeg = seg;
      if (!SIN_REGISTRO.has(e.tipo)) anotar(e);
      if (enPaso) porEmitir.push(e); else emitir(e);
    };
    function soltar() { const lista = porEmitir; porEmitir = []; lista.forEach(emitir); }

    // --- Ayudas ---
    const añosDe = s => s * MotorRef.tramo(velocidades, motor.año());
    const hechosDe = k => new Set([...arboles[k].estado().hechos.map(h => h.id), ...rutas[k].estado().tomadas]);
    const ctx = k => ({ año: motor.año(), medida: pueblos[k].medida, hechos: hechosDe(k), añosDe });
    const saberDe = k => arboles[k].estado().saber + pueblos[k].pendiente;
    const gente = k => (pueblos[k].vivo ? motor.pueblos()[k].total() : 0);
    function restarSaber(k, cantidad) {
      const p = pueblos[k], dePendiente = Math.min(p.pendiente, cantidad);
      p.pendiente -= dePendiente;
      arboles[k].restar(cantidad - dePendiente);
    }

    // Las consecuencias de una decisión, un descubrimiento o un golpe (las de un pueblo extinto se ignoran)
    function consecuencias(lista) {
      for (const c of lista || []) {
        const k = c.pueblo;
        if (!pueblos[k].vivo) continue;
        if (c.tipo === "animo") animos[k].cambiar(c.valor);
        else if (c.tipo === "perder") motor.perderPueblo(c.valor, k);
        else if (c.tipo === "soltar") motor.soltarPueblo(c.valor, k, c.celdas ?? null);
        else if (c.tipo === "saber") {
          const cantidad = c.fraccion !== undefined ? -c.fraccion * saberDe(k) : c.valor;
          if (cantidad >= 0) pueblos[k].pendiente += cantidad; else restarSaber(k, -cantidad);
        } else throw new Error(`Consecuencia desconocida: ${c.tipo}`);
      }
    }

    // Tras tomar una ruta, los refugios de crisis activos de ese pueblo vuelven a ponerse últimos: su rumbo manda
    function refugioPrimero(k) {
      const activos = new Set(efectos[k].activos().map(a => a.id));
      refugios[k] = refugios[k].filter(r => activos.has(r.id)).map(r => { efectos[k].quitar(r.id); return { id: efectos[k].agregar(r.a), a: r.a }; });
      efectos[k].sincronizar();
    }

    // Aplica la opción elegida de una decisión del pueblo k; devuelve su comparación (null al empezar un descubrimiento)
    function resolver(k, dec, opcionId) {
      let r;
      if (dec.tipo === "descubrir") { arboles[k].elegir(dec.id, opcionId); r = { comparacion: null, consecuencias: [], momento: null }; }
      else if (dec.tipo === "ruta") { r = rutas[k].elegir(dec.id, opcionId); if (opcionId !== "solo") refugioPrimero(k); }
      else if (dec.tipo === "encuentro") r = encuentros.elegir(dec.id, opcionId, { saber: [saberDe(0), saberDe(1)] });
      else if (dec.tipo === "crisis") r = catastrofes.elegir(dec.id, opcionId, k);
      else throw new Error(`Tipo de decisión desconocido: ${dec.tipo}`);
      consecuencias(r.consecuencias);
      const o = dec.opciones.find(x => x.id === opcionId), comparacion = r.comparacion ?? null;
      anotar({ tipo: "eleccion", pueblo: k, decision: { id: dec.id, tipo: dec.tipo, titulo: dec.titulo }, opcion: { id: o.id, texto: o.texto },
        comparacion, texto: comparacion ? comparacion.tu.texto : null });
      if (r.momento && k === 0) avisar({ tipo: "momento", id: r.momento, pueblo: k });
      return comparacion;
    }

    // El rival decide al instante con lo que ve; su aviso breve no pausa
    function decideRival(dec) {
      const vista = k => ({ gente: pueblos[k].medida.total, saber: saberDe(k), animo: animos[k].valor() });
      const opcion = rival.decidir(dec, { yo: vista(1), otro: vista(0), medida: pueblos[1].medida });
      const texto = rival.aviso(dec, opcion);
      resolver(1, dec, opcion);
      if (texto) avisar({ tipo: "rival", pueblo: 1, decision: dec.tipo, texto });
    }

    // Una decisión del jugador entra a la cola y pausa; se emite al quedar adelante
    function encolar(dec) {
      cola.push(dec);
      jugando = false;
      if (cola.length === 1) avisar({ tipo: "decision", decision: dec });
    }

    // Una oferta de descubrir con una sola opción empieza sola, sin tarjeta ni pausa
    function empezarSola(k, dec) {
      const o = dec.opciones[0];
      arboles[k].elegir(dec.id, o.id);
      // Queda como elección en el registro (sin texto: la línea de tiempo ya lo cuenta con el aviso). No cuenta para ultimaSeg:
      // otra oferta (una ruta, un encuentro) puede llegar en el mismo paso
      anotar({ tipo: "eleccion", pueblo: k, sola: true, decision: { id: dec.id, tipo: dec.tipo, titulo: dec.titulo }, opcion: { id: o.id, texto: o.texto },
        comparacion: null, texto: null });
      if (k === 0) avisar({ tipo: "aviso", pueblo: 0, texto: `Tu pueblo empieza a investigar: ${o.texto}.` });
      else { const texto = rival.aviso(dec, o.id); if (texto) avisar({ tipo: "rival", pueblo: 1, decision: dec.tipo, texto }); }
    }

    // Las decisiones del pueblo k en este paso: sus crisis (sin esperar) y, si ya pasó el intervalo, una sola de las demás, la
    // primera según R.prioridad; hasta su primera oferta de descubrir, esa va antes que rutas y encuentros (la partida empieza
    // por el fuego). Las del jugador van a la cola; las del rival se deciden ya
    function decisiones(k, crisis) {
      const p = pueblos[k], lista = [];
      const puede = seg >= R.reloj.primeraDecisionSeg && seg - p.ultimaSeg >= R.reloj.intervaloSeg;
      const orden = p.ofrecio ? R.prioridad : ["crisis", "descubrir", ...R.prioridad.filter(t => t !== "crisis" && t !== "descubrir")];
      let otra = false;
      for (const tipo of orden) {
        if (tipo === "crisis") { lista.push(...crisis); continue; }
        if (otra || !puede) continue;
        let d = null;
        if (tipo === "encuentro") d = encuentros.revisar(k, ctx(k), pueblos[1 - k].vivo ? pueblos[1 - k].medida : null);
        else if (tipo === "ruta") d = rutas[k].revisar(ctx(k));
        else if (tipo === "descubrir") {
          d = arboles[k].revisar(ctx(k));
          if (d) p.ofrecio = true;
          if (d && d.opciones.length === 1) { empezarSola(k, d); d = null; }
        }
        if (d) { lista.push(d); otra = true; p.ultimaSeg = seg; }
      }
      for (const d of lista) (k === 0 ? encolar : decideRival)(d);
    }

    // Puntos del pueblo k (los de un extinto quedan como estaban al extinguirse)
    function puntosDe(k, genteAhora = gente(k)) {
      const p = pueblos[k];
      if (p.congelado) return p.congelado;
      const descubiertos = arboles[k].estado().hechos.map(h => {
        const n = nodos.get(h.id);
        return { id: h.id, año: h.año, maravilla: !!(n.efecto && n.efecto.maravilla), real: n.real };
      });
      return PuntosRef.calcular({ descubiertos, regiones: p.conocidas, gente: genteAhora, crisisSuperadas: p.crisis, ciudad: p.ciudad,
        llegadas: p.llegadas }, R, historia);
    }

    function extinguir(k) {
      const p = pueblos[k];
      p.congelado = puntosDe(k, p.genteAntes);
      p.vivo = false;
      encuentros.descartar(k);
      if (k === 0) cola.length = 0;
      else avisar({ tipo: "aviso", pueblo: 1, texto: "Tu rival se extinguió." });
    }

    function terminar(motivo, fundador) {
      jugando = false; debe = 0; cola.length = 0;
      const pj = puntosDe(0), pr = puntosDe(1);
      const { tipo, diferencia } = PuntosRef.resultado({ jugador: { puntos: pj.total, extinto: !pueblos[0].vivo }, rival: { puntos: pr.total } }, R);
      // Sin las elecciones del rival: guardan el texto de su comparación («Tu pueblo…»), y de ellas ya se cuenta su aviso
      const linea = registro.filter(x => x.texto && !(x.tipo === "eleccion" && x.pueblo === 1)).map(x => ({ año: x.año, texto: x.texto, pueblo: x.pueblo ?? null }));
      fin = { tipo, motivo, fundador, puntos: [pj.total, pr.total], desglose: [pj.desglose, pr.desglose], diferencia, linea };
      avisar({ tipo: "fin", resultado: resultado() });
    }

    // --- Después de cada paso del motor, en este orden ---
    function despuesDelPaso(añoAntes, d) {
      pasos++;
      // La prisa de este paso es la de antes de darlo (depende solo de la partida: también vale sin reloj)
      const dSeg = d / MotorRef.tramo(velocidades, añoAntes), apuro = prisa();
      seg += dSeg;
      segReal += dSeg / apuro;
      const año = motor.año();
      for (const e of efectos) { e.vencer(año); e.sincronizar(); }
      // 1. Medir a los dos
      for (const p of pueblos) { p.genteAntes = p.medida.total; p.medida = medidas[p.k].medir(); }
      // 2. Saber e investigaciones (la ciudad termina la partida al final del paso)
      const fundadores = [];
      for (const p of pueblos) {
        if (!p.vivo) continue;
        const k = p.k, ganado = motor.pueblos()[k].saberGanado();
        // Por persona, el saber del motor (con sus conexiones y su agricultura) × la gente que lo ganó elevada a `exponente`
        const porGente = exponente === 1 ? 1 : Math.pow(Math.max(1, p.genteAntes), exponente - 1);
        const s = (ganado - p.saberVisto) * porGente * escala * (bonos[k].saber ?? 1) * efectos[k].extra("saber") + p.pendiente;
        p.saberVisto = ganado; p.pendiente = 0;
        const r = arboles[k].avanzar(s, ctx(k));
        if (!r) continue;
        consecuencias(r.consecuencias);
        const n = nodos.get(r.completado);
        if (k === 0) {
          jugando = false;
          avisar({ tipo: "descubrimiento", pueblo: 0, id: r.completado, comparacion: r.comparacion, texto: r.comparacion.tu.texto });
          if (n.momento) avisar({ tipo: "momento", id: n.momento, pueblo: 0 });
        } else anotar({ tipo: "descubrimiento", pueblo: 1, id: r.completado, comparacion: r.comparacion, texto: `Tu rival logró: ${n.nombre}.` });
        if (r.fin) { p.ciudad = true; fundadores.push(k); }
      }
      // Si la partida termina en este paso (ciudad o fecha), no salen avisos nuevos, divisiones ni el momento de un golpe junto
      // al «fin»
      const acaba = fundadores.length > 0 || año >= FIN - 1e-6;
      // 3. Catástrofes: primero los golpes, después los avisos (sus crisis van con las decisiones)
      const { avisos, golpes } = catastrofes.revisar({ año, añosDe }, pueblos.map(p => p.medida));
      const resueltos = new Set(golpes.map(g => g.id));
      // Defensivo: con decisiones en la cola el reloj no avanza, así que aquí la cola siempre está vacía
      for (let j = cola.length - 1; j >= 0; j--) if (cola[j].tipo === "crisis" && resueltos.has(avisoDe.get(cola[j].id))) cola.splice(j, 1);
      for (const g of golpes) {
        consecuencias(g.consecuencias);
        g.superada.forEach((s, k) => { if (s && pueblos[k].vivo) pueblos[k].crisis++; });
        // Se muestra si su aviso se mostró o si tocó a tu pueblo (pudo entrar a la zona después de un aviso que no lo tocaba):
        // nunca te golpea ni te suma una crisis superada en silencio
        const afecta = mostrados.get(g.id), tuyo = (afecta && afecta[0]) || g.perdidas[0] > 0 || g.superada[0];
        mostrados.delete(g.id);
        if (!afecta && !tuyo) continue;
        if (tuyo) jugando = false;
        avisar({ tipo: "catastrofe", pueblo: tuyo ? 0 : 1, golpe: g, texto: g.texto });
        if (g.ocurrio && g.momento && !acaba) avisar({ tipo: "momento", id: g.momento, pueblo: null });
      }
      const crisis = [[], []];
      for (const a of avisos) {
        if (acaba) break;
        if (!a.afecta.some((x, k) => x && pueblos[k].vivo)) continue;
        mostrados.set(a.id, a.afecta.slice());
        avisar({ tipo: "aviso", pueblo: null, aviso: a,
          texto: `Aviso: ${a.nombre} (${Math.max(1, Math.round(a.probabilidad * 100))} % de probabilidad).` });
        a.decisiones.forEach((dec, k) => { if (dec && pueblos[k].vivo) { avisoDe.set(dec.id, a.id); crisis[k].push(dec); } });
      }
      // 4. Ánimo: si un pueblo se divide, una parte de su gente se va con los demás
      for (const p of pueblos) {
        if (acaba || !p.vivo || !animos[p.k].revisar(p.medida, ctx(p.k)).dividido) continue;
        motor.soltarPueblo(R.animo.parte, p.k);
        avisar(p.k === 0 ? { tipo: "aviso", pueblo: 0, texto: "Tu pueblo se dividió: una parte de tu gente se fue con otros grupos." }
          : { tipo: "rival", pueblo: 1, texto: "El pueblo rival se dividió." });
      }
      // 5. Extinciones (un pueblo disuelto entre los demás también cuenta como extinto)
      for (const p of pueblos) if (p.vivo && motor.pueblos()[p.k].total() < minimo) extinguir(p.k);
      // 6. Decisiones, si la partida no termina en este paso
      if (pueblos[0].vivo && !acaba) for (const p of pueblos) if (p.vivo) decisiones(p.k, crisis[p.k]);
      // 7. Llegadas a regiones nuevas (pausan las tuyas a regiones que cuentan, no las de origen)
      for (const p of pueblos) {
        if (!p.vivo) continue;
        for (const id of p.medida.regiones) {
          if (p.conocidas.has(id)) continue;
          p.conocidas.add(id);
          const reg = regiones.get(id), real = reg.hito ? hitosReales.get(reg.hito) ?? null : null;
          p.llegadas.push({ region: id, año: Math.round(año), real });
          if (p.k !== 0 || reg.origen) continue;
          jugando = false;
          avisar({ tipo: "llegada", pueblo: 0, region: id, nombre: reg.nombre, real, texto: `Tu pueblo llegó a ${reg.nombre}.` });
        }
      }
      // 8. Fin
      if (!pueblos[0].vivo) terminar("extincion", null);
      else if (fundadores.length) terminar("ciudad", fundadores.length === 2 ? "ambos" : fundadores[0]);
      else if (año >= FIN - 1e-6) terminar("fecha", null);
    }

    function unPaso() {
      const antes = motor.año(), d = Math.min(motor.pasoMax(), FIN - antes);
      motor.avanzar(d);
      despuesDelPaso(antes, d);
      return d;
    }

    // --- Reloj: como Partida (pasos completos del motor y `debe`), pero la deuda nunca pasa de 10 pasos: un dt enorme (pestaña
    // oculta) no se recupera. Con una decisión abierta no pasa nada. La prisa multiplica los años por segundo de verdad ---
    const añosPorSegundo = () => MotorRef.tramo(velocidades, motor.año()) * MULTIPLICADORES[mult] * prisa();
    function acumular(dt) { debe = Math.min(debe + dt * añosPorSegundo(), 10 * motor.pasoMax()); }
    function aplazar(dt) { if (jugando && !fin && !cola.length && dt > 0) acumular(dt); }
    function paso(dt) {
      if (!jugando || fin || cola.length || !(dt > 0)) return 0;
      enPaso = true;
      try {
        acumular(dt);
        const t0 = reloj();
        let hecho = 0;
        while (jugando && !fin) {
          const d = Math.min(motor.pasoMax(), FIN - motor.año());
          if (debe < d - 1e-6) break;
          unPaso();
          debe -= d;
          hecho += d;
          if (reloj() - t0 >= presupuestoMs) break;
        }
        if (!jugando) debe = 0;   // tras una pausa no se arrastra el resto
        return hecho;
      } finally { enPaso = false; soltar(); }
    }

    // Pasos sin reloj (guardado, prueba de juego): ante una decisión del jugador pregunta a `decide`; null la deja pendiente.
    // hasta: número de pasos del motor
    function avanzarSinReloj({ hasta = Infinity, decide = null } = {}) {
      while (!fin) {
        const dec = cola[0];
        if (dec) {
          const opcion = decide ? decide(dec) : null;
          if (opcion == null) return "decision";
          elegir(dec.id, opcion);
          continue;
        }
        if (pasos >= hasta) return "hasta";
        enPaso = true;
        try { unPaso(); } finally { enPaso = false; soltar(); }
      }
      return "fin";
    }

    // Elige una opción de la decisión pendiente; aplica sus consecuencias y no reanuda el reloj
    function elegir(decisionId, opcionId) {
      const dec = cola[0];
      if (!dec || dec.id !== decisionId) throw new Error(`La decisión "${decisionId}" no es la pendiente${dec ? ` ("${dec.id}")` : ""}`);
      if (!dec.opciones.some(o => o.id === opcionId)) throw new Error(`La decisión "${decisionId}" no tiene la opción "${opcionId}"`);
      const comparacion = resolver(0, dec, opcionId);
      acciones.push({ paso: pasos, decision: decisionId, opcion: opcionId });
      cola.shift();
      quietoSeg = seg;
      if (comparacion) avisar({ tipo: "comparacion", pueblo: 0, comparacion });
      if (cola.length) avisar({ tipo: "decision", decision: cola[0] });
      return { comparacion };
    }

    function vistaPueblo(k) {
      const p = pueblos[k], pt = puntosDe(k), est = arboles[k].estado();
      return { gente: gente(k), saber: saberDe(k), animo: animos[k].valor(), puntos: pt.total, desglose: pt.desglose,
        investigando: est.investigando, descubiertos: est.hechos, regiones: [...p.conocidas], estado: p.vivo ? "vivo" : "extinto" };
    }
    function resultado() {
      if (!fin) return null;
      return { ...fin, puntos: fin.puntos.slice(), desglose: fin.desglose.map(d => ({ ...d })), linea: fin.linea.map(x => ({ ...x })) };
    }

    return {
      motor: () => motor,
      paso,
      aplazar,
      añosPorSegundo,
      // La prisa de ahora (1 = sin apuro), para el indicador de velocidad
      prisa,
      reproduciendo: () => jugando,
      setReproduciendo(b) {
        const iba = jugando;
        jugando = !!b && !fin && !cola.length;
        if (jugando && !iba) quietoSeg = seg;   // al volver de una pausa, el reloj empieza sin prisa
        if (!jugando) debe = 0;
        emitir({ tipo: "pausa" });
        return jugando;
      },
      velocidad(i) { if (Number.isFinite(i)) mult = Math.min(MULTIPLICADORES.length - 1, Math.max(0, Math.round(i))); },
      textoAño: (año = motor.año()) => PartidaRef.textoAño(año, historia.presente),
      decisionPendiente: () => cola[0] ?? null,
      elegir,
      avanzarSinReloj,
      estado: () => ({ año: motor.año(), pasos, semilla, origenes: origenes.slice(), dificultad,
        bonos: { jugador: { ...bonos[0] }, rival: { ...bonos[1] }, texto: dif.texto }, jugador: vistaPueblo(0), rival: vistaPueblo(1),
        // seg: segundos de reloj (a ×1); real: los de verdad a ×1 con la prisa; prisa: la de ahora (1 = sin apuro)
        reloj: { seg, real: segReal, prisa: prisa() } }),
      terminado: () => fin !== null,
      resultado,
      registro: () => registro.slice(),
      // Los efectos activos del pueblo k ({ id, origen, hasta }), para la interfaz y las pruebas
      efectos: k => efectos[k].activos(),
      acciones: () => acciones.map(a => ({ ...a })),
      alEvento(fn) { oyentes.push(fn); }
    };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Juego;
