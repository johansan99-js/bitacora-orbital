// Reglas numéricas de «Humanidad» que no son de un catálogo: ánimo, rutas, encuentros, catástrofes, la IA rival y las
// dificultades (las tareas siguientes le agregan secciones). Solo datos, sin lógica. Son valores del juego, no mediciones; se
// ajustan en la prueba de juego.
// "Seg" = segundos de reloj de la partida: los convierte a años `ctx.añosDe(seg)`, según la velocidad del momento.
const REGLAS_HUMANIDAD = {
  // Versión de las reglas: una partida guardada con otra versión no se restaura (guardado.js). Súbela con cualquier cambio de
  // reglas o catálogos que cambie lo que pasa con la misma semilla y las mismas elecciones
  version: 3,

  // Cohesión de un pueblo (0–max). Baja `hambre` cada vez que su herencia (la gente de su linaje: ver animo.js) cae una fracción
  // `caidaHambre` desde su último máximo; sube `recupera` por cada `recuperaSeg` de reloj mientras esté por debajo de `inicial`;
  // por debajo de `umbral` el pueblo se divide (Juego suelta la fracción `parte` de su gente con soltarPueblo) y el ánimo vuelve
  // a `tras`
  animo: { inicial: 60, max: 100, umbral: 20, tras: 40, parte: 0.3, caidaHambre: 0.2, hambre: -10, recupera: 2, recuperaSeg: 60 },

  // Rutas de migración: cuántas se ofrecen a la vez; tras cuántos segundos vuelve a ofrecerse una que no se eligió; cuánto pesa
  // el rumbo hacia el destino y cuánto se multiplica la migración mientras dura; ánimo al tomarla (migración forzada)
  rutas: { ofrecer: 3, reofertaSeg: 60, peso: 6, migracion: 2, animo: -5 },

  // Encuentros entre los dos pueblos guiados: como mucho `maxRival` en toda la partida (contando los de ambos), y entre dos
  // cualesquiera al menos `esperaSeg` de reloj (el doble tras «Evitar»)
  encuentros: { maxRival: 4, esperaSeg: 90 },

  // Catástrofes: el aviso sale `avisoSeg` de reloj antes de su ventana; golpean más al pueblo grande y al disperso (disperso del
  // todo con `celdasDispersas` celdas o más); si la amenaza no ocurre, los avisados ganan `animoPaso`; un pueblo vivo que perdió
  // menos de `superada` de su gente suma una crisis superada (con 0,15 prepararse cuenta: sin prepararse, un pueblo grande y
  // disperso pierde más que eso en casi todas; con 0,5 la superaban siempre). «Buscar refugio» lleva su rumbo con ese `peso` y
  // multiplica su migración por `migracion` (como una ruta); hacia el ecuador (frío global), las vecinas más cerca del ecuador
  // pesan `ecuador` veces más (como «Huir al sur» de Tu pueblo)
  catastrofes: { avisoSeg: 25, celdasDispersas: 60, animoPaso: 5, superada: 0.15, refugio: { peso: 6, migracion: 2, ecuador: 4 } },

  // La IA rival (rival.js): el peso de cada etiqueta de opción según su perfil. Sin perfil, se sortea entre expansivo, sabio y
  // cauto; equilibrado es el del jugador automático de la prueba de juego (pesa todo igual). `ruido`: cuánto azar se suma al
  // puntaje de cada opción. En el encuentro con el otro pueblo, `presionar` solo si su gente supera `presionar` veces la del otro
  // (y es expansivo); `animoMinimo`: en una crisis se salta la opción cuyo costo dejaría el ánimo por debajo
  rival: {
    ruido: 0.3, presionar: 1.3, animoMinimo: 25,
    perfiles: {
      expansivo:   { migrar: 1,   crecer: 0.6, mar: 0.5, frio: 0.4, saber: 0.2, animo: 0.2, ciudad: 0.3 },
      sabio:       { migrar: 0.2, crecer: 0.5, mar: 0.2, frio: 0.2, saber: 1,   animo: 0.4, ciudad: 0.7 },
      cauto:       { migrar: 0.1, crecer: 0.7, mar: 0.1, frio: 0.4, saber: 0.4, animo: 1,   ciudad: 0.3 },
      equilibrado: { migrar: 0.5, crecer: 0.5, mar: 0.5, frio: 0.5, saber: 0.5, animo: 0.5, ciudad: 0.5 }
    }
  },

  // Puntos de avance (puntos.js): por cada descubrimiento, la maravilla, cada región sin `origen` de historia.regiones, cada
  // crisis superada, cada llegada o descubrimiento antes que en la realidad (`adelanto`) y la ciudad; la población suma
  // round(poblacion × log10(1 + gente / 1000)). Resultado: `empate` = diferencia que aún es victoria compartida, como fracción
  // del mayor puntaje; `margen` = cuánto más que tú (en fracción de tus puntos) puede sacar la IA para que sea derrota ajustada
  puntos: { descubrimiento: 10, maravilla: 30, region: 15, poblacion: 20, crisis: 10, adelanto: 5, ciudad: 25, empate: 0.01, margen: 0.25 },

  // El reloj de la partida (juego.js). velocidades: años por segundo de reloj a ×1, por tramos [desde el año, años/s], como
  // historia.velocidades pero propia de la demo; ctx.añosDe(seg) usa esta tabla (a ×1). Entre dos decisiones de un pueblo que no
  // son crisis pasan al menos `intervaloSeg` de reloj, y la primera no llega antes de `primeraDecisionSeg`. Sin ciudad, la
  // partida termina en el año `fin` (3000 a. C.). prisa: tras `desdeSeg` de reloj sin nada para ti (una decisión, un aviso que
  // te afecta, un momento, una llegada, un descubrimiento tuyo), el reloj de verdad se apura poco a poco (en `rampaSeg` de reloj)
  // hasta `max` veces, y vuelve a 1 en cuanto te llega algo. No cambia la partida, solo cuánto dura (los avisos de crisis llegan
  // con su decisión, que pausa, y los textos de aviso duran lo mismo en tiempo real). Con 25/20/8 el hueco más largo seguía en
  // unos 130 s (tras cada tarjeta vuelven los `desdeSeg` a ×1); con 15/10/20, media 21 s y p90 87 s (prueba de juego, 20 partidas).
  // Más de ×20 tampoco serviría: en el navegador cada paso del motor cuesta ~2 ms y el reloj da a lo sumo 3 ms por cuadro
  reloj: {
    velocidades: [[-298000, 400], [-200000, 300], [-100000, 120], [-40000, 70], [-12000, 40], [-10000, 12]],
    primeraDecisionSeg: 12, intervaloSeg: 15, fin: -3000,
    prisa: { desdeSeg: 15, rampaSeg: 10, max: 20 }
  },

  // Qué decisión va primero cuando un pueblo tiene varias en el mismo paso (las crisis no esperan el intervalo; de las demás
  // sale una sola por paso: la primera de esta lista que haya). Hasta la primera oferta de descubrir de cada pueblo, esa va antes
  // que rutas y encuentros: la partida empieza por el fuego
  prioridad: ["crisis", "encuentro", "ruta", "descubrir"],

  // Bonos de cada dificultad, visibles en pantalla (`texto`). saber: multiplica el saber del juego que gana ese pueblo;
  // capacidad: Juego la pone como `capacidad: [{ donde: {}, valor }]` permanente en los efectos de ese pueblo. En Fácil el bono
  // es para el jugador: la IA nunca juega con menos reglas que tú. Con un 15 % de saber solo, la dificultad casi no cambiaba
  // quién gana (lo decide sobre todo de dónde sale cada pueblo); con un 30 % de saber y de tierra sí
  dificultades: {
    facil: { jugador: { saber: 1.3, capacidad: 1.3 }, rival: {}, texto: "Tu pueblo gana un 30 % más de saber y su tierra alimenta un 30 % más." },
    normal: { jugador: {}, rival: {}, texto: "Las mismas reglas para los dos." },
    dificil: { jugador: {}, rival: { saber: 1.3, capacidad: 1.3 }, texto: "Tu rival gana un 30 % más de saber y su tierra alimenta un 30 % más." }
  }
};
if (typeof module !== "undefined") module.exports = REGLAS_HUMANIDAD;
