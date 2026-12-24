"""Revelado: de los PNG de 16 bits (oscuros a propósito) al cuadro o video final.
  python grado.py cuadro  entrada.png salida.jpg
  python grado.py video   carpeta     salida.mp4 [crf] [cuadros por segundo]
"""
import glob
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np

EXPO = 1.5  # inverso de escena.EXPO
# El mar se aclara hacia abajo, como en la foto original, para que el texto de la portada se lea:
# alto donde empieza y donde termina, ganancia (conserva la ola) y velo (bruma baja). Solo en cuadros completos.
ACLARA = {"escritorio": (0.745, 0.90, 1.14, 0.10), "celular": (0.330, 0.43, 1.14, 0.42)}
BRUMA = np.array([0.93, 0.85, 0.78], np.float32)
TIBIO = np.array([1.02, 0.965, 0.91], np.float32)  # el agua cercana sale más gris que en la foto


def medida(f):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height", "-of", "csv=p=0", f], capture_output=True, text=True, check=True)
    return tuple(int(k) for k in r.stdout.strip().split(",")[:2])


def lee(f):
    w, h = medida(f)
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-f", "rawvideo", "-pix_fmt", "rgb48le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(r, "<u2").reshape(h, w, 3)


def _borroso(A, s):
    k = np.exp(-0.5 * (np.arange(-3 * s, 3 * s + 1) / s) ** 2)
    k /= k.sum()
    for _ in range(2):
        P = np.pad(A, ((3 * s, 3 * s), (0, 0), (0, 0)), "edge")
        A = sum(q * P[i:i + A.shape[0]] for i, q in enumerate(k)).swapaxes(0, 1)
    return A


def revela(im, semilla=0):
    c = im.astype(np.float32) / 65535
    L = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) * 2**EXPO
    h, w = L.shape[:2]
    # resplandor de las luces altas, como en un lente real
    q = max(w // 240, 1)
    hh, ww = h // q, w // q
    B = np.maximum(L[:hh * q, :ww * q] - 0.82, 0).reshape(hh, q, ww, q, 3).mean((1, 3))
    B = 0.55 * _borroso(B, 3) + 0.45 * _borroso(B, 9)
    y, x = np.linspace(0, hh - 1, h), np.linspace(0, ww - 1, w)
    i, j = np.minimum(y.astype(int), hh - 2), np.minimum(x.astype(int), ww - 2)
    a, b = (y - i)[:, None, None].astype(np.float32), (x - j)[None, :, None].astype(np.float32)
    B = (B[i] * (1 - a) + B[i + 1] * a).astype(np.float32)
    L = L + 0.55 * (B[:, j] * (1 - b) + B[:, j + 1] * b)
    # hombro suave para no cortar el sol y un poco de contraste en sombras
    L = np.where(L < 0.88, L, 0.88 + 0.12 * (1 - np.exp(-(np.maximum(L, 0.88) - 0.88) / 0.12)))
    o = np.where(L <= 0.0031308, L * 12.92, 1.055 * np.maximum(L, 1e-9) ** (1 / 2.4) - 0.055)
    o = o - 0.030 * np.sin(np.pi * np.clip(o / 0.62, 0, 1)) ** 2
    corte = next((k for k, p in (("escritorio", 16 / 9), ("celular", 9 / 16)) if abs(w / h - p) < 0.01), None)
    if corte:
        y0, y1, gana, velo = ACLARA[corte]
        k = np.clip((np.linspace(0, 1, h, dtype=np.float32) - y0) / (y1 - y0), 0, 1)[:, None, None]
        k = k * k * (3 - 2 * k)
        o = o * (1 + (gana * TIBIO - 1) * k)
        o = o + (BRUMA - o) * velo * k
    ruido = np.random.default_rng(semilla).random(o.shape[:2], np.float32)[..., None]
    return (np.clip(o, 0, 1) * 255 + ruido).clip(0, 255).astype(np.uint8)


def guarda(o, f):
    h, w = o.shape[:2]
    extra = ["-q:v", "2"] if f.endswith("jpg") else []
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-i", "-", *extra, f], input=o.tobytes(), check=True)


def video(carpeta, sal, crf=22, fps=24):
    fs = sorted(glob.glob(os.path.join(carpeta, "[0-9]*.png")))
    w, h = medida(fs[0])
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-",
                          "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryslow", "-crf", str(crf), "-profile:v", "high",
                          "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-an", "-movflags", "+faststart", sal], stdin=subprocess.PIPE)
    with ThreadPoolExecutor(6) as ex:
        for k in range(0, len(fs), 12):
            for o in ex.map(lambda f: revela(lee(f)), fs[k:k + 12]):
                p.stdin.write(o.tobytes())
    p.stdin.close()
    p.wait()
    print(f"{sal}: {len(fs)} cuadros {w}×{h}, {os.path.getsize(sal) / 1e6:.2f} MB")


if __name__ == "__main__":
    modo, ent, sal = sys.argv[1:4]
    if modo == "cuadro":
        guarda(revela(lee(ent)), sal)
    else:
        video(ent, sal, *(int(k) for k in sys.argv[4:]))
