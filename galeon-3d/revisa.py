"""Revisión de los cuadros del galeón. Usar con el Python de Blender (trae numpy).
  hoja <carpeta> <salida> <columnas> <cuadros…>   hoja de contacto (R=x0,x1,y0,y1 recorta, Q=2 reduce)
  temblor <carpeta> <n> <i> [i…]                  por zona: movimiento y tirón alrededor de cada cuadro i (el empalme es i=0)
  compara <cuadro.png>                            color por zona frente a la foto original del inicio
  mar <n>                                         cierre del ciclo del agua y la espuma
  velas                                           vaivén y empalme de cada vela
"""
import glob
import math
import os
import subprocess
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True

import numpy as np

import grado

CACHE = os.environ.get("GALEON_CACHE", os.path.join(AQUI, "cache"))
FOTO = os.path.join(AQUI, "../public/images/galeon-amanecer-hd.jpg")


def recorta(a, z):
    h, w = a.shape[:2]
    return a[int(z[2] * h):int(z[3] * h), int(z[0] * w):int(z[1] * w)]


def hoja(c, sal, col, *cuadros):
    R = [float(k) for k in os.environ.get("R", "0,1,0,1").split(",")]
    q = int(os.environ.get("Q", "2"))
    L = []
    for k in cuadros:
        a = recorta(grado.revela(grado.lee(f"{c}/{int(k):04d}.png")), R)
        h, w = a.shape[0] // q * q, a.shape[1] // q * q
        L.append(a[:h, :w].reshape(h // q, q, w // q, q, 3).mean((1, 3)).astype(np.uint8))
    while len(L) % int(col):
        L.append(np.zeros_like(L[0]))
    n = int(col)
    grado.guarda(np.concatenate([np.concatenate(L[i:i + n], 1) for i in range(0, len(L), n)], 0), sal)


ZONAS = {"todo": (0, 1, 0, 1), "cielo": (.05, .45, .05, .45), "banco de bruma": (.02, .45, .58, .70), "mar": (.02, .50, .80, .98), "destello": (.08, .20, .75, .98),
         "mayor": (.62, .70, .40, .58), "gavia": (.66, .76, .18, .32), "jarcia": (.70, .76, .42, .66), "banderas": (.71, .86, .02, .20), "casco": (.62, .82, .67, .74), "popa": (.83, .93, .57, .68),
         "bruma del casco": (.62, .88, .76, .82)}


def temblor(c, n, *centros):
    """Tirón: lo que cada cuadro se aparta del promedio de sus vecinos. El movimiento parejo se cancela; un salto o el ruido, no."""
    n = int(n)
    print(f"{'zona':16s}" + "".join(f"  cuadro {i:>3s}: mov. tirón" for i in centros))
    T = []
    for i in centros:
        T.append([grado.revela(grado.lee(f"{c}/{(int(i) + d) % n:04d}.png")).astype(np.float32).mean(-1) for d in (-1, 0, 1)])
    for k, z in ZONAS.items():
        s = f"{k:16s}"
        for F in T:
            a, b, d = (recorta(f, z) for f in F)
            s += f"             {(np.abs(b - a).mean() + np.abs(d - b).mean()) / 2:5.2f} {np.abs(b - (a + d) / 2).mean():5.2f}"
        print(s)


def compara(f):
    def lee(f, w=1280, h=720):
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        return np.frombuffer(r, np.uint8).reshape(h, w, 3).astype(float)
    A, B = lee(FOTO), lee(f)
    Z = {"cielo alto izq": (.05, .35, .03, .12), "cielo medio": (.30, .50, .35, .45), "banco de bruma": (.10, .50, .60, .66), "horizonte": (.30, .55, .715, .735), "mar lejano": (.30, .55, .76, .80),
         "mar medio": (.25, .55, .84, .90), "mar cercano": (.25, .55, .93, .99), "mar derecha": (.93, .99, .82, .98), "reflejo del barco": (.64, .86, .86, .95), "destello": (.12, .17, .76, .98),
         "gavia": ((.70, .73, .17, .27), (.665, .705, .18, .32)), "mayor izq": ((.665, .69, .36, .42), (.615, .64, .45, .55)), "mayor centro": ((.70, .73, .33, .37), (.665, .70, .38, .40)),
         "latina": ((.85, .87, .36, .46), (.86, .88, .42, .54)), "casco": ((.65, .78, .68, .73), (.64, .78, .72, .78)), "popa": ((.85, .905, .56, .72), (.86, .93, .56, .66))}
    for k, z in Z.items():
        a, b = z if isinstance(z[0], tuple) else (z, z)
        p, q = recorta(A, a).reshape(-1, 3), recorta(B, b).reshape(-1, 3)
        print(f"{k:18s} foto {p.mean(0).round().astype(int)} ±{p.mean(1).std():4.1f}   3D {q.mean(0).round().astype(int)} ±{q.mean(1).std():4.1f}")


def mar(n=240):
    import cielo
    import mar as agua
    M = agua.Mar(int(n) / 24)
    cam = (-math.cos(cielo.AZ_BARCO) * cielo.DIST, math.sin(cielo.AZ_BARCO) * cielo.DIST, cielo.ALTO_CAM)
    x, y, p, _ = M.rejilla(cam, cielo.EJE, math.radians(62), 0.205, 420, 800)
    (P, e, _), (P1, e1, _), (P2, _, _) = (M.cuadro(t, x, y, p) for t in (0.0, 1.0, 1 / int(n)))
    print(f"ciclo de {int(n) / 24:.0f} s: cierre del agua {np.abs(P1 - P).max():.2g} m, espuma {np.abs(e1 - e).max():.2g} · paso medio por cuadro {np.abs(P2 - P).mean() * 100:.1f} cm")


def velas():
    for f in sorted(glob.glob(os.path.join(CACHE, "ciclo_*.npy"))):
        X = np.load(f)
        d = np.linalg.norm(np.diff(np.concatenate([X, X[:1]]), axis=0), axis=-1)
        print(f"{os.path.basename(f)[6:-4]:14s} vaivén medio {X.std(0).mean() * 100:5.1f} cm · paso medio {d.mean() * 100:4.1f} (máx {d.max() * 100:3.0f}) · paso del empalme {d[-1].mean() * 100:4.1f} (máx {d[-1].max() * 100:3.0f}) cm")


if __name__ == "__main__":
    globals()[sys.argv[1]](*sys.argv[2:])
