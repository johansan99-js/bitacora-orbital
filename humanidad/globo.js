// «Humanidad»: el globo 3D de la partida. Reutiliza VistaTierra (la escena de «La Tierra» de la Bitácora Orbital) con los dos
// pueblos guiados en sus colores (tú celeste, el rival naranja), le pone cámara, OrbitControls y flechas para las rutas, y
// dibuja a demanda: con el reloj en pausa y la cámara quieta no dibuja nada (ni llama a vista.update, que es lo que avanza
// la partida). Vuelve a dibujar al llegar una textura, al cambiar el tamaño, al mover la cámara o al seguir el reloj.
const Globo = (() => {
  const VistaRef = typeof VistaTierra !== "undefined" ? VistaTierra : require("../poblacion/vista.js");
  const HistoriaRef = typeof HISTORIA !== "undefined" ? HISTORIA : require("../poblacion/datos.js");
  // Tú (el celeste de Tu pueblo) y el rival
  const COLORES = [[0x7f / 255, 0xd8 / 255, 1], [1, 0.54, 0.36]];
  const HEX = [0x7fd8ff, 0xff8a5c];
  // Las texturas que tienen copia WebP en tex/ (si el navegador no la abre, se pide el JPG)
  const WEBP = new Set(["earth_day.jpg", "earth_spec.jpg"]);

  // lienzo: el <canvas>; juego: la partida (Juego.crear). reduceMotion: sin vuelos de cámara ni bandas que caminan
  function crear({ lienzo, juego, historia = HistoriaRef, reduceMotion = false }) {
    const renderer = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x04060c, 1);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 4000);
    const controls = new THREE.OrbitControls(camera, lienzo);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.enablePan = false; controls.rotateSpeed = 0.5; controls.zoomSpeed = 0.8;
    let vivo = true;

    // --- Texturas ---
    const propias = [];   // las que crea el globo, para liberarlas al final
    const cargador = new THREE.TextureLoader();
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const cargarImagen = archivo => new Promise(ok => cargador.load(`../tex/${archivo}`, t => { t.anisotropy = aniso; ok(t); }, undefined, () => ok(null)));
    function cargarTextura(nombre) {
      const p = WEBP.has(nombre) ? cargarImagen(nombre.replace(/\.jpg$/, ".webp")).then(t => t || cargarImagen(nombre)) : cargarImagen(nombre);
      return p.then(t => {
        if (!t) return null;
        if (!vivo) { t.dispose(); return null; }
        propias.push(t);
        despertar();
        return t;
      });
    }
    // Un punto redondo y suave (bandas, luces y estrellas)
    const lienzoPunto = document.createElement("canvas");
    lienzoPunto.width = lienzoPunto.height = 64;
    const cp = lienzoPunto.getContext("2d"), g = cp.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
    cp.fillStyle = g; cp.fillRect(0, 0, 64, 64);
    const punto = new THREE.CanvasTexture(lienzoPunto);
    // El color del mar mientras llega la textura del día
    const respaldo = new THREE.DataTexture(new Uint8Array([31, 63, 107, 255]), 1, 1, THREE.RGBAFormat);
    respaldo.needsUpdate = true;
    propias.push(punto, respaldo);

    // Estrellas de fondo (solo visual: Math.random está bien aquí)
    function fondo(scene) {
      const n = 1800, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) {
        const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), r = 900 + Math.random() * 500;
        pos.set([s * Math.cos(a) * r, u * r, s * Math.sin(a) * r], k * 3);
        const b = 0.25 + Math.random() * 0.45;
        col.set([b, b * (0.92 + Math.random() * 0.08), b * (0.9 + Math.random() * 0.1)], k * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, map: punto,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    }

    const aspectK = () => Math.min(2.6, Math.max(1, 1.25 / camera.aspect));
    const vista = VistaRef.crear({ partida: juego, historia, cargarTextura, respaldo, punto, fondo, aspectK, reduceMotion,
      pixelRatio: renderer.getPixelRatio(), colores: COLORES });
    const R = VistaRef.R;
    controls.minDistance = vista.minD;
    controls.maxDistance = vista.maxD;
    camera.position.copy(vista.over());

    // --- Rutas: arcos sobre el globo con una punta de flecha ---
    const rutas = new THREE.Group();
    vista.scene.add(rutas);
    const conoGeo = new THREE.ConeGeometry(R * 0.018, R * 0.06, 10);
    function limpiarRutas() {
      for (const o of rutas.children.slice()) {
        rutas.remove(o);
        if (o.geometry !== conoGeo) o.geometry.dispose();
        o.material.dispose();
      }
    }
    // lista: [{ desde: { lat, lon }, hasta: { lat, lon }, k }] (k: 0 tú, 1 el rival); sin `desde`, sale del centro del pueblo k
    function mostrarRutas(lista = []) {
      if (!vivo) return;
      limpiarRutas();
      for (const r of lista) {
        const k = r.k ?? 0, desde = r.desde ?? vista.centroPueblo(k);
        if (!desde || !r.hasta) continue;
        const a = VistaRef.normal(desde.lat, desde.lon), b = VistaRef.normal(r.hasta.lat, r.hasta.lon);
        const ang = a.angleTo(b);
        if (ang < 1e-3) continue;
        const eje = new THREE.Vector3().crossVectors(a, b).normalize(), puntos = [];
        for (let s = 0; s <= 48; s++) {
          const f = s / 48;
          const p = a.clone().applyAxisAngle(eje, ang * f).multiplyScalar(R * (1.01 + Math.min(0.25, ang * 0.12) * Math.sin(Math.PI * f)));
          puntos.push(p);
        }
        const material = new THREE.LineBasicMaterial({ color: HEX[k] ?? HEX[0], transparent: true, opacity: 0.95, depthWrite: false });
        rutas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(puntos), material));
        const punta = new THREE.Mesh(conoGeo, new THREE.MeshBasicMaterial({ color: HEX[k] ?? HEX[0] }));
        const fin = puntos[puntos.length - 1], antes = puntos[puntos.length - 3];
        punta.position.copy(fin);
        punta.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), fin.clone().sub(antes).normalize());
        rutas.add(punta);
      }
      despertar();
    }

    // --- Vuelo de la cámara hacia un punto (inmediato con movimiento reducido) ---
    let vuelo = null;
    function volarA(lat, lon) {
      if (!vivo || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
      const dist = camera.position.length(), hasta = VistaRef.normal(lat, lon).add(new THREE.Vector3(0, 0.35, 0)).normalize();
      if (reduceMotion) { camera.position.copy(hasta.multiplyScalar(dist)); vuelo = null; }
      else vuelo = { desde: camera.position.clone().normalize(), hasta, dist, t: 0, dur: 1.4 };
      despertar();
    }
    function avanzarVuelo(dt) {
      vuelo.t = Math.min(vuelo.dur, vuelo.t + dt);
      const x = vuelo.t / vuelo.dur, e = x * x * (3 - 2 * x);
      camera.position.copy(vuelo.desde.clone().lerp(vuelo.hasta, e).normalize().multiplyScalar(vuelo.dist));
      if (vuelo.t >= vuelo.dur) vuelo = null;
    }

    // --- Dibujo a demanda ---
    // refrescar: poner al día lo que muestra la vista sin avanzar la partida (VistaTierra solo lo hace en update)
    let cuadroId = 0, ultimo = null, sucio = true, tocando = false, refrescar = true;
    function despertar() {
      sucio = true;
      if (vivo && !cuadroId) cuadroId = requestAnimationFrame(cuadro);
    }
    function cuadro(ahora) {
      cuadroId = 0;
      if (!vivo) return;
      const dt = ultimo === null ? 1 / 60 : Math.min(0.25, Math.max(0, (ahora - ultimo) / 1000));
      ultimo = ahora;
      const jugando = juego.reproduciendo() && !juego.terminado();
      if (vuelo) avanzarVuelo(dt);
      const movio = controls.update() || !!vuelo;
      if (jugando) vista.update(dt);
      else if (refrescar) vista.refrescar();
      refrescar = false;
      if (sucio || movio || jugando) renderer.render(vista.scene, camera);
      sucio = false;
      // Sigue mientras corre el reloj, vuela la cámara, la arrastran o se frena (damping); si no, se detiene hasta despertar
      if (jugando || vuelo || tocando || movio) { if (!cuadroId) cuadroId = requestAnimationFrame(cuadro); }
      else ultimo = null;
    }
    const alCambiar = () => { if (!cuadroId) despertar(); };
    const alEmpezar = () => { tocando = true; despertar(); };
    const alTerminar = () => { tocando = false; despertar(); };
    controls.addEventListener("change", alCambiar);
    controls.addEventListener("start", alEmpezar);
    controls.addEventListener("end", alTerminar);
    // La pausa del juego (y al seguir) despierta el dibujo
    juego.alEvento(e => { if (vivo && e.tipo === "pausa") despertar(); });

    function medir() {
      const w = lienzo.clientWidth || 1, h = lienzo.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      despertar();
    }
    const observador = typeof ResizeObserver === "function" ? new ResizeObserver(medir) : null;
    if (observador) observador.observe(lienzo); else window.addEventListener("resize", medir);
    medir();

    function destruir() {
      if (!vivo) return;
      vivo = false;
      cancelAnimationFrame(cuadroId);
      cuadroId = 0;
      if (observador) observador.disconnect(); else window.removeEventListener("resize", medir);
      controls.removeEventListener("change", alCambiar);
      controls.removeEventListener("start", alEmpezar);
      controls.removeEventListener("end", alTerminar);
      controls.dispose();
      limpiarRutas();
      conoGeo.dispose();
      const texturas = new Set(propias);
      vista.scene.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        for (const m of mats) {
          if (m.map) texturas.add(m.map);
          if (m.uniforms) for (const u of Object.values(m.uniforms)) if (u && u.value && u.value.isTexture) texturas.add(u.value);
          m.dispose();
        }
      });
      for (const t of texturas) t.dispose();
      renderer.renderLists.dispose();
      renderer.dispose();
    }

    return {
      // Pide un cuadro (por ejemplo, después de una decisión con el reloj en pausa)
      dibujar() { refrescar = true; despertar(); },
      volarA,
      mostrarRutas,
      destruir,
      centroPueblo: (k = 0) => vista.centroPueblo(k),
      // Para la consola y las pruebas en el navegador (renderer.info.render.frame)
      renderer
    };
  }

  return { crear, COLORES };
})();
if (typeof module !== "undefined") module.exports = Globo;
