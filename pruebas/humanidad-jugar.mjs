// Prueba de juego de «Humanidad»: partidas completas con el mapa real, con un jugador automático razonable (la IA con el perfil
// «equilibrado» y su propia semilla), comparadas con los criterios del plan. Los orígenes rotan entre partidas.
// Los segundos de reloj salen de REGLAS_HUMANIDAD.reloj.velocidades (a ×1) sobre los años jugados; la duración estimada suma
// SEG_DECISION por cada decisión del jugador y SEG_MOMENTO por cada momento ilustrado. Segundos entre decisiones de una partida:
// su reloj entre sus decisiones; huecos: también el del inicio a la primera y el de la última al final. Gana la IA si el resultado
// es derrota o derrota ajustada. El A/B (semillas 1001–1010, Normal) fuerza cada opción la primera vez que se ofrece y cuenta,
// por semilla, cuál deja al jugador con más puntos (sin contar empates).
// Uso: node pruebas/humanidad-jugar.mjs [partidas=20] [--sin-ab] [--detalle]   (sale con código 1 si algo no cumple)
//   --sin-ab    no corre el A/B de opciones (informativo; son 70 partidas más)
//   --detalle   una línea por partida (a la salida de errores)
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const MUNDO = require("../poblacion/mundo.js"), HISTORIA = require("../poblacion/datos.js"), Motor = require("../poblacion/motor.js");
const Juego = require("../humanidad/juego.js"), Rival = require("../humanidad/rival.js"), Azar = require("../humanidad/azar.js");
const REGLAS = require("../humanidad/datos/reglas.js");
const CATASTROFES = require("../humanidad/datos/catastrofes.js");

const args = process.argv.slice(2), opciones = new Set(args.filter(a => a.startsWith("--")));
const n = Number(args.find(a => !a.startsWith("--")) || 20);
const conAB = !opciones.has("--sin-ab"), detalle = opciones.has("--detalle");
const SEG_DECISION = 25, SEG_MOMENTO = 8, PARES_AB = 10;
const DIFICULTADES = ["facil", "normal", "dificil"];
const velocidades = REGLAS.reloj.velocidades;

// Una partida. politica: "bot" (equilibrado) o "recolector" (el mismo, pero nunca elige cultivo); forzar: { tipo, opcion } fuerza
// esa opción la primera vez que el jugador tiene una decisión de ese tipo que la ofrece (para el A/B)
function jugar(semilla, origen, dificultad, politica = "bot", forzar = null) {
  const t0 = performance.now();
  const juego = Juego.crear(MUNDO, HISTORIA, { semilla, origen, dificultad, presupuestoMs: Infinity });
  const motor = juego.motor();
  const bot = Rival.crear({ semilla: Azar.derivar(semilla, "bot"), perfil: "equilibrado" });
  // sequias: avisos de las catástrofes al azar (las sequías) que se mostraron; crisis: decisiones de crisis del jugador
  let momentos = 0, sequias = 0, crisis = 0;
  const AL_AZAR = new Set(CATASTROFES.lista.filter(c => c.tipo === "azar").map(c => c.id));
  juego.alEvento(e => { if (e.tipo === "momento") momentos++; if (e.tipo === "aviso" && e.aviso && AL_AZAR.has(e.aviso.catastrofe)) sequias++; });
  // Reloj: avanzarSinReloj da a lo sumo un paso por llamada, así que basta con mirar el año antes de cada decisión y al final
  let seg = 0, añoVisto = motor.año();
  const sincronizar = () => { const a = motor.año(); if (a > añoVisto) { seg += (a - añoVisto) / Motor.tramo(velocidades, añoVisto); añoVisto = a; } };
  const momentosDecision = [];
  let primeraDescubrir = null, rutaTemprana = false, forzada = false;
  const vista = x => ({ gente: x.gente, saber: x.saber, animo: x.animo });
  function decide(dec) {
    sincronizar();
    momentosDecision.push(seg);
    if (dec.tipo === "descubrir" && primeraDescubrir === null) primeraDescubrir = seg;
    if (dec.tipo === "crisis") crisis++;
    if (dec.tipo === "ruta" && motor.año() < -50000) rutaTemprana = true;
    if (forzar && !forzada && dec.tipo === forzar.tipo && dec.opciones.some(o => o.id === forzar.opcion)) { forzada = true; return forzar.opcion; }
    const e = juego.estado(), v = { yo: vista(e.jugador), otro: vista(e.rival), medida: null };
    if (politica === "recolector" && dec.tipo === "descubrir") {
      const sin = dec.opciones.filter(o => o.id !== "cultivo");
      if (sin.length) return bot.decidir({ ...dec, opciones: sin }, v);
    }
    return bot.decidir(dec, v);
  }
  for (let p = 1; juego.avanzarSinReloj({ hasta: p, decide }) !== "fin"; p++) sincronizar();
  sincronizar();
  const r = juego.resultado(), e = juego.estado();
  const huecos = momentosDecision.map((s, i) => s - (i ? momentosDecision[i - 1] : 0)).concat(seg - (momentosDecision.at(-1) ?? 0));
  const hechos = k => (k === 0 ? e.jugador : e.rival).descubiertos.map(h => h.id);
  return {
    semilla, origen, dificultad, politica, ms: performance.now() - t0,
    seg, decisiones: momentosDecision.length, momentos, sequias, crisis, minutos: (seg + SEG_DECISION * momentosDecision.length + SEG_MOMENTO * momentos) / 60,
    entre: momentosDecision.length ? seg / momentosDecision.length : Infinity, hueco: Math.max(...huecos), primeraDescubrir, rutaTemprana,
    tipo: r.tipo, motivo: r.motivo, fundador: r.fundador, puntos: r.puntos, año: Math.round(e.año),
    extintos: [e.jugador.estado === "extinto", e.rival.estado === "extinto"], gente: [e.jugador.gente, e.rival.gente],
    cultivo: [hechos(0).includes("cultivo"), hechos(1).includes("cultivo")], nHechos: [hechos(0).length, hechos(1).length]
  };
}

const pct = (arr, q) => { const a = [...arr].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };
const fmtAño = a => a < -10000 ? `hace ${Math.round((HISTORIA.presente - a) / 1000)} mil` : `${-Math.round(a)} a. C.`;
const mill = x => x >= 1e6 ? `${(x / 1e6).toFixed(1)} mill.` : x >= 1e3 ? `${Math.round(x / 1e3)} mil` : `${Math.round(x)}`;
const ganaIA = x => x.tipo === "derrota" || x.tipo === "derrota_ajustada";
function linea(x) {
  if (!detalle) return;
  process.stderr.write(`\n  s${x.semilla} o${x.origen} ${x.dificultad.padEnd(7)} ${x.politica.padEnd(10)} ${x.tipo.padEnd(19)} ${x.motivo.padEnd(9)} ${fmtAño(x.año).padEnd(13)} ` +
    `pts ${x.puntos.join("/").padEnd(8)} gente ${x.gente.map(mill).join("/").padEnd(18)} desc ${x.nHechos.join("/").padEnd(6)} cultivo ${x.cultivo.map(c => (c ? "sí" : "no")).join("/")} ` +
    `ruta<50k ${x.rutaTemprana ? "sí" : "no"} dec ${x.decisiones} (crisis ${x.crisis}, sequías ${x.sequias}) ${Math.round(x.minutos)} min hueco ${Math.round(x.hueco)} s 1.ª ${x.primeraDescubrir === null ? "-" : Math.round(x.primeraDescubrir)} s`);
}

// --- Partidas: n por dificultad (mismas semillas) y n del recolector en Normal ---
const res = Object.fromEntries(DIFICULTADES.map(d => [d, []])), recolector = [];
for (let s = 1; s <= n; s++) {
  const origen = (s - 1) % 3;
  for (const d of DIFICULTADES) { const x = jugar(s, origen, d); res[d].push(x); linea(x); }
  const x = jugar(s, origen, "normal", "recolector");
  recolector.push(x); linea(x);
  if (!detalle) process.stderr.write(".");
}

// --- A/B (informativo): cada opción de la primera oferta de descubrir y de las crisis, forzada en su primera aparición ---
const ab = [];
if (conAB) {
  const grupos = [
    { nombre: "primera oferta de descubrir", tipo: "descubrir", opciones: ["fuego", "hachas", "lanzas"] },
    { nombre: "crisis", tipo: "crisis", opciones: CATASTROFES.opciones.map(o => o.id) }
  ];
  for (const g of grupos) {
    const gana = Object.fromEntries(g.opciones.map(o => [o, 0]));
    for (let s = 1; s <= PARES_AB; s++) {
      const pts = g.opciones.map(o => jugar(1000 + s, (s - 1) % 3, "normal", "bot", { tipo: g.tipo, opcion: o }).puntos[0]);
      const max = Math.max(...pts);
      if (pts.filter(p => p === max).length === 1) gana[g.opciones[pts.indexOf(max)]]++;
      process.stderr.write("·");
    }
    ab.push({ ...g, gana });
  }
}

// --- Informe ---
const N = res.normal, tasa = arr => arr.filter(ganaIA).length / arr.length;
const porc = x => `${Math.round(100 * x)} %`;
let ok = true;
const fila = (bien, texto) => { ok = ok && bien; console.log(`${bien ? "✓" : "✗"} ${texto}`); };
console.log("\n");
const durMed = pct(N.map(x => x.minutos), 0.5);
fila(durMed >= 45 && durMed <= 75, `duración estimada (Normal): mediana ${durMed.toFixed(1)} min (p10 ${pct(N.map(x => x.minutos), 0.1).toFixed(1)}, p90 ${pct(N.map(x => x.minutos), 0.9).toFixed(1)}; ventana 45–75; reloj ${Math.round(pct(N.map(x => x.seg), 0.5))} s + ${SEG_DECISION} s por decisión + ${SEG_MOMENTO} s por momento)`);
const entreMed = pct(N.map(x => x.entre), 0.5);
fila(entreMed >= 20 && entreMed <= 40, `segundos de reloj entre decisiones del jugador (media por partida, Normal): mediana ${entreMed.toFixed(1)} s (ventana 20–40; decisiones por partida p10/med/p90 ${pct(N.map(x => x.decisiones), 0.1)} / ${pct(N.map(x => x.decisiones), 0.5)} / ${pct(N.map(x => x.decisiones), 0.9)})`);
const huecoP90 = pct(N.map(x => x.hueco), 0.9);
fila(huecoP90 <= 90, `hueco más largo sin decisiones (Normal): p90 ${Math.round(huecoP90)} s (máximo 90)`);
const todas = [...DIFICULTADES.flatMap(d => res[d]), ...recolector], primeras = todas.map(x => x.primeraDescubrir);
fila(primeras.every(p => p !== null && p >= 10 && p <= 60), `primera decisión de descubrir entre 10 y 60 s en todas: ${primeras.some(p => p === null) ? `${primeras.filter(p => p === null).length} sin ella; ` : ""}mín ${Math.round(Math.min(...primeras.filter(p => p !== null)))} s, máx ${Math.round(Math.max(...primeras.filter(p => p !== null)))} s (${todas.length} partidas)`);
const tN = tasa(N);
fila(tN >= 0.3 && tN <= 0.6, `victorias de la IA en Normal: ${porc(tN)} (${N.filter(ganaIA).length}/${n}; ventana 30 %–60 %)`);
const tasas = DIFICULTADES.map(d => tasa(res[d]));
fila(tasas[0] <= tasas[1] && tasas[1] <= tasas[2], `victorias de la IA por dificultad: Fácil ${porc(tasas[0])} ≤ Normal ${porc(tasas[1])} ≤ Difícil ${porc(tasas[2])}`);
const extJ = N.filter(x => x.extintos[0]).length / n, extR = N.filter(x => x.extintos[1]).length / n;
fila(extJ <= 0.1 && extR <= 0.1, `extintos en Normal: jugador ${porc(extJ)}, IA ${porc(extR)} (máximo 10 % cada uno; por origen del jugador: ${[0, 1, 2].map(o => `${o}: ${N.filter(x => x.origen === o && x.extintos[0]).length}/${N.filter(x => x.origen === o).length}`).join(", ")})`);
const rutas = todas.filter(x => x.rutaTemprana).length / todas.length;
fila(rutas >= 0.8, `alguna ruta ofrecida antes del 50.000 a. C.: ${porc(rutas)} de las partidas (mínimo 80 %; por origen del jugador: ${[0, 1, 2].map(o => `${o}: ${todas.filter(x => x.origen === o && x.rutaTemprana).length}/${todas.filter(x => x.origen === o).length}`).join(", ")})`);
const medBot = pct(N.map(x => x.puntos[0]), 0.5), medRec = pct(recolector.map(x => x.puntos[0]), 0.5);
const vivosRec = recolector.filter(x => !x.extintos[0]).length / n;
fila(vivosRec >= 0.8 && medRec >= 0.6 * medBot, `ruta recolectora (nunca elige cultivo): viva al final en ${porc(vivosRec)} (mínimo 80 %), puntos mediana ${medRec} = ${porc(medRec / Math.max(1, medBot))} de la del bot normal ${medBot} (mínimo 60 %; cultivo empezado solo en ${recolector.filter(x => x.cultivo[0]).length}/${n})`);
for (const g of ab) {
  const peor = Math.max(...Object.values(g.gana));
  console.log(`${peor / PARES_AB > 0.8 ? "!" : "·"} ninguna opción domina (informativo), ${g.nombre}: gana con más puntos en ${g.opciones.map(o => `${o} ${g.gana[o]}`).join(", ")} de ${PARES_AB} pares (máximo 80 %)`);
}
const fin = arr => ["ciudad", "fecha", "extincion"].map(m => `${m} ${arr.filter(x => x.motivo === m).length}`).join(", ");
console.log(`· fin de la partida (informativo): ${DIFICULTADES.map(d => `${d}: ${fin(res[d])}`).join("; ")}`);
const ciudades = N.filter(x => x.motivo === "ciudad");
if (ciudades.length) console.log(`· año de la ciudad en Normal (informativo): mediana ${fmtAño(pct(ciudades.map(x => x.año), 0.5))}; la fundó el jugador ${ciudades.filter(x => x.fundador === 0 || x.fundador === "ambos").length}, la IA ${ciudades.filter(x => x.fundador === 1 || x.fundador === "ambos").length}`);
console.log(`· sequías al azar avisadas por partida (informativo, Normal): mediana ${pct(N.map(x => x.sequias), 0.5)} (p90 ${pct(N.map(x => x.sequias), 0.9)}); crisis del jugador por partida: mediana ${pct(N.map(x => x.crisis), 0.5)}`);
console.log(`· resultados en Normal (informativo): ${["victoria", "victoria_compartida", "derrota_ajustada", "derrota"].map(t => `${t} ${N.filter(x => x.tipo === t).length}`).join(", ")}`);
console.log(`· ms por partida (informativo, depende de la máquina): mediana ${Math.round(pct(todas.map(x => x.ms), 0.5))}`);
process.exit(ok ? 0 : 1);
