// Árbol de descubrimientos de «Humanidad», del fuego a la primera ciudad. Solo datos, sin lógica.
// Los nombres de biomas, etapas e innovaciones ("ESTEPA", "AGRICULTORES", "AGRICULTURA") los traduce efectos.js.
// Años en calendario (negativo = antes de Cristo); "hace N años" se cuenta desde el presente (2026), como en datos.js.
// `real.fecha` = [año más antiguo, año más reciente] de la evidencia. Costos y valores son del juego, no mediciones
// (se ajustan en la prueba de juego). `momento`: la escena ilustrada que abre al completarse (si tiene una).
const DESCUBRIMIENTOS = (() => {
  const PRESENTE = 2026;
  const hace = (a, b = a) => [PRESENTE - a, PRESENTE - b];
  const TODO = {}, FRIO = { frio: true }, COSTA = { costa: true }, AGRICOLA = { etapas: ["AGRICULTORES", "URBANA"] };
  return {
    reglas: {
      // Saber del juego: Juego toma el saber que ganó el pueblo en el motor, lo divide por su gente (queda el saber por persona,
      // con sus conexiones y su agricultura) y lo multiplica por su gente elevada a `exponente` y por `escala` (y por los
      // bonos). Con exponente 1 sería proporcional a la gente; pero en el mapa real un pueblo encerrado (Marruecos, Sudáfrica)
      // vive con unos 10.000 y otro llega a millones: proporcional, el chico no llegaba nunca al cultivo y el grande
      // terminaba el árbol enseguida. Con 0,4 la distancia entre ellos se achica de unas 40 a unas 3 veces
      escala: 115,
      exponente: 0.4,
      // Cuántos descubrimientos se ofrecen a la vez
      ofrecer: 3,
      // Lo que los pueblos guiados no pueden adoptar hasta descubrirlo (la humanidad común sigue con sus reglas)
      bloqueoInicial: ["AGRICULTURA", "CIUDADES", "INDUSTRIA"]
    },

    // requiere: ids que deben estar hechos; desde: año desde el que se ofrece; condicion: "densidad_ciudad" (sus celdas
    // agrícolas pasan la densidad de las ciudades del motor). efecto: mods (al motor, permanentes), extras (números del
    // juego: saber, perdidaCatastrofe), animo (consecuencia), desbloquea (innovaciones), maravilla, fin (termina la partida)
    nodos: [
      { id: "fuego", nombre: "Fuego controlado", requiere: [], costo: 20, etiquetas: ["crecer", "animo"], momento: "fuego",
        texto: "Cocinar y calentarse: la tierra alimenta un poco más y la gente está más contenta.",
        efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.1 }] }, animo: 5 },
        real: { texto: "En la cueva de Wonderwerk (Sudáfrica) hay restos de fuego de hace un millón de años: se usaba desde mucho antes de nuestra especie.",
                fecha: hace(1000000), fuente: "Berna et al. (2012), PNAS 109" },
        porque: "Nuestra especie heredó el fuego de sus antepasados. En el juego es el primer paso, porque cocinar rinde más la comida." },

      { id: "hachas", nombre: "Hachas y lascas", requiere: [], costo: 20, etiquetas: ["crecer", "saber"],
        texto: "Mejores herramientas de piedra: algo más de comida y de saber.",
        efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.05 }] }, extras: { saber: 1.05 } },
        real: { texto: "Las hachas de mano tienen 1,76 millones de años. Hace unos 320.000 años, en Olorgesailie (Kenia), ya se tallaban puntas y lascas más pequeñas y precisas.",
                fecha: hace(320000, 305000), fuente: "Lepre et al. (2011), Nature 477; Brooks et al. (2018), Science 360" },
        porque: "Las herramientas también eran mucho más antiguas que nuestra especie; las nuevas técnicas de talla llegaron con ella." },

      { id: "lanzas", nombre: "Lanzas con punta", requiere: [], costo: 20, etiquetas: ["migrar", "crecer"],
        texto: "Cazar desde más lejos: avanzas sobre otros pueblos y la estepa rinde más.",
        efecto: { mods: { desplaza: 1.5, capacidad: [{ donde: { biomas: ["ESTEPA"] }, valor: 1.1 }] } },
        real: { texto: "En Kathu Pan (Sudáfrica) hay puntas de piedra de hace unos 500.000 años que se ataban a lanzas de madera.",
                fecha: hace(500000), fuente: "Wilkins et al. (2012), Science 338" },
        porque: "Una lanza con punta permite cazar animales grandes con menos riesgo, sobre todo en tierras abiertas." },

      { id: "intercambio", nombre: "Intercambio lejano", requiere: ["hachas"], costo: 90, etiquetas: ["saber"],
        texto: "Trato con grupos lejanos: tu pueblo aprende más rápido.",
        efecto: { extras: { saber: 1.2 } },
        real: { texto: "En Olorgesailie (Kenia) hay obsidiana traída de hasta 95 km hace unos 320.000 años, quizá por intercambio entre grupos.",
                fecha: hace(320000, 305000), fuente: "Brooks et al. (2018), Science 360" },
        porque: "Las ideas viajan con las cosas: los grupos conectados aprenden unos de otros." },

      { id: "pigmentos", nombre: "Pigmentos y arte", requiere: ["fuego"], costo: 80, etiquetas: ["animo"], momento: "primer_arte",
        texto: "Pintar y adornarse une a tu gente: sube el ánimo.",
        efecto: { animo: 10 },
        real: { texto: "En la cueva de Blombos (Sudáfrica) hay un dibujo de líneas cruzadas hecho con ocre hace unos 73.000 años, el más antiguo que se conoce.",
                fecha: hace(73000), fuente: "Henshilwood et al. (2018), Nature 562" },
        porque: "Los símbolos compartidos ayudan a que un grupo se sienta uno solo." },

      { id: "pieles", nombre: "Pieles curtidas", requiere: ["hachas"], costo: 90, etiquetas: ["frio"],
        texto: "Abrigos de piel: tu pueblo vive mejor en tierras frías.",
        efecto: { mods: { aptitud: [{ donde: FRIO, valor: 1.2 }] } },
        real: { texto: "En la cueva de Contrebandiers (Marruecos) hay herramientas de hueso para trabajar cuero y pieles de hace 120.000–90.000 años.",
                fecha: hace(120000, 90000), fuente: "Hallett et al. (2021), iScience 24" },
        porque: "Las pieles no se conservan, pero las herramientas para prepararlas sí." },

      { id: "anzuelos", nombre: "Anzuelos y arpones", requiere: ["lanzas"], costo: 150, etiquetas: ["crecer", "mar"],
        texto: "Pescar bien: la costa te sienta mejor y alimenta más.",
        efecto: { mods: { aptitud: [{ donde: COSTA, valor: 1.3 }], capacidad: [{ donde: COSTA, valor: 1.1 }] } },
        real: { texto: "En Katanda (Congo) hay puntas de hueso con púas, para pescar en el río, de hace unos 90.000 años o más.",
                fecha: hace(90000), fuente: "Yellen et al. (1995), Science 268" },
        porque: "Ríos, lagos y costas dan comida todo el año a quien sabe pescar." },

      { id: "entierros", nombre: "Entierros", requiere: ["pigmentos"], costo: 150, etiquetas: ["animo"],
        texto: "Despedir a los suyos: más unión y las crisis se llevan menos gente.",
        efecto: { animo: 10, extras: { perdidaCatastrofe: 0.9 } },
        real: { texto: "En Panga ya Saidi (Kenia), un niño fue enterrado con cuidado hace unos 78.000 años: es la tumba más antigua conocida en África.",
                fecha: hace(78000), fuente: "Martinón-Torres et al. (2021), Nature 593" },
        porque: "Cuidar a los muertos muestra lazos fuertes, y los grupos unidos resisten mejor los malos tiempos." },

      { id: "canoas", nombre: "Balsas y canoas", requiere: ["anzuelos"], costo: 230, etiquetas: ["mar", "migrar"],
        texto: "Cruzar el mar es mucho más fácil.",
        efecto: { mods: { cruce: 4 } },
        real: { texto: "Para llegar a Australia hubo que cruzar el mar hace unos 65.000–50.000 años, aunque las embarcaciones no se conservaron.",
                fecha: hace(65000, 50000), fuente: "Clarkson et al. (2017), Nature 547" },
        porque: "Nunca hubo un puente de tierra hasta Australia: alguien tuvo que construir balsas." },

      { id: "arco", nombre: "Arco y flecha", requiere: ["lanzas"], costo: 230, etiquetas: ["migrar", "crecer"],
        texto: "Cazar de lejos y seguro: avanzas mejor y comes un poco más.",
        efecto: { mods: { desplaza: 1.5, capacidad: [{ donde: TODO, valor: 1.05 }] } },
        real: { texto: "En la cueva de Sibudu (Sudáfrica) hay puntas de piedra de hace unos 64.000 años con marcas de haber sido flechas.",
                fecha: hace(64000), fuente: "Lombard y Phillipson (2010), Antiquity 84" },
        porque: "La madera y las cuerdas se pudren; las puntas de piedra guardan la huella del disparo." },

      { id: "aguja", nombre: "Ropa cosida", requiere: ["pieles"], costo: 300, etiquetas: ["frio", "migrar"],
        texto: "Ropa ajustada con aguja e hilo: el frío ya no detiene a tu pueblo.",
        efecto: { mods: { aptitud: [{ donde: FRIO, valor: 1.4 }] } },
        real: { texto: "Las agujas con ojo más antiguas, de Siberia, tienen unos 40.000 años; en Europa aparecen hace unos 26.000. La ropa cosida abriga mucho más que una piel suelta.",
                fecha: hace(40000, 26000), fuente: "Gilligan et al. (2024), Science Advances 10; Gilligan (2010), Journal of Archaeological Method and Theory 17" },
        porque: "Con ropa cosida se pudo vivir en las estepas heladas de Eurasia en plena glaciación." },

      { id: "molienda", nombre: "Moler semillas", requiere: ["hachas"], costo: 230, etiquetas: ["crecer"],
        texto: "Moler granos y raíces silvestres: más comida de la misma tierra.",
        efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.1 }] } },
        real: { texto: "En piedras de moler de Italia, Rusia y Chequia hay almidón de plantas silvestres de hace unos 30.000 años: quizá hacían harina.",
                fecha: hace(30000), fuente: "Revedin et al. (2010), PNAS 107" },
        porque: "Moler hace comestibles semillas duras: es el primer paso hacia el cultivo." },

      { id: "perro", nombre: "El perro", requiere: ["arco"], costo: 380, etiquetas: ["crecer", "animo"], momento: "perro",
        texto: "Un compañero que caza y vigila: algo más de comida y de ánimo.",
        efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.05 }] }, animo: 5 },
        real: { texto: "Hace 11.000 años ya había al menos cinco linajes de perros distintos. El perro se domesticó antes, pero aún no se sabe exactamente cuándo.",
                fecha: hace(11000), fuente: "Bergström et al. (2020), Science 370" },
        porque: "El perro fue el primer animal domesticado, mucho antes que las plantas." },

      { id: "ceramica", nombre: "Cerámica", requiere: ["molienda", "fuego"], costo: 450, etiquetas: ["crecer"],
        texto: "Ollas de barro para cocinar y guardar: un poco más de comida.",
        efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.05 }] } },
        real: { texto: "En la cueva de Xianrendong (China) hay ollas de hace unos 20.000 años, hechas por cazadores y recolectores, no por agricultores.",
                fecha: hace(20000, 19000), fuente: "Wu et al. (2012), Science 336" },
        porque: "La cerámica no vino con la agricultura: la inventaron antes quienes cocinaban lo que recolectaban." },

      { id: "aldea", nombre: "Aldeas", requiere: ["molienda"], desde: -12000, costo: 300, etiquetas: ["crecer", "ciudad"],
        texto: "Casas de piedra que duran: más gente en el mismo lugar, menos mudanzas.",
        efecto: { mods: { capacidad: [{ donde: TODO, valor: 1.2 }], migracion: 0.7 } },
        real: { texto: "Los natufienses del Levante vivieron en aldeas de casas de piedra hace unos 15.000–11.500 años, antes de cultivar.",
                fecha: hace(15000, 11500), fuente: "Bar-Yosef (1998), Evolutionary Anthropology 6" },
        porque: "Quedarse en un sitio con mucha comida silvestre preparó el camino a la agricultura." },

      { id: "cultivo", nombre: "Cultivo", requiere: ["molienda"], desde: -12000, costo: 80, etiquetas: ["crecer", "ciudad"], momento: "cultivo",
        texto: "Sembrar: tu pueblo podrá ser agricultor cuando el clima se calme (Holoceno).",
        efecto: { desbloquea: ["AGRICULTURA"] },
        real: { texto: "El cultivo empezó hace unos 11.500 años en el Creciente Fértil, con trigo y cebada, y después, por separado, en otras regiones del mundo.",
                fecha: hace(11500, 10000), fuente: "Larson et al. (2014), PNAS 111" },
        porque: "Con el clima más estable y cálido del Holoceno, sembrar empezó a rendir más que solo recolectar." },

      { id: "ganaderia", nombre: "Ganadería", requiere: ["cultivo"], costo: 1000, etiquetas: ["crecer"],
        texto: "Criar cabras y ovejas: los campos alimentan más.",
        efecto: { mods: { capacidad: [{ donde: AGRICOLA, valor: 1.15 }] } },
        real: { texto: "En el Creciente Fértil ya se criaban cabras y ovejas hace unos 11.000–10.000 años, al poco tiempo de los primeros cultivos.",
                fecha: hace(11000, 10000), fuente: "Zeder (2008), PNAS 105" },
        porque: "Los animales dan carne, leche y lana, y comen lo que la gente no puede comer." },

      { id: "gobekli", nombre: "Göbekli Tepe", requiere: ["aldea", "entierros"], costo: 1500, etiquetas: ["animo"], momento: "gobekli",
        texto: "Una maravilla: grandes pilares de piedra que reúnen a muchos grupos.",
        efecto: { animo: 25, maravilla: true },
        real: { texto: "Los pilares tallados de Göbekli Tepe (Turquía) se levantaron hace unos 11.500 años, cuando sus constructores aún no cultivaban.",
                fecha: [-9600, -8800], fuente: "Dietrich et al. (2012), Antiquity 86" },
        porque: "Reunirse para fiestas y ritos unió a muchos grupos antes de que existieran las ciudades." },

      { id: "riego", nombre: "Riego", requiere: ["cultivo", "aldea"], costo: 3000, etiquetas: ["crecer", "ciudad"],
        texto: "Canales que llevan agua a los campos: las tierras agrícolas rinden mucho más.",
        efecto: { mods: { capacidad: [{ donde: AGRICOLA, valor: 1.3 }] } },
        real: { texto: "En Choga Mami (Irak) los agricultores de la cultura de Samarra ya regaban sus campos con canales hace unos 8.000 años.",
                fecha: [-6000, -5500], fuente: "Helbaek (1972), Iraq 34" },
        porque: "Con riego, la llanura seca entre el Tigris y el Éufrates dio cosechas para mucha gente." },

      { id: "ciudad", nombre: "La primera ciudad", requiere: ["riego"], condicion: "densidad_ciudad", costo: 15000, etiquetas: ["ciudad"], momento: "ciudad",
        texto: "Fundar la primera ciudad. Hace falta mucha gente junta en tus campos.",
        efecto: { fin: true },
        real: { texto: "Uruk, en el sur de Mesopotamia, llegó a ser una ciudad hace unos 6.000–5.500 años; los ríos facilitaban el transporte y el comercio.",
                fecha: [-4000, -3500], fuente: "Algaze (2008), Ancient Mesopotamia at the Dawn of Civilization" },
        porque: "Muchas aldeas agrícolas, bien comunicadas por los ríos, se juntaron en un solo centro." }
    ]
  };
})();
if (typeof module !== "undefined") module.exports = DESCUBRIMIENTOS;
