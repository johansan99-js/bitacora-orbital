// Ánimo (cohesión) de un pueblo guiado de «Humanidad»: baja con el hambre, se recupera con el tiempo y, si cae mucho, el pueblo
// se divide. Las demás subidas y bajadas (arte, rutas, encuentros) llegan como consecuencias que Juego pasa a cambiar().
// Las pérdidas buscadas (el `perder` de una ruta o de presionar, el `soltar` que sufre el otro al ser presionado) sí cuentan
// como caída de la gente: solas no llegan al 20 % (como mucho un 10 % del total, o la mitad de la gente de una frontera), pero se
// suman a las del hambre. La división sí se descuenta (ver revisar). No usa el DOM.
const Animo = (() => {
  // reglas: REGLAS_HUMANIDAD.animo (o REGLAS_HUMANIDAD entera)
  function crear(reglas) {
    const R = reglas.animo ?? reglas;
    let valor = R.inicial;
    // maximo: la gente desde la que se mide la próxima caída; año: el de la última revisión; minutos: reloj acumulado sin
    // recuperar (en fracciones de `recuperaSeg`, así sirve aunque la velocidad del reloj cambie entre revisiones)
    let maximo = 0, año = null, minutos = 0;

    const acotar = v => Math.min(R.max, Math.max(0, v));
    function cambiar(delta) {
      if (!Number.isFinite(delta)) throw new Error(`Cambio de ánimo inválido: ${delta}`);
      valor = acotar(valor + delta);
      return valor;
    }

    // Después de cada paso, con la Medida del pueblo y el contexto. { dividido: true } si cayó bajo el umbral: Juego suelta la
    // parte `R.parte` de su gente (soltarPueblo) y el ánimo ya volvió a `R.tras`
    function revisar(medida, ctx) {
      // Hambre: cada caída de `caidaHambre` desde el último máximo cuesta `hambre`, y ese nivel pasa a ser el nuevo máximo
      const total = medida.total;
      if (total > maximo) maximo = total;
      else if (total > 0) {
        const piso = 1 - R.caidaHambre;
        while (total <= maximo * piso) { valor = acotar(valor + R.hambre); maximo *= piso; }
      }
      // Recuperación: `recupera` por cada `recuperaSeg` de reloj, solo hasta el ánimo inicial
      if (año !== null && valor < R.inicial) {
        minutos += (ctx.año - año) / ctx.añosDe(R.recuperaSeg);
        while (minutos >= 1 && valor < R.inicial) { valor = Math.min(R.inicial, valor + R.recupera); minutos -= 1; }
      }
      if (valor >= R.inicial) minutos = 0;
      año = ctx.año;
      // Al dividirse, la parte que se va (soltarPueblo, después de esta revisión) no es hambre: el máximo pasa a ser lo que queda
      if (valor < R.umbral) { valor = R.tras; maximo = total * (1 - R.parte); return { dividido: true }; }
      return { dividido: false };
    }

    return { valor: () => valor, cambiar, revisar };
  }

  return { crear };
})();
if (typeof module !== "undefined") module.exports = Animo;
