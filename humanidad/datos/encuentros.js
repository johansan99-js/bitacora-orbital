// Encuentros de «Humanidad»: con los humanos arcaicos y con el pueblo rival. Solo datos, sin lógica.
// Los textos y fuentes de los arcaicos son los del momento "encuentro" de Tu pueblo (pueblo-datos.js), y las herencias, las de sus
// rasgos (salvo la denisovana, que aquí solo vale en la caja del Tíbet). Los nombres de biomas los traduce efectos.js.
// efecto de una opción: mods (temporales, por `duracion` años), herencia (los mods permanentes de la especie; sus etiquetas son
// las de la especie), animo (consecuencia
// para quien elige), y en el rival: compartir (cada uno recibe esa fracción del saber del otro), saber (esa fracción del saber
// propio), animoOtro, espera (multiplica la espera hasta el próximo encuentro), perder (fracción de la gente propia) y soltar
// (fracción de la gente del otro que pasa a la gente común en sus celdas de frontera). No hay guerra abierta en la demo.
// momento: la escena ilustrada que Juego abre (si tiene una).
// lugares: encuentros de África, con otros grupos de nuestra especie o con otros humanos que no están en el motor (Homo naledi,
// Kabwe). Cada uno se ofrece una vez a cada pueblo cuando tiene una celda en sus `cajas` (aproximadas, trazadas sobre el mapa de
// 2°) y el año está entre `desde` y `hasta`: un grupo, desde su fecha real más antigua; otra especie, hasta la más reciente.
// tu: cómo empieza la línea de la Bitácora («En Blombos», «Con Homo naledi»). Sus opciones usan mods (por `duracion` años), animo,
// saber (fracción del saber propio) y perder, solo para quien elige.
// Años en calendario (negativo = antes de Cristo); "hace N años" se cuenta desde el presente (2026), como en datos.js.
const ENCUENTROS = (() => {
  const PuebloRef = typeof PUEBLO !== "undefined" ? PUEBLO : require("../../poblacion/pueblo-datos.js");
  const base = PuebloRef.momentos.find(m => m.id === "encuentro");
  const rasgo = id => PuebloRef.rasgos.find(r => r.id === id);
  const op = id => base.opciones.find(o => o.id === id);
  const PRESENTE = 2026;
  const hace = (a, b = a) => [PRESENTE - a, PRESENTE - b];
  // Cajas de los lugares: el Magreb, el sur de África y el este de África
  const MAGREB = [[27, 36, -12, 12]], SUR = [[-36, -24, 14, 34]], ESTE = [[-12, 12, 28, 52]];
  const TODO = {}, COSTA = { costa: true };
  // Opciones que se repiten con otro detalle: intercambiar (saber y ánimo) y seguir su camino (moverse más un tiempo)
  const intercambiar = detalle => ({ id: "intercambiar", texto: "Intercambiar con ellos", detalle, etiquetas: ["saber", "animo"],
    efecto: { saber: 0.05, animo: 5 } });
  const seguir = detalle => ({ id: "seguir", texto: "Seguir su camino", detalle, etiquetas: ["migrar"],
    efecto: { mods: { migracion: 1.5 }, duracion: 5000 } });
  // Con otra especie humana de África: no dejan herencia (no hay pruebas de que se mezclaran con la nuestra)
  const otraEspecie = [
    { id: "evitar", texto: "Evitarlos", detalle: "Algo más de ánimo; cada grupo sigue en su tierra.", etiquetas: ["animo"], efecto: { animo: 3 } },
    { id: "convivir", texto: "Convivir con ellos", detalle: "Un 5 % más de saber y algo de ánimo.", etiquetas: ["saber"], efecto: { saber: 0.05, animo: 2 } },
    { id: "competir", texto: "Competir por la tierra", detalle: "Tu tierra alimenta un 10 % más por 5.000 años; baja el ánimo.", etiquetas: ["crecer"],
      efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.1 }] }, duracion: 5000, animo: -5 } }
  ];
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
    },

    lugares: [
      // --- Otras especies humanas de África. La caja de Kabwe va de Zambia a Tanzania, más ancha que el sitio: así los pueblos
      // del este y del sur llegan antes de su última fecha (simplificación del juego) ---
      { id: "kabwe", tu: "Con los humanos de Kabwe", cajas: [[-20, -2, 22, 36]], hasta: hace(274000)[0], momento: null,
        titulo: "Otros humanos: los de Kabwe",
        texto: "Tu gente encuentra a otros humanos, robustos y de cejas muy marcadas. ¿Cómo los trata?",
        real: { texto: "El cráneo de Kabwe (o Broken Hill, en Zambia) es de un humano arcaico de hace unos 300.000 años, cuando nuestra especie ya vivía en otras partes de África.",
                fecha: hace(324000, 274000), fuente: "Grün et al. (2020), Nature 580" },
        porque: "En África vivieron varias especies humanas a la vez. En el juego, como Homo naledi, no dejan herencia.",
        opciones: otraEspecie },
      { id: "naledi", tu: "Con Homo naledi", cajas: [[-30, -22, 22, 32]], hasta: hace(236000)[0], momento: null,
        titulo: "Otros humanos: Homo naledi",
        texto: "Tu gente encuentra a otros humanos, más bajos y de cerebro pequeño. ¿Cómo los trata?",
        real: { texto: "En la cueva Rising Star (Sudáfrica) hay restos de Homo naledi, una especie de cerebro pequeño, de entre unos 335.000 y 236.000 años: vivió en la misma época que los primeros de nuestra especie.",
                fecha: hace(335000, 236000), fuente: "Dirks et al. (2017), eLife 6" },
        porque: "Nadie sabe si nuestra especie y Homo naledi llegaron a encontrarse. En el juego no dejan herencia: no hay pruebas de que se mezclaran.",
        opciones: otraEspecie },

      // --- Otros grupos de nuestra especie, en orden de fecha ---
      { id: "pinnacle_point", tu: "En Pinnacle Point", cajas: SUR, desde: hace(164000)[0], momento: null,
        titulo: "Gente del mar: Pinnacle Point",
        texto: "Un grupo vive junto al mar y saca mariscos de las rocas. ¿Qué hace tu gente?",
        real: { texto: "En Pinnacle Point (Sudáfrica), hace unos 164.000 años, ya se comían mariscos y se usaba ocre. Es uno de los usos del mar más antiguos que se conocen.",
                fecha: hace(164000), fuente: "Marean et al. (2007), Nature 449" },
        porque: "En las épocas frías y secas, la costa del sur de África daba comida segura. En el juego, aprender de otros grupos deja ventajas por un tiempo.",
        opciones: [
          { id: "mariscar", texto: "Aprender a mariscar", detalle: "La costa te sienta mejor y alimenta más por 10.000 años.", etiquetas: ["mar", "crecer"],
            efecto: { mods: { aptitud: [{ donde: COSTA, valor: 1.2 }], capacidad: [{ donde: COSTA, valor: 1.1 }] }, duracion: 10000 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "bizmoune", tu: "En Bizmoune", cajas: MAGREB, desde: hace(142000)[0], momento: null,
        titulo: "Adornos de concha: Bizmoune",
        texto: "Un grupo vecino lleva conchas perforadas colgadas al cuello. ¿Qué hace tu gente?",
        real: { texto: "En la cueva de Bizmoune (Marruecos) hay conchas perforadas de hace al menos 142.000 años: de los adornos más antiguos que se conocen.",
                fecha: hace(142000), fuente: "Sehasseh et al. (2021), Science Advances 7" },
        porque: "Un adorno dice a qué grupo perteneces: es una de las primeras huellas de los símbolos. En el juego, compartirlos une a la gente.",
        opciones: [
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          { id: "adornos", texto: "Llevar adornos como ellos", detalle: "Mucho más ánimo: tu gente se siente un mismo pueblo.", etiquetas: ["animo"],
            efecto: { animo: 10 } },
          seguir("Tu gente se mueve más durante 5.000 años, en busca de tierra propia.")
        ] },
      { id: "contrebandiers", tu: "En Contrebandiers", cajas: MAGREB, desde: hace(120000, 90000)[0], momento: null,
        titulo: "Herramientas de hueso: Contrebandiers",
        texto: "Un grupo de la costa trabaja el hueso para preparar cueros y pieles. ¿Qué hace tu gente?",
        real: { texto: "En la cueva de Contrebandiers (Marruecos) hay herramientas de hueso de hace entre unos 120.000 y 90.000 años, hechas para trabajar cueros y pieles.",
                fecha: hace(120000, 90000), fuente: "Hallett et al. (2021), iScience 24" },
        porque: "Con buenas pieles se aguanta mejor el frío y la noche. En el juego, aprender su técnica hace que tu tierra rinda más por un tiempo.",
        opciones: [
          { id: "pieles", texto: "Aprender a trabajar pieles", detalle: "Con pieles se aguanta la noche: tu tierra te sienta mejor por 10.000 años.",
            etiquetas: ["crecer"], efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.05 }], aptitud: [{ donde: TODO, valor: 1.1 }] }, duracion: 10000 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "ga_mohana", tu: "En Ga-Mohana", cajas: [[-32, -22, 16, 28]], desde: hace(105000)[0], momento: null,
        titulo: "Cristales junto al agua: Ga-Mohana",
        texto: "En el Kalahari, un grupo junta cristales blancos y cáscaras de huevo de avestruz junto a un manantial. ¿Qué hace tu gente?",
        real: { texto: "En Ga-Mohana (Sudáfrica), hace unos 105.000 años, cuando el Kalahari era más húmedo, alguien juntó cristales de calcita y cáscaras de huevo de avestruz en un abrigo de roca.",
                fecha: hace(105000), fuente: "Wilkins et al. (2021), Nature 592" },
        porque: "Nadie sabe para qué eran esos cristales: no se comen ni sirven de herramienta. En el juego, juntarlos da ánimo.",
        opciones: [
          { id: "cristales", texto: "Juntar cristales como ellos", detalle: "Mucho más ánimo: tu gente guarda cosas bellas.", etiquetas: ["animo"],
            efecto: { animo: 10 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "blombos", tu: "En Blombos", cajas: SUR, desde: hace(100000)[0], momento: null,
        titulo: "Un taller de ocre: Blombos",
        texto: "Un grupo muele ocre rojo y guarda la mezcla en conchas grandes. ¿Qué hace tu gente?",
        real: { texto: "En la cueva de Blombos (Sudáfrica) hay un taller de hace unos 100.000 años: se mezclaba ocre molido con otras cosas y se guardaba en conchas de abulón.",
                fecha: hace(100000), fuente: "Henshilwood et al. (2011), Science 334" },
        porque: "Preparar una pintura pide planear varios pasos. En el juego, aprenderlo da saber.",
        opciones: [
          { id: "pintura", texto: "Aprender a preparar pintura", detalle: "Un 10 % más de saber.", etiquetas: ["saber"], efecto: { saber: 0.1 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          { id: "costa", texto: "Quedarse en la costa con ellos", detalle: "La costa alimenta un 10 % más por 10.000 años.", etiquetas: ["mar", "crecer"],
            efecto: { mods: { capacidad: [{ donde: COSTA, valor: 1.1 }] }, duracion: 10000 } }
        ] },
      { id: "taforalt", tu: "En Taforalt", cajas: MAGREB, desde: hace(82000)[0], momento: null,
        titulo: "Conchas que viajan: Taforalt",
        texto: "Llegan de mano en mano conchas del mar, perforadas y teñidas de rojo. ¿Qué hace tu gente?",
        real: { texto: "En la Grotte des Pigeons, en Taforalt (Marruecos), hay conchas perforadas, algunas con ocre, de hace unos 82.000 años. Venían de la costa, a unos 40 km.",
                fecha: hace(82000), fuente: "Bouzouggar et al. (2007), PNAS 104" },
        porque: "Que un adorno viaje lejos quiere decir que los grupos se conocían y se trataban. En el juego, unirse a esa red da saber.",
        opciones: [
          { id: "red", texto: "Unirse a la red", detalle: "Un 10 % más de saber.", etiquetas: ["saber"], efecto: { saber: 0.1 } },
          { id: "adornos", texto: "Quedarse con las conchas", detalle: "Mucho más ánimo: tu gente las lleva con orgullo.", etiquetas: ["animo"],
            efecto: { animo: 10 } },
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "mtoto", tu: "En Panga ya Saidi", cajas: ESTE, desde: hace(78000)[0], momento: null,
        titulo: "Una despedida: Panga ya Saidi",
        texto: "Un grupo vecino despide con cuidado a uno de sus niños. ¿Qué hace tu gente?",
        real: { texto: "En Panga ya Saidi (Kenia), hace unos 78.000 años, se enterró a un niño de unos tres años con la cabeza apoyada como sobre una almohada. Es el entierro más antiguo conocido en África.",
                fecha: hace(78000), fuente: "Martinón-Torres et al. (2021), Nature 593" },
        porque: "Despedir a los muertos une a quienes quedan. En el juego, acompañar a otro grupo da ánimo.",
        opciones: [
          { id: "acompanar", texto: "Acompañarlos", detalle: "Mucho más ánimo: compartir el duelo une a los grupos.", etiquetas: ["animo"], efecto: { animo: 10 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "sibudu", tu: "En Sibudu", cajas: SUR, desde: hace(77000)[0], momento: null,
        titulo: "Camas de hierbas: Sibudu",
        texto: "Un grupo duerme sobre camas de juncos y hojas que espantan a los insectos. ¿Qué hace tu gente?",
        real: { texto: "En Sibudu (Sudáfrica), hace unos 77.000 años, se hacían camas de juncos y hojas de plantas que ahuyentan insectos, y de vez en cuando se quemaban para limpiar la cueva.",
                fecha: hace(77000), fuente: "Wadley et al. (2011), Science 334" },
        porque: "Un lugar limpio y sin plagas es un lugar más sano. En el juego, copiar sus camas hace que tu tierra rinda más por un tiempo.",
        opciones: [
          { id: "camas", texto: "Copiar sus camas", detalle: "Menos plagas: tu tierra alimenta un 5 % más por 10.000 años.", etiquetas: ["crecer"],
            efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.05 }] }, duracion: 10000 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "microlitos", tu: "En Pinnacle Point, con los microlitos", cajas: SUR, desde: hace(71000)[0], momento: null,
        titulo: "Piedras pequeñas: Pinnacle Point",
        texto: "Un grupo calienta la piedra al fuego y talla puntas pequeñas para armas arrojadizas. ¿Qué hace tu gente?",
        real: { texto: "En Pinnacle Point (Sudáfrica), hace unos 71.000 años, se tallaban piedras pequeñas (microlitos) de una roca calentada antes al fuego, quizá para puntas de armas arrojadizas.",
                fecha: hace(71000), fuente: "Brown et al. (2012), Nature 491" },
        porque: "Hacer microlitos pide varios pasos, y saberlos se aprende de otros. En el juego, aprenderlo da saber.",
        opciones: [
          { id: "tallar", texto: "Aprender su talla", detalle: "Un 10 % más de saber.", etiquetas: ["saber"], efecto: { saber: 0.1 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "diepkloof", tu: "En Diepkloof", cajas: SUR, desde: hace(60000)[0], momento: null,
        titulo: "Cáscaras grabadas: Diepkloof",
        texto: "Un grupo lleva agua en cáscaras de huevo de avestruz grabadas con líneas. ¿Qué hace tu gente?",
        real: { texto: "En Diepkloof (Sudáfrica) hay trozos de cáscaras de huevo de avestruz grabadas con dibujos que se repiten, de hace unos 60.000 años. Probablemente se usaban para llevar agua.",
                fecha: hace(60000), fuente: "Texier et al. (2010), PNAS 107" },
        porque: "Quien puede llevar agua puede cruzar tierras secas. En el juego, el desierto te sienta mejor por un tiempo.",
        opciones: [
          { id: "agua", texto: "Llevar agua como ellos", detalle: "El desierto te sienta mejor por 10.000 años.", etiquetas: ["migrar"],
            efecto: { mods: { aptitud: [{ donde: { biomas: ["DESIERTO"] }, valor: 1.3 }] }, duracion: 10000 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          { id: "dibujos", texto: "Aprender sus dibujos", detalle: "Mucho más ánimo: los dibujos dicen de qué grupo eres.", etiquetas: ["animo"],
            efecto: { animo: 10 } }
        ] },
      { id: "border_cave", tu: "En Border Cave", cajas: SUR, desde: hace(44000)[0], momento: null,
        titulo: "Cosas de siempre: Border Cave",
        texto: "Un grupo usa palos para cavar, cuentas de cáscara de huevo y puntas de hueso. ¿Qué hace tu gente?",
        real: { texto: "En Border Cave (Sudáfrica), hace unos 44.000 años, ya había palos para cavar, cuentas de cáscara de huevo de avestruz y puntas de hueso muy parecidos a los que usan hoy los san.",
                fecha: hace(44000), fuente: "d'Errico et al. (2012), PNAS 109" },
        porque: "Muchas costumbres del sur de África tienen decenas de miles de años. En el juego, cavar raíces hace que tu tierra rinda más por un tiempo.",
        opciones: [
          { id: "cavar", texto: "Aprender a cavar raíces", detalle: "Tu tierra alimenta un 10 % más por 5.000 años.", etiquetas: ["crecer"],
            efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.1 }] }, duracion: 5000 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "avestruz", tu: "Con las cuentas de avestruz", cajas: SUR, desde: hace(33000)[0], momento: null,
        titulo: "Regalos que viajan: cuentas de avestruz",
        texto: "Llegan, como regalo, cuentas de cáscara de huevo de avestruz de grupos lejanos. ¿Qué hace tu gente?",
        real: { texto: "En el sur de África, las cuentas de cáscara de huevo de avestruz viajaron de grupo en grupo, lejos de donde se hicieron, durante más de 30.000 años: una red de amistades entre grupos.",
                fecha: hace(33000), fuente: "Stewart et al. (2020), PNAS 117" },
        porque: "Entre grupos que se hacen regalos, uno puede pedir ayuda al otro en un mal año. En el juego, regalar da ánimo.",
        opciones: [
          { id: "regalar", texto: "Regalar a su vez", detalle: "Mucho más ánimo: ahora tienes amigos lejos.", etiquetas: ["animo"], efecto: { animo: 10 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "bellotas", tu: "En Taforalt, con las bellotas", cajas: MAGREB, desde: hace(15000, 13700)[0], momento: null,
        titulo: "Bellotas y piñones: Taforalt",
        texto: "Un grupo junta bellotas y piñones y los guarda para todo el año. ¿Qué hace tu gente?",
        real: { texto: "En Taforalt (Marruecos), hace unos 15.000 años, la gente comía tantas bellotas y piñones que tenía muchas caries, miles de años antes de la agricultura.",
                fecha: hace(15000, 13700), fuente: "Humphrey et al. (2014), PNAS 111" },
        porque: "Guardar comida para los meses malos es un paso hacia vivir en un solo lugar. En el juego, tu tierra rinde más por un tiempo.",
        opciones: [
          { id: "guardar", texto: "Guardar comida como ellos", detalle: "Tu tierra alimenta un 10 % más por 5.000 años.", etiquetas: ["crecer"],
            efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.1 }] }, duracion: 5000 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          seguir("Tu gente se mueve más durante 5.000 años.")
        ] },
      { id: "ifri_oudadane", tu: "En Ifri Oudadane", cajas: MAGREB, desde: hace(7600)[0], momento: null,
        titulo: "Semillas de fuera: Ifri Oudadane",
        texto: "Un grupo siembra trigo, cebada y lentejas traídos de lejos. ¿Qué hace tu gente?",
        real: { texto: "En Ifri Oudadane (Marruecos) hay cereales y legumbres domésticos de hace unos 7.600 años, de los más antiguos del noroeste de África.",
                fecha: hace(7600), fuente: "Morales et al. (2013), Journal of Archaeological Science 40" },
        porque: "La agricultura llegó al Magreb desde fuera, con semillas ya domesticadas. En el juego, aprender de ellos da saber.",
        opciones: [
          { id: "sembrar", texto: "Sembrar como ellos", detalle: "Un 10 % más de saber.", etiquetas: ["saber"], efecto: { saber: 0.1 } },
          intercambiar("Un 5 % más de saber y algo de ánimo."),
          { id: "cazar", texto: "Seguir cazando y recolectando", detalle: "Algo más de ánimo: tu gente sigue a su manera.", etiquetas: ["animo"],
            efecto: { animo: 5 } }
        ] }
    ]
  };
})();
if (typeof module !== "undefined") module.exports = ENCUENTROS;
