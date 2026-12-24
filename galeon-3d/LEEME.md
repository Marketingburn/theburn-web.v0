# Galeón 3D del inicio de theburn.cl

Galeón español del siglo XVII hecho por código en Blender 5.2, sin modelos ni imágenes de terceros. Reemplaza la foto `galeon-amanecer-hd.jpg` del inicio.

En el sitio es un modelo 3D en vivo: velas, banderas, mar y bruma se mueven solos, y el visitante lo gira con el mouse, el dedo o el teclado. La luz sobre el barco viene calculada desde Blender; el mar, el cielo y la bruma los dibuja el navegador. No usa bibliotecas 3D.

## Dónde está cada cosa

| Lugar | Qué tiene |
| --- | --- |
| `components/home/hero.tsx` | La portada: imagen fija, 3D encima, textos y ayuda «Arrastra para girar» |
| `components/home/galeon/galeon-vivo.tsx` | Cuándo enciende, cuándo se retira y el giro |
| `components/home/galeon/ritmo.ts` | Con qué calidad y a qué ritmo va cada equipo. Usa lo que mide `prueba.ts`; `ficha.ts` lo muestra en pantalla |
| `components/home/galeon/visor.ts` | Dibuja cada cuadro. Se apoya en `sombras.ts` (color, mar y bruma), `tela.ts` (velas y banderas), `camara.ts` (encuadres), `paquete.ts` (lee el modelo) y `gl.ts` |
| `public/galeon/` | Lo que se descarga: modelo, texturas (cerca de 1 MB en total) y las dos imágenes fijas |
| `galeon-3d/` | El modelo en Blender y los pasos para exportarlo. No se publica |

En esta carpeta:

| Archivo | Qué hace |
| --- | --- |
| `barco.py` | Casco, popa, proa, palos, vergas, jarcia y cañones |
| `telas.py` | Simulación de las ocho velas, banderas y texturas pintadas (cruz de Borgoña) |
| `cielo.py`, `materiales.py`, `formas.py` | Cielo del amanecer, materiales, geometría y ruido |
| `graba.py` | Calcula en Blender la luz sobre el barco y las velas |
| `empaca.py` | Quita lo que nunca se ve (con `poda.mjs`), comprime y escribe `public/galeon/` |
| `fijas.mjs` | Saca las dos imágenes fijas desde el visor |
| `navega.mjs` | Abre Chrome sin ventana para `poda.mjs` y `fijas.mjs` |
| `escena.py`, `mar.py`, `grado.py`, `revisa.py` | Render fuera de línea, por si algún día se necesita un video o una imagen de mayor calidad. El sitio no los usa |

## Regenerar

Requiere Blender en `~/Applications/Blender.app` (u otra ruta en la variable `BLENDER`), Google Chrome, Node 22 o superior y Python 3 con numpy y Pillow.

- **Cambió el barco, un material o la luz:** `./genera.sh web` (unos 3 min).
- **Cambió la forma o el lugar de una vela:** `./genera.sh velas` (30 s) y después `./genera.sh web`.
- **Cambió la pintura de la lona:** `./genera.sh texturas` y después `./genera.sh web`.
- **Cambiaron las banderas:** borrar `cache/bandera_*.npz` y después `./genera.sh web`.
- **Cambió el visor (color, mar, encuadre):** `node fijas.mjs`, para que la imagen fija siga calzando con el 3D.

Lo intermedio queda en `cache/` y las vistas previas en `previa/`; ninguna de las dos va al repositorio.

## Cómo se comporta en el sitio

- Primero se ve la imagen fija. El 3D se descarga cuando la página ya terminó de cargar y aparece encima en la misma pose, sin salto.
- Queda solo la imagen fija si el equipo no tiene WebGL 2 o simula la tarjeta gráfica con el procesador, si el visitante activó el ahorro de datos o si la conexión es 2G.
- Si el equipo pide menos movimiento, el barco no se anima, pero se puede girar.
- Antes de aparecer mide el equipo con el lienzo fuera de la página y después ensaya casi transparente. Elige entre dos calidades (la liviana tiene el mismo barco y un agua más simple), la resolución y el ritmo: cerca de 60 cuadros por segundo o cerca de 30, siempre parejo. Se ajusta a la pantalla: en una de 90 Hz son 45 o 30.
- Si ni lo más liviano sale parejo, queda la imagen fija y en esa visita no se prueba de nuevo.
- Ya encendido solo baja, por ejemplo cuando el teléfono se calienta. Si tampoco alcanza, se desvanece sobre la imagen fija.
- Un panel oculto baja a un cuadro por segundo sin avisar: esas pausas no cuentan, para que el 3D siga encendido cuando lo abran.
- Con `?galeon=medir` al final de la dirección aparece una ficha con la tarjeta gráfica, los tiempos, la calidad y el ritmo de ese equipo, o el motivo de la imagen fija. No guarda ni envía nada.
- Deja de dibujar cuando la portada sale de la pantalla o la pestaña queda oculta.
- En celular, deslizar de lado gira el barco y deslizar hacia arriba o abajo mueve la página.

## Reglas del encuadre

- El cielo y el mar a la izquierda (escritorio) y abajo (celular) quedan claros y despejados, porque ahí va el texto oscuro. Se cumple en los 360 grados: `camara.ts` aleja o corre la cámara según el ángulo.
- En celular el barco completo queda sobre el texto, también en pantallas bajas (390×664, con las barras del navegador a la vista).
- Si cambia el largo del bauprés, de las vergas o de los palos, hay que actualizar `CONTORNO` y `PALOS` en `camara.ts`.
- Las velas no deben atravesar palos ni casco: se nota al girar. Los apoyos de cada vela están en `contactos`, en `telas.py`.
- El balanceo, las velas y las banderas dan vueltas completas en 10 s; una velocidad nueva ahí tiene que respetarlo o el empalme se nota. El mar y la bruma no se repiten.
