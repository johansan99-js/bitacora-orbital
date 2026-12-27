// Azar con semilla de «Humanidad»: todo el azar del juego sale de aquí (Math.random solo en efectos visuales).
// Cada uso tiene su propio flujo derivado de la semilla de la partida ("ia-origen", "rival", "catastrofes", "bot"), así
// sortear algo en uno no cambia lo que sale en los demás. No usa el DOM.
const Azar = (() => {
  // mulberry32: un generador de 32 bits pequeño y rápido; devuelve números en [0, 1)
  function crear(semilla) {
    let a = semilla >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // FNV-1a de 32 bits sobre las unidades UTF-16 del nombre (los nombres de los flujos son ASCII)
  function fnv(nombre) {
    let h = 0x811c9dc5;
    for (let k = 0; k < nombre.length; k++) { h ^= nombre.charCodeAt(k); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  // La semilla del flujo `nombre`: la de la partida con el FNV-1a del nombre (un entero sin signo de 32 bits)
  const derivar = (semilla, nombre) => ((semilla >>> 0) ^ fnv(nombre)) >>> 0;

  return { crear, derivar };
})();
if (typeof module !== "undefined") module.exports = Azar;
