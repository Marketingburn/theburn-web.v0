#!/bin/zsh
# Regenera el galeón del inicio. Todo lo intermedio queda en cache/ (no va al repositorio).
#   ./genera.sh web                                          lo que usa el sitio: graba la luz, empaca y saca las imágenes fijas (3 min)
#   ./genera.sh velas                                        simula las ocho velas (30 s)
#   ./genera.sh texturas                                     repinta las velas (después de cambiar textura_vela)
#   ./genera.sh cuadros <escritorio|celular> <ancho> <muestras> [opciones de escena.py]
#   ./genera.sh recorte <corte> <ancho> <muestras> "x0,x1,y0,y1;…" [opciones]   prueba rápida del cuadro 0, ya revelada
#   ./genera.sh video <corte> <salida.mp4> [crf]             revela y codifica los cuadros
set -eo pipefail
cd "${0:A:h}"
APP="${BLENDER:-$HOME/Applications/Blender.app}/Contents"
PY=$(ls "$APP"/Resources/*/python/bin/python3.* | grep -v config | head -1)
export PYTHONDONTWRITEBYTECODE=1 GALEON_CACHE="${GALEON_CACHE:-$PWD/cache}"
mkdir -p "$GALEON_CACHE"
filtra() { grep --line-buffered -E "Error|Traceback|File|CUADRO|ARMADO|line " || true }
case "$1" in
  velas)
    export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
    for v in mayor gavia trinquete velacho sobremesana cebadera sobrecebadera latina; do
      "$PY" telas.py $v 240 10 "$GALEON_CACHE/ciclo_$v.npy" &
    done; wait ;;
  texturas)
    for v in mayor gavia trinquete velacho sobremesana cebadera sobrecebadera latina; do
      "$PY" -c "import sys, numpy as np, telas; vs = telas.velas(); k = [v['n'] for v in vs].index(sys.argv[1]); np.savez(sys.argv[2], *telas.textura_vela(vs[k], 72, sys.argv[1] == 'mayor', k))" $v "$GALEON_CACHE/tela_$v.npz" &
    done; wait ;;
  web)
    "$APP/MacOS/Blender" --background --factory-startup --python-exit-code 1 --python graba.py -- --muestras ${2:-320} 2>&1 | filtra
    python3 empaca.py && node fijas.mjs ;;
  cuadros)
    "$APP/MacOS/Blender" --background --factory-startup --python escena.py -- --ciclo --salta --cuadros 0-239 \
      --corte $2 --ancho $3 --muestras $4 --sal "$GALEON_CACHE/$2" ${@:5} 2>&1 | filtra ;;
  recorte)
    R="$GALEON_CACHE/revision"; rm -rf "$R"; mkdir -p "$R"
    "$APP/MacOS/Blender" --background --factory-startup --python escena.py -- --ciclo \
      --corte $2 --ancho $3 --muestras $4 --borde "$5" --sal "$R" ${@:6} 2>&1 | filtra
    for f in "$R"/*.png; do "$PY" grado.py cuadro "$f" "${f%.png}.jpg"; done; ls "$R"/*.jpg ;;
  video) "$PY" grado.py video "$GALEON_CACHE/$2" "$3" ${4:-22} ;;
  *) sed -n 2,8p "$0" ;;
esac
