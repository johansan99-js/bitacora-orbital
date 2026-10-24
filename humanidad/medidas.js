// Medidas de un pueblo guiado de «Humanidad» después de cada paso del motor: su gente, sus celdas y lo que miran las
// decisiones (descubrimientos, rutas, encuentros, catástrofes). Solo lee el motor. No usa el DOM.
const Medidas = (() => {
  const MotorRef = typeof Motor !== "undefined" ? Motor : require("../poblacion/motor.js");
  const { TUNDRA, HIELO } = MotorRef.BIOMA;
  const { AGRICULTURA } = MotorRef.INNOVACION;

  // motor: una partida con pueblos guiados; k: el índice del pueblo (0 tú, 1 la IA)
  function crear(motor, historia, k) {
    const pb = motor.pueblos()[k];
    if (!pb) throw new Error(`La partida no tiene el pueblo ${k}`);
    const c = motor.celdas, { habitadas: hab, lat, poblacion: pob, innovaciones: innov, region, arcaicos: arc, especie, area, bioma: bio, costa } = c;
    const tuyos = pb.tuyos, linaje = pb.linaje, W = c.ancho, H = c.alto, N = W * H;
    const establecida = motor.params().establecida;
    // 8 vecinas por celda, como en pueblo.js (la longitud da la vuelta; sin barreras: un estrecho también es frontera)
    const vecinas = new Int32Array(N * 8).fill(-1);
    for (let i = 0; i < N; i++) {
      const f = Math.floor(i / W), col = i % W;
      let v = 0;
      for (let df = -1; df <= 1; df++) for (let dc = -1; dc <= 1; dc++) {
        if (!df && !dc) continue;
        if (f + df >= 0 && f + df < H) vecinas[i * 8 + v] = (f + df) * W + ((col + dc + W) % W);
        v++;
      }
    }
    // Fría, como `donde.frio` del motor: latitud de 45° o más (fijo por celda), tundra o hielo
    const latFria = Uint8Array.from({ length: N }, (_, i) => Math.abs(lat[i]) >= 45 ? 1 : 0);
    const mias = new Int32Array(N), llegadas = new Set();
    // Para fronteraCon: las celdas del otro marcadas con un sello que cambia en cada llamada (sin limpiar el arreglo)
    const marca = new Int32Array(N);
    let sello = 0;

    // Sus celdas en una Medida son aquellas donde es mayoría (más de la mitad de la gente), como "tus celdas" en Tu pueblo y
    // como las que reciben sus modificadores de capacidad en el motor. Las sumas de gente cuentan a todos los suyos.
    // herencia: la gente que desciende de él, en personas equivalentes (como la herencia() del motor): no baja cuando los suyos
    // se asimilan a otros grupos (el linaje sigue), solo cuando muere gente de su linaje. Es lo que mira el hambre del ánimo
    function medir() {
      const n = motor.nHabitadas();
      let nM = 0, total = 0, herencia = 0, enCosta = 0, frios = 0, agricolas = 0, densidadMax = 0, arcaicoVecino = null;
      for (let h = 0; h < n; h++) {
        const i = hab[h], p = pob[i], t = tuyos[i];
        if (p > 0) herencia += linaje[i] * p;
        if (!(p > 0) || !(t > 0)) continue;
        total += t;
        if (costa[i]) enCosta += t;
        if (latFria[i] || bio[i] === TUNDRA || bio[i] === HIELO) frios += t;
        const agricola = (innov[i] & AGRICULTURA) !== 0;
        if (agricola) agricolas += t;
        const r = region[i];
        if (r >= 0 && t >= establecida) llegadas.add(historia.regiones[r].id);
        if (t <= 0.5 * p) continue;
        mias[nM++] = i;
        if (agricola && area[i] > 0 && p / area[i] > densidadMax) densidadMax = p / area[i];
        if (arcaicoVecino === null) for (let v = -1; v < 8; v++) {
          const j = v < 0 ? i : vecinas[i * 8 + v];
          if (j >= 0 && arc[j] > 0 && especie[j] >= 0) { arcaicoVecino = historia.arcaicos[especie[j]].id; break; }
        }
      }
      const celdas = mias.slice(0, nM);
      return {
        total, herencia, nCeldas: nM, celdas,
        regiones: new Set(llegadas),
        costa: total > 0 ? enCosta / total : 0,
        fria: total > 0 ? frios / total : 0,
        agricolas, densidadMax, arcaicoVecino,
        // Sus celdas con alguna vecina entre las celdas de `otra` (la Medida de otro pueblo)
        fronteraCon(otra) {
          sello++;
          for (const i of otra.celdas) marca[i] = sello;
          const frontera = [];
          for (const i of celdas) for (let v = 0; v < 8; v++) {
            const j = vecinas[i * 8 + v];
            if (j >= 0 && marca[j] === sello) { frontera.push(i); break; }
          }
          return Int32Array.from(frontera);
        }
      };
    }

    return { medir };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Medidas;
