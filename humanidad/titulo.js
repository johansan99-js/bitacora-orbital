// «Humanidad»: la escena de la pantalla de título, el primer fuego, dibujada con Dibujo en un canvas 2D. Animada (las llamas,
// las chispas y las estrellas) a unos 30 cuadros por segundo; quieta con prefers-reduced-motion. No dibuja con la pestaña oculta.
const Titulo = (() => {
  const D = typeof Dibujo !== "undefined" ? Dibujo : require("./dibujo.js");

  function escena(ctx, w, h, t) {
    D.cielo(ctx, w, h, [[0, "#04060c"], [0.45, "#101a35"], [0.72, "#3a2a3c"], [0.86, "#6b3b2a"], [1, "#2a1710"]]);
    D.estrellas(ctx, w, h, { n: Math.round(w * h / 9000), semilla: 21, hasta: 0.55, t });
    // Lejos: sierras azuladas entre la niebla del valle
    D.cerros(ctx, w, h, { base: 0.62, amplitud: 0.12, color: ["#2a3150", "#1b2036"], semilla: 5, ondas: 6 });
    D.niebla(ctx, w, h, { y: 0.63, grosor: 0.08, color: "150, 140, 170", alfa: 0.28 });
    D.cerros(ctx, w, h, { base: 0.7, amplitud: 0.07, color: ["#1a1b2a", "#121320"], semilla: 9, ondas: 5 });
    D.niebla(ctx, w, h, { y: 0.71, grosor: 0.05, color: "120, 100, 120", alfa: 0.22 });
    // Cerca: el suelo donde está el fuego
    D.cerros(ctx, w, h, { base: 0.82, amplitud: 0.03, color: ["#120c0b", "#070506"], semilla: 13, ondas: 3 });
    const fx = w * 0.5, fy = h * 0.86, escala = Math.min(w, h * 1.4);
    const parpadeo = 0.85 + 0.1 * Math.sin(t * 7.1) + 0.05 * Math.sin(t * 13.7);
    D.luz(ctx, fx, fy - escala * 0.03, escala * 0.45, { color: "255, 140, 60", intensidad: 0.32 * parpadeo });
    // La gente alrededor del fuego, en contraluz
    const alto = escala * 0.2, borde = `rgba(255, 170, 90, ${(0.75 * parpadeo).toFixed(3)})`;
    D.figura(ctx, fx - escala * 0.2, fy + escala * 0.01, alto, { pose: "de_pie", mira: 1, borde, brazo: 1 });
    D.figura(ctx, fx - escala * 0.1, fy + escala * 0.005, alto * 0.95, { pose: "sentada", mira: 1, borde, brazo: Math.sin(t * 1.3) });
    D.figura(ctx, fx + escala * 0.11, fy + escala * 0.008, alto * 0.9, { pose: "agachada", mira: -1, borde, brazo: Math.sin(t * 0.9 + 1) });
    D.figura(ctx, fx + escala * 0.22, fy + escala * 0.012, alto * 0.7, { pose: "de_pie", mira: -1, borde });
    D.fuego(ctx, fx, fy, escala * 0.07, t);
    D.chispas(ctx, fx, fy, escala * 0.07, t);
    D.luz(ctx, fx, fy - escala * 0.02, escala * 0.12, { color: "255, 200, 120", intensidad: 0.35 * parpadeo });
    D.vineta(ctx, w, h, 0.6);
  }

  // lienzo: un <canvas>; reduceMotion: sin animación (un solo cuadro, que se vuelve a dibujar al cambiar el tamaño)
  function crear(lienzo, { reduceMotion = false } = {}) {
    const ctx = lienzo.getContext("2d");
    let id = 0, vivo = true, ultimo = -Infinity;
    const t0 = performance.now();
    function medir() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1;
      if (lienzo.width !== Math.round(w * dpr) || lienzo.height !== Math.round(h * dpr)) {
        lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return [w, h];
    }
    function dibujar(t) {
      const [w, h] = medir();
      escena(ctx, w, h, t);
    }
    function cuadro(ahora) {
      if (!vivo) return;
      id = requestAnimationFrame(cuadro);
      if (document.hidden || ahora - ultimo < 1000 / 30) return;
      ultimo = ahora;
      dibujar((ahora - t0) / 1000);
    }
    const alCambiar = () => { if (reduceMotion) dibujar(0); };
    window.addEventListener("resize", alCambiar);
    if (reduceMotion) dibujar(0); else id = requestAnimationFrame(cuadro);
    return {
      detener() {
        vivo = false;
        cancelAnimationFrame(id);
        window.removeEventListener("resize", alCambiar);
      },
      // Vuelve a animar (al volver al título)
      seguir() {
        if (vivo) return;
        vivo = true;
        window.addEventListener("resize", alCambiar);
        if (reduceMotion) dibujar(0); else id = requestAnimationFrame(cuadro);
      }
    };
  }

  return { crear, escena };
})();
if (typeof module !== "undefined") module.exports = Titulo;
