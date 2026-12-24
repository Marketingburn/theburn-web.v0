"""Convierte el modelo y la luz grabada en los archivos livianos que carga el visor. Uso: python3 empaca.py [--calidad 82]
Lee cache/web_*.np* (graba.py) y cache/ciclo_*.npy (telas) y escribe en ../public/galeon/."""
import argparse
import gzip
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

import barco
import cielo
import mar
import telas
from formas import suavizar

AQUI = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(AQUI, "cache")
SAL = os.path.join(AQUI, "..", "public", "galeon")
PASO = 0.002  # metros por unidad entera
TIPOS = {"oro": 1, "oro_viejo": 2, "vidrio": 3, "farol": 4, "hierro": 5}
FONDO = -0.95  # más abajo siempre hay agua


# ---------------------------------------------------------------- archivo binario
class Paquete:
    """Bloques enteros, cada canal como diferencias en zigzag y separado por bytes: así gzip los comprime bien."""

    def __init__(self):
        self.indice, self.datos, self.meta = [], [], {}

    def pon(self, nombre, a, dif=True):
        a = np.atleast_2d(np.asarray(a).T).T
        n, c = a.shape
        ancho = 1 if np.abs(a).max(initial=0) < 128 or (a.min(initial=0) >= 0 and a.max(initial=0) < 256) else 2 if np.abs(a).max() < 32768 or a.max() < 65536 else 4
        mod = 1 << (8 * ancho)
        e = a.astype(np.int64)
        if dif:
            e = np.diff(e, axis=0, prepend=np.zeros((1, c), np.int64))
        e = (e + mod // 2) % mod - mod // 2
        z = ((e << 1) ^ (e >> 63)) & (mod - 1)
        antes = len(self.datos)
        for k in range(c):
            for b in range(ancho):
                self.datos.append(((z[:, k] >> (8 * b)) & 255).astype(np.uint8).tobytes())
        self.indice.append([nombre, n, c, ancho, int(a.min(initial=0) < 0), int(dif)])
        peso = len(gzip.compress(b"".join(self.datos[antes:]), 9))
        print(f"    {nombre:10s} {n:7d}×{c} · {ancho} B · {peso / 1024:7.1f} KB")

    def guarda(self, f):
        cab = json.dumps({"i": self.indice, "m": self.meta}, separators=(",", ":")).encode()
        cab += b" " * (-len(cab) % 4)
        crudo = np.uint32(len(cab)).tobytes() + cab + b"".join(self.datos)
        z = gzip.compress(crudo, 9, mtime=0)
        open(f, "wb").write(z)
        print(f"  {os.path.basename(f)}: {len(z) / 1024:.0f} KB (sin comprimir {len(crudo) / 1024:.0f} KB)")


def octa(n):
    """Normal unitaria → dos enteros de 8 bits (proyección octaédrica)."""
    p = n[:, :2] / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9)
    s = np.where(p >= 0, 1.0, -1.0)
    q = np.where(n[:, 2:3] < 0, (1 - np.abs(p[:, ::-1])) * s, p)
    return np.clip(np.round(q * 127), -127, 127).astype(np.int64)


def gama(c, tope):
    """Curva sRGB: el navegador la deshace al leer la textura."""
    return cielo.pantalla(np.clip(np.maximum(c, 0) / tope, 0, 1))


def bytes_(c):
    return np.round(np.clip(c, 0, 1) * 255).astype(np.uint8)


def rellena(A, hay):
    """Extiende los colores hacia lo vacío (pirámide): así las reducciones de la textura no se ensucian de negro."""
    niveles = [(A * hay[..., None], hay.astype(np.float32))]
    while min(niveles[-1][1].shape) > 1:
        a, w = niveles[-1]
        h, l = (a.shape[0] + 1) // 2, (a.shape[1] + 1) // 2
        a = np.pad(a, ((0, 2 * h - a.shape[0]), (0, 2 * l - a.shape[1]), (0, 0)))
        w = np.pad(w, ((0, 2 * h - w.shape[0]), (0, 2 * l - w.shape[1])))
        niveles.append((a.reshape(h, 2, l, 2, -1).sum((1, 3)), w.reshape(h, 2, l, 2).sum((1, 3))))
    x = niveles[-1][0] / np.maximum(niveles[-1][1], 1e-6)[..., None]
    for a, w in niveles[-2::-1]:
        x = np.repeat(np.repeat(x, 2, 0), 2, 1)[: a.shape[0], : a.shape[1]]
        x = np.where((w > 0)[..., None], a / np.maximum(w, 1e-6)[..., None], x)
    return x


# ---------------------------------------------------------------- barco
def solidas():
    """Une las esquinas iguales y arma triángulos. Devuelve dos grupos: con luz por vértice y con textura."""
    B = np.load(os.path.join(CACHE, "web_barco.npz"))
    P, N, L, T, U, G, tri, base = [], [], [], [], [], [], [], 0
    for k, p in enumerate(("casco", "popa", "proa", "arboladura")):
        q = lambda n: B[f"{p}_{n}"]
        lados, vi = q("lados"), q("vi")
        ini = np.cumsum(lados) - lados
        P.append(q("v")[vi]), N.append(octa(q("no"))), L.append(q("luz")), U.append(q("atlas"))
        T.append(np.repeat([TIPOS.get(m, 0) for m in q("mat")], lados))
        at = np.repeat(q("celda") < 0, lados)
        G.append(np.stack([np.full(len(vi), k), vi, at], -1))
        c4 = ini[lados == 4]
        t = np.concatenate([np.stack([ini, ini + 1, ini + 2], -1), np.stack([c4, c4 + 2, c4 + 3], -1)])
        orden = np.argsort(np.concatenate([np.arange(len(ini)) * 2, np.flatnonzero(lados == 4) * 2 + 1]))
        tri.append(t[orden] + base)
        base += len(vi)
    P, N, L, T, U, G, tri = (np.concatenate(x) for x in (P, N, L, T, U, G, tri))
    at = G[:, 2] > 0
    uv = np.where(at[:, None], np.round(U * 65535), 0).astype(np.int64)
    clave = np.concatenate([G, N, T[:, None], uv], 1)
    _, uno, inv = np.unique(clave, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    peso = (L.sum(1) > 0).astype(float)  # las muestras negras quedaron dentro de otra pieza
    suma = np.zeros((len(uno), 3))
    np.add.at(suma, inv, L * peso[:, None])
    cta = np.bincount(inv, peso, len(uno))
    luz = suma / np.maximum(cta, 1)[:, None]
    tri = inv[tri]
    v = P[uno]
    a, b, c = (v[tri[:, i]] for i in range(3))
    bien = (np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-7) & (np.maximum(np.maximum(a[:, 2], b[:, 2]), c[:, 2]) > FONDO)
    tri = tri[bien]
    print(f"  esquinas {len(P)} → vértices {len(uno)} · triángulos {len(bien)} → {len(tri)} sobre el agua")
    f, g = os.path.join(CACHE, "web_tri.bin"), os.path.join(CACHE, "web_visibles.bin")
    nuevo = v[tri].astype(np.float32).tobytes()
    if not (os.path.exists(f) and os.path.exists(g) and open(f, "rb").read() == nuevo):
        open(f, "wb").write(nuevo)
        subprocess.run(["node", os.path.join(AQUI, "poda.mjs"), f, g], check=True)
    ve = np.fromfile(g, np.uint32).reshape(-1, 2).sum(1) > 0
    tri = tri[ve]
    return v, N[uno], luz, T[uno], uv[uno], at[uno], tri


def compacta(tri):
    """Renumera los vértices en orden de aparición."""
    _, pri, inv = np.unique(tri.ravel(), return_index=True, return_inverse=True)
    orden = np.argsort(np.argsort(pri))
    viejos = tri.ravel()[np.sort(pri)]
    return viejos, orden[inv.ravel()]


def marca(ind):
    """Índice → distancia al vértice nuevo más alto: casi todo queda en números chicos."""
    alto = np.maximum.accumulate(np.concatenate([[-1], ind]))[:-1] + 1
    return alto - ind


def pon_barco(pq):
    v, n, luz, tipo, uv, at, tri = solidas()
    es = at[tri[:, 0]]
    tope = float(np.quantile(luz[tri[~es].ravel()].max(1), 0.9995))
    for nom, sel in (("v", ~es), ("t", es)):
        viejos, ind = compacta(tri[sel])
        print(f"  grupo {nom}: {len(viejos)} vértices, {sel.sum()} triángulos")
        pq.pon(nom + "p", np.round(v[viejos] / PASO).astype(np.int64))
        pq.pon(nom + "n", n[viejos])
        if nom == "v":
            pq.pon("vc", np.round(gama(luz[viejos], tope) * 255).astype(np.int64))
            pq.pon("vk", tipo[viejos])
        else:
            pq.pon("tu", uv[viejos])
        pq.pon(nom + "i", marca(ind), False)
    pq.meta |= {"paso": PASO, "topeV": round(tope, 5)}


def pon_cabos(pq):
    """Los cabos van como líneas: dos extremos, radio y comba."""
    guardado = {}
    original = barco.Jarcia.malla
    barco.Jarcia.malla = lambda self, m: (guardado.update(self.d), original(self, m))[1]
    barco.construir(telas.velas())
    barco.Jarcia.malla = original
    filas = []
    for k, clase in enumerate(("firme", "labor")):
        A, B, r, c = (np.concatenate(x) for x in zip(*guardado[clase]))
        filas.append(np.concatenate([np.round(A / PASO), np.round(B / PASO), np.round(r * 1000)[:, None], np.round(np.where(c > 0.01, c, 0) * 100)[:, None], np.full((len(A), 1), k)], 1))
    F = np.concatenate(filas).astype(np.int64)
    F = F[np.argsort(F[:, 7] > 0, kind="stable")]
    print(f"  cabos {len(F)}, con comba {(F[:, 7] > 0).sum()}, radio {F[:, 6].min()}-{F[:, 6].max()} mm, comba hasta {F[:, 7].max()} cm")
    pq.pon("cabo", F[:, :6])
    pq.pon("cabor", F[:, 6:])
    pq.meta["cabosRectos"] = int((F[:, 7] == 0).sum())


def pon_atlas(calidad):
    A = np.load(os.path.join(CACHE, "web_atlas.npy")).astype(np.float32)
    hay = A.sum(-1) > 0
    alto = int(np.ceil((np.flatnonzero(hay.any(1)).max() + 2) / 8) * 8)
    tope = float(np.quantile(A[hay].max(1), 0.9998))
    A = rellena(A, hay)[:alto]
    f = os.path.join(SAL, "casco.webp")
    Image.fromarray(np.round(gama(A, tope) * 255).astype(np.uint8)).save(f, quality=calidad, method=6)
    print(f"  casco.webp: {A.shape[1]}×{alto} · {os.path.getsize(f) / 1024:.0f} KB · tope {tope:.3f}")
    return {"atlas": [A.shape[1], alto, 1024], "topeT": round(tope, 5)}


# ---------------------------------------------------------------- telas
def reparte(tam, ancho=2048, borde=4):
    """Estantes: devuelve {nombre: (x, y, w, h)} y el alto usado."""
    sitio, x, y, alto = {}, 0, 0, 0
    pend = sorted(tam, key=lambda n: -tam[n][0])
    while pend:
        n = next((n for n in pend if x + tam[n][1] + 2 * borde <= ancho), None)
        if n is None:
            x, y, alto = 0, y + alto, 0
            continue
        h, w = tam[n]
        sitio[n] = (x + borde, y + borde, w, h)
        x, alto = x + w + 2 * borde, max(alto, h + 2 * borde)
        pend.remove(n)
    return sitio, int(np.ceil((y + alto) / 8) * 8)


def rem(X, gu, gv):
    """Lee una tela (T, nu, nv, 3) en otra rejilla, con interpolación cúbica."""
    def eje(A, n, ax):
        A = np.moveaxis(A, ax, 0)
        m = len(A)
        E = np.concatenate([2 * A[:1] - A[1:2], A, 2 * A[-1:] - A[-2:-1]])
        t = np.linspace(0, m - 1, n)
        i = np.minimum(t.astype(int), m - 2)
        f = (t - i).reshape((-1,) + (1,) * (A.ndim - 1))
        a, b, c, d = E[i], E[i + 1], E[i + 2], E[i + 3]
        return np.moveaxis(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3), 0, ax)
    return X if X.shape[1:3] == (gu, gv) else eje(eje(X, gu, 1), gv, 2)


def normales(P):
    n = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)


def difumina(A, s):
    r = int(np.ceil(3 * s))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2)
    k /= k.sum()
    P = np.pad(A, [(r, r), (r, r)] + [(0, 0)] * (A.ndim - 2), "edge")
    P = sum(k[i] * P[i : len(P) - 2 * r + i] for i in range(len(k)))
    return sum(k[i] * P[:, i : P.shape[1] - 2 * r + i] for i in range(len(k)))


SOL_E = 3.3 * np.array([1.0, 0.77, 0.55]) / np.pi  # sol directo sobre una superficie blanca de frente


def pon_telas(pq, calidad):
    vs = [v["n"] for v in telas.velas()]
    G = np.load(os.path.join(CACHE, "web_velas.npz"))
    col, gro = {}, {}
    for n in vs + ["b_" + b for b in telas.BANDERAS]:
        Z = np.load(os.path.join(CACHE, ("bandera_" + n[2:] if n[:2] == "b_" else "tela_" + n) + ".npz"))
        A = Z["arr_0"].astype(np.float32)
        h, w = A.shape[0] // 2, A.shape[1] // 2
        col[n] = cielo.pantalla(cielo.lineal(A[: 2 * h, : 2 * w]).reshape(h, 2, w, 2, 3).mean((1, 3)))
        gro[n] = np.ones((h, w)) if n[:2] == "b_" else Z["arr_1"][: 2 * h, : 2 * w].reshape(h, 2, w, 2).mean((1, 3))
    sitio, alto = reparte({n: a.shape[:2] for n, a in col.items()})
    C, T, hay = np.zeros((alto, 2048, 3), np.float32), np.zeros((alto, 2048), np.float32), np.zeros((alto, 2048), bool)
    for n, (x, y, w, h) in sitio.items():
        C[y : y + h, x : x + w], T[y : y + h, x : x + w], hay[y : y + h, x : x + w] = col[n], gro[n], True
    C, T = rellena(C, hay), rellena(np.repeat(T[..., None], 3, -1), hay)[..., 0]
    # luz: cielo por cada cara y qué parte del sol llega (sin el ángulo, que cambia con el viento)
    lado = G["frente_todo"].shape[0] // 2
    luz = {k: G[k] for k in ("frente_todo", "frente_sol", "dorso_todo", "dorso_sol")}
    N = np.zeros_like(luz["frente_todo"])
    for k, n in enumerate(vs):
        X = G["postura_" + n]
        u = np.clip((np.arange(lado) + 0.5 - 1) / (lado - 2), 0, 1)
        P = rem(X[None], lado, lado)[0]
        i = (np.array([(np.interp(u, np.linspace(0, 1, lado), np.arange(lado)))]).round().astype(int))[0]
        N[(k // 4) * lado : (k // 4 + 1) * lado, (k % 4) * lado : (k % 4 + 1) * lado] = normales(P)[i][:, i].transpose(1, 0, 2)
    cos = N @ cielo.SOL_DIR
    signo = np.sign(np.corrcoef(cos.ravel(), (luz["frente_sol"] - luz["dorso_sol"]).mean(-1).ravel())[0, 1])
    print(f"  la cara de adelante es {'+' if signo > 0 else '−'}normal, correlación {np.corrcoef(cos.ravel(), (luz['frente_sol'] - luz['dorso_sol']).mean(-1).ravel())[0, 1]:.2f}")
    tejas = []
    for cara, s in (("frente", signo), ("dorso", -signo)):
        tejas.append(np.concatenate([difumina(luz[cara + "_todo"][:, k * lado : (k + 1) * lado] - luz[cara + "_sol"][:, k * lado : (k + 1) * lado], 1.0) for k in range(4)], 1))
    for cara, s in (("frente", signo), ("dorso", -signo)):
        c = s * cos
        v = luz[cara + "_sol"].mean(-1) / (SOL_E.mean() * np.maximum(c, 0.05))
        tejas.append(np.repeat(np.clip(rellena(np.repeat(np.where(c > 0.12, v, 0)[..., None], 3, -1), c > 0.12)[..., :1], 0, 1), 3, -1))
    tope = float(max(np.quantile(t, 0.9995) for t in tejas[:2]))
    L = np.concatenate([np.concatenate(tejas[:2], 1) / tope, np.concatenate(tejas[2:], 1)], 0)
    alto2 = max(alto // 2, L.shape[0])
    hoja = np.zeros((alto + alto2, 2048, 3), np.float32)
    hoja[:alto] = C
    hoja[alto : alto + alto // 2, :1024] = T.reshape(alto // 2, 2, 1024, 2).mean((1, 3))[..., None]
    hoja[alto : alto + L.shape[0], 1024 : 1024 + L.shape[1]] = cielo.pantalla(L)
    f = os.path.join(SAL, "telas.webp")
    Image.fromarray(bytes_(hoja)).save(f, quality=calidad, method=6)
    print(f"  telas.webp: {hoja.shape[1]}×{hoja.shape[0]} · {os.path.getsize(f) / 1024:.0f} KB · tope de luz {tope:.2f}")
    # movimiento: postura media y modos
    lista, base, modos, tiempo = [], [], [], []
    for k, n in enumerate(vs):
        X = np.load(os.path.join(CACHE, f"ciclo_{n}.npy")).astype(np.float64)
        gu, gv = (60, 52) if n == "sobremesana" else (30, 26)
        X = rem(X, gu, gv)
        m = X.mean(0)
        D = (X - m).reshape(len(X), -1)
        with np.errstate(all="ignore"):
            U, S, V = np.linalg.svd(D, full_matrices=False)
        cola = np.sqrt(np.maximum(np.cumsum((S**2)[::-1])[::-1], 0) / len(X) / (gu * gv))  # error eficaz al cortar en K
        K = int(np.clip(np.argmax(cola < 0.017), 6, 18))
        esc = np.abs(V[:K]).max(1)
        base.append(np.round(m / PASO).reshape(-1, 3))
        modos.append(np.round(V[:K] / esc[:, None] * 127).reshape(-1, 3))
        A = U[:, :K] * S[:K] * esc
        amp = np.abs(A).max(0)
        tiempo.append(np.round(A / amp * 2047).T.reshape(-1, 1))
        lista.append({"n": n, "g": [gu, gv], "k": K, "a": [round(float(x), 4) for x in amp], "uv": sitio[n], "l": [k % 4, k // 4]})
        print(f"    {n:14s} {gu}×{gv} · {K} modos · error {cola[K] * 100:.1f} cm")
    pq.pon("velab", np.concatenate(base).astype(np.int64))
    pq.pon("velam", np.concatenate(modos).astype(np.int64))
    pq.pon("velat", np.concatenate(tiempo).astype(np.int64))
    ban = []
    for n, (largo, alt, cic, fase) in telas.BANDERAS.items():
        P = telas.PALOS[n]
        ban.append({"n": n, "p": [round(float(x), 3) for x in P.p(P.perilla - 0.35, True) + [0.26, 0, 0]], "d": [largo, alt, cic, fase], "uv": sitio["b_" + n]})
    pq.meta |= {"velas": lista, "banderas": ban, "telas": [2048, alto, alto2], "topeL": round(tope, 5), "cuadros": 240, "ladoL": lado, "signo": int(signo)}


# ---------------------------------------------------------------- cielo y mar
def armonicos():
    """Irradiancia del cielo y del sol en 9 coeficientes por color (ya dividida por π)."""
    P = cielo.panorama().astype(np.float64) * 1.35
    h, w = P.shape[:2]
    az, el = np.meshgrid(np.pi - (np.arange(w) + 0.5) / w * 2 * np.pi, ((np.arange(h) + 0.5) / h - 0.5) * np.pi)
    d = np.stack([np.cos(el) * np.cos(az), np.cos(el) * np.sin(az), np.sin(el)], -1)
    dw = np.cos(el) * (2 * np.pi / w) * (np.pi / h)
    def Y(d):
        x, y, z = d[..., 0], d[..., 1], d[..., 2]
        return np.stack([0.282095 * np.ones_like(x), 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)], -1)
    B = np.array([1.0] + [2 / 3] * 3 + [0.25] * 5)
    c = np.einsum("ijk,ijc,ij->kc", Y(d), P, dw) * B[:, None]
    s = Y(cielo.SOL_DIR[None])[0][:, None] * (SOL_E * np.pi)[None] * B[:, None]
    n = np.array([[1.0, 0, 0], [0, 0, 1], [-1, 0, 0]])
    print("  irradiancia/π hacia proa, arriba y popa:", (Y(n) @ c).round(2).tolist())
    return c.round(5).tolist(), s.round(5).tolist()


def pon_cielo(pq, calidad):
    V = cielo.vuelta()
    f = os.path.join(SAL, "cielo.webp")
    Image.fromarray(bytes_(cielo.pantalla(V))).save(f, quality=calidad, method=6)
    print(f"  cielo.webp: {V.shape[1]}×{V.shape[0]} · {os.path.getsize(f) / 1024:.0f} KB")
    # la bruma lejana sigue la fórmula del render al frente y toma el color del propio cielo al darse vuelta
    B, k = cielo.bruma_horizonte(256), V.shape[1] // 256
    az = np.pi - (np.arange(256) + 0.5) / 256 * 2 * np.pi
    i = int((0.012 - cielo.VUELTA[0]) / (cielo.VUELTA[1] - cielo.VUELTA[0]) * V.shape[0])
    F = V[i - 2 : i + 3].mean(0).reshape(256, k, 3).mean(1)
    m = np.hanning(17) / np.hanning(17).sum()
    F = np.stack([np.convolve(np.concatenate([F[-8:, c], F[:, c], F[:8, c]]), m, "valid") for c in range(3)], -1)
    lado = np.abs((az - cielo.EJE + np.pi) % (2 * np.pi) - np.pi)
    B = B + (F - B) * cielo.suavizar(0.55, 1.25, lado)[:, None]
    pq.pon("bruma", np.round(B * 16000).astype(np.int64))
    c, s = armonicos()
    pq.meta |= {"vuelta": cielo.VUELTA, "sol": [round(float(x), 6) for x in cielo.SOL_DIR], "solE": [round(float(x), 5) for x in SOL_E], "shC": c, "shS": s}


def pon_mar(pq, olas=64):
    """Las olas más fuertes de cada banda del mar; el visor las suma en vivo."""
    M = mar.Mar(10.0)
    n, filas, bandas = M.n, [], []
    f = np.fft.fftfreq(n) * n
    for L, lam, h, _, cx, cy, pend in M.bandas:
        ix, iy = np.meshgrid(f, f, indexing="ij")
        k = np.hypot(ix, iy) * 2 * np.pi / L
        e = np.abs(h) * k
        o = np.argsort(-e.ravel())[:olas]
        gana = np.sqrt((e**2).sum() / (e.ravel()[o] ** 2).sum())  # misma pendiente total con menos olas
        a = np.abs(h).ravel()[o] * gana
        filas.append(np.stack([ix.ravel()[o], iy.ravel()[o], np.round(a / a.max() * 4095), np.round(np.angle(h).ravel()[o] / (2 * np.pi) * 4096)], -1))
        bandas.append({"L": L, "lam": round(lam, 4), "a": round(float(a.max()), 7), "s": round(float(pend), 5)})
        print(f"    loseta {L:5.1f} m · {olas} olas llevan el {100 / gana**2:.0f} % de la energía")
    pq.pon("olas", np.concatenate(filas).astype(np.int64), False)
    pq.pon("casco", np.round(np.interp(np.linspace(M.px[0], M.px[-1], 64), M.px, M.py) * 1000).astype(np.int64))
    pq.meta |= {"mar": bandas, "olas": olas, "vel": M.vel, "eslora": [round(float(M.px[0]), 3), round(float(M.px[-1]), 3)]}


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--calidad", type=int, default=82)
    o = a.parse_args()
    os.makedirs(SAL, exist_ok=True)
    pq = Paquete()
    pon_barco(pq)
    pon_cabos(pq)
    pq.meta |= pon_atlas(o.calidad)
    pon_telas(pq, o.calidad)
    pon_cielo(pq, 90)
    pon_mar(pq)
    pq.guarda(os.path.join(SAL, "galeon.bin"))
