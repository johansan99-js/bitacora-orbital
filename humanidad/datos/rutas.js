// Rutas de migración de «Humanidad»: las puertas hacia tierras nuevas. Solo datos, sin lógica.
// Una caja es [latMín, latMáx, lonMín, lonMáx] (centro de cada celda de 2°); las cajas son aproximadas, trazadas sobre el mapa.
// puerta: donde tu gente tiene que estar para que se ofrezca; destino: hacia dónde empuja el rumbo; llegada: lista de cajas
// (todas dentro de su región) donde, al tener una celda, la ruta ya no se ofrece (se cierra por su id, no por región: asia_sur y
// asia_oriental van a la región "asia", beringia y america a "norteamerica", y Arabia es una región de origen que no da puntos).
// region: la región de historia.regiones del destino.
// requiere: descubrimientos (o rutas tomadas) que deben estar en ctx.hechos. efecto: perder (fracción de tu gente en el viaje),
// duracion (años del rumbo), cruce (multiplica los cruces de mar mientras dura). condicion: plantilla con datos del clima de
// ahora, que rellena rutas.js: {nivel} (metros bajo el nivel de hoy), {glacial} (% de la intensidad glacial), y
// {dato?texto si|texto no} con sahara (Sahara verde), puente_<id> (puente de historia.puentes abierto) o arcaicos_<id>
// (esa especie vive en las cajas de llegada). momento: la escena ilustrada que Juego abre al tomarla (si tiene una).
// Años en calendario (negativo = antes de Cristo); "hace N años" se cuenta desde el presente (2026), como en datos.js.
const RUTAS = (() => {
  const PRESENTE = 2026;
  const hace = (a, b = a) => [PRESENTE - a, PRESENTE - b];
  return [
    { id: "levante", nombre: "El Levante, por el Sinaí", region: "asia_occ", requiere: [], momento: "salida_africa",
      puerta: [27, 34, 29, 36], destino: { lat: 33, lon: 38 }, llegada: [[31, 37, 37, 42]],
      efecto: { perder: 0.05, duracion: 5000 }, etiquetas: ["migrar"],
      detalle: "Tu gente va al Levante por 5.000 años; pierdes el 5 % en el camino.",
      condicion: "El Sahara está {sahara?verde: se cruza mejor|seco: cruzarlo es duro}.",
      real: { texto: "En las cuevas de Skhul y Qafzeh (Israel) hay restos de nuestra especie de hace unos 130.000 a 100.000 años. Aquella salida temprana no parece haber dejado descendientes duraderos.",
              fecha: hace(130000, 100000), fuente: "Grün et al. (2005), Journal of Human Evolution 49" },
      porque: "El Sinaí es el único paso por tierra entre África y Asia. En el juego, la ruta empuja a tu gente hacia allá un tiempo y el viaje cuesta gente." },

    { id: "arabia", nombre: "Arabia, por Bab el-Mandeb", region: "arabia", requiere: [], momento: "salida_africa",
      puerta: [10, 16, 38, 44], destino: { lat: 20, lon: 50 }, llegada: [[15, 24, 45, 56]],
      efecto: { perder: 0.08, duracion: 5000, cruce: 3 }, etiquetas: ["migrar", "mar"],
      detalle: "Cruzas el estrecho y vas a Arabia por 5.000 años; pierdes el 8 % en el mar.",
      condicion: "El mar está {nivel} m más bajo que hoy.",
      real: { texto: "Con el mar bajo de las glaciaciones, el estrecho de Bab el-Mandeb se acortaba mucho, aunque nunca se secó del todo. Pudo ser un camino de salida de África por el sur.",
              fecha: null, fuente: "Lambeck et al. (2011), Quaternary Science Reviews 30" },
      porque: "Cuanto más bajo está el mar, más corto es el cruce. En el juego, la ruta multiplica los cruces de mar mientras dura." },

    { id: "europa", nombre: "Hacia Europa", region: "europa", requiere: [],
      puerta: [34, 42, 26, 40], destino: { lat: 48, lon: 15 }, llegada: [[44, 56, -10, 25]],
      efecto: { perder: 0.05, duracion: 8000 }, etiquetas: ["migrar", "frio"],
      detalle: "Tu gente avanza hacia Europa por 8.000 años; pierdes el 5 % en el camino.",
      condicion: "{arcaicos_neandertales?Allí viven neandertales|Ya no quedan neandertales allí}.",
      real: { texto: "En la cueva de Bacho Kiro (Bulgaria) hay restos de nuestra especie de hace unos 46.000 a 44.000 años, de los más antiguos de Europa. Allí todavía vivían neandertales.",
              fecha: hace(46000, 44000), fuente: "Hublin et al. (2020), Nature 581" },
      porque: "Europa era una tierra fría y ya ocupada por los neandertales. En el juego, la ruta empuja a tu gente hacia allá durante 8.000 años." },

    { id: "asia_sur", nombre: "El sur de Asia", region: "asia", requiere: [],
      puerta: [12, 30, 44, 62], destino: { lat: 22, lon: 78 }, llegada: [[8, 30, 68, 90]],
      efecto: { perder: 0.05, duracion: 8000 }, etiquetas: ["migrar"],
      detalle: "Tu gente va hacia la India por 8.000 años; pierdes el 5 % en el camino.",
      condicion: "El mar está {nivel} m más bajo que hoy: la costa avanza.",
      real: { texto: "En la cueva de Lida Ajer (Sumatra) hay dientes de nuestra especie de hace unos 73.000 a 63.000 años. Para llegar tan lejos, la gente tuvo que recorrer antes el sur de Asia.",
              fecha: hace(73000, 63000), fuente: "Westaway et al. (2017), Nature 548" },
      porque: "La costa del océano Índico es un camino largo pero sin grandes barreras. En el juego, la ruta empuja a tu gente hacia la India." },

    { id: "asia_oriental", nombre: "Asia oriental", region: "asia", requiere: [],
      puerta: [15, 32, 75, 100], destino: { lat: 32, lon: 112 }, llegada: [[22, 42, 102, 122]],
      efecto: { perder: 0.05, duracion: 8000 }, etiquetas: ["migrar"],
      detalle: "Tu gente va hacia China por 8.000 años; pierdes el 5 % en el camino.",
      condicion: "El frío glacial está al {glacial} % de su máximo.",
      real: { texto: "En la cueva de Fuyan (sur de China) se hallaron 47 dientes de nuestra especie con una edad de unos 120.000 a 80.000 años. Esa fecha se discute: otros sitios del este de Asia son bastante más recientes.",
              fecha: hace(120000, 80000), fuente: "Liu et al. (2015), Nature 526" },
      porque: "Al este de la India se abren las selvas y los ríos de Asia oriental. En el juego, la ruta empuja a tu gente hacia China." },

    { id: "sahul", nombre: "Sahul, por mar", region: "sahul", requiere: ["canoas"], momento: "sahul",
      puerta: [-10, 8, 95, 125], destino: { lat: -20, lon: 135 }, llegada: [[-40, -11, 113, 154], [-11, -1, 130, 152]],
      efecto: { perder: 0.1, duracion: 5000, cruce: 8 }, etiquetas: ["migrar", "mar"],
      detalle: "En canoa hacia Australia por 5.000 años; pierdes el 10 % en el mar.",
      condicion: "El mar está {nivel} m más bajo: Sunda {puente_sunda?es tierra seca|está bajo el agua}.",
      real: { texto: "En Madjedbebe (norte de Australia) hay herramientas de hace unos 65.000 años. Aun con el mar bajo, llegar a Sahul exigía cruzar mar abierto.",
              fecha: hace(65000), fuente: "Clarkson et al. (2017), Nature 547" },
      porque: "Entre Sunda y Sahul siempre quedó mar, así que hacían falta balsas o canoas. En el juego, la ruta pide las canoas y multiplica los cruces de mar." },

    { id: "beringia", nombre: "Beringia", region: "norteamerica", requiere: ["aguja"],
      puerta: [55, 72, 130, 180], destino: { lat: 66, lon: -165 }, llegada: [[58, 72, -167, -140]],
      efecto: { perder: 0.08, duracion: 6000 }, etiquetas: ["migrar", "frio"],
      detalle: "Con ropa cosida cruzas el frío hacia el este por 6.000 años; pierdes el 8 %.",
      condicion: "El puente de Beringia está {puente_beringia?abierto|bajo el mar}.",
      real: { texto: "Según una hipótesis, los antepasados de los pueblos de América vivieron miles de años en Beringia, aislados por el hielo, antes de pasar al sur. Es una propuesta discutida.",
              fecha: null, fuente: "Hoffecker, Elias y O'Rourke (2014), Science 343" },
      porque: "Con el mar bajo, Asia y América se unían por tierra, pero el frío era extremo. En el juego, la ruta pide ropa cosida." },

    { id: "america", nombre: "América", region: "norteamerica", requiere: [], momento: "america",
      puerta: [55, 72, -167, -140], destino: { lat: 40, lon: -100 }, llegada: [[25, 50, -125, -70]],
      efecto: { perder: 0.05, duracion: 8000 }, etiquetas: ["migrar"],
      detalle: "Tu gente baja hacia el centro de América por 8.000 años; pierdes el 5 %.",
      condicion: "El hielo del norte está al {glacial} % de su máximo.",
      real: { texto: "Las huellas de White Sands (Nuevo México) tienen entre 23.000 y 21.000 años, en pleno máximo glacial. La fecha todavía se discute.",
              fecha: hace(23000, 21000), fuente: "Bennett et al. (2021), Science 373" },
      porque: "Los grandes hielos del norte de América cerraban o abrían el paso al sur. Simplificación del juego: la condición usa la intensidad glacial de todo el planeta." }
  ];
})();
if (typeof module !== "undefined") module.exports = RUTAS;
