// «Humanidad»: la aplicación. Título → preparar → partida (globo, panel, reloj, tarjetas de decisión y de comparación,
// avisos, Bitácora) → final. Juego y Globo se crean recién al empezar o continuar una partida. Guarda tras cada elección,
// cada 30 s de reloj y al ocultar la pestaña (que además pausa). Los momentos ilustrados y la Galería los arma Momentos. En la consola: App.juego(), App.globo(), App.momentos().
const App = (() => {
  const $ = id => document.getElementById(id);
  const reduceMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const guardado = Guardado.crear(Plataforma.almacen);
  let momentos = null;
  const nodos = new Map(DESCUBRIMIENTOS.nodos.map(n => [n.id, n]));
  const rutasPorId = new Map(RUTAS.map(r => [r.id, r]));
  const hitos = new Map(HISTORIA.hitos.map(h => [h.id, h]));
  const regiones = new Map(HISTORIA.regiones.map(r => [r.id, r]));
  const MULT = Partida.MULTIPLICADORES;
  const GUARDAR_SEG = 30, TICK_MS = 250, AVISO_MS = 8000, MAX_AVISOS = 4;

  let juego = null, globo = null, titulo = null, tick = 0, relojSinGlobo = 0;
  // A quién tocó la última catástrofe que se mostró (sus momentos llegan sin pueblo: se muestran solo si fue a tu pueblo)
  let ultimaCatastrofe = null;
  let mult = 2, segSinGuardar = 0, avisoNoGuardo = false, claveRutas = "", claveDesc = "";
  // Pantallas por mostrar, en orden: { tipo: "decision", decision } | { tipo: "comparacion", etiqueta, titulo, comparacion }
  let cola = [], abierta = null;
  // La última decisión elegida (su título encabeza la comparación que sigue)
  let elegida = null;

  // Deja pintar un mensaje antes de un trabajo largo (con la pestaña oculta no hay cuadros: entonces sigue tras 100 ms)
  const esperarPintado = () => new Promise(ok => {
    let hecho = false;
    const listo = () => { if (!hecho) { hecho = true; ok(); } };
    requestAnimationFrame(() => setTimeout(listo, 0));
    setTimeout(listo, 100);
  });
  const textoAño = año => juego.textoAño(año);
  const nombreDe = id => (nodos.get(id) ? nodos.get(id).nombre : id);
  // Lo que se cuenta en la Bitácora y en la línea de tiempo del final. Las elecciones del rival quedan en el registro con el
  // texto de su comparación («Tu pueblo tomó…»): de ellas se cuenta su aviso («Tu rival tomó…»), que también está en el registro
  const contable = x => x.texto && !(x.tipo === "eleccion" && x.pueblo === 1);
  function el(etiqueta, clase, texto) {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }

  // Solo toca el texto si cambió: un lector de pantalla no repite lo mismo en cada tick
  const poner = (id, texto) => { if ($(id).textContent !== texto) $(id).textContent = texto; };

  // --- Avisos (no pausan) ---
  function avisar(texto, clase = "") {
    if (!texto) return;
    const lista = $("avisos"), p = el("p", `aviso ${clase}`.trim(), texto);
    lista.appendChild(p);
    while (lista.children.length > MAX_AVISOS) lista.firstChild.remove();
    setTimeout(() => { p.classList.add("sale"); setTimeout(() => p.remove(), 450); }, AVISO_MS);
  }

  // --- Guardado ---
  function guardar() {
    if (!juego || juego.terminado()) return;
    let ok = false;
    try { ok = guardado.guardar(juego); } catch (e) { console.error("No se pudo guardar:", e); }
    segSinGuardar = 0;
    if (!ok && !avisoNoGuardo) avisar("No se pudo guardar", "discreto");
    avisoNoGuardo = !ok;
  }

  // --- Título ---
  function actualizarContinuar() { $("btn-continuar").disabled = !guardado.hayPartida(); }
  function estadoTitulo(texto) { $("titulo-estado").textContent = texto; }
  function mostrarTitulo() {
    $("juego").hidden = true;
    $("titulo").hidden = false;
    if (titulo) titulo.seguir(); else titulo = Titulo.crear($("titulo-escena"), { reduceMotion });
    actualizarContinuar();
  }

  // --- Preparar ---
  function abrirPreparar() {
    estadoTitulo("");
    $("semilla-error").textContent = "";
    $("dificultad-bonos").textContent = Interfaz.textoBonos($("dificultad").value);
    $("preparar").showModal();
    const marcado = document.querySelector('input[name="origen"]:checked');
    if (marcado) marcado.focus();
  }
  async function empezar(ev) {
    ev.preventDefault();
    const texto = $("semilla").value.trim();
    let semilla;
    if (texto === "") semilla = semillaAlAzar();
    else if (/^\d{1,9}$/.test(texto) && +texto > 0) semilla = +texto;
    else { $("semilla-error").textContent = "La semilla es un número entero positivo (hasta 9 cifras)."; $("semilla").focus(); return; }
    const origen = +document.querySelector('input[name="origen"]:checked').value, dificultad = $("dificultad").value;
    $("preparar").close();
    estadoTitulo("Preparando el mundo…");
    $("btn-nueva").focus();
    await esperarPintado();
    let j;
    try { j = Juego.crear(MUNDO, HISTORIA, { semilla, origen, dificultad }); }
    catch (e) { console.error("No se pudo crear la partida:", e); estadoTitulo("No se pudo crear la partida. Prueba otra vez."); return; }
    estadoTitulo("");
    iniciarPartida(j);
    guardar();
  }
  function semillaAlAzar() {
    try { const a = new Uint32Array(1); crypto.getRandomValues(a); return (a[0] % 999999999) + 1; }
    catch (e) { return (Date.now() % 999999999) + 1; }
  }

  // --- Continuar ---
  async function continuar() {
    $("btn-continuar").disabled = true;
    estadoTitulo("Retomando partida…");
    await esperarPintado();
    const datos = guardado.cargar();
    if (!datos) { estadoTitulo("No hay ninguna partida guardada."); actualizarContinuar(); $("btn-nueva").focus(); return; }
    if (datos.error === "version") {
      estadoTitulo("La partida guardada es de otra versión del juego y no se puede continuar. Puedes empezar una nueva partida.");
      actualizarContinuar(); $("btn-nueva").focus();
      return;
    }
    let j;
    // Unos datos raros (un origen o una dificultad que ya no existen, otra partida) pueden hacer lanzar a Juego.crear o a la
    // reproducción: en cualquier caso se ofrece una partida nueva
    try { j = guardado.restaurar(datos, MUNDO, HISTORIA); }
    catch (e) {
      console.error("No se pudo retomar la partida:", e);
      estadoTitulo("No se pudo retomar la partida guardada. Puedes empezar una nueva partida.");
      actualizarContinuar(); $("btn-nueva").focus();
      return;
    }
    estadoTitulo("");
    iniciarPartida(j);
  }

  // --- La partida ---
  function iniciarPartida(j) {
    juego = j;
    ultimaCatastrofe = null;
    cola = []; abierta = null; mult = 2; segSinGuardar = 0; claveRutas = ""; claveDesc = "";
    juego.velocidad(mult);
    juego.alEvento(e => { if (juego === j) alEvento(e); });
    if (titulo) titulo.detener();
    $("titulo").hidden = true;
    $("juego").hidden = false;
    $("avisos").replaceChildren();
    try {
      globo = Globo.crear({ lienzo: $("globo"), juego, reduceMotion });
      const c = globo.centroPueblo(0);
      if (c) globo.volarA(c.lat, c.lon);
    } catch (e) {
      console.error("El globo 3D no está disponible:", e);
      globo = null;
      avisar("Tu navegador no puede mostrar el globo 3D; la partida sigue sin él.", "discreto");
      iniciarRelojSinGlobo(j);
    }
    tick = setInterval(alTick, TICK_MS);
    actualizarHUD(); actualizarReloj();
    $("btn-play").focus();
    // Restaurada con una decisión abierta: vuelve a mostrarla; si no, el reloj sigue
    const dec = juego.decisionPendiente();
    if (dec) encolar({ tipo: "decision", decision: dec });
    else if (!juego.terminado()) juego.setReproduciendo(true);
  }
  // Sin WebGL el reloj lo lleva la app (sin globo que dibujar)
  function iniciarRelojSinGlobo(j) {
    let antes = performance.now();
    const cuadro = ahora => {
      if (juego !== j) return;
      j.paso(Math.min(0.25, (ahora - antes) / 1000));
      antes = ahora;
      relojSinGlobo = requestAnimationFrame(cuadro);
    };
    relojSinGlobo = requestAnimationFrame(cuadro);
  }
  function terminarPartida() {
    clearInterval(tick); tick = 0;
    cancelAnimationFrame(relojSinGlobo); relojSinGlobo = 0;
    if (globo) { globo.destruir(); globo = null; }
    juego = null; cola = []; abierta = null;
    for (const id of ["tarjeta-decision", "tarjeta-comparacion"]) $(id).hidden = true;
    fondoInerte(false);
  }
  function salirAlTitulo() {
    guardar();
    terminarPartida();
    mostrarTitulo();
    $("btn-nueva").focus();
  }

  function alEvento(e) {
    switch (e.tipo) {
      case "decision": encolar({ tipo: "decision", decision: e.decision }); break;
      case "comparacion": encolar({ tipo: "comparacion", etiqueta: "Tu decisión", titulo: elegida ? elegida.titulo : "Tú y la historia real", comparacion: e.comparacion }); break;
      case "descubrimiento": encolar({ tipo: "comparacion", etiqueta: "Descubrimiento", titulo: nombreDe(e.id), comparacion: e.comparacion }); break;
      case "catastrofe":
        ultimaCatastrofe = e.pueblo;
        if (e.pueblo === 0) encolar({ tipo: "comparacion", etiqueta: e.golpe.ocurrio ? "Catástrofe" : "La amenaza pasó", titulo: e.golpe.nombre, comparacion: e.golpe.comparacion });
        else avisar(e.texto, "crisis");
        break;
      case "llegada": encolar({ tipo: "comparacion", etiqueta: "Tierras nuevas", titulo: e.texto, comparacion: comparacionLlegada(e) }); break;
      case "aviso":
        if (e.aviso) avisar(`Aviso: ${e.aviso.nombre}. ${Interfaz.textoProbabilidad(e.aviso, textoAño)}.`, "crisis");
        else avisar(e.texto);
        break;
      case "rival": avisar(e.texto, "rival"); break;
      case "momento": momento(e); break;
      case "fin": mostrarFinal(e.resultado); break;
      case "pausa": actualizarReloj(); break;
      default: break;
    }
    actualizarHUD();
  }
  // Los momentos ilustrados, solo los de tu pueblo. Se abren cuando termina lo que está pasando (la tarjeta que sigue ya está
  // a la vista), así el foco vuelve a ella al cerrarlos
  function momento(e) {
    const tuyo = e.pueblo === 0 || (e.pueblo == null && ultimaCatastrofe === 0);
    if (!tuyo) return;
    const j = juego;
    setTimeout(() => { if (juego === j) momentos.mostrar(e.id); }, 0);
  }
  // Pausa la partida mientras se ve un momento; al cerrarlo sigue solo si iba y no hay una tarjeta abierta
  function pausarPorMomento() {
    const j = juego;
    if (!j) return null;
    const iba = j.reproduciendo();
    if (iba) j.setReproduciendo(false);
    return () => { if (iba && juego === j && !abierta && !j.terminado() && !document.hidden && !$("bitacora").open) j.setReproduciendo(true); };
  }

  function comparacionLlegada(e) {
    const reg = regiones.get(e.region), hito = reg && reg.hito ? hitos.get(reg.hito) : null;
    return { tu: { texto: e.texto, año: Math.round(juego.estado().año) },
      real: hito ? { texto: hito.texto, fecha: hito.real ? hito.real.slice() : null, fuente: hito.fuente } : null, porque: null };
  }

  // --- Tarjetas ---
  function fondoInerte(si) { $("interfaz-juego").inert = si; $("globo").inert = si; }
  function encolar(p) {
    cola.push(p);
    if (!abierta) siguiente();
  }
  // Muestra lo siguiente de la cola; sin nada más, cierra las tarjetas y el reloj sigue
  function siguiente() {
    $("tarjeta-decision").hidden = true;
    $("tarjeta-comparacion").hidden = true;
    abierta = null;
    if (!juego || juego.terminado()) { fondoInerte(false); return; }
    // Una decisión que ya no es la pendiente (la partida la descartó) no se muestra
    while (cola.length && cola[0].tipo === "decision" && (!juego.decisionPendiente() || juego.decisionPendiente().id !== cola[0].decision.id)) cola.shift();
    const p = cola.shift();
    if (!p) {
      fondoInerte(false);
      mostrarRutasActivas(true);
      $("btn-play").focus();
      if (!juego.decisionPendiente()) juego.setReproduciendo(true);
      return;
    }
    abierta = p;
    fondoInerte(true);
    if (p.tipo === "decision") mostrarDecision(p.decision); else mostrarComparacion(p);
  }

  function mostrarDecision(dec) {
    $("dec-tipo").textContent = Interfaz.textoTipo(dec.tipo);
    $("dec-titulo").textContent = dec.titulo;
    $("dec-texto").textContent = dec.texto;
    const prob = $("dec-prob");
    prob.hidden = dec.tipo !== "crisis";
    prob.textContent = dec.tipo === "crisis" ? Interfaz.textoProbabilidad(dec, textoAño) : "";
    const caja = $("dec-opciones");
    caja.replaceChildren(...dec.opciones.map(o => {
      const b = el("button", "opcion");
      b.type = "button";
      b.append(el("b", null, o.texto));
      if (o.detalle) b.append(el("small", null, o.detalle));
      b.addEventListener("click", () => elegir(dec, o));
      return b;
    }));
    if (globo && dec.tipo === "ruta") {
      globo.mostrarRutas(dec.opciones.filter(o => rutasPorId.has(o.id)).map(o => ({ hasta: rutasPorId.get(o.id).destino, k: 0 })));
    }
    $("tarjeta-decision").hidden = false;
    caja.firstChild.focus();
  }
  function elegir(dec, o) {
    if (!abierta || abierta.tipo !== "decision" || abierta.decision !== dec) return;
    elegida = dec;
    let hecha = false;
    try { juego.elegir(dec.id, o.id); hecha = true; }
    catch (e) {
      console.error("No se pudo aplicar la decisión:", e); avisar("No se pudo aplicar esa decisión.");
      // Si sigue pendiente, su tarjeta vuelve (siguiente() la descarta si no)
      cola.unshift({ tipo: "decision", decision: dec });
    }
    if (hecha && dec.tipo === "descubrir") avisar(`Tu pueblo empieza a investigar: ${o.texto}.`);
    guardar();
    if (globo) globo.dibujar();
    siguiente();
  }

  function mostrarComparacion(p) {
    const t = Interfaz.textoComparacion(p.comparacion, textoAño);
    $("cmp-tipo").textContent = p.etiqueta;
    $("cmp-titulo").textContent = p.titulo;
    $("cmp-tu").textContent = t.tu;
    for (const [id, texto] of [["cmp-real", t.real], ["cmp-porque", t.porque], ["cmp-fuente", t.fuente]]) {
      $(id).textContent = texto || "";
      $(id).hidden = !texto;
    }
    $("tarjeta-comparacion").hidden = false;
    $("cmp-seguir").focus();
  }

  // El foco no sale de una tarjeta abierta: Tab da la vuelta dentro de ella
  function atraparFoco(ev) {
    if (ev.key !== "Tab") return;
    const tarjeta = ev.currentTarget, f = [...tarjeta.querySelectorAll("button:not([disabled])")].filter(b => !b.closest("[hidden]"));
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); }
    else if (!ev.shiftKey && (i === f.length - 1 || i < 0)) { ev.preventDefault(); f[0].focus(); }
  }

  // --- Rutas en el globo: las que tu pueblo y el rival siguen ahora ---
  function mostrarRutasActivas(forzar = false) {
    if (!globo || !juego || (abierta && abierta.tipo === "decision" && abierta.decision.tipo === "ruta")) return;
    const lista = [];
    for (const k of [0, 1]) for (const ef of juego.efectos(k)) {
      const id = typeof ef.origen === "string" && ef.origen.startsWith("ruta:") ? ef.origen.slice(5) : null;
      if (id && rutasPorId.has(id)) lista.push({ id, k, hasta: rutasPorId.get(id).destino });
    }
    const clave = lista.map(r => `${r.k}:${r.id}`).join(",");
    if (!forzar && clave === claveRutas) return;
    claveRutas = clave;
    globo.mostrarRutas(lista);
  }

  // --- Reloj ---
  function actualizarReloj() {
    if (!juego) return;
    const jugando = juego.reproduciendo(), b = $("btn-play");
    b.textContent = jugando ? "❚❚" : "▶";
    b.setAttribute("aria-label", jugando ? "Pausar" : "Seguir");
    // ⏩: el reloj va apurado porque no hay nada que decidir
    const prisa = juego.prisa();
    poner("velocidad", Interfaz.textoVelocidad(MULT[mult], prisa));
    $("velocidad").title = prisa > 1 ? "El tiempo va más rápido mientras no hay nada que decidir" : "";
    $("btn-lento").disabled = mult === 0;
    $("btn-rapido").disabled = mult === MULT.length - 1;
  }
  function alternarReloj() {
    // Con una tarjeta abierta (o el final), ▶ no reanuda
    if (!juego || abierta || juego.terminado()) return;
    juego.setReproduciendo(!juego.reproduciendo());
  }
  function cambiarVelocidad(d) {
    if (!juego) return;
    mult = Math.min(MULT.length - 1, Math.max(0, mult + d));
    juego.velocidad(mult);
    actualizarReloj();
  }
  function alTick() {
    if (!juego) return;
    if (juego.reproduciendo()) {
      segSinGuardar += TICK_MS / 1000;
      if (segSinGuardar >= GUARDAR_SEG) guardar();
    }
    actualizarHUD();
    actualizarReloj();
    mostrarRutasActivas();
  }

  // --- Panel ---
  function actualizarHUD() {
    if (!juego) return;
    const e = juego.estado(), j = e.jugador, r = e.rival;
    $("hud-gente").textContent = Interfaz.textoGente(j.gente);
    $("hud-saber").textContent = Math.floor(j.saber).toLocaleString("es");
    $("hud-animo").textContent = `${Math.round(j.animo)} / 100`;
    $("hud-puntos").textContent = j.puntos.toLocaleString("es");
    $("hud-rival").lastChild.textContent = r.estado === "extinto"
      ? `Rival: extinto (${r.puntos.toLocaleString("es")} puntos)`
      : `Rival: ${r.puntos.toLocaleString("es")} puntos · ${Interfaz.textoGente(r.gente)} personas`;
    $("hud-bonos").textContent = e.bonos.texto;
    poner("fecha", juego.textoAño());
    // Descubrimientos: solo se rehace la lista si cambió algo
    const inv = j.investigando, dec = juego.decisionPendiente(), ofertas = dec && dec.tipo === "descubrir" ? dec.opciones.map(o => o.texto) : [];
    const clave = `${j.descubiertos.map(h => h.id).join()}|${inv ? inv.id : ""}|${ofertas.join()}`;
    if (inv) {
      const prog = $("desc-investigando").querySelector("progress");
      if (prog && clave === claveDesc) prog.value = inv.progreso;
    }
    if (clave === claveDesc) return;
    claveDesc = clave;
    const caja = $("desc-investigando");
    if (inv) {
      const prog = el("progress");
      prog.max = 1; prog.value = inv.progreso;
      prog.setAttribute("aria-label", `Progreso de ${nombreDe(inv.id)}`);
      caja.replaceChildren(el("p", null, `Investigando: ${nombreDe(inv.id)}`), prog);
    } else caja.replaceChildren(el("p", "vacio", "Sin investigación en curso."));
    $("desc-ofertas").replaceChildren(...(ofertas.length ? ofertas.map(t => el("li", null, t)) : [el("li", "vacio", "—")]));
    $("desc-hechos").replaceChildren(...(j.descubiertos.length ? j.descubiertos.map(h => el("li", null, nombreDe(h.id))) : [el("li", "vacio", "Todavía ninguno.")]));
  }

  // --- Bitácora ---
  let bitacoraDesde = null, bitacoraJugaba = false;
  function abrirBitacora(desde) {
    if (!juego) return;
    bitacoraDesde = desde;
    bitacoraJugaba = juego.reproduciendo();
    if (bitacoraJugaba) juego.setReproduciendo(false);
    const e = juego.estado(), origen = Interfaz.origenes()[e.origenes[0]], dificultad = $("dificultad").querySelector(`option[value="${e.dificultad}"]`);
    $("bit-datos").textContent = `Semilla ${e.semilla} · ${origen ? origen.texto : ""} · ${dificultad ? dificultad.textContent : e.dificultad} · ${juego.textoAño()}`;
    const items = juego.registro().filter(contable).map(x => {
      const li = el("li", x.pueblo === 1 ? "rival" : null);
      li.append(el("span", "año", textoAño(x.año)), el("span", null, x.texto));
      if (x.comparacion) {
        const t = Interfaz.textoComparacion(x.comparacion, textoAño), d = el("details");
        d.append(el("summary", null, "La historia real"));
        for (const linea of [t.real, t.porque, t.fuente]) if (linea) d.append(el("p", null, linea));
        if (d.childNodes.length > 1) li.append(d);
      }
      return li;
    });
    $("bit-lista").replaceChildren(...(items.length ? items : [el("li", null, "Todavía no pasó nada que contar.")]));
    $("bitacora").showModal();
    $("bit-cerrar").focus();
  }
  function alCerrarBitacora() {
    if (juego && bitacoraJugaba && !abierta && !juego.terminado()) juego.setReproduciendo(true);
    bitacoraJugaba = false;
    if (bitacoraDesde && !bitacoraDesde.closest("[hidden]")) bitacoraDesde.focus();
  }

  // --- Final ---
  function mostrarFinal(res) {
    guardado.borrar();
    cola = []; abierta = null;
    $("tarjeta-decision").hidden = true;
    $("tarjeta-comparacion").hidden = true;
    fondoInerte(false);
    $("fin-titulo").textContent = Interfaz.textoResultado(res.tipo);
    const motivos = {
      ciudad: res.fundador === "ambos" ? "Los dos pueblos fundaron una ciudad a la vez." : res.fundador === 0 ? "Tu pueblo fundó la primera ciudad." : "Tu rival fundó la primera ciudad.",
      extincion: "Tu pueblo se extinguió.",
      fecha: "Llegó el 3000 a. C. sin que nadie fundara una ciudad."
    };
    $("fin-motivo").textContent = motivos[res.motivo] || "";
    $("fin-proxima").hidden = res.motivo === "extincion";   // un pueblo extinto no pasa a la siguiente era
    const NOMBRES = { descubrimientos: "Descubrimientos", regiones: "Regiones", poblacion: "Población", crisis: "Crisis superadas", maravilla: "Maravilla", adelanto: "Adelantos", ciudad: "Ciudad" };
    const columna = k => {
      const ul = el("ul");
      for (const [id, v] of Object.entries(res.desglose[k])) if (v) ul.append(el("li", null, `${NOMBRES[id] || id}: ${v}`));
      return [el("p", "total", `${res.puntos[k].toLocaleString("es")} puntos`), ul];
    };
    $("fin-tu").replaceChildren(...columna(0));
    $("fin-ia").replaceChildren(...columna(1));
    const ciudad = nodos.get("ciudad");
    $("fin-real").replaceChildren(...(ciudad ? [el("p", null, ciudad.real.texto), el("p", "fuente", `Fuente: ${ciudad.real.fuente}`)] : []));
    $("fin-linea").replaceChildren(...juego.registro().filter(contable).map(x => {
      const li = el("li", x.pueblo === 1 ? "rival" : null);
      li.append(el("span", "año", textoAño(x.año)), el("span", null, x.texto));
      return li;
    }));
    actualizarReloj();
    if ($("bitacora").open) $("bitacora").close();
    $("final").showModal();
    $("fin-otra").focus();
  }

  // --- Arranque ---
  function iniciar() {
    // Los textos de los orígenes salen del catálogo de Tu pueblo
    const origenes = Interfaz.origenes();
    document.querySelectorAll(".origen").forEach((lab, i) => {
      if (!origenes[i]) return;
      lab.querySelector(".origen-texto").textContent = origenes[i].texto;
      lab.querySelector(".origen-detalle").textContent = origenes[i].detalle;
    });
    $("btn-nueva").addEventListener("click", abrirPreparar);
    $("btn-continuar").addEventListener("click", continuar);
    momentos = Momentos.crear({ raiz: document, galeria: guardado.galeria, reduceMotion, pausar: pausarPorMomento });
    $("btn-galeria").addEventListener("click", () => { estadoTitulo(""); momentos.abrirGaleria(); });
    $("btn-salir").addEventListener("click", () => Plataforma.salir());
    $("dificultad").addEventListener("change", () => { $("dificultad-bonos").textContent = Interfaz.textoBonos($("dificultad").value); });
    $("form-preparar").addEventListener("submit", empezar);
    $("btn-volver").addEventListener("click", () => { $("preparar").close(); $("btn-nueva").focus(); });
    $("btn-play").addEventListener("click", alternarReloj);
    $("btn-lento").addEventListener("click", () => cambiarVelocidad(-1));
    $("btn-rapido").addEventListener("click", () => cambiarVelocidad(1));
    $("btn-bitacora").addEventListener("click", ev => abrirBitacora(ev.currentTarget));
    $("btn-menu").addEventListener("click", salirAlTitulo);
    $("cmp-seguir").addEventListener("click", () => { if (abierta && abierta.tipo === "comparacion") siguiente(); });
    $("cmp-bitacora").addEventListener("click", ev => abrirBitacora(ev.currentTarget));
    $("tarjeta-decision").addEventListener("keydown", atraparFoco);
    $("tarjeta-comparacion").addEventListener("keydown", atraparFoco);
    $("bit-cerrar").addEventListener("click", () => $("bitacora").close());
    $("bitacora").addEventListener("close", alCerrarBitacora);
    // El final no se cierra con Esc: se elige otra partida o volver al título
    $("final").addEventListener("cancel", ev => ev.preventDefault());
    $("fin-otra").addEventListener("click", () => { $("final").close(); terminarPartida(); mostrarTitulo(); abrirPreparar(); });
    $("fin-salir").addEventListener("click", () => { $("final").close(); terminarPartida(); mostrarTitulo(); $("btn-nueva").focus(); });
    // Pestaña oculta: pausa y guarda (al volver sigue en pausa, sin recuperar el tiempo perdido)
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden || !juego || juego.terminado()) return;
      juego.setReproduciendo(false);
      guardar();
    });
    window.addEventListener("pagehide", guardar);
    mostrarTitulo();
    $("btn-nueva").focus();
  }

  iniciar();
  return { juego: () => juego, globo: () => globo, momentos: () => momentos, guardar };
})();
