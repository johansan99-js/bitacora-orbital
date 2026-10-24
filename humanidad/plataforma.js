// «Humanidad»: lo que depende de dónde corre el juego. Esta es la de la web: guarda en localStorage y «Salir» vuelve a la
// Bitácora Orbital (../). Electron podrá dar otra Plataforma con la misma forma sin tocar el resto. Carga en Node sin lanzar.
const Plataforma = (() => {
  const AlmacenRef = typeof Almacen !== "undefined" ? Almacen : require("./guardado.js").Almacen;
  // localStorage se toca recién al leer o escribir, dentro del try del almacén (puede no existir o lanzar SecurityError)
  const almacen = AlmacenRef.navegador(() => (typeof localStorage !== "undefined" ? localStorage : null));
  function salir() {
    try { if (typeof location !== "undefined") location.href = "../"; }
    catch (e) { console.warn("No se pudo salir:", e && e.message); }
  }
  return { almacen, salir };
})();
if (typeof module !== "undefined") module.exports = Plataforma;
