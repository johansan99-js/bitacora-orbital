# «Humanidad» — Demo jugable: del primer fuego a la primera ciudad

**Fecha:** 2026-10-18 · **Estado:** borrador para revisión del usuario

## Cómo se decidió este documento

Lo que viene del usuario (sus palabras, resumidas):
- Un juego de estrategia que mezcle **Civilization** (decidir el rumbo por etapas) con **Age of Empires** (ver crecer, chocar y conquistar), que recorra toda la historia: fuego, rueda, migraciones, imperios y conquistas (Alejandro, Gengis Kan), guerras mundiales o paz mundial, cohetes y **poblar otros mundos**.
- El jugador elige **una civilización o un continente**; el resto lo maneja **una IA** con **niveles de dificultad**.
- Las decisiones arman el camino en ciencia, tecnología y estrategia; **si decide mal, llega a una ruta aparte**.
- **Momentos ilustrados** al descubrir o construir algo («La humanidad descubrió el fuego», maravillas, hallazgos misteriosos, inventos).
- **Catástrofes** (inundaciones, erupciones…) que no decide el jugador: llegan solas y afectan a todos.
- Para **computadora** (no celular); pulirlo, que lo prueben sus amigos y, si gusta, **Steam**.
- Estilo visual: **B, ilustración detallada** (luz, niebla, siluetas; boceto `estilos.html` del compañero visual).
- Ritmo **híbrido**: la historia avanza sola y **se detiene en cada decisión, descubrimiento o crisis**.
- **Recorte de la primera versión:** la partida termina al **fundar la primera ciudad** (hace ~6.000 años). Imperios, guerras, era moderna y espacio vienen después.
- **Victoria del juego completo:** el mejor desempeño de avance y **llegar a la Luna y más allá**. **En la demo:** gana quien tenga **más puntos de avance** cuando se funda la primera ciudad; se pierde si tu pueblo se extingue o si la IA termina muy por delante.
- **Juego aparte** de Bitácora Orbital, que **reutiliza** su motor, globo y datos.

Lo demás son **decisiones mías**, marcadas *(mi decisión)*. La investigación de referencia (reseñas de Civilization VII/VI, Humankind, Age of Empires IV/II, Old World, Millennia; guías de diseño; camino a Steam) está en `docs/investigacion/2026-10-18-referencias-juego.md`, y la auditoría técnica del proyecto en `docs/auditoria/2026-10-18-auditoria-completa.md`.

## Por qué

Bitácora Orbital ya simula 300.000 años de historia humana con datos reales y un modo «Tu pueblo» con decisiones. El usuario quiere convertir eso en un **juego de verdad**: con rival, metas, tensión y recompensas, que se pueda mostrar a amigos y, si funciona, publicar. La demo existe para probar **una sola cosa**: que las primeras decenas de miles de años, con decisiones y un rival, **son divertidas y dan ganas de seguir**.

## Metas de la demo

1. Una partida de **60 a 90 minutos** desde el primer fuego hasta la primera ciudad *(mi decisión, según la investigación: partidas acotadas)*.
2. **Una decisión que importe cada 20–40 segundos de reloj** en promedio, sin tramos muertos largos (la auditoría midió 257 s seguidos sin decisiones en «Tu pueblo»; eso es lo primero que se arregla).
3. El jugador **ve las consecuencias** de cada decisión en el globo y en la tarjeta.
4. Una **IA rival** que juega con las mismas reglas en Normal y gana a veces (entre el 30 % y el 60 % de las partidas contra un jugador automático razonable *(mi decisión)*).
5. **Comparación con la historia real** corta, después de cada decisión y al final.
6. Se publica **primero en la web (GitHub Pages)** para que la jueguen los amigos del usuario. **Steam Playtest viene después**, cuando la demo esté pulida (decisión del usuario).

## No-metas (vienen después)

- Imperios, guerras, conquistas, guerras mundiales, paz mundial, era moderna, cohetes, la Luna y otros mundos.
- Multijugador, celulares, otros idiomas (la demo es solo en español *(mi decisión)*).
- Publicación comercial en Steam (solo Playtest con amigos).

## Anti-metas (si pasa esto, fracasó aunque funcione)

- Decisiones de adorno, o una opción que siempre gana.
- Ramas que castigan: una mala decisión debe llevar a **otra ruta jugable**, no a perder sin remedio.
- Una IA que hace trampa a escondidas.
- Catástrofes que se sienten injustas (sin aviso, sin forma de prepararse).
- Sermones: la historia real se cuenta en dos o tres frases, sin juzgar.
- Tramos largos sin nada que hacer.
- Romper Bitácora Orbital: su modo Historia debe seguir **idéntico bit a bit**.

## El juego

### Preparar la partida
- **Pantalla de título** «HUMANIDAD» en estilo B (escena del primer fuego, animada) con: Nueva partida, Continuar, Galería, Salir.
- **Nueva partida:** el jugador elige
  - **su pueblo de origen** en África (norte, este o sur, los tres orígenes reales que ya usa el motor) *(mi decisión: en la prehistoria «civilización» y «continente» se reducen a dónde empiezas; elegir continente tiene sentido a partir de la era siguiente)*;
  - **dificultad**: Fácil, Normal, Difícil;
  - opcional: semilla (para repetir una partida).
- La **IA** toma otro de los orígenes al azar.

### Cómo avanza el tiempo (híbrido)
- La simulación corre sola sobre el globo 3D, con el reloj por eras que ya existe (rápido en la prehistoria, más lento al acercarse al Neolítico).
- **Se detiene** cuando: hay una decisión, termina una investigación, llega una crisis o su aviso, o pasa un hito.
- El jugador puede acelerar o frenar el reloj y pausar cuando quiera.

### Recursos
*(mi decisión: pocos, para que cada decisión pese)*
- **Gente**: la población de tu pueblo (ya la calcula el motor).
- **Saber**: crece con la gente y las conexiones (ya existe como saber de recolectores y saber agrícola); se gasta en **descubrimientos**.
- **Ánimo** (cohesión): sube con arte, ritos y crisis superadas; baja con hambre, pérdidas y migraciones forzadas. Si cae mucho, tu pueblo se divide y una parte se va con otros.

### Las decisiones
1. **Migrar.** En el globo aparecen **rutas** cuando tu pueblo llega a sus puertas: Levante (Sinaí), Arabia (Bab el-Mandeb), Europa, Asia del sur, **Asia oriental**, Sahul y Oceanía (cruce por mar), Beringia y **América**. Cada ruta es una tarjeta con costo (gente, tiempo, riesgo), condición real del momento («el mar está bajo por la glaciación») y beneficio. Elegir una ruta **dirige** la migración de tu pueblo hacia allá durante un tiempo; no elegir ninguna deja que se mueva solo.
2. **Descubrir.** Un **árbol de descubrimientos** pequeño (unos 20) del Paleolítico al Neolítico, con **2–3 caminos posibles en cada momento**. Ejemplos *(mi decisión, a revisar)*: fuego controlado, hachas de mano, lanzas, preparación de pieles, ropa cosida (aguja), pigmentos y arte, entierros, anzuelos y arpones, canoas, arco y flecha, perro domesticado, molienda, cerámica, cultivo, ganadería, aldea, **Göbekli Tepe** (maravilla), riego, **primera ciudad**. Cada descubrimiento cambia algo medible (capacidad, migración, cruces de mar, resistencia al frío, ánimo).
3. **Encuentros.** Con **neandertales y denisovanos** (convivir y mezclarse, competir, evitar) y con **la IA rival** cuando sus pueblos se tocan (compartir saber, comerciar, evitar, presionar). *(mi decisión: en la demo no hay guerra abierta; «presionar» empuja al otro de una zona con costo para ambos. Las guerras llegan en la era siguiente.)*
4. **Crisis.** Cuando llega un **aviso** (ver Catástrofes), el jugador elige cómo prepararse: almacenar, migrar, reforzar ritos (ánimo), refugiarse en la costa.

Después de cada decisión: tarjeta **«Tú / La historia real / Por qué»**, ampliable en la Bitácora (reutiliza los textos y fuentes de `pueblo-datos.js` y `datos.js`).

### Rutas alternativas
Si el jugador nunca adopta, por ejemplo, el cultivo, su pueblo sigue como recolector: la partida no se pierde, pero su ruta es otra (más movilidad, menos gente, ventajas con los encuentros). Toda rama debe poder llegar al final con puntos razonables *(mi decisión)*.

### Catástrofes (no las decide el jugador)
- Eventos que afectan a todo el mundo o a una región: erupción de Toba (~74.000 años), máximo glacial, sequías del Sahara, Dryas Reciente (~12.900 años), inundaciones al subir el mar (Doggerland, Sunda).
- Cada una tiene **un aviso previo con su probabilidad visible** y llega con algo de azar en el momento exacto *(mi decisión: las que están fechadas en la realidad caen en una ventana alrededor de su fecha real; las demás son aleatorias)*.
- Golpean más a los pueblos grandes y dispersos, para frenar al que se escapa (lección de la investigación).

### La IA rival
- Juega con **las mismas reglas** en Normal. En Fácil y Difícil tiene **bonificaciones pequeñas y visibles** en pantalla (por ejemplo +15 % de saber) *(mi decisión)*.
- Decide con prioridades simples según su situación (crecer, migrar hacia espacio libre, descubrir lo que le sirve), con algo de azar con semilla.
- Sus decisiones se ven: un aviso breve («Tu rival cruzó a Arabia») y su color en el globo.

### Puntos de avance y final
- Suman: descubrimientos, continentes alcanzados, población, crisis superadas, maravilla construida, y la comparación con la historia real (llegar a un hito antes que en la realidad da un extra pequeño) *(mi decisión: pesos a ajustar en pruebas)*.
- **Fin:** cuando cualquiera funda la **primera ciudad**. Gana quien tenga más puntos en ese momento.
- **Derrota:** tu pueblo se extingue, o al final la IA te supera por más de un margen (por ejemplo, 25 %) *(mi decisión)*.
- **Pantalla final:** resumen «Tú / La IA / La historia real», la línea de tiempo de tu partida, y «Tu humanidad está lista para la siguiente era… (próximamente)».

### Momentos ilustrados
- Unos **10–12** grandes hitos a pantalla completa en **estilo B** (fuego, salida de África, primer arte, cruce a Sahul, encuentro con neandertales, llegada a América, perro, cultivo, Göbekli Tepe, primera ciudad, y las grandes catástrofes).
- Se pueden saltar y quedan en una **Galería**.
- *(mi decisión)* Las ilustraciones se dibujan **por código** (canvas, como el boceto B): sin depender de artistas ni de imágenes generadas con IA para la demo, y fáciles de reemplazar más adelante por arte encargado. Si en el futuro se usa arte generado con IA, se declara en el formulario de Steam.

### Interfaz
- El **globo 3D** de Bitácora Orbital como mapa, con tu pueblo y el rival en sus colores, rutas como flechas y fronteras.
- Panel de tu pueblo (gente, saber, ánimo, puntos), panel de descubrimientos, tarjetas de decisión, tarjeta de comparación, Bitácora de la partida.
- Tipografía y paneles de la app actual; accesible con teclado.

### Partidas guardadas
- **Guardado automático** en el navegador (o en disco cuando sea programa de escritorio) como **semilla + lista de decisiones**, que el motor reproduce porque es determinista *(mi decisión, propuesta de la auditoría)*. «Continuar» retoma la última.

## Restricciones

- **Código compartido, no copiado:** el juego vive en una carpeta propia del mismo repositorio (por ejemplo `humanidad/`) y usa `poblacion/` (motor, mundo, datos) *(mi decisión)*. El modo Historia de Bitácora Orbital y sus huellas no cambian; las pruebas de CI de la Fase 0 cubren ambos.
- El motor hoy maneja **un solo pueblo guiado**; la demo necesita **dos** (jugador e IA) con las mismas reglas.
- Tecnología: la misma de la app (JavaScript, three.js r128 copiado en `vendor/`), sin paso de compilación.
- **Primero web:** la demo se publica en GitHub Pages junto al sitio actual (por ejemplo en `/humanidad/`), y el guardado usa el almacenamiento del navegador. **Después, programa de Windows** para Steam Playtest, empaquetado con Electron y steamworks.js *(mi decisión, según la investigación)*. Ese paso no forma parte de esta demo, pero nada en ella debe impedirlo: sin dependencias exclusivas del navegador que no existan en Electron, y con el guardado detrás de una interfaz que luego pueda escribir en disco. Probar una hora seguida en una laptop con gráficos integrados.
- Rendimiento: usar lo aprendido en la Fase 1 (arranque rápido, dibujo a demanda).
- Contenido: sin gore; clasificación objetivo para mayores de 10–12 años.

## Cómo se comprueba

- **Pruebas automáticas** del motor con dos pueblos, del árbol de descubrimientos, de las catástrofes y del guardado (repetir semilla + decisiones da la misma partida).
- **Prueba de juego automática** (como `jugar.mjs`): con jugadores automáticos contra la IA en las tres dificultades: duración, decisiones por minuto, tramos sin decisiones, tasa de victoria de la IA, que ninguna opción domine.
- **Prueba con personas:** el usuario y sus amigos, con una lista de preguntas (¿se entiende?, ¿dan ganas de otra partida?, ¿qué aburre?).

## Precisiones tras la revisión del constructor *(todas mis decisiones)*

1. **Quién más hay en el mapa.** El mundo sigue simulando a toda la humanidad como hoy: los tres orígenes africanos, la gente sin dueño y los arcaicos. Encima hay **dos pueblos guiados**, el tuyo y el de la IA, cada uno con su parte de la gente (como `tuyos` hoy) y sus propias decisiones. Se mezclan y se asimilan con la humanidad común y entre sí con las mismas reglas que ya tiene «Tu pueblo». El motor se **generaliza de un pueblo guiado a varios**, y la demo usa dos. «Gente» y los puntos cuentan solo a tu pueblo. Las ciudades que aparezcan en la humanidad común **no terminan la partida**.
2. **La primera ciudad es un descubrimiento que se elige**, no la aparición al azar del motor. Para los pueblos guiados, la agricultura, las aldeas y las ciudades se **desbloquean con descubrimientos** (el motor ya sabe bloquear innovaciones por pueblo). La humanidad común sigue con sus reglas de siempre. **Si nadie funda una ciudad, la partida termina en el 3000 a. C.** con el mismo recuento de puntos, así que la ruta recolectora también llega al final.
3. **Orden de trabajo.** La demo empieza **después de fusionar los PR #3, #4 y #5** (Tu pueblo, Fase 0 y Fase 1), para construir sobre la red de seguridad y el arranque rápido. No espera a toda la Fase 4 de la auditoría: el plan de la demo incluye solo la infraestructura que necesita (varios pueblos guiados, un gestor de efectos y guardado por semilla y decisiones), diseñada para encajar con la arquitectura que propone la auditoría. **Sin migrar a módulos ES por ahora.**
4. **«Tu pueblo» de Bitácora Orbital** pasa a usar el motor generalizado como el caso de un solo pueblo guiado. Su huella se **regenera a propósito**, explicada en el commit. **El modo Historia sigue idéntico bit a bit.**
5. **El saber de los descubrimientos es un contador aparte** que el motor alimenta con el saber que ya calcula. Gastarlo **no** baja el saber del motor, así que no cierra las compuertas del desierto, del mar ni de los arcaicos.
6. **Inicio y reloj.** La partida empieza hace 300.000 años. El fuego controlado es la **primera decisión de descubrimiento**, en el primer minuto: en la realidad ya se usaba antes, y la tarjeta lo dice. El reloj se **reajusta para la demo** con su propia tabla de velocidades, para cumplir las metas de 60–90 minutos y de una decisión cada 20–40 segundos. Toba y las rutas tempranas caen dentro de la partida.
7. **Resultados posibles:** Victoria (más puntos que la IA); Derrota ajustada (la IA te supera por menos del margen); Derrota (te supera por más del margen, o tu pueblo se extingue). Un empate dentro del 1 % cuenta como Victoria compartida. La tasa de victorias de la IA se mide sumando sus Victorias.

## Lo que queda para quien construya

- La lista exacta de descubrimientos y sus efectos numéricos, ajustados con la prueba de juego.
- Cómo se dibuja cada ilustración, dentro del estilo B.
- Los pesos de los puntos y el margen de derrota.
- El detalle de la IA (prioridades y azar), siempre con las mismas reglas en Normal.
