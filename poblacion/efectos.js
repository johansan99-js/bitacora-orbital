// Efectos de un pueblo guiado: traduce los modificadores de los catálogos a los códigos del motor, los suma y lleva los que
// están activos (con su plazo, sus bloqueos y sus números del juego). Lo usan Tu pueblo y «Humanidad». No usa el DOM.
const Efectos = (() => {
  const MotorRef = typeof Motor !== "undefined" ? Motor : require("./motor.js");
  const { BIOMA, ETAPA, INNOVACION, MODS_NEUTROS } = MotorRef;

  // --- Los nombres de los catálogos ("DESIERTO", "AGRICULTORES", "AGRICULTURA") pasan a los códigos del motor ---
  // (desconocido: el comienzo del mensaje de error, con su género: "Bioma desconocido", "Etapa desconocida"…)
  function codigo(tabla, nombre, desconocido) {
    if (!(nombre in tabla)) throw new Error(`${desconocido} en el catálogo: ${nombre}`);
    return tabla[nombre];
  }
  // Los bits de una lista de innovaciones (0 si no hay lista)
  const bits = nombres => (nombres || []).reduce((b, n) => b | codigo(INNOVACION, n, "Innovación desconocida"), 0);
  function traducirDonde(d) {
    const t = { ...d };
    if (d.biomas) t.biomas = d.biomas.map(n => codigo(BIOMA, n, "Bioma desconocido"));
    if (d.etapas) t.etapas = d.etapas.map(n => codigo(ETAPA, n, "Etapa desconocida"));
    return t;
  }
  function traducir(mods) {
    if (!mods) return null;
    const t = { ...mods };
    for (const k of ["aptitud", "capacidad"]) if (mods[k]) t[k] = mods[k].map(({ donde, valor }) => ({ donde: traducirDonde(donde), valor }));
    return t;
  }

  // Suma de varios modificadores: migración, rumbo al ecuador, cruce, desplazamiento y defensas se multiplican; pérdidas y epidemias se suman (la
  // epidemia final, por las defensas); las listas se juntan (con las mismas entradas: setModificadores las compara por identidad); el
  // rumbo es el de la última fuente que trae uno. Siempre un objeto completo, como lo espera setModificadores.
  function combinar(fuentes, bloqueo) {
    const m = { ...MODS_NEUTROS, aptitud: [], capacidad: [], bloqueo };
    let defensas = 1;
    for (const f of fuentes) {
      if (f.aptitud) m.aptitud.push(...f.aptitud);
      if (f.capacidad) m.capacidad.push(...f.capacidad);
      m.migracion *= f.migracion ?? 1;
      m.ecuador *= f.ecuador ?? 1;
      m.cruce *= f.cruce ?? 1;
      m.desplaza *= f.desplaza ?? 1;
      defensas *= f.defensas ?? 1;
      m.perdidaArcaicos += f.perdidaArcaicos ?? 0;
      m.epidemia += f.epidemia ?? 0;
      if (f.evitaArcaicos) m.evitaArcaicos = true;
      if (f.rumbo != null) m.rumbo = f.rumbo;
    }
    m.epidemia *= defensas;
    return m;
  }

  // Los efectos activos de un pueblo. aplicar(mods): recibe la suma completa (p. ej. mods => motor.setModificadores(mods, k));
  // bloqueoBase: los bits de innovación bloqueados al empezar (desbloquear los quita).
  // agregar({ mods, bloqueo, extras, hasta, origen, rasgo }): mods ya traducidos; bloqueo: bits que bloquea mientras dure; extras:
  // números del juego que no van al motor ({ saber: 1.2 }); hasta: el año en que vence (Infinity, para siempre); rasgo: true para
  // los permanentes que se suman después de los demás (los rasgos de Tu pueblo), como se hacía antes de este gestor.
  function crear({ aplicar, bloqueoBase = 0 }) {
    const temporales = [], rasgos = [];
    let siguiente = 1, desbloqueado = 0, cambio = true;

    const bloqueo = () => {
      let b = bloqueoBase & ~desbloqueado;
      for (const lista of [temporales, rasgos]) for (const a of lista) b |= a.bloqueo;
      return b;
    };
    function agregar({ mods = null, bloqueo = 0, extras = null, hasta = Infinity, origen = null, rasgo = false } = {}) {
      const id = siguiente++;
      (rasgo ? rasgos : temporales).push({ id, origen, hasta, mods, bloqueo, extras });
      cambio = true;
      return id;
    }
    function quitar(id) {
      for (const lista of [temporales, rasgos]) {
        const k = lista.findIndex(a => a.id === id);
        if (k >= 0) { lista.splice(k, 1); cambio = true; return true; }
      }
      return false;
    }
    // Quita los que vencen hasta `año` (hasta ≤ año); true si quitó alguno
    function vencer(año) {
      let quito = false;
      for (const lista of [temporales, rasgos])
        for (let k = lista.length - 1; k >= 0; k--) if (lista[k].hasta <= año) { lista.splice(k, 1); quito = true; }
      if (quito) cambio = true;
      return quito;
    }
    function desbloquear(b) { desbloqueado |= b; cambio = true; }
    // El producto de un número del juego entre los activos (1 si ninguno lo trae)
    function extra(nombre) {
      let p = 1;
      for (const lista of [temporales, rasgos]) for (const a of lista) if (a.extras && a.extras[nombre] !== undefined) p *= a.extras[nombre];
      return p;
    }
    // Pasa la suma al motor, solo si algo cambió desde la última vez: primero los temporales, después los rasgos
    function sincronizar() {
      if (!cambio) return false;
      cambio = false;
      const fuentes = [];
      for (const lista of [temporales, rasgos]) for (const a of lista) if (a.mods) fuentes.push(a.mods);
      aplicar(combinar(fuentes, bloqueo()));
      return true;
    }
    const activos = () => [...temporales, ...rasgos].map(({ id, origen, hasta }) => ({ id, origen, hasta }));

    return { agregar, quitar, vencer, desbloquear, bloqueo, extra, activos, sincronizar };
  }

  return { traducir, bits, combinar, crear };
})();
if (typeof module !== "undefined") module.exports = Efectos;
