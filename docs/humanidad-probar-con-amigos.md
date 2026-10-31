# Humanidad: cómo probarla con amigos

Humanidad es una demo jugable que vive aparte de la Bitácora Orbital: guías a un pueblo desde el primer fuego hasta la primera ciudad, contra una IA que juega con las mismas reglas. Esta nota es para quien la comparte y quiere saber qué pedir y qué mirar.

## Cómo compartirla

- **Publicada:** el enlace es la dirección de la Bitácora Orbital más `/humanidad/` (por ejemplo, `https://<usuario>.github.io/<repositorio>/humanidad/`). Se publica sola con cada push a `main`, junto con la Bitácora.
- **En tu computadora:** desde la carpeta del proyecto, `python3 -m http.server 8000` y abre <http://localhost:8000/humanidad/>. Abrir el archivo con doble clic no sirve (el navegador bloquea las texturas).
- Es **para computadora**, con Chrome o Edge. No está pensada para celular: dilo al mandar el enlace.
- No hace falta cuenta ni instalar nada. La partida se guarda sola en el navegador de cada persona (botón *Continuar* en la pantalla de título).

## Qué pedirles

1. **Una partida completa, en computadora.** Dura unos 30 minutos. El reloj se apura solo cuando no hay nada que decidir (lo indica «⏩» junto a la velocidad), así que no deberían quedarse esperando.
2. Que la jueguen **en Normal** la primera vez. Fácil le da el bono a quien juega (la IA nunca juega con menos reglas que tú); Difícil se lo da a la IA.
3. Que **no pregunten cómo se juega** hasta terminar: lo que no entiendan sin ayuda es justo lo que hay que arreglar.
4. Si pueden, que te cuenten al final, sin prepararlo, lo primero que recuerdan.

## Qué preguntarles

Las tres preguntas de la spec:

- **¿Se entiende?** ¿Supieron qué estaban decidiendo y qué cambió después? ¿Entendieron por qué ganaron o perdieron?
- **¿Dan ganas de otra partida?** ¿Probarían otro origen, otra dificultad o decidir distinto? ¿Pulsaron «Otra partida» al final?
- **¿Qué aburre?** ¿En qué momento miraron otra cosa, subieron la velocidad o pensaron «¿y ahora qué hago?»?

Y dos más que valen oro:

- **¿Dónde estuvieron tentados de dejarla?** Anota el minuto aproximado y qué estaba pasando.
- **¿Qué decisión sintieron sin efecto?** Una opción que daba igual elegir es una decisión de adorno, y eso cuenta como fallo del diseño.

## Cómo anotar

Para cada persona: dispositivo y navegador, dificultad y origen, si llegó al final, el resultado (victoria, derrota, derrota ajustada) y las respuestas anteriores con sus palabras. Si algo se rompe, pide una captura y la hora; la semilla de la partida aparece en la Bitácora del juego y sirve para repetirla (se escribe en *Nueva partida*).

## Qué decide si sigue adelante

Si la mayoría termina la partida, entiende el resultado y al menos la mitad quiere otra, la demo cumple su única meta. Si abandonan en el mismo punto o varios señalan la misma decisión como de adorno, eso se arregla antes de añadir nada nuevo.
