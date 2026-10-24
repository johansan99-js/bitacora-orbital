// «Humanidad»: el guardado. Una partida se guarda como su semilla, su origen, su dificultad, cuántos pasos dio el motor y las
// elecciones del jugador (Datos); restaurarla es volver a jugarla sin reloj con esas elecciones, porque todo su azar sale de la
// semilla. Pesa unos pocos KB y no depende del estado interno del motor. Va detrás de un Almacen (memoria o el storage del
// navegador; Electron podrá dar otro) que nunca lanza. No usa el DOM.
//
// Datos = { v: 1, version: REGLAS_HUMANIDAD.version, semilla, origen, dificultad, pasos, acciones: [{ paso, decision, opcion }] }
// v es el formato de los Datos; version, la de las reglas. Si alguna no es la de ahora, cargar() da { error: "version" }.

// Almacen = { leer(clave) → string | null, escribir(clave, texto) → true si se escribió, borrar(clave) }
const Almacen = (() => {
  function memoria() {
    const mapa = new Map();
    return {
      leer: clave => (mapa.has(clave) ? mapa.get(clave) : null),
      escribir(clave, texto) { mapa.set(clave, String(texto)); return true; },
      borrar(clave) { mapa.delete(clave); }
    };
  }

  // storage: un Storage del navegador (localStorage) o una función que lo da. Con una función, el acceso mismo (que en el
  // navegador lanza SecurityError con las cookies bloqueadas) queda dentro del try. Nunca lanza; sin storage, leer da null
  function navegador(storage) {
    const obtener = () => { const s = typeof storage === "function" ? storage() : storage; return s || null; };
    return {
      leer(clave) {
        try { const s = obtener(); if (!s) return null; const v = s.getItem(clave); return typeof v === "string" ? v : null; }
        catch (e) { return null; }
      },
      escribir(clave, texto) {
        try { const s = obtener(); if (!s) return false; s.setItem(clave, String(texto)); return true; }
        catch (e) { console.warn("No se pudo guardar:", e && e.message); return false; }
      },
      borrar(clave) {
        try { const s = obtener(); if (s) s.removeItem(clave); }
        catch (e) { /* sin almacenamiento no hay nada que borrar */ }
      }
    };
  }

  return { memoria, navegador };
})();

const Guardado = (() => {
  const JuegoRef = typeof Juego !== "undefined" ? Juego : require("./juego.js");
  const ReglasRef = typeof REGLAS_HUMANIDAD !== "undefined" ? REGLAS_HUMANIDAD : require("./datos/reglas.js");
  const FORMATO = 1;
  const CLAVE_PARTIDA = "humanidad.partida", CLAVE_GALERIA = "humanidad.galeria";
  const NO_COINCIDE = "La partida guardada no coincide con estas reglas";

  const entero = (x, min = 0) => Number.isInteger(x) && x >= min;
  const accionValida = a => a && typeof a === "object" && entero(a.paso) && typeof a.decision === "string" && typeof a.opcion === "string";
  // Los Datos con la forma de ahora (la versión ya se revisó)
  const valido = d => Number.isFinite(d.semilla) && entero(d.origen) && typeof d.dificultad === "string" && entero(d.pasos) &&
    Array.isArray(d.acciones) && d.acciones.every(accionValida);

  function leerJSON(almacen, clave) {
    const texto = almacen.leer(clave);
    if (texto == null) return null;
    try { return JSON.parse(texto); } catch (e) { return null; }
  }

  function crear(almacen) {
    // Datos | { error: "version" } | null (sin partida o con datos corruptos)
    function cargar() {
      const d = leerJSON(almacen, CLAVE_PARTIDA);
      if (!d || typeof d !== "object" || Array.isArray(d)) return null;
      // Sin ningún número de versión no es una partida guardada: basura
      if (!Number.isFinite(d.v) && !Number.isFinite(d.version)) return null;
      if (d.v !== FORMATO || d.version !== ReglasRef.version) return { error: "version" };
      if (!valido(d)) return null;
      return { v: d.v, version: d.version, semilla: d.semilla, origen: d.origen, dificultad: d.dificultad, pasos: d.pasos,
        acciones: d.acciones.map(a => ({ paso: a.paso, decision: a.decision, opcion: a.opcion })) };
    }

    // true si quedó guardada (la app puede avisar «no se pudo guardar»)
    function guardar(juego) {
      const e = juego.estado();
      const datos = { v: FORMATO, version: ReglasRef.version, semilla: e.semilla, origen: e.origenes[0], dificultad: e.dificultad,
        pasos: e.pasos, acciones: juego.acciones() };
      return almacen.escribir(CLAVE_PARTIDA, JSON.stringify(datos)) === true;
    }

    // Vuelve a jugar la partida sin reloj hasta datos.pasos, con las elecciones guardadas en orden. Una decisión sin acción solo
    // vale si es la última (se guardó con ella abierta): queda pendiente. opciones: las de Juego.crear (reloj, presupuestoMs…)
    function restaurar(datos, mundo, historia, opciones = {}) {
      const juego = JuegoRef.crear(mundo, historia, { ...opciones, semilla: datos.semilla, origen: datos.origen, dificultad: datos.dificultad });
      const acciones = datos.acciones;
      let i = 0;
      const decide = dec => {
        const pasos = juego.estado().pasos, a = acciones[i];
        if (!a) {
          if (pasos === datos.pasos) return null;
          throw new Error(NO_COINCIDE);
        }
        if (a.paso !== pasos || a.decision !== dec.id || !dec.opciones.some(o => o.id === a.opcion)) throw new Error(NO_COINCIDE);
        i++;
        return a.opcion;
      };
      juego.avanzarSinReloj({ hasta: datos.pasos, decide });
      if (i !== acciones.length || juego.estado().pasos !== datos.pasos) throw new Error(NO_COINCIDE);
      return juego;
    }

    // Los momentos vistos (ids), en el orden en que se desbloquearon, sin repetir
    const galeria = {
      lista() {
        const l = leerJSON(almacen, CLAVE_GALERIA);
        return Array.isArray(l) ? l.filter(x => typeof x === "string") : [];
      },
      desbloquear(id) {
        const l = galeria.lista();
        if (l.includes(id)) return;
        l.push(id);
        almacen.escribir(CLAVE_GALERIA, JSON.stringify(l));
      }
    };

    return {
      guardar,
      cargar,
      // Hay algo que ofrecer al abrir: una partida (o una de otra versión, para avisarlo); nada con datos corruptos
      hayPartida: () => cargar() !== null,
      borrar() { almacen.borrar(CLAVE_PARTIDA); },
      restaurar,
      galeria
    };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = { Almacen, Guardado };
