// «Humanidad»: primitivas de dibujo del estilo B (ilustración detallada, no pixel art) en un canvas 2D: cielo en degradado,
// estrellas, cerros en capas, niebla, siluetas de gente y de animales, fuego, sol o luna, agua, nieve y una luz cálida. Todo es determinista (azar con semilla, nunca
// Math.random): el mismo (semilla, t) da el mismo dibujo. Lo usan la pantalla de título y los momentos ilustrados (Tarea 13).
const Dibujo = (() => {
  // Generador con semilla (mulberry32): [0, 1)
  function azar(semilla) {
    let s = semilla >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Cielo en degradado vertical. paradas: [[0, color], …, [1, color]] de arriba abajo; alto: hasta dónde llega (por omisión, todo)
  function cielo(ctx, ancho, alto, paradas, hasta = alto) {
    const g = ctx.createLinearGradient(0, 0, 0, hasta);
    for (const [p, c] of paradas) g.addColorStop(p, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ancho, hasta);
  }

  // Estrellas en la parte de arriba (hasta la fracción `alto` del lienzo); con t titilan un poco
  function estrellas(ctx, ancho, alto, { n = 120, semilla = 1, hasta = 0.6, t = 0, color = "255, 244, 220" } = {}) {
    const r = azar(semilla);
    for (let k = 0; k < n; k++) {
      const x = r() * ancho, y = Math.pow(r(), 1.4) * alto * hasta, tam = 0.4 + r() * r() * 1.6, fase = r() * 6.283;
      const a = (0.35 + 0.65 * r()) * (0.75 + 0.25 * Math.sin(t * (0.8 + r()) + fase));
      ctx.fillStyle = `rgba(${color}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, tam, 0, 6.283);
      ctx.fill();
    }
  }

  // La altura de un cerro en x: suma de ondas con semilla (lisa y sin costuras dentro del lienzo)
  function perfil(semilla, ondas = 5) {
    const r = azar(semilla), partes = [];
    for (let k = 0; k < ondas; k++) partes.push({ f: (k + 1) * (0.6 + r() * 0.9), fase: r() * 6.283, a: 1 / (k + 1.2) });
    const norma = partes.reduce((s, p) => s + p.a, 0);
    return u => partes.reduce((s, p) => s + p.a * Math.sin(u * p.f * 6.283 + p.fase), 0) / norma;
  }

  // Una capa de cerros: una silueta rellena desde `base` (fracción del alto) con esa `amplitud` (fracción del alto).
  // color: un color o [arriba, abajo] para un degradado
  function cerros(ctx, ancho, alto, { base = 0.7, amplitud = 0.08, color = "#10131f", semilla = 3, ondas = 5 } = {}) {
    const h = perfil(semilla, ondas), pasos = 64;
    ctx.beginPath();
    ctx.moveTo(0, alto);
    for (let k = 0; k <= pasos; k++) {
      const u = k / pasos;
      ctx.lineTo(u * ancho, (base - amplitud * h(u)) * alto);
    }
    ctx.lineTo(ancho, alto);
    ctx.closePath();
    if (Array.isArray(color)) {
      const g = ctx.createLinearGradient(0, (base - amplitud) * alto, 0, alto);
      g.addColorStop(0, color[0]); g.addColorStop(1, color[1]);
      ctx.fillStyle = g;
    } else ctx.fillStyle = color;
    ctx.fill();
  }

  // Una franja de niebla horizontal centrada en `y` (fracción del alto), que se desvanece arriba y abajo
  function niebla(ctx, ancho, alto, { y = 0.7, grosor = 0.12, color = "180, 190, 220", alfa = 0.25 } = {}) {
    const y0 = (y - grosor) * alto, y1 = (y + grosor) * alto;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, `rgba(${color}, 0)`);
    g.addColorStop(0.5, `rgba(${color}, ${alfa})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, ancho, y1 - y0);
  }

  // Una luz cálida redonda que se suma a lo que hay debajo (como el resplandor de un fuego)
  function luz(ctx, x, y, radio, { color = "255, 170, 80", intensidad = 0.6 } = {}) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radio);
    g.addColorStop(0, `rgba(${color}, ${intensidad})`);
    g.addColorStop(0.35, `rgba(${color}, ${intensidad * 0.4})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    const antes = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
    ctx.globalCompositeOperation = antes;
  }

  // La silueta de una persona con los pies en (x, y) y esa altura. pose: "de_pie" | "sentada" | "agachada"; mira: 1 a la
  // derecha, −1 a la izquierda; borde: color del contraluz del lado del fuego (o null)
  function figura(ctx, x, y, alto, { pose = "de_pie", mira = 1, color = "#07080d", borde = null, brazo = 0 } = {}) {
    const a = alto, cab = a * 0.075;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mira, 1);
    ctx.beginPath();
    if (pose === "sentada") {
      // Sentada sobre los talones, el torso algo inclinado hacia el fuego
      const hy = -a * 0.55;
      ctx.moveTo(-a * 0.16, 0);
      ctx.quadraticCurveTo(-a * 0.2, -a * 0.18, -a * 0.1, -a * 0.24);
      ctx.quadraticCurveTo(-a * 0.08, -a * 0.42, -a * 0.02, hy + cab * 1.2);
      ctx.quadraticCurveTo(a * 0.08, hy + cab, a * 0.1, -a * 0.36 + brazo * a * 0.05);
      ctx.quadraticCurveTo(a * 0.22, -a * 0.24, a * 0.2, -a * 0.16);
      ctx.quadraticCurveTo(a * 0.14, -a * 0.14, a * 0.06, -a * 0.2);
      ctx.quadraticCurveTo(a * 0.1, -a * 0.06, a * 0.14, 0);
      ctx.closePath();
      ctx.moveTo(a * 0.03 + cab, hy);
      ctx.arc(a * 0.03, hy, cab, 0, 6.283);
    } else if (pose === "agachada") {
      const hy = -a * 0.62;
      ctx.moveTo(-a * 0.12, 0);
      ctx.quadraticCurveTo(-a * 0.16, -a * 0.3, -a * 0.04, -a * 0.46);
      ctx.quadraticCurveTo(a * 0.04, hy + cab, a * 0.14, -a * 0.5);
      ctx.quadraticCurveTo(a * 0.3, -a * 0.36 + brazo * a * 0.06, a * 0.32, -a * 0.28);
      ctx.lineTo(a * 0.26, -a * 0.27);
      ctx.quadraticCurveTo(a * 0.18, -a * 0.36, a * 0.08, -a * 0.34);
      ctx.quadraticCurveTo(a * 0.18, -a * 0.16, a * 0.12, 0);
      ctx.closePath();
      ctx.moveTo(a * 0.08 + cab, hy);
      ctx.arc(a * 0.08, hy, cab, 0, 6.283);
    } else {
      // De pie, con una lanza o un palo apoyado si brazo > 0
      const hy = -a + cab;
      ctx.moveTo(-a * 0.07, 0);
      ctx.lineTo(-a * 0.05, -a * 0.45);
      ctx.quadraticCurveTo(-a * 0.11, -a * 0.62, -a * 0.09, -a * 0.8);
      ctx.quadraticCurveTo(-a * 0.02, -a * 0.86, a * 0.06, -a * 0.82);
      ctx.quadraticCurveTo(a * 0.12, -a * 0.66, a * 0.14, -a * 0.5 - brazo * a * 0.1);
      ctx.lineTo(a * 0.11, -a * 0.49);
      ctx.quadraticCurveTo(a * 0.08, -a * 0.6, a * 0.06, -a * 0.6);
      ctx.lineTo(a * 0.05, -a * 0.45);
      ctx.lineTo(a * 0.08, 0);
      ctx.lineTo(a * 0.02, 0);
      ctx.lineTo(0, -a * 0.36);
      ctx.lineTo(-a * 0.02, 0);
      ctx.closePath();
      ctx.moveTo(cab, hy);
      ctx.arc(0, hy, cab, 0, 6.283);
    }
    ctx.fillStyle = color;
    ctx.fill();
    if (borde) {
      // Contraluz: la luz entra por el lado que mira al fuego y se apaga hacia la espalda
      ctx.save();
      ctx.clip();
      const g = ctx.createLinearGradient(a * 0.3, 0, a * 0.02, 0);
      g.addColorStop(0, borde);
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-a * 0.4, -a * 1.2, a * 0.8, a * 1.2);
      ctx.restore();
    }
    if (pose === "de_pie" && brazo > 0) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, a * 0.018);
      ctx.beginPath();
      ctx.moveTo(a * 0.2, 0);
      ctx.lineTo(a * 0.12, -a * 1.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Fuego con su base en (x, y) y esa altura, en el instante t (segundos). Lenguas de fuego en capas, de rojo a amarillo
  function fuego(ctx, x, y, alto, t = 0, { semilla = 7 } = {}) {
    const r = azar(semilla), lenguas = 7;
    const capas = [["#b8320f", 1], ["#f07a1c", 0.78], ["#ffc24a", 0.55], ["#fff1b8", 0.3]];
    // Leños
    ctx.save();
    ctx.fillStyle = "#1a0f08";
    ctx.translate(x, y);
    for (const ang of [-0.25, 0.25, 0]) {
      ctx.save(); ctx.rotate(ang); ctx.fillRect(-alto * 0.35, -alto * 0.05, alto * 0.7, alto * 0.08); ctx.restore();
    }
    ctx.restore();
    const fases = Array.from({ length: lenguas }, () => [r() * 6.283, 0.8 + r() * 0.8, r() - 0.5]);
    for (const [color, escala] of capas) {
      ctx.fillStyle = color;
      for (let k = 0; k < lenguas; k++) {
        const [fase, vel, lado] = fases[k];
        const vaiven = Math.sin(t * 6 * vel + fase), h = alto * escala * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 4.3 * vel + fase * 2)));
        const bx = x + lado * alto * 0.5 * escala, ancho = alto * 0.22 * escala;
        const tx = bx + vaiven * alto * 0.08 + lado * alto * 0.2;
        ctx.beginPath();
        ctx.moveTo(bx - ancho, y);
        ctx.bezierCurveTo(bx - ancho, y - h * 0.5, tx - ancho * 0.3, y - h * 0.75, tx, y - h);
        ctx.bezierCurveTo(tx + ancho * 0.3, y - h * 0.75, bx + ancho, y - h * 0.5, bx + ancho, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Chispas que suben del fuego en (x, y), en el instante t
  function chispas(ctx, x, y, alto, t = 0, { n = 14, semilla = 11 } = {}) {
    const r = azar(semilla);
    for (let k = 0; k < n; k++) {
      const periodo = 1.6 + r() * 1.8, fase = r() * periodo, deriva = (r() - 0.5) * alto * 0.8;
      const p = ((t + fase) % periodo) / periodo;
      const px = x + deriva * p + Math.sin((t + fase) * 3) * alto * 0.05, py = y - alto * (0.4 + p * 2.2);
      ctx.fillStyle = `rgba(255, ${Math.round(200 - 80 * p)}, 90, ${(1 - p).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.6, alto * 0.02 * (1 - p)), 0, 6.283);
      ctx.fill();
    }
  }

  // Oscurece los bordes del cuadro (viñeta)
  function vineta(ctx, ancho, alto, fuerza = 0.55) {
    const g = ctx.createRadialGradient(ancho / 2, alto * 0.55, Math.min(ancho, alto) * 0.3, ancho / 2, alto * 0.55, Math.max(ancho, alto) * 0.75);
    g.addColorStop(0, "rgba(0, 0, 0, 0)");
    g.addColorStop(1, `rgba(0, 0, 0, ${fuerza})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ancho, alto);
  }

  // Un disco (el sol o la luna) en (x, y) con su halo
  function disco(ctx, x, y, radio, { color = "255, 228, 180", halo = 4, alfa = 1 } = {}) {
    const g = ctx.createRadialGradient(x, y, radio * 0.6, x, y, radio * halo);
    g.addColorStop(0, `rgba(${color}, ${(0.45 * alfa).toFixed(3)})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - radio * halo, y - radio * halo, radio * halo * 2, radio * halo * 2);
    ctx.fillStyle = `rgba(${color}, ${alfa})`;
    ctx.beginPath();
    ctx.arc(x, y, radio, 0, 6.283);
    ctx.fill();
  }

  // Agua desde `y` (fracción del alto) hasta abajo, con destellos que se mecen; reflejoX: la columna donde se refleja una luz
  function mar(ctx, ancho, alto, { y = 0.7, color = ["#1b2440", "#070a14"], brillo = "255, 200, 140", t = 0, semilla = 17, n = 50, reflejoX = null } = {}) {
    const y0 = y * alto, r = azar(semilla);
    const g = ctx.createLinearGradient(0, y0, 0, alto);
    g.addColorStop(0, color[0]); g.addColorStop(1, color[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, ancho, alto - y0);
    for (let k = 0; k < n; k++) {
      const p = r(), py = y0 + Math.pow(p, 1.6) * (alto - y0), fase = r() * 6.283, cerca = reflejoX !== null && r() < 0.6;
      const px = cerca ? reflejoX + (r() - 0.5) * ancho * 0.12 * (0.3 + p) : r() * ancho;
      const largo = ancho * (0.01 + 0.04 * p) * (0.6 + r()), mece = Math.sin(t * 1.3 + fase) * ancho * 0.006;
      const a = (cerca ? 0.5 : 0.18) * (0.6 + 0.4 * Math.sin(t * 2.1 + fase * 2));
      ctx.fillStyle = `rgba(${brillo}, ${Math.max(0, a).toFixed(3)})`;
      ctx.fillRect(px + mece - largo / 2, py, largo, Math.max(1, alto * 0.002 * (1 + p)));
    }
  }

  // Partículas que caen (nieve o ceniza), en el instante t
  function copos(ctx, ancho, alto, t = 0, { n = 80, semilla = 23, color = "235, 240, 255", vel = 0.06, tam = 1.6, viento = 0.02 } = {}) {
    const r = azar(semilla);
    for (let k = 0; k < n; k++) {
      const x0 = r(), fase = r(), v = vel * (0.6 + r() * 0.8), s = tam * (0.4 + r()), a = 0.35 + 0.5 * r();
      const p = (fase + t * v) % 1;
      const x = (((x0 + p * viento * 10) % 1) + 1) % 1 * ancho + Math.sin(t * 0.7 + fase * 6.283) * alto * 0.01;
      ctx.fillStyle = `rgba(${color}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, p * alto * 1.05 - alto * 0.02, s, 0, 6.283);
      ctx.fill();
    }
  }

  // La silueta de un animal con las patas en (x, y) y esa altura: "perro" (sentado, mirando al fuego) o "mamut" (de pie)
  function animal(ctx, x, y, alto, { tipo = "perro", mira = 1, color = "#07080d", borde = null, cola = 0 } = {}) {
    const a = alto;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mira, 1);
    ctx.beginPath();
    if (tipo === "mamut") {
      // Lomo alto y redondo, cabeza en cúpula, trompa y colmillos curvos; a = altura a la cruz
      ctx.moveTo(-a * 0.62, -a * 0.1);
      ctx.quadraticCurveTo(-a * 0.72, -a * 0.6, -a * 0.35, -a * 0.82);
      ctx.quadraticCurveTo(a * 0.05, -a * 1.05, a * 0.32, -a * 0.95);
      ctx.quadraticCurveTo(a * 0.6, -a * 0.9, a * 0.62, -a * 0.55);
      ctx.quadraticCurveTo(a * 0.72, -a * 0.2, a * 0.66, a * 0.02);
      ctx.lineTo(a * 0.6, a * 0.02);
      ctx.quadraticCurveTo(a * 0.6, -a * 0.25, a * 0.5, -a * 0.35);
      ctx.lineTo(a * 0.42, 0); ctx.lineTo(a * 0.3, 0); ctx.lineTo(a * 0.28, -a * 0.32);
      ctx.lineTo(-a * 0.28, -a * 0.3); ctx.lineTo(-a * 0.32, 0); ctx.lineTo(-a * 0.46, 0);
      ctx.closePath();
    } else {
      // Perro sentado: ancas atrás, pecho adelante, orejas paradas
      ctx.moveTo(-a * 0.42, 0);
      ctx.quadraticCurveTo(-a * 0.5, -a * 0.36, -a * 0.2, -a * 0.52);
      ctx.quadraticCurveTo(-a * 0.02, -a * 0.6, a * 0.08, -a * 0.78);
      ctx.lineTo(a * 0.1, -a * 1.0);
      ctx.lineTo(a * 0.2, -a * 0.86);
      ctx.quadraticCurveTo(a * 0.3, -a * 0.86, a * 0.46, -a * 0.76);
      ctx.lineTo(a * 0.44, -a * 0.69);
      ctx.quadraticCurveTo(a * 0.32, -a * 0.66, a * 0.24, -a * 0.62);
      ctx.quadraticCurveTo(a * 0.24, -a * 0.4, a * 0.22, 0);
      ctx.lineTo(a * 0.13, 0);
      ctx.lineTo(a * 0.08, -a * 0.3);
      ctx.quadraticCurveTo(-a * 0.04, -a * 0.12, -a * 0.04, 0);
      ctx.closePath();
    }
    ctx.fillStyle = color;
    ctx.fill();
    if (borde) {
      ctx.save();
      ctx.clip();
      const g = ctx.createLinearGradient(a * 0.6, 0, 0, 0);
      g.addColorStop(0, borde);
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-a, -a * 1.2, a * 2, a * 1.3);
      ctx.restore();
    }
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    if (tipo === "mamut") {
      // Trompa y colmillo
      ctx.lineWidth = Math.max(1, a * 0.1);
      ctx.beginPath();
      ctx.moveTo(a * 0.62, -a * 0.55);
      ctx.quadraticCurveTo(a * 0.8, -a * 0.3, a * 0.72, -a * 0.08);
      ctx.stroke();
      ctx.strokeStyle = "rgba(225, 215, 190, 0.85)";
      ctx.lineWidth = Math.max(1, a * 0.035);
      ctx.beginPath();
      ctx.moveTo(a * 0.6, -a * 0.42);
      ctx.quadraticCurveTo(a * 0.95, -a * 0.3, a * 0.9, -a * 0.62);
      ctx.stroke();
    } else {
      // La cola, que se mueve un poco
      ctx.lineWidth = Math.max(1, a * 0.07);
      ctx.beginPath();
      ctx.moveTo(-a * 0.38, -a * 0.06);
      ctx.quadraticCurveTo(-a * 0.62, -a * 0.02, -a * 0.66, -a * (0.12 + 0.1 * cola));
      ctx.stroke();
    }
    ctx.restore();
  }

  return { azar, cielo, estrellas, perfil, cerros, niebla, luz, figura, fuego, chispas, vineta, disco, mar, copos, animal };
})();
if (typeof module !== "undefined") module.exports = Dibujo;
