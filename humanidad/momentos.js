// «Humanidad»: los momentos ilustrados. Doce escenas a pantalla completa en estilo B (luz, niebla, siluetas y una luz cálida),
// dibujadas por código con Dibujo en un canvas 2D: deterministas (el mismo (id, t) da el mismo dibujo, sin Math.random).
// Momentos.crear arma la ventana a pantalla completa (#momento) y la Galería (#galeria) de la página.
const Momentos = (() => {
  const D = typeof Dibujo !== "undefined" ? Dibujo : require("./dibujo.js");
  const DURACION_MS = 8000;

  const LISTA = [
    { id: "fuego", titulo: "La humanidad domina el fuego",
      texto: "Calor en la noche, comida cocida y un círculo donde contarse historias. Nuestra especie heredó el fuego y lo hizo suyo." },
    { id: "salida_africa", titulo: "Fuera de África",
      texto: "Un grupo pequeño cruza hacia tierras nuevas. De gente como ella descienden casi todas las personas que hoy viven fuera de África." },
    { id: "primer_arte", titulo: "Las primeras pinturas",
      texto: "Ocre, carbón y una mano apoyada en la roca: alguien quiso dejar una huella que durara más que su vida." },
    { id: "sahul", titulo: "Cruzando el mar hacia Sahul",
      texto: "Sin ver la otra orilla, tu gente se lanza al mar. Así llegaron los primeros pueblos a Australia y Nueva Guinea." },
    { id: "neandertales", titulo: "Frente a los neandertales",
      texto: "Otra humanidad, robusta y hecha al frío, comparte el valle. Su herencia todavía vive en el ADN de muchas personas." },
    { id: "america", titulo: "Un continente nuevo",
      texto: "Entre muros de hielo o costeando el Pacífico, tu gente entra en América, el último gran continente que pisó la humanidad." },
    { id: "perro", titulo: "El primer amigo",
      texto: "Un lobo que se acercó al fuego se quedó. El perro fue el primer animal domesticado, mucho antes que cualquier cultivo." },
    { id: "cultivo", titulo: "La primera cosecha",
      texto: "Guardar semillas, sembrarlas y esperar. Con el cultivo, la gente empieza a quedarse en un lugar." },
    { id: "gobekli", titulo: "Göbekli Tepe",
      texto: "Pilares de piedra tallada en lo alto de una colina, levantados por cazadores y recolectores antes de que hubiera ciudades." },
    { id: "ciudad", titulo: "La primera ciudad",
      texto: "Miles de personas, muros, templos y calles: empieza otra forma de vivir juntos." },
    { id: "toba", titulo: "La erupción del Toba",
      texto: "Un supervolcán de Sumatra cubre de ceniza medio mundo. El cielo se oscurece y el frío dura años." },
    { id: "glacial", titulo: "El máximo glacial",
      texto: "El hielo cubre el norte, el mar baja y los inviernos no terminan. Resistir es juntarse cerca del fuego." }
  ];
  const porId = new Map(LISTA.map(m => [m.id, m]));

  // --- Piezas de las escenas ---
  // Parpadeo de un fuego en el instante t
  const parpadeo = (t, f = 1) => 0.85 + 0.1 * Math.sin(t * 7.1 * f) + 0.05 * Math.sin(t * 13.7 * f);
  const contraluz = (t, a = 0.75, color = "255, 170, 90") => `rgba(${color}, ${(a * parpadeo(t)).toFixed(3)})`;

  // Una figura más robusta (ancha y algo más baja): los neandertales
  function robusta(ctx, x, y, alto, op) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.3, 1);
    D.figura(ctx, 0, 0, alto * 0.9, op);
    ctx.restore();
  }

  // Un pino en silueta con la base en (x, y)
  function pino(ctx, x, y, alto, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - alto * 0.02, y - alto * 0.15, alto * 0.04, alto * 0.15);
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const y0 = y - alto * (0.1 + k * 0.22), ancho = alto * (0.28 - k * 0.055);
      ctx.moveTo(x - ancho, y0);
      ctx.lineTo(x, y0 - alto * 0.34);
      ctx.lineTo(x + ancho, y0);
      ctx.closePath();
    }
    ctx.fill();
  }

  // Una isla o una orilla: un cerro entre x0 y x1 con la base en y
  function isla(ctx, x0, x1, y, alto, color, semilla) {
    const h = D.perfil(semilla, 4);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    for (let k = 0; k <= 32; k++) {
      const u = k / 32, campana = Math.sin(u * Math.PI);
      ctx.lineTo(x0 + (x1 - x0) * u, y - alto * campana * (0.75 + 0.25 * h(u)));
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Una canoa con sus remeros, el casco con el centro en (x, y)
  function canoa(ctx, x, y, largo, t, { color = "#06070c", remeros = 3, borde = null } = {}) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - largo / 2, y - largo * 0.05);
    ctx.quadraticCurveTo(x, y + largo * 0.09, x + largo / 2, y - largo * 0.06);
    ctx.lineTo(x + largo * 0.42, y);
    ctx.quadraticCurveTo(x, y + largo * 0.05, x - largo * 0.44, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, largo * 0.012);
    for (let k = 0; k < remeros; k++) {
      const px = x - largo * 0.3 + k * largo * 0.6 / Math.max(1, remeros - 1);
      D.figura(ctx, px, y - largo * 0.01, largo * 0.32, { pose: "sentada", mira: 1, color, borde });
      // El remo, que va y viene
      const a = Math.sin(t * 2.2 + k * 0.7);
      ctx.beginPath();
      ctx.moveTo(px + largo * 0.03, y - largo * 0.12);
      ctx.lineTo(px - largo * (0.08 + 0.06 * a), y + largo * 0.08);
      ctx.stroke();
    }
  }

  // Un pilar en T de Göbekli Tepe con la base en (x, y)
  function pilar(ctx, x, y, alto, { color = "#1c1814", luz = null } = {}) {
    const ancho = alto * 0.22;
    ctx.fillStyle = color;
    ctx.fillRect(x - ancho / 2, y - alto * 0.82, ancho, alto * 0.82);
    ctx.fillRect(x - ancho * 1.45, y - alto, ancho * 2.9, alto * 0.2);
    if (luz) {
      ctx.fillStyle = luz;
      ctx.fillRect(x - ancho / 2, y - alto * 0.82, ancho * 0.18, alto * 0.82);
      ctx.fillRect(x - ancho * 1.45, y - alto, ancho * 2.9, alto * 0.025);
    }
    // Un relieve tallado: un zorro o un ave, apenas insinuado
    ctx.strokeStyle = "rgba(255, 220, 170, 0.18)";
    ctx.lineWidth = Math.max(1, alto * 0.012);
    ctx.beginPath();
    ctx.moveTo(x - ancho * 0.25, y - alto * 0.55);
    ctx.quadraticCurveTo(x, y - alto * 0.65, x + ancho * 0.25, y - alto * 0.5);
    ctx.lineTo(x + ancho * 0.1, y - alto * 0.45);
    ctx.stroke();
  }

  // Una mano en negativo (pintura soplada alrededor) en (x, y)
  function mano(ctx, x, y, tam, ang, { ocre = "176, 64, 32", fondo = "#3a2418" } = {}) {
    const g = ctx.createRadialGradient(x, y, tam * 0.3, x, y, tam * 1.3);
    g.addColorStop(0, `rgba(${ocre}, 0.75)`);
    g.addColorStop(1, `rgba(${ocre}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - tam * 1.3, y - tam * 1.3, tam * 2.6, tam * 2.6);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = fondo;
    ctx.beginPath();
    ctx.ellipse(0, tam * 0.15, tam * 0.36, tam * 0.42, 0, 0, 6.283);
    ctx.fill();
    // Cuatro dedos y el pulgar
    for (const [dx, largo, giro] of [[-0.27, 0.62, -0.12], [-0.09, 0.74, -0.03], [0.09, 0.7, 0.04], [0.25, 0.56, 0.14], [0.38, 0.42, 0.9]]) {
      ctx.save();
      ctx.translate(dx * tam, -tam * 0.12 + (giro > 0.5 ? tam * 0.3 : 0));
      ctx.rotate(giro);
      ctx.fillRect(-tam * 0.07, -tam * largo, tam * 0.14, tam * largo);
      ctx.beginPath();
      ctx.arc(0, -tam * largo, tam * 0.07, 0, 6.283);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Una aurora boreal: cortinas verdes que ondulan con t
  function aurora(ctx, w, h, t, semilla) {
    const r = D.azar(semilla);
    for (let c = 0; c < 3; c++) {
      const base = h * (0.12 + c * 0.07), fase = r() * 6.283, verde = c === 1 ? "140, 255, 190" : "90, 220, 170";
      for (let k = 0; k < 40; k++) {
        const u = k / 40, x = u * w;
        const y = base + Math.sin(u * 6 + fase + t * 0.3) * h * 0.04;
        const alto = h * (0.08 + 0.06 * (0.5 + 0.5 * Math.sin(u * 13 + fase + t * 0.7)));
        const g = ctx.createLinearGradient(0, y, 0, y + alto);
        g.addColorStop(0, `rgba(${verde}, 0)`);
        g.addColorStop(0.7, `rgba(${verde}, 0.16)`);
        g.addColorStop(1, `rgba(${verde}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w / 40 + 1, alto);
      }
    }
  }

  // Un muro de hielo de un lado del cuadro (lado −1 izquierda, 1 derecha), con grietas azuladas
  function muroHielo(ctx, w, h, lado, semilla) {
    const r = D.azar(semilla), borde = lado < 0 ? 0 : w, interior = lado < 0 ? w * 0.36 : w * 0.64;
    ctx.beginPath();
    ctx.moveTo(borde, h * 0.15);
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      ctx.lineTo(borde + (interior - borde) * (0.55 + 0.45 * u) + (r() - 0.5) * w * 0.03, h * (0.15 + 0.7 * u) + (r() - 0.5) * h * 0.02);
    }
    ctx.lineTo(borde, h);
    ctx.closePath();
    const g = ctx.createLinearGradient(borde, 0, interior, 0);
    g.addColorStop(0, "#9fb8d6"); g.addColorStop(0.7, "#cfe0f2"); g.addColorStop(1, "#e8f1fb");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(70, 110, 160, 0.45)";
    ctx.lineWidth = Math.max(1, w * 0.002);
    for (let k = 0; k < 9; k++) {
      const y = h * (0.25 + r() * 0.55), x = borde + (interior - borde) * (0.2 + r() * 0.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * w * 0.04, y + h * (0.05 + r() * 0.08));
      ctx.stroke();
    }
  }

  // --- Las escenas: cada una recibe (ctx, w, h, t) y dibuja el cuadro entero ---
  const ESCENAS = {
    fuego(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#03050a"], [0.5, "#0d1430"], [0.8, "#3a2230"], [1, "#160c0a"]]);
      D.estrellas(ctx, w, h, { n: 140, semilla: 31, hasta: 0.6, t });
      D.cerros(ctx, w, h, { base: 0.6, amplitud: 0.1, color: ["#262a48", "#171a2e"], semilla: 41, ondas: 6 });
      D.niebla(ctx, w, h, { y: 0.62, grosor: 0.07, color: "150, 130, 160", alfa: 0.25 });
      D.cerros(ctx, w, h, { base: 0.8, amplitud: 0.03, color: ["#120c0b", "#060405"], semilla: 43, ondas: 3 });
      const e = Math.min(w, h * 1.4), fx = w * 0.52, fy = h * 0.85, p = parpadeo(t);
      D.luz(ctx, fx, fy - e * 0.05, e * 0.6, { color: "255, 140, 60", intensidad: 0.4 * p });
      const borde = contraluz(t, 0.85);
      D.figura(ctx, fx - e * 0.13, fy + e * 0.01, e * 0.26, { pose: "agachada", mira: 1, borde, brazo: 0.5 + 0.5 * Math.sin(t * 0.8) });
      D.figura(ctx, fx + e * 0.15, fy + e * 0.01, e * 0.24, { pose: "sentada", mira: -1, borde });
      D.figura(ctx, fx + e * 0.3, fy + e * 0.02, e * 0.3, { pose: "de_pie", mira: -1, borde, brazo: 1 });
      // El palo que aviva el fuego
      ctx.strokeStyle = "#0a0605"; ctx.lineWidth = Math.max(1, e * 0.006);
      ctx.beginPath(); ctx.moveTo(fx - e * 0.06, fy - e * 0.09); ctx.lineTo(fx - e * 0.005, fy - e * 0.01); ctx.stroke();
      D.fuego(ctx, fx, fy, e * 0.11, t, { semilla: 9 });
      D.chispas(ctx, fx, fy, e * 0.11, t, { n: 24, semilla: 13 });
      D.luz(ctx, fx, fy - e * 0.03, e * 0.16, { color: "255, 210, 130", intensidad: 0.45 * p });
      D.vineta(ctx, w, h, 0.65);
    },

    salida_africa(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#1b2140"], [0.4, "#6b4a5e"], [0.62, "#e39a5f"], [0.72, "#f6c27a"], [1, "#6b3f24"]]);
      const sx = w * 0.78, sy = h * 0.6 - Math.sin(Math.min(t, 8) * 0.12) * h * 0.02;
      D.disco(ctx, sx, sy, Math.min(w, h) * 0.06, { color: "255, 220, 160", halo: 6 });
      D.cerros(ctx, w, h, { base: 0.62, amplitud: 0.05, color: ["#8a5a4a", "#6d4538"], semilla: 51, ondas: 4 });
      D.niebla(ctx, w, h, { y: 0.63, grosor: 0.05, color: "255, 200, 150", alfa: 0.35 });
      // El estrecho: un hilo de mar que brilla bajo el sol
      D.mar(ctx, w, h, { y: 0.655, color: ["#c98d6a", "#a8705a"], brillo: "255, 236, 200", t, semilla: 53, n: 30, reflejoX: sx });
      D.cerros(ctx, w, h, { base: 0.74, amplitud: 0.06, color: ["#5a3426", "#3b2219"], semilla: 55, ondas: 5 });
      D.niebla(ctx, w, h, { y: 0.76, grosor: 0.04, color: "240, 170, 120", alfa: 0.2 });
      D.cerros(ctx, w, h, { base: 0.88, amplitud: 0.05, color: ["#24140f", "#0d0705"], semilla: 57, ondas: 3 });
      // La fila de caminantes hacia el sol
      const e = Math.min(w, h * 1.4), avance = (t * 0.006) % 0.05, borde = "rgba(255, 190, 120, 0.75)";
      const fila = [[0.18, 1, 1], [0.25, 0.92, 0], [0.31, 0.62, 0], [0.37, 1.04, 1], [0.44, 0.88, 0], [0.5, 0.95, 1], [0.57, 0.7, 0]];
      fila.forEach(([u, tam, palo], k) => {
        const x = w * (u + avance), y = h * (0.86 - u * 0.05);
        D.figura(ctx, x, y, e * 0.17 * tam * (1 - u * 0.4), { pose: "de_pie", mira: 1, borde, brazo: palo + 0.2 * Math.sin(t * 2 + k) });
      });
      D.luz(ctx, sx, sy, Math.min(w, h) * 0.5, { color: "255, 190, 120", intensidad: 0.18 });
      D.vineta(ctx, w, h, 0.5);
    },

    primer_arte(ctx, w, h, t) {
      // Dentro de la cueva: la pared iluminada por una antorcha
      D.cielo(ctx, w, h, [[0, "#140b07"], [0.5, "#3a2418"], [1, "#0c0604"]]);
      const r = D.azar(61), e = Math.min(w, h * 1.4), ax = w * 0.18, ay = h * 0.58, p = parpadeo(t, 1.3);
      for (let k = 0; k < 70; k++) {
        const x = r() * w, y = r() * h * 0.85, rx = w * (0.03 + r() * 0.08), ry = h * (0.02 + r() * 0.05);
        ctx.fillStyle = r() < 0.5 ? "rgba(90, 58, 38, 0.18)" : "rgba(20, 12, 8, 0.22)";
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r() * 3, 0, 6.283); ctx.fill();
      }
      D.luz(ctx, ax, ay, e * 0.75, { color: "255, 150, 70", intensidad: 0.45 * p });
      // Manos en negativo y un uro pintado en ocre y carbón
      const manos = [[0.42, 0.3, 0.08, -0.2], [0.5, 0.24, 0.07, 0.15], [0.47, 0.42, 0.075, -0.05], [0.6, 0.33, 0.065, 0.3]];
      for (const [u, v, tam, ang] of manos) mano(ctx, w * u, h * v, e * tam, ang);
      ctx.save();
      ctx.translate(w * 0.72, h * 0.32);
      ctx.scale(e * 0.0017, e * 0.0017);
      ctx.strokeStyle = "rgba(25, 14, 10, 0.85)"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-90, 0); ctx.quadraticCurveTo(-60, -45, 0, -40); ctx.quadraticCurveTo(60, -50, 80, -20);
      ctx.quadraticCurveTo(105, -15, 110, 5); ctx.moveTo(-90, 0); ctx.quadraticCurveTo(-70, 30, -40, 28);
      ctx.lineTo(50, 30); ctx.quadraticCurveTo(80, 25, 95, 10);
      ctx.moveTo(-60, 28); ctx.lineTo(-65, 70); ctx.moveTo(-30, 30); ctx.lineTo(-28, 72);
      ctx.moveTo(40, 30); ctx.lineTo(38, 70); ctx.moveTo(65, 26); ctx.lineTo(70, 66);
      ctx.moveTo(85, -22); ctx.quadraticCurveTo(95, -55, 120, -50); ctx.moveTo(80, -24); ctx.quadraticCurveTo(70, -55, 50, -55);
      ctx.stroke();
      ctx.fillStyle = "rgba(170, 70, 35, 0.45)";
      ctx.beginPath(); ctx.ellipse(0, -5, 70, 28, 0, 0, 6.283); ctx.fill();
      ctx.restore();
      // El suelo de la cueva y el que pinta, de rodillas, soplando ocre
      D.cerros(ctx, w, h, { base: 0.9, amplitud: 0.03, color: ["#120a06", "#050302"], semilla: 63, ondas: 3 });
      const borde = contraluz(t, 0.9);
      D.figura(ctx, w * 0.52, h * 0.92, e * 0.36, { pose: "agachada", mira: 1, borde, brazo: 1 });
      // Polvo de ocre en el aire
      D.copos(ctx, w, h, t, { n: 40, semilla: 65, color: "220, 120, 70", vel: 0.02, tam: 1.2, viento: 0.01 });
      // La antorcha
      ctx.fillStyle = "#0b0604"; ctx.fillRect(ax - e * 0.006, ay, e * 0.012, h * 0.4);
      D.fuego(ctx, ax, ay, e * 0.06, t, { semilla: 67 });
      D.luz(ctx, ax, ay - e * 0.02, e * 0.12, { color: "255, 210, 130", intensidad: 0.5 * p });
      D.vineta(ctx, w, h, 0.75);
    },

    sahul(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#050816"], [0.5, "#1a2350"], [0.7, "#4b3f6a"], [0.74, "#7b5a6e"]], h * 0.74);
      D.estrellas(ctx, w, h, { n: 160, semilla: 71, hasta: 0.62, t });
      const lx = w * 0.3, ly = h * 0.24;
      D.disco(ctx, lx, ly, Math.min(w, h) * 0.035, { color: "235, 236, 255", halo: 5, alfa: 0.95 });
      // La otra orilla, apenas una sombra en el horizonte
      isla(ctx, w * 0.62, w * 1.05, h * 0.74, h * 0.06, "#2a2747", 73);
      isla(ctx, w * 0.75, w * 0.92, h * 0.74, h * 0.035, "#36325a", 75);
      D.niebla(ctx, w, h, { y: 0.73, grosor: 0.03, color: "180, 170, 220", alfa: 0.3 });
      D.mar(ctx, w, h, { y: 0.74, color: ["#202a52", "#04060f"], brillo: "220, 228, 255", t, semilla: 77, n: 90, reflejoX: lx });
      const e = Math.min(w, h * 1.4), mece = Math.sin(t * 1.1) * h * 0.006, borde = "rgba(190, 200, 255, 0.45)";
      canoa(ctx, w * 0.45 + t * w * 0.004, h * 0.86 + mece, e * 0.4, t, { remeros: 4, borde });
      canoa(ctx, w * 0.2 + t * w * 0.004, h * 0.8 - mece, e * 0.24, t + 1, { remeros: 3, borde });
      D.vineta(ctx, w, h, 0.6);
    },

    neandertales(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#1a2232"], [0.5, "#4d5a6e"], [0.75, "#8a8890"], [1, "#2a2a30"]]);
      D.cerros(ctx, w, h, { base: 0.55, amplitud: 0.14, color: ["#55627a", "#46526a"], semilla: 81, ondas: 5 });
      D.niebla(ctx, w, h, { y: 0.58, grosor: 0.1, color: "200, 205, 215", alfa: 0.35 });
      const r = D.azar(83);
      for (let k = 0; k < 22; k++) pino(ctx, r() * w, h * (0.68 + r() * 0.04), h * (0.14 + r() * 0.08), "#2c3444");
      D.niebla(ctx, w, h, { y: 0.7, grosor: 0.06, color: "190, 195, 205", alfa: 0.3 });
      D.cerros(ctx, w, h, { base: 0.86, amplitud: 0.03, color: ["#15161c", "#08090c"], semilla: 85, ondas: 3 });
      const e = Math.min(w, h * 1.4), fx = w * 0.5, fy = h * 0.87, p = parpadeo(t);
      D.luz(ctx, fx, fy - e * 0.04, e * 0.5, { color: "255, 150, 70", intensidad: 0.35 * p });
      const borde = contraluz(t);
      // Tu gente a la izquierda; los neandertales, anchos y robustos, a la derecha
      D.figura(ctx, fx - e * 0.3, fy + e * 0.01, e * 0.25, { mira: 1, borde, brazo: 1 });
      D.figura(ctx, fx - e * 0.2, fy + e * 0.005, e * 0.23, { mira: 1, borde });
      D.figura(ctx, fx - e * 0.12, fy, e * 0.15, { mira: 1, borde });
      robusta(ctx, fx + e * 0.15, fy + e * 0.005, e * 0.25, { mira: -1, borde, brazo: 1 });
      robusta(ctx, fx + e * 0.27, fy + e * 0.01, e * 0.24, { mira: -1, borde });
      robusta(ctx, fx + e * 0.36, fy + e * 0.012, e * 0.22, { pose: "sentada", mira: -1, borde });
      D.fuego(ctx, fx, fy, e * 0.07, t, { semilla: 87 });
      D.chispas(ctx, fx, fy, e * 0.07, t, { semilla: 89 });
      D.copos(ctx, w, h, t, { n: 50, semilla: 91, vel: 0.04, tam: 1.3 });
      D.vineta(ctx, w, h, 0.6);
    },

    america(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#04101c"], [0.45, "#123048"], [0.7, "#e3a46a"], [0.78, "#f5d29a"], [1, "#30402a"]]);
      D.estrellas(ctx, w, h, { n: 90, semilla: 101, hasta: 0.4, t });
      aurora(ctx, w, h, t, 103);
      D.disco(ctx, w * 0.5, h * 0.72, Math.min(w, h) * 0.05, { color: "255, 226, 170", halo: 7, alfa: 0.9 });
      // Al fondo, entre el hielo, tierras verdes
      D.cerros(ctx, w, h, { base: 0.74, amplitud: 0.04, color: ["#3e5a3a", "#2a4028"], semilla: 105, ondas: 4 });
      D.niebla(ctx, w, h, { y: 0.74, grosor: 0.05, color: "255, 220, 180", alfa: 0.35 });
      muroHielo(ctx, w, h, -1, 107);
      muroHielo(ctx, w, h, 1, 109);
      D.cerros(ctx, w, h, { base: 0.92, amplitud: 0.03, color: ["#c8d6e6", "#8fa3ba"], semilla: 111, ondas: 3 });
      // Caminantes que se alejan por el corredor, cada vez más chicos
      const e = Math.min(w, h * 1.4), avance = (t * 0.004) % 0.04, borde = "rgba(255, 200, 140, 0.6)";
      [[0.92, 0.26, 1], [0.86, 0.2, 0], [0.82, 0.14, 1], [0.79, 0.11, 0], [0.775, 0.08, 0]].forEach(([v, tam, palo], k) => {
        D.figura(ctx, w * (0.47 + k * 0.02), h * (v - avance * (1 - k * 0.15)), e * tam, { mira: k % 2 ? 1 : -1, borde, brazo: palo });
      });
      D.copos(ctx, w, h, t, { n: 60, semilla: 113, vel: 0.05, tam: 1.4, viento: 0.04 });
      D.vineta(ctx, w, h, 0.5);
    },

    perro(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#02040a"], [0.55, "#0c1430"], [0.82, "#2a1e30"], [1, "#100808"]]);
      D.estrellas(ctx, w, h, { n: 150, semilla: 121, hasta: 0.6, t });
      D.disco(ctx, w * 0.8, h * 0.18, Math.min(w, h) * 0.03, { color: "230, 232, 255", halo: 5, alfa: 0.9 });
      D.cerros(ctx, w, h, { base: 0.66, amplitud: 0.08, color: ["#1d2240", "#141830"], semilla: 123, ondas: 5 });
      D.niebla(ctx, w, h, { y: 0.67, grosor: 0.06, color: "130, 130, 170", alfa: 0.25 });
      const r = D.azar(125);
      for (let k = 0; k < 12; k++) pino(ctx, r() * w, h * (0.78 + r() * 0.02), h * (0.12 + r() * 0.06), "#0c0e18");
      D.cerros(ctx, w, h, { base: 0.84, amplitud: 0.025, color: ["#120c0b", "#060405"], semilla: 127, ondas: 3 });
      const e = Math.min(w, h * 1.4), fx = w * 0.42, fy = h * 0.86, p = parpadeo(t);
      D.luz(ctx, fx, fy - e * 0.04, e * 0.55, { color: "255, 140, 60", intensidad: 0.38 * p });
      const borde = contraluz(t, 0.85);
      D.figura(ctx, fx + e * 0.14, fy + e * 0.01, e * 0.27, { pose: "sentada", mira: -1, borde, brazo: 0.6 });
      D.animal(ctx, fx + e * 0.27, fy + e * 0.012, e * 0.15, { tipo: "perro", mira: -1, borde, cola: Math.sin(t * 3) });
      D.figura(ctx, fx - e * 0.16, fy + e * 0.01, e * 0.24, { pose: "agachada", mira: 1, borde });
      // Dos ojos en el bosque: otro lobo que mira
      const ojos = 0.5 + 0.5 * Math.sin(t * 0.9);
      ctx.fillStyle = `rgba(255, 210, 120, ${(0.6 * ojos).toFixed(3)})`;
      for (const dx of [0, 0.008]) { ctx.beginPath(); ctx.arc(w * (0.82 + dx), h * 0.8, Math.max(1, e * 0.0025), 0, 6.283); ctx.fill(); }
      D.fuego(ctx, fx, fy, e * 0.08, t, { semilla: 129 });
      D.chispas(ctx, fx, fy, e * 0.08, t, { semilla: 131 });
      D.luz(ctx, fx, fy - e * 0.02, e * 0.13, { color: "255, 210, 130", intensidad: 0.4 * p });
      D.vineta(ctx, w, h, 0.65);
    },

    cultivo(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#2c3a66"], [0.35, "#8a6a7a"], [0.6, "#f0a860"], [0.7, "#ffd28a"], [1, "#6a4420"]]);
      const sx = w * 0.3, sy = h * 0.6;
      D.disco(ctx, sx, sy, Math.min(w, h) * 0.07, { color: "255, 214, 150", halo: 6 });
      D.cerros(ctx, w, h, { base: 0.6, amplitud: 0.06, color: ["#8a6a6a", "#705858"], semilla: 141, ondas: 5 });
      D.niebla(ctx, w, h, { y: 0.62, grosor: 0.05, color: "255, 210, 160", alfa: 0.35 });
      D.cerros(ctx, w, h, { base: 0.68, amplitud: 0.03, color: ["#7a5a2e", "#5e4422"], semilla: 143, ondas: 4 });
      // Pájaros
      ctx.strokeStyle = "rgba(40, 25, 20, 0.7)"; ctx.lineWidth = Math.max(1, w * 0.0012);
      for (let k = 0; k < 5; k++) {
        const bx = w * (0.55 + k * 0.05) + t * w * 0.01, by = h * (0.25 + 0.03 * Math.sin(k * 2)), a = w * 0.008, aleteo = Math.sin(t * 5 + k) * a * 0.5;
        ctx.beginPath(); ctx.moveTo(bx - a, by - aleteo); ctx.quadraticCurveTo(bx - a * 0.4, by - a * 0.3, bx, by);
        ctx.quadraticCurveTo(bx + a * 0.4, by - a * 0.3, bx + a, by - aleteo); ctx.stroke();
      }
      // El campo de cereal: espigas que se mecen, de atrás hacia adelante
      const r = D.azar(145);
      ctx.lineCap = "round";
      for (let fila = 0; fila < 4; fila++) {
        const y0 = h * (0.7 + fila * 0.08), alto = h * (0.05 + fila * 0.04), n = 50 + fila * 10;
        ctx.strokeStyle = ["#9a7434", "#8a6224", "#6e4a18", "#4a300e"][fila];
        ctx.fillStyle = ["#d6a650", "#c8913a", "#b07a28", "#8a5a18"][fila];
        ctx.lineWidth = Math.max(1, w * 0.0008 * (1 + fila));
        for (let k = 0; k < n; k++) {
          const x = r() * w, y = y0 + r() * h * 0.04, viento = Math.sin(t * 1.6 + x * 0.01 + fila) * alto * 0.15, hh = alto * (0.8 + r() * 0.4);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + viento * 0.3, y - hh * 0.5, x + viento, y - hh); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(x + viento, y - hh, alto * 0.025 + 1, alto * 0.09, viento / alto, 0, 6.283); ctx.fill();
        }
      }
      const e = Math.min(w, h * 1.4), borde = "rgba(255, 200, 130, 0.8)";
      D.figura(ctx, w * 0.62, h * 0.95, e * 0.33, { pose: "agachada", mira: -1, borde, brazo: 0.5 + 0.5 * Math.sin(t * 1.2) });
      D.figura(ctx, w * 0.75, h * 0.96, e * 0.36, { mira: -1, borde, brazo: 1 });
      // La canasta de la cosecha
      ctx.fillStyle = "#1a0f06"; ctx.beginPath(); ctx.ellipse(w * 0.68, h * 0.95, e * 0.035, e * 0.022, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#d6a650"; ctx.beginPath(); ctx.ellipse(w * 0.68, h * 0.94, e * 0.03, e * 0.008, 0, 0, 6.283); ctx.fill();
      D.luz(ctx, sx, sy, Math.min(w, h) * 0.6, { color: "255, 190, 110", intensidad: 0.2 });
      D.vineta(ctx, w, h, 0.5);
    },

    gobekli(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#02040c"], [0.55, "#0e1838"], [0.8, "#2a2440"], [1, "#120c10"]]);
      // La Vía Láctea: una franja de luz con muchas estrellas
      ctx.save();
      ctx.translate(w * 0.5, h * 0.3); ctx.rotate(-0.35);
      const g = ctx.createLinearGradient(0, -h * 0.12, 0, h * 0.12);
      g.addColorStop(0, "rgba(180, 190, 255, 0)"); g.addColorStop(0.5, "rgba(200, 200, 255, 0.14)"); g.addColorStop(1, "rgba(180, 190, 255, 0)");
      ctx.fillStyle = g; ctx.fillRect(-w, -h * 0.12, w * 2, h * 0.24);
      ctx.restore();
      D.estrellas(ctx, w, h, { n: 220, semilla: 151, hasta: 0.7, t });
      D.cerros(ctx, w, h, { base: 0.7, amplitud: 0.05, color: ["#1d1e30", "#141522"], semilla: 153, ondas: 5 });
      D.niebla(ctx, w, h, { y: 0.71, grosor: 0.05, color: "140, 130, 170", alfa: 0.25 });
      // La colina y el círculo de pilares
      isla(ctx, -w * 0.1, w * 1.1, h * 0.95, h * 0.2, "#16110e", 155);
      const e = Math.min(w, h * 1.4), cx = w * 0.5, cy = h * 0.83, p = parpadeo(t);
      D.luz(ctx, cx, cy - e * 0.05, e * 0.6, { color: "255, 150, 70", intensidad: 0.32 * p });
      const pilares = [];
      for (let k = 0; k < 10; k++) {
        const ang = k / 10 * 6.283 + 0.3;
        pilares.push({ x: cx + Math.cos(ang) * w * 0.4, y: cy + Math.sin(ang) * h * 0.07, z: Math.sin(ang) });
      }
      pilares.sort((a, b) => a.z - b.z);
      const atras = pilares.filter(q => q.z < 0), adelante = pilares.filter(q => q.z >= 0);
      for (const q of atras) pilar(ctx, q.x, q.y, e * 0.16 * (1 + q.z * 0.25), { color: "#2a221c", luz: contraluz(t, 0.35) });
      // Los dos pilares grandes del centro
      pilar(ctx, cx - e * 0.07, cy + h * 0.01, e * 0.3, { color: "#241d18", luz: contraluz(t, 0.5) });
      pilar(ctx, cx + e * 0.07, cy + h * 0.01, e * 0.3, { color: "#241d18", luz: contraluz(t, 0.5) });
      const borde = contraluz(t, 0.8);
      D.figura(ctx, cx - e * 0.18, cy + h * 0.03, e * 0.17, { mira: 1, borde, brazo: 1 });
      D.figura(ctx, cx + e * 0.17, cy + h * 0.035, e * 0.16, { pose: "sentada", mira: -1, borde });
      D.fuego(ctx, cx, cy + h * 0.035, e * 0.05, t, { semilla: 157 });
      D.chispas(ctx, cx, cy + h * 0.035, e * 0.05, t, { semilla: 159 });
      for (const q of adelante) pilar(ctx, q.x, q.y + h * 0.02, e * 0.17 * (1 + q.z * 0.3), { color: "#120d0a", luz: contraluz(t, 0.3) });
      D.vineta(ctx, w, h, 0.65);
    },

    ciudad(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#1a1838"], [0.4, "#5a3a5a"], [0.62, "#e08a50"], [0.7, "#f6c27a"], [1, "#3a2414"]]);
      D.estrellas(ctx, w, h, { n: 40, semilla: 161, hasta: 0.3, t });
      D.disco(ctx, w * 0.82, h * 0.64, Math.min(w, h) * 0.05, { color: "255, 200, 140", halo: 6, alfa: 0.9 });
      D.cerros(ctx, w, h, { base: 0.64, amplitud: 0.03, color: ["#8a5a50", "#6e4840"], semilla: 163, ondas: 4 });
      D.niebla(ctx, w, h, { y: 0.65, grosor: 0.04, color: "255, 190, 140", alfa: 0.3 });
      // La ciudad sobre su loma: casas de adobe, el muro y un templo escalonado
      const r = D.azar(165), base = h * 0.74, e = Math.min(w, h * 1.4);
      const casas = [];
      for (let k = 0; k < 46; k++) casas.push({ x: w * (0.1 + r() * 0.8), a: e * (0.025 + r() * 0.04), b: e * (0.03 + r() * 0.05), y: base - r() * h * 0.06 });
      casas.sort((a, b) => a.y - b.y);
      // El templo
      const tx = w * 0.48;
      for (let k = 0; k < 3; k++) {
        const ancho = e * (0.22 - k * 0.06), alto = e * 0.045;
        ctx.fillStyle = ["#3e2a22", "#46302a", "#4e3630"][k];
        ctx.fillRect(tx - ancho / 2, base - h * 0.06 - alto * (k + 1), ancho, alto);
      }
      for (const c of casas) {
        ctx.fillStyle = "#3a281f";
        ctx.fillRect(c.x - c.b / 2, c.y - c.a, c.b, c.a);
        ctx.fillStyle = "rgba(255, 190, 120, 0.25)";
        ctx.fillRect(c.x - c.b / 2, c.y - c.a, c.b * 0.15, c.a);
        // Ventanas encendidas
        const v = 0.5 + 0.5 * Math.sin(t * 1.7 + c.x);
        ctx.fillStyle = `rgba(255, 200, 110, ${(0.55 + 0.4 * v).toFixed(3)})`;
        ctx.fillRect(c.x - c.b * 0.1, c.y - c.a * 0.6, c.b * 0.18, c.a * 0.22);
      }
      // El muro
      ctx.fillStyle = "#2c1e18";
      ctx.fillRect(w * 0.06, base - e * 0.02, w * 0.88, e * 0.03);
      for (let k = 0; k <= 8; k++) ctx.fillRect(w * (0.06 + k * 0.11) - e * 0.012, base - e * 0.045, e * 0.024, e * 0.055);
      // El humo de los hogares
      for (let k = 0; k < 5; k++) {
        const x = w * (0.2 + k * 0.15) + Math.sin(t * 0.5 + k) * w * 0.01;
        D.niebla(ctx, w, h, { y: 0.6 - k * 0.01, grosor: 0.05, color: "220, 200, 190", alfa: 0.05 });
        ctx.fillStyle = "rgba(220, 200, 190, 0.08)";
        ctx.beginPath(); ctx.ellipse(x, base - h * 0.12 - (t * 3 % 20), w * 0.015, h * 0.06, 0.2, 0, 6.283); ctx.fill();
      }
      // El río al pie de la ciudad
      D.mar(ctx, w, h, { y: 0.78, color: ["#7a5248", "#1a1012"], brillo: "255, 210, 150", t, semilla: 167, n: 50, reflejoX: w * 0.82 });
      D.cerros(ctx, w, h, { base: 0.94, amplitud: 0.02, color: ["#1a100a", "#080503"], semilla: 169, ondas: 3 });
      const borde = "rgba(255, 190, 120, 0.7)";
      D.figura(ctx, w * 0.2 + (t * w * 0.006) % (w * 0.05), h * 0.97, e * 0.2, { mira: 1, borde, brazo: 1 });
      D.figura(ctx, w * 0.3, h * 0.975, e * 0.18, { mira: -1, borde });
      D.figura(ctx, w * 0.85, h * 0.98, e * 0.22, { mira: -1, borde, brazo: 1 });
      D.vineta(ctx, w, h, 0.55);
    },

    toba(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#1a0a08"], [0.4, "#4a1a10"], [0.65, "#9a3a18"], [0.78, "#5a2a1a"], [1, "#140806"]]);
      // El volcán al fondo y la columna de ceniza que crece
      const vx = w * 0.3, vy = h * 0.58, e = Math.min(w, h * 1.4), crece = Math.min(1, 0.55 + t * 0.06), r = D.azar(171);
      for (let k = 0; k < 26; k++) {
        const s = k / 26, x = vx + (r() - 0.5) * e * 0.15 * (0.4 + s * 2), y = vy - s * h * 0.62 * crece;
        const rad = e * (0.04 + s * 0.09) * (0.7 + 0.5 * r()), sombra = Math.round(40 + 40 * r());
        ctx.fillStyle = `rgba(${sombra + 20}, ${sombra}, ${sombra - 10}, 0.85)`;
        ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.4 + k) * e * 0.006, y, rad, 0, 6.283); ctx.fill();
      }
      ctx.fillStyle = "#1e0e0a";
      ctx.beginPath();
      ctx.moveTo(vx - w * 0.3, h * 0.72); ctx.lineTo(vx - e * 0.04, vy); ctx.lineTo(vx + e * 0.04, vy); ctx.lineTo(vx + w * 0.3, h * 0.72);
      ctx.closePath(); ctx.fill();
      const brasa = 0.8 + 0.2 * Math.sin(t * 5);
      D.luz(ctx, vx, vy, e * 0.25, { color: "255, 110, 40", intensidad: 0.7 * brasa });
      // Ríos de lava por la ladera
      ctx.strokeStyle = `rgba(255, 120, 40, ${(0.7 * brasa).toFixed(3)})`; ctx.lineWidth = Math.max(1, e * 0.004);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(vx + d * e * 0.02, vy); ctx.quadraticCurveTo(vx + d * e * 0.08, vy + h * 0.05, vx + d * e * 0.12, h * 0.71); ctx.stroke(); }
      D.niebla(ctx, w, h, { y: 0.72, grosor: 0.06, color: "120, 80, 70", alfa: 0.45 });
      D.cerros(ctx, w, h, { base: 0.8, amplitud: 0.05, color: ["#2a1410", "#180a08"], semilla: 173, ondas: 4 });
      D.niebla(ctx, w, h, { y: 0.82, grosor: 0.05, color: "110, 80, 70", alfa: 0.35 });
      D.cerros(ctx, w, h, { base: 0.92, amplitud: 0.03, color: ["#100605", "#050202"], semilla: 175, ondas: 3 });
      // La gente que huye, de espaldas al volcán
      const borde = "rgba(255, 120, 60, 0.55)", avance = (t * 0.008) % 0.06;
      [[0.62, 0.3, 1], [0.7, 0.26, 0], [0.76, 0.17, 0], [0.84, 0.29, 1]].forEach(([u, tam, palo], k) => {
        D.figura(ctx, w * (u + avance), h * 0.95, e * tam, { mira: -1, borde, brazo: palo + 0.2 * Math.sin(t * 3 + k) });
      });
      // La ceniza que cae
      D.copos(ctx, w, h, t, { n: 140, semilla: 177, color: "150, 130, 120", vel: 0.05, tam: 1.5, viento: 0.03 });
      D.vineta(ctx, w, h, 0.7);
    },

    glacial(ctx, w, h, t) {
      D.cielo(ctx, w, h, [[0, "#1e2c48"], [0.5, "#5a7090"], [0.75, "#b8c8da"], [1, "#4a5a70"]]);
      D.disco(ctx, w * 0.7, h * 0.3, Math.min(w, h) * 0.04, { color: "230, 238, 255", halo: 4, alfa: 0.5 });
      // El casquete de hielo al fondo y la tundra helada
      D.cerros(ctx, w, h, { base: 0.56, amplitud: 0.12, color: ["#e6eef8", "#a8bcd2"], semilla: 181, ondas: 6 });
      D.niebla(ctx, w, h, { y: 0.6, grosor: 0.1, color: "230, 236, 245", alfa: 0.5 });
      D.cerros(ctx, w, h, { base: 0.7, amplitud: 0.04, color: ["#8a9cb2", "#6a7c94"], semilla: 183, ondas: 5 });
      const e = Math.min(w, h * 1.4);
      // Mamuts que pasan a lo lejos
      D.animal(ctx, w * 0.18 + t * w * 0.004, h * 0.71, e * 0.06, { tipo: "mamut", mira: 1, color: "#3a4458" });
      D.animal(ctx, w * 0.26 + t * w * 0.004, h * 0.715, e * 0.045, { tipo: "mamut", mira: 1, color: "#3a4458" });
      D.niebla(ctx, w, h, { y: 0.73, grosor: 0.05, color: "220, 228, 240", alfa: 0.45 });
      D.cerros(ctx, w, h, { base: 0.88, amplitud: 0.03, color: ["#d8e2ee", "#9aaabe"], semilla: 185, ondas: 3 });
      // Un refugio de pieles y la gente apretada junto a un fuego chico
      const fx = w * 0.56, fy = h * 0.9, p = parpadeo(t);
      ctx.fillStyle = "#1a1c24";
      ctx.beginPath(); ctx.moveTo(fx - e * 0.4, fy + e * 0.01); ctx.quadraticCurveTo(fx - e * 0.3, fy - e * 0.3, fx - e * 0.18, fy + e * 0.01); ctx.closePath(); ctx.fill();
      D.luz(ctx, fx, fy - e * 0.03, e * 0.4, { color: "255, 150, 70", intensidad: 0.4 * p });
      const borde = contraluz(t, 0.8);
      D.figura(ctx, fx - e * 0.12, fy + e * 0.01, e * 0.22, { pose: "sentada", mira: 1, borde });
      D.figura(ctx, fx - e * 0.07, fy + e * 0.012, e * 0.16, { pose: "sentada", mira: 1, borde });
      D.figura(ctx, fx + e * 0.1, fy + e * 0.01, e * 0.23, { pose: "sentada", mira: -1, borde, brazo: 1 });
      D.figura(ctx, fx + e * 0.2, fy + e * 0.015, e * 0.28, { mira: -1, borde, brazo: 1 });
      D.fuego(ctx, fx, fy, e * 0.05, t, { semilla: 187 });
      D.luz(ctx, fx, fy - e * 0.02, e * 0.1, { color: "255, 210, 130", intensidad: 0.4 * p });
      D.copos(ctx, w, h, t, { n: 160, semilla: 189, vel: 0.07, tam: 1.8, viento: 0.06 });
      D.vineta(ctx, w, h, 0.5);
    }
  };

  // Dibuja el momento `id` en el instante t (segundos) llenando un lienzo de ancho × alto
  function dibujar(id, ctx, t, ancho, alto) {
    const escena = ESCENAS[id];
    if (!escena) throw new Error(`Momento desconocido: ${id}`);
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    escena(ctx, ancho, alto, t);
    ctx.restore();
  }

  // Ajusta el tamaño interno de un lienzo al que ocupa en pantalla; devuelve [ancho, alto] en píxeles CSS
  function medir(lienzo, ctx) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1;
    if (lienzo.width !== Math.round(w * dpr) || lienzo.height !== Math.round(h * dpr)) {
      lienzo.width = Math.round(w * dpr); lienzo.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return [w, h];
  }

  // raiz: donde están #momento y #galeria; galeria: { lista(), desbloquear(id) } (Guardado.galeria);
  // pausar(): pausa la partida y devuelve con qué reanudarla (o null); reduceMotion: un cuadro quieto
  function crear({ raiz = document, galeria, reduceMotion = false, pausar = null }) {
    const $ = sel => raiz.querySelector(sel);
    const ventana = $("#momento"), lienzo = $("#momento-escena"), ctx = lienzo.getContext("2d");
    const vGaleria = $("#galeria"), lista = $("#galeria-lista");
    let cadena = Promise.resolve(), cerrarActual = null;

    // Abre un momento y se resuelve al cerrarlo (a los 8 s, o antes si se salta)
    function abrir(id) {
      const m = porId.get(id);
      if (!m) { console.warn(`Momento desconocido: ${id}`); return Promise.resolve(); }
      return new Promise(listo => {
        const desde = document.activeElement;
        try { galeria.desbloquear(id); } catch (e) { console.error("No se pudo guardar el momento en la Galería:", e); }
        let reanudar = null;
        try { reanudar = pausar ? pausar() : null; } catch (e) { console.error(e); }
        $("#momento-titulo").textContent = m.titulo;
        $("#momento-texto").textContent = m.texto;
        let raf = 0, reloj = 0, abierto = true;
        const t0 = performance.now();
        const cuadro = ahora => {
          if (!abierto) return;
          raf = requestAnimationFrame(cuadro);
          const [w, h] = medir(lienzo, ctx);
          dibujar(id, ctx, (ahora - t0) / 1000, w, h);
        };
        // Quieto: un instante fijo de la escena, que se vuelve a dibujar al cambiar el tamaño
        const quieto = () => { const [w, h] = medir(lienzo, ctx); dibujar(id, ctx, 2, w, h); };
        const tecla = ev => {
          if (ev.key === "Escape" || ev.key === "Enter" || ev.key === " " || ev.key === "Spacebar") {
            ev.preventDefault();
            if (!ev.repeat) cerrar();
          }
        };
        const cancelar = ev => { ev.preventDefault(); cerrar(); };
        function cerrar() {
          if (!abierto) return;
          abierto = false;
          cerrarActual = null;
          clearTimeout(reloj);
          cancelAnimationFrame(raf);
          window.removeEventListener("resize", quieto);
          ventana.removeEventListener("keydown", tecla);
          ventana.removeEventListener("cancel", cancelar);
          ventana.removeEventListener("click", cerrar);
          if (ventana.open) ventana.close();
          ventana.classList.remove("activo");
          try { if (reanudar) reanudar(); } catch (e) { console.error(e); }
          // El foco vuelve a donde estaba, si eso sigue a la vista
          if (desde && desde.isConnected && typeof desde.focus === "function" && !desde.closest("[hidden]")) desde.focus();
          listo();
        }
        cerrarActual = cerrar;
        ventana.addEventListener("keydown", tecla);
        ventana.addEventListener("cancel", cancelar);
        ventana.addEventListener("click", cerrar);
        ventana.showModal();
        // La barra de tiempo vuelve a empezar
        ventana.classList.remove("activo");
        ventana.style.setProperty("--momento-dura", `${DURACION_MS}ms`);
        void ventana.offsetWidth;
        ventana.classList.add("activo");
        $("#momento-seguir").focus();
        if (reduceMotion) { quieto(); window.addEventListener("resize", quieto); }
        else raf = requestAnimationFrame(cuadro);
        reloj = setTimeout(cerrar, DURACION_MS);
      });
    }

    // Los momentos se muestran de a uno: si llega otro, espera a que cierre el anterior
    function mostrar(id) {
      const p = cadena.then(() => abrir(id));
      cadena = p.catch(() => {});
      return p;
    }

    // La Galería: los vistos con su escena; los otros, como silueta con «???»
    function abrirGaleria() {
      const vistos = new Set(galeria.lista());
      const items = LISTA.map(m => {
        const visto = vistos.has(m.id), li = document.createElement("li"), b = document.createElement("button");
        b.type = "button";
        b.className = `galeria-item${visto ? "" : " oculto"}`;
        const c = document.createElement("canvas");
        c.width = 320; c.height = 180;
        c.setAttribute("aria-hidden", "true");
        const g = c.getContext("2d");
        dibujar(m.id, g, 2, 320, 180);
        if (!visto) {
          // Silueta: la escena casi apagada
          g.fillStyle = "rgba(4, 6, 12, 0.88)";
          g.fillRect(0, 0, 320, 180);
        }
        const nombre = document.createElement("span");
        nombre.textContent = visto ? m.titulo : "???";
        b.append(c, nombre);
        if (visto) {
          b.setAttribute("aria-label", `${m.titulo}: ver el momento`);
          b.addEventListener("click", () => mostrar(m.id));
        } else {
          b.setAttribute("aria-label", "Momento por descubrir: ???");
          b.setAttribute("aria-disabled", "true");
        }
        li.append(b);
        return li;
      });
      lista.replaceChildren(...items);
      $("#galeria-cuenta").textContent = `${vistos.size === 0 ? "Todavía no viviste ningún momento" : `Momentos vividos: ${LISTA.filter(m => vistos.has(m.id)).length} de ${LISTA.length}`}.`;
      const desde = document.activeElement;
      const alCerrar = () => {
        vGaleria.removeEventListener("close", alCerrar);
        if (desde && desde.isConnected && typeof desde.focus === "function" && !desde.closest("[hidden]")) desde.focus();
      };
      vGaleria.addEventListener("close", alCerrar);
      vGaleria.showModal();
      $("#galeria-cerrar").focus();
    }

    $("#galeria-cerrar").addEventListener("click", () => vGaleria.close());

    return { mostrar, abrirGaleria, cerrar: () => { if (cerrarActual) cerrarActual(); } };
  }

  return { LISTA, dibujar, crear, DURACION_MS };
})();
if (typeof module !== "undefined") module.exports = Momentos;
