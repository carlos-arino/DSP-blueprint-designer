# DSP Blueprint Designer

[English](README.md) · **Español**

Editor web de blueprints de **Dyson Sphere Program**. Sin dependencias ni compilación.

**Úsalo en línea: https://carlos-arino.github.io/DSP-blueprint-designer/** (Chrome o Edge para abrir y guardar directamente en la carpeta del juego).

El editor está en inglés y en español: sigue el idioma del navegador, y el selector de arriba a la derecha lo cambia (se recuerda la elección).

## API para IA y scripts

Ver **[API.es.md](API.es.md)**: `window.DSP` en el editor (colocar, trazar cintas, clasificadores, recetas, mover, exportar…) y `tools/bp.js` en la línea de comandos (blueprint ↔ JSON, choques y suministro, simulación de flujo).

## Uso

Abre `index.html` en Chrome o Edge (doble clic), o sirve la carpeta:

```bash
python tools/serve.py
```

- **Abrir carpeta**: elige `Documentos\Dyson Sphere Program\Blueprint`. Así puedes abrir y guardar directamente en la carpeta del juego.
- **Pegar código** o pulsar Ctrl+V con un código `BLUEPRINT:` en el portapapeles.
- **Copiar código**: copia el resultado para pegarlo en el juego.

### Atajos

| Tecla | Acción |
|---|---|
| Clic / Ctrl+clic / arrastrar en vacío | Seleccionar / añadir / selección por caja |
| Mayús+clic en un edificio (y arrastrar sin soltar) | Copiarlo con su receta y sus clasificadores; arrastrando se ponen copias en fila (las que chocan se saltan) |
| Arrastrar selección, flechas (Mayús = 5) | Mover. Los clasificadores enganchados van con su edificio. Las cintas no se estiran: las conexiones con lo que no se mueve se cortan, y al soltar una cinta encima de otra del mismo nivel la de debajo desaparece y la movida ocupa su sitio (si el sentido es contrario, no deja). Los extremos libres que se miran se vuelven a enganchar |
| Doble clic | Toda la línea de cinta; en un edificio de producción, elegir su receta; en un distribuidor logístico, su material; en los demás, todos los edificios iguales |
| R | Girar 90° (selección o fantasma al colocar). Con la herramienta de cinta: el codo en diagonal empieza por el otro lado |
| + / − | Altura de la cinta (también a mitad de trazado: sube o baja en esa casilla) |
| E | Elegir receta de lo seleccionado |
| Supr | Borrar lo seleccionado |
| X+clic | Borrar lo que hay bajo el cursor |
| Mayús+X+clic | Borrar toda la cinta conectada del mismo tipo |
| Ctrl+C / X / V / D | Copiar / cortar / pegar / duplicar |
| Ctrl+Z / Y | Deshacer / rehacer |
| Ctrl+S | Guardar |
| F | Encuadrar |
| Clic derecho | Igual que Esc (cancelar herramienta / deseleccionar) |
| Arrastrar con botón derecho/central o Espacio, rueda | Desplazar, zoom |

La barra de construcción, abajo en el lienzo, funciona como la del juego: las teclas `1`…`8` abren una categoría (Energía, Extracción, Logística, Almacenamiento, Producción, Transporte, Defensa, Investigación y esfera Dyson) y `F1`…`F10` eligen el edificio, en el mismo orden que en el juego; `Esc` la cierra. Sin nada seleccionado, el panel derecho empieza por los edificios que necesita el blueprint (cantidad de cada tipo), luego lo que fabrica y necesita por minuto, el consumo, la cobertura eléctrica (⚡ enseña el área de suministro de cada torre, los enlaces entre torres y los edificios que quedan fuera) y las comprobaciones. Alturas: una cinta solo pasa por encima de un edificio si va más alta que su altura medida (almacén 2 niveles, laboratorio 3, divisor 2); los que no tienen dato se consideran altos. Las ensambladoras Mk.I/II/III se pintan en amarillo, verde y azul, como cintas y clasificadores; el clasificador apilador, en blanco. Recompositora, hornos de plano y negentropía, planta química cuántica y laboratorio autoevolutivo usan la geometría de su equivalente (modelos de `huww98/dsp_blueprint_editor`).

En la barra de construcción, las cintas activan la herramienta de trazado (arrastra para hacer una línea en L, se conecta a cintas existentes). El resto de edificios se colocan con clic.

El panel de la derecha muestra lo útil de cada cosa: receta (con dibujo) en edificios de producción, con sus entradas y salidas por ciclo y por minuto, el tiempo del ciclo con el multiplicador de velocidad de la máquina (ensambladora Mk.I x0,75, Mk.II x1, Mk.III x1,5…) y el consumo trabajando y en reposo; la comprobación de suministro (si a cada máquina le llega lo que pide su receta por cintas con etiqueta, salidas de estaciones, almacenes, salidas de otras máquinas o monitores de tráfico que generan en modo sandbox, si alguna cinta mezcla productos y si los clasificadores dan abasto: un Mk.I mueve 90/min con 1 casilla, 45 con 2 y 30 con 3), marcada también con «!» en el plano; la simulación de flujo en régimen estable (cuánto pasa por cada cinta y clasificador, a qué porcentaje trabaja cada máquina y por qué, y qué entra y sale del blueprint, con monitores de tráfico en modo sandbox como generadores y consumidores), con el porcentaje en el plano; sin nada seleccionado o con varios edificios, el balance por minuto (lo que entra, sale y sobra o falta de cada objeto) y la potencia total; tipo Mk.I/II/III e icono en cintas; tipo, filtro, origen, destino y longitud en clasificadores; variante, prioridades y filtro en divisores; productos, puertos de salida y ajustes en estaciones; casillas y filtros en almacenes; modo del distribuidor y del receptor de rayos; clasificadores y puertos en uso. En el lienzo se ven con su icono la etiqueta de las cintas, el filtro de clasificadores y divisores y lo que sale por cada puerto de las estaciones. Al dibujar una cinta que sale de una estación, se pregunta qué producto sale (como el selector del juego: «Nada», #1…#5 o las teclas 0–5). Igual al sacar un clasificador de un edificio cuya receta da varios productos (refinería, planta química, colisionador): se elige cuál coge o «Todo». Los datos crudos del blueprint (modelo, posición, huecos, parámetros) quedan plegados en «Avanzado».

El botón **🧹 Limpiar** borra los clasificadores a los que les falta el inicio o el fin.

## Sprites y geometría

- `js/geometry.js`: huella y huecos de clasificador de cada edificio, medidos en tus blueprints (cientos de clasificadores) y en `Ejemplos/pruebas`.
- `sprites/` + `js/sprites.js`: imágenes recortadas de capturas del juego. Para sacarlas de una captura nueva:

```bash
python tools/sprites_from_screenshot.py Ejemplos/pruebas/edificios.txt Ejemplos/pruebas/edificios.png Ejemplos/pruebas/edificios.points.json
```

El `.points.json` tiene al menos 4 puntos a ras de suelo (torres Tesla, divisores…) con su posición en el blueprint y su píxel en la captura. Con ellos se endereza la captura a vista cenital y se recorta cada edificio.

## Alturas

- Las cintas tienen nivel (`z`): 0 suelo, 1 elevada… Las elevadas se dibujan encima, más estrechas y con borde claro. Una subida o bajada son dos cintas en la misma casilla, marcadas con ▲/▼ y el nivel de destino.
- El selector **Altura** de la barra (o RePág/AvPág) elige el nivel: las cintas nuevas se trazan a ese nivel y lo demás se atenúa. Con "todas" se trazan en el suelo.
- **Subir o bajar:** mientras arrastras una cinta, pulsa **+** para subir un nivel o **−** para bajar (también RePág/AvPág), y sigue arrastrando. En esa casilla quedan dos cintas, una por nivel, como en el juego. También vale empezar una cinta sobre el final de otra de distinto nivel, o terminarla sobre su principio.

## Divisor

Ocupa 1 casilla y tiene 3 variantes (modelo), con Tab al colocarlo o con el desplegable del inspector:

| Modelo | Puertos (hueco: lado, nivel) |
|---|---|
| 38 | 0 N, 1 E, 2 S, 3 O, todos en el suelo |
| 39 | 0 N suelo, 1 N elevado, 2 S suelo, 3 S elevado |
| 40 | 0 N elevado, 1 E suelo, 2 S elevado, 3 O suelo |

Los puertos 1 y 3 del 38 y el 0 del 40 están deducidos, no medidos.

## Puertos de cinta

Los puntos de entrada/salida de cinta se ven siempre (tenues; resaltados con la herramienta de cinta): flechas en los puertos y una franja discontinua en los carriles de las torretas (fila de munición). Con la herramienta de cinta, los puertos se ven como flechas (azules en el suelo, blancas elevadas; atenuadas si no son del nivel actual). Una cinta que empieza o acaba en la casilla de un puerto, en su sentido, se engancha a él y su último tramo queda en la posición exacta del puerto (`js/geometry.js`, `DSPBeltPorts`):

| Edificio | Puertos |
|---|---|
| Divisor, apilador | a 0,2 del centro |
| Estación planetaria / interestelar | 12, a 2,15 del centro (3 por lado, a −1, 0, +1) |
| Fraccionador | norte, este y oeste, a 1,1 |
| Intercambiador de energía | 4, a 2,3 |
| Receptor de rayos | norte y sur, a 1,12 |

## Apilado

Al colocar un almacén, tanque, laboratorio o distribuidor encima de otro compatible, se apila solo (`DSPStack`): almacén Mk.I sobre almacén o divisor (+2), Mk.II (+3), tanque (+3), laboratorio (+3) y distribuidor sobre almacén (+1,87). El de arriba apunta al de abajo como entrada. Las pilas llevan una insignia ×N. Los laboratorios de una pila comparten receta y modo (los del de abajo): al cambiar uno cambian todos, y la simulación trata la pila como una sola máquina N veces más rápida que recibe y entrega por los clasificadores de la base.

## Formas exactas

`node tools/gen_shapes.js --show` saca la forma de cada edificio que en `Ejemplos/pruebas/especiales.txt` está rodeado con un anillo de cintas (casillas a las que no se llega desde fuera) y la guarda en `js/shapes.js`. Esas formas se usan para dibujar y para los choques (rombo del generador de escudo, cruz de la torre de señal, 4×7 de las centrales…). Si el anillo tiene un hueco, el edificio se queda con su rectángulo.

## Plantillas

`node tools/gen_templates.js` regenera `js/templates.js` (modelo, parámetros y huecos por defecto de cada edificio) a partir de `Ejemplos/`. Las variantes (ensambladoras Mk.II/III y recompositora, hornos de plano y negentropía, planta química cuántica, laboratorio autoevolutivo, cinta Mk.III y clasificador apilador) copian a su equivalente con su propio modelo.

## Recetas

El selector de receta del inspector muestra el dibujo de cada una, filtrado por edificio; el buscador acepta el nombre en español o en inglés. Los datos están en `js/recipes.js` y los dibujos en `icons/recipes/` (de la wiki de Fandom). Los iconos de objetos (filtros, etiquetas de cinta, productos de estaciones) están en `icons/items/`, sacados de la página [Components](https://dyson-sphere-program.fandom.com/wiki/Components) de la wiki. Se generan con `python tools/gen_recipes.py`. La wiki no deja descargar los iconos por script: los que falten se listan en `tools/missing_icons.json` y hay que bajarlos desde el navegador.

## Choques

`js/collision.js` da a cada edificio un rectángulo y no deja colocar, mover, pegar ni trazar nada que choque (la acción se deshace y avisa; el fantasma sale en rojo antes). Si el blueprint abierto ya trae choques, se marcan pero no impiden seguir. Es aproximado:

- los clasificadores no chocan; las cintas no chocan entre sí;
- divisor, monitor, apilador y distribuidor admiten cintas debajo;
- los edificios son altos: una cinta elevada también choca con ellos, salvo por un carril de su nivel;
- pulverizador: la cinta del producto lo recorre a nivel 0 por el centro (entra por los lados estrechos) y la del proliferador lo cruza a nivel 1 por una sola fila, a una casilla del centro; por ningún otro sitio;
- en estaciones, intercambiador de energía, fraccionador, receptor de rayos, torretas (también la de plasma SR) y torre de interferencias la cinta solo puede entrar por sus carriles de entrada/salida (en las torretas, la fila central, por donde entra la munición);
- piezas a distinta altura (almacén sobre divisor) no chocan;
- dos ensambladoras necesitan un hueco de 1 entre ellas (cabe una Tesla);
- estaciones: base de 7×7 con las esquinas recortadas (cabe una Tesla en cada esquina); las cintas solo entran por los carriles de los puertos.

`node test/collisions.js` comprueba que ningún ejemplo de `Ejemplos/` da avisos, más unos casos sintéticos.

## Clasificadores

Elige un clasificador en la barra de construcción y arrastra desde el origen (una cinta o un hueco) hasta el destino. Los huecos se ven como puntos (rellenos = ocupados). Horno y ensambladora tienen 8: 3 al norte, 3 al sur, 1 al este y 1 al oeste. Se rellenan solos el hueco, la longitud (1–3) y el desplazamiento sobre la cinta (`floor(20 × distancia a lo largo de la cinta)`).

## Formato (resumen)

```
BLUEPRINT:<cabecera>"<base64(gzip(binario))>"<MD5F>
```

- **MD5F**: MD5 con estado inicial `B=0xEFDCAB89`, `D=0x10325746` y 7 constantes K modificadas (`js/codec.js`). Se calcula sobre todo el texto hasta la última comilla.
- **Cabecera** (0.10.x): `1,layout,icono×5,0,ticks,versión,nombre,,,,descripción` (textos urlencoded).
- **Binario**: meta (7×int32), áreas, edificios. En 0.10.x cada edificio empieza por `-102` y el número de floats de posición depende del tipo: cintas 5 (x,y,z,yaw,tilt), clasificadores 12 (dos posiciones completas), resto 4 (x,y,z,yaw). Después: conexiones, huecos, receta, filtro, parámetros y un int32 extra. Al final del binario van 5 bytes (`01 00000000`).

`node test/roundtrip.js` comprueba que todos los ejemplos de `Ejemplos/` se decodifican y se vuelven a codificar byte a byte.

## Traducciones

Los textos de la interfaz están en `js/i18n.js` (un diccionario `en` y otro `es` con las mismas claves). Los nombres de edificios, objetos y recetas salen de `js/items.js` y `js/recipes.js`, que tienen los dos idiomas. Para añadir un idioma, añade un diccionario con las mismas claves (las que falten salen en inglés) y los nombres.
