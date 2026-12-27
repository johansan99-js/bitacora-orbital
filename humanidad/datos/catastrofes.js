// Catástrofes de «Humanidad»: no las elige el jugador; cada una avisa antes con su probabilidad. Solo datos, sin lógica.
// Años del calendario (negativos = antes de Cristo), como el motor: «hace N años» = 2026 − N.
// tipo "fechada": avisa al acercarse su ventana [fecha − ventana, fecha + ventana] (alrededor de la fecha real) y, si ocurre, cae
//   en un momento al azar de esa ventana. tipo "azar": salta con una tasa por año (soloSeco: nunca en un tramo húmedo del Sahara)
//   y su ventana empieza tras el aviso, con un ancho de 2 × ventana.
// zonas: dónde golpea y qué fracción de la gente; una celda cuenta solo en la primera zona que la incluye. Una zona es { cajas }
//   ([latMin, latMax, lonMin, lonMax]), { puente } (las cajas de ese puente de la historia) o { region: "mas_gente" } (la región con
//   más gente de los dos pueblos guiados al momento del aviso; su nombre reemplaza {region} en `nombre`).
// refugio: hacia dónde lleva la opción «Buscar refugio»: un punto { lat, lon } (las regionales), { ecuador: true } (las del frío
//   en todo el mundo: cada pueblo hacia el ecuador de su hemisferio, como «Huir al sur» de Tu pueblo) o null (solo se mueve más,
//   sin rumbo); duracion: años que dura ese rumbo.
// momento: la escena ilustrada que Juego abre si ocurre. Fracciones, tasas y probabilidades son valores del juego (Tarea 11).
const CATASTROFES = (() => {
  const hace = n => 2026 - n;
  return {
    // Las mismas para todas. efecto: reduce (multiplica la pérdida), saber (fracción del saber del juego que cuesta), perder
    // (fracción de la gente que se pierde al moverse), rumbo (hacia el refugio), animo, costa (reduce = 1 − costa × fracción de
    // su gente en la costa) y mods por `duracion` años
    opciones: [
      { id: "almacenar", texto: "Almacenar comida", detalle: "Pierdes la mitad de lo que perderías. Cuesta el 15 % de tu saber.",
        etiquetas: ["crecer"], efecto: { reduce: 0.5, saber: 0.15 } },
      { id: "migrar", texto: "Buscar refugio", detalle: "Pierdes un 40 % menos; un 3 % de tu gente se pierde en el camino.",
        etiquetas: ["migrar"], efecto: { reduce: 0.6, rumbo: true, perder: 0.03 } },
      { id: "ritos", texto: "Unirse en ritos", detalle: "Pierdes un 15 % menos y el ánimo sube 15.",
        etiquetas: ["animo"], efecto: { reduce: 0.85, animo: 15 } },
      { id: "costa", texto: "Vivir de la costa", detalle: "Cuanta más gente en la costa, menos pierdes (hasta la mitad). Mejor vida costera por 5.000 años.",
        etiquetas: ["mar"], efecto: { costa: 0.5, mods: { aptitud: [{ donde: { costa: true }, valor: 1.4 }] }, duracion: 5000 } }
    ],

    lista: [
      { id: "toba", nombre: "La erupción del Toba", tipo: "fechada", fecha: -71974, ventana: 1500, probabilidad: 0.9,
        zonas: [{ cajas: [[0, 35, 60, 100]], fraccion: 0.35 }, { cajas: [[-90, 90, -180, 180]], fraccion: 0.10 }],
        refugio: { lat: 0, lon: 35, nombre: "África oriental" }, duracion: 3000, momento: "toba",
        texto: "El volcán Toba, en Sumatra, da señales de una erupción enorme. Su ceniza podría cubrir el sur de Asia y enfriar el mundo un tiempo.",
        real: { texto: "Hace unos 74.000 años, el Toba tuvo una de las mayores erupciones que se conocen. Su ceniza llegó hasta el lago Malaui, en África, y allí no muestra un invierno volcánico fuerte.",
                fecha: [hace(75000), hace(73000)], fuente: "Lane, Chorn y Johnson (2013), PNAS 110" },
        porque: "En el juego golpea fuerte al sur de Asia y un poco a todo el mundo. En la realidad su efecto sobre la gente se discute, sobre todo cerca del volcán." },

      { id: "maximo_glacial", nombre: "El máximo glacial", tipo: "fechada", fecha: -24000, ventana: 2000, probabilidad: 0.95,
        zonas: [{ cajas: [[40, 90, -180, 180], [-90, -40, -180, 180]], fraccion: 0.25 }],
        refugio: { ecuador: true, nombre: "tierras más cerca del ecuador" }, duracion: 5000, momento: "glacial",
        texto: "El frío aprieta: los hielos crecen y las tierras lejos del ecuador se vuelven más duras.",
        real: { texto: "Entre hace unos 26.500 y 19.000 años, casi todos los grandes mantos de hielo estuvieron en su mayor tamaño. El mar estaba mucho más bajo que hoy.",
                fecha: [hace(26500), hace(19000)], fuente: "Clark et al. (2009), Science 325" },
        porque: "Simplificación del juego: un golpe a la gente que vive a 40° de latitud o más. En la realidad el frío llegó poco a poco, durante miles de años." },

      { id: "dryas_reciente", nombre: "El Dryas Reciente", tipo: "fechada", fecha: -10874, ventana: 300, probabilidad: 0.85,
        zonas: [{ cajas: [[30, 90, -180, 180]], fraccion: 0.20 }],
        refugio: { ecuador: true, nombre: "tierras más cerca del ecuador" }, duracion: 2000,
        texto: "Después de siglos de calor, el clima del norte se enfría de golpe. Los inviernos largos podrían volver.",
        real: { texto: "Hace unos 12.900 años el hemisferio norte volvió a enfriarse de forma brusca, y el frío duró hasta hace unos 11.700 años. Los hielos de Groenlandia permiten contar esos años casi uno por uno.",
                fecha: [hace(12900), hace(11700)], fuente: "Rasmussen et al. (2006), Journal of Geophysical Research 111" },
        porque: "Simplificación del juego: golpea al norte de los 30° de latitud. En la realidad el cambio fue mayor cerca del Atlántico Norte." },

      { id: "inundacion_sunda", nombre: "La inundación de Sunda", tipo: "fechada", fecha: -12500, ventana: 1000, probabilidad: 0.8,
        zonas: [{ puente: "sunda", fraccion: 0.30 }],
        refugio: { lat: 18, lon: 102, nombre: "las tierras altas del sudeste de Asia" }, duracion: 2000,
        texto: "El mar sube rápido sobre las llanuras bajas entre Asia y las islas de Indonesia. La costa avanza tierra adentro.",
        real: { texto: "Hace unos 14.600 a 14.300 años, el mar subió hasta 16 metros en unos 300 años sobre la plataforma de Sunda. Grandes llanuras entre Asia y las islas quedaron bajo el agua.",
                fecha: [hace(14600), hace(14300)], fuente: "Hanebuth, Stattegger y Grootes (2000), Science 288" },
        porque: "En el juego golpea las tierras del puente de Sunda. En la realidad la subida duró siglos: la gente perdió mucha tierra, pero tuvo tiempo de moverse." },

      { id: "inundacion_doggerland", nombre: "La inundación de Doggerland", tipo: "fechada", fecha: -6200, ventana: 300, probabilidad: 0.8,
        zonas: [{ puente: "doggerland", fraccion: 0.40 }],
        refugio: { lat: 52, lon: 11, nombre: "las tierras altas del continente" }, duracion: 1000,
        texto: "El mar del Norte sigue subiendo y una ola enorme amenaza las últimas tierras bajas entre Gran Bretaña y el continente.",
        real: { texto: "Hace unos 8.200 años, un gran deslizamiento submarino frente a Noruega (Storegga) causó un tsunami que inundó buena parte de lo que quedaba de Doggerland. Es uno de los mayores tsunamis conocidos de los últimos 10.000 años.",
                fecha: [hace(8300), hace(8100)], fuente: "Weninger et al. (2008), Documenta Praehistorica 35" },
        porque: "En el juego golpea las tierras del puente de Doggerland. En la realidad el mar llevaba miles de años subiendo; el tsunami fue el golpe final." },

      { id: "sequia_sahara", nombre: "La sequía del Sahara", tipo: "azar", tasa: 1 / 100000, ventana: 500, probabilidad: 0.7, soloSeco: true,
        zonas: [{ cajas: [[15, 32, -17, 35]], fraccion: 0.30 }],
        refugio: { lat: 8, lon: 5, nombre: "el Sahel y sus ríos" }, duracion: 2000,
        texto: "Las lluvias fallan sobre el Sahara y los lagos se encogen. El desierto podría volver.",
        real: { texto: "El Sahara fue verde varias veces. El último periodo húmedo de África terminó hace unos 5.500 años y, según los sedimentos del océano frente a Mauritania, el cambio llegó en décadas o siglos.",
                fecha: [hace(6000), hace(5000)], fuente: "deMenocal et al. (2000), Quaternary Science Reviews 19" },
        porque: "Simplificación del juego: puede llegar en cualquier momento fuera de los tramos húmedos del Sahara. En la realidad, las lluvias seguían los cambios lentos de la órbita de la Tierra." },

      { id: "sequia_regional", nombre: "Sequía en {region}", tipo: "azar", tasa: 1 / 70000, ventana: 500, probabilidad: 0.6,
        zonas: [{ region: "mas_gente", fraccion: 0.20 }],
        refugio: null, duracion: 1000,
        texto: "Varios años seguidos sin lluvias amenazan la región donde vive más gente. Las fuentes de agua podrían secarse.",
        real: { texto: "No es un evento con fecha. Hubo muchas sequías locales en el pasado, pero pocas dejaron una fecha precisa.",
                fecha: null, fuente: "Simplificación del juego" },
        porque: "Simplificación del juego: cae en la región con más gente de los dos pueblos, para frenar al que más crece." }
    ]
  };
})();
if (typeof module !== "undefined") module.exports = CATASTROFES;
