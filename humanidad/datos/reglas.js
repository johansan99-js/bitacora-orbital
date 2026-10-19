// Reglas numéricas de «Humanidad» que no son de un catálogo: ánimo, rutas y encuentros (las tareas siguientes le agregan
// secciones). Solo datos, sin lógica. Son valores del juego, no mediciones; se ajustan en la prueba de juego.
// "Seg" = segundos de reloj de la partida: los convierte a años `ctx.añosDe(seg)`, según la velocidad del momento.
const REGLAS_HUMANIDAD = {
  // Cohesión de un pueblo (0–max). Baja `hambre` cada vez que su gente cae una fracción `caidaHambre` desde su último máximo;
  // sube `recupera` por cada `recuperaSeg` de reloj mientras esté por debajo de `inicial`; por debajo de `umbral` el pueblo se
  // divide (Juego suelta la fracción `parte` de su gente con soltarPueblo) y el ánimo vuelve a `tras`
  animo: { inicial: 60, max: 100, umbral: 20, tras: 40, parte: 0.3, caidaHambre: 0.2, hambre: -10, recupera: 2, recuperaSeg: 60 },

  // Rutas de migración: cuántas se ofrecen a la vez; tras cuántos segundos vuelve a ofrecerse una que no se eligió; cuánto pesa
  // el rumbo hacia el destino y cuánto se multiplica la migración mientras dura; ánimo al tomarla (migración forzada)
  rutas: { ofrecer: 3, reofertaSeg: 60, peso: 6, migracion: 2, animo: -5 },

  // Encuentros entre los dos pueblos guiados: como mucho `maxRival` en toda la partida (contando los de ambos), y entre dos
  // cualesquiera al menos `esperaSeg` de reloj (el doble tras «Evitar»)
  encuentros: { maxRival: 4, esperaSeg: 90 }
};
if (typeof module !== "undefined") module.exports = REGLAS_HUMANIDAD;
