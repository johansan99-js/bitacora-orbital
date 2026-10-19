// Encuentros de «Humanidad»: con los humanos arcaicos y con el pueblo rival. Solo datos, sin lógica.
// Los textos y fuentes de los arcaicos son los del momento "encuentro" de Tu pueblo (pueblo-datos.js), y las herencias, las de sus
// rasgos (salvo la denisovana, que aquí solo vale en la caja del Tíbet). Los nombres de biomas los traduce efectos.js.
// efecto de una opción: mods (temporales, por `duracion` años), herencia (los mods permanentes de la especie; sus etiquetas son
// las de la especie), animo (consecuencia
// para quien elige), y en el rival: compartir (cada uno recibe esa fracción del saber del otro), saber (esa fracción del saber
// propio), animoOtro, espera (multiplica la espera hasta el próximo encuentro), perder (fracción de la gente propia) y soltar
// (fracción de la gente del otro que pasa a la gente común en sus celdas de frontera). No hay guerra abierta en la demo.
// momento: la escena ilustrada que Juego abre (si tiene una).
const ENCUENTROS = (() => {
  const PuebloRef = typeof PUEBLO !== "undefined" ? PUEBLO : require("../../poblacion/pueblo-datos.js");
  const base = PuebloRef.momentos.find(m => m.id === "encuentro");
  const rasgo = id => PuebloRef.rasgos.find(r => r.id === id);
  const op = id => base.opciones.find(o => o.id === id);
  return {
    arcaicos: {
      titulo: base.titulo, texto: base.texto,
      real: { texto: base.real.texto, fecha: null, fuente: base.real.fuente },
      porque: "Nadie sabe cómo fueron esos encuentros. En el juego, mezclarse deja una herencia para siempre y competir gana tierra más rápido.",
      // Por id de historia.arcaicos. etiquetas: las de la opción «Mezclarse» con esa especie (lo que da su herencia)
      especies: {
        neandertales: { momento: "neandertales", etiquetas: ["frio"], herencia: rasgo("herencia_neandertal").mods, fuente: rasgo("herencia_neandertal").fuente },
        denisovanos: { momento: null, etiquetas: ["crecer"], herencia: { aptitud: [{ donde: { cajas: [[27, 40, 75, 105]] }, valor: 1.4 }] },
                       fuente: "Huerta-Sánchez et al. (2014), Nature 512" }
      },
      opciones: [
        { id: "evitar", texto: op("evitar").texto, detalle: op("evitar").detalle, etiquetas: ["migrar"],
          efecto: { mods: { evitaArcaicos: true, desplaza: 0.5 }, duracion: 5000 } },
        { id: "mezclarse", texto: op("mezclarse").texto, detalle: op("mezclarse").detalle, etiquetas: [],
          efecto: { herencia: true, mods: { desplaza: 0.5 }, duracion: 5000 } },
        { id: "competir", texto: op("competir").texto, detalle: "Ganas tierra rápido por 5.000 años; no heredas sus genes y baja el ánimo.",
          etiquetas: ["migrar"],
          efecto: { mods: { desplaza: 3, perdidaArcaicos: 0.0005 }, duracion: 5000, animo: -5 } }
      ]
    },

    rival: {
      titulo: "El pueblo rival",
      texto: "Tu gente se cruza con la del pueblo rival. ¿Cómo la tratas?",
      momento: null,
      real: { texto: "Hace unos 320.000 años, en Olorgesailie (Kenia), ya llegaba obsidiana desde hasta 95 km, quizá por intercambio entre grupos. Los grupos conectados compartían materiales e ideas.",
              fecha: [2026 - 320000, 2026 - 305000], fuente: "Brooks et al. (2018), Science 360" },
      porque: "Simplificación del juego: dos pueblos vecinos pueden ayudarse o estorbarse. En la demo no hay guerra abierta: presionar empuja al otro con un costo para ambos.",
      opciones: [
        { id: "compartir", texto: "Compartir saber", detalle: "Cada pueblo recibe el 15 % del saber del otro; los dos ganan ánimo.",
          etiquetas: ["saber", "animo"], efecto: { compartir: 0.15, animo: 5, animoOtro: 5 } },
        { id: "comerciar", texto: "Comerciar", detalle: "Tu gente gana ánimo y un 5 % más de saber.",
          etiquetas: ["animo", "saber"], efecto: { saber: 0.05, animo: 10 } },
        { id: "evitar", texto: "Evitar al rival", detalle: "Algo más de ánimo; el próximo encuentro con el rival tarda el doble.",
          etiquetas: ["animo"], efecto: { animo: 3, espera: 2 } },
        { id: "presionar", texto: "Presionar", detalle: "Pierdes el 5 % de tu gente; la mitad del rival en la frontera se aparta.",
          etiquetas: ["migrar"], efecto: { perder: 0.05, soltar: 0.5, animoOtro: -10 } }
      ]
    }
  };
})();
if (typeof module !== "undefined") module.exports = ENCUENTROS;
