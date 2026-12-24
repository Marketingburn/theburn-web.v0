"""Herramientas de geometría: todo se arma con numpy y se pasa a Blender de una vez."""
import math

import numpy as np

try:
    import bpy
except ImportError:  # las velas se precalculan con el Python de Blender, sin abrir Blender
    bpy = None


def uni(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def suavizar(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def pchip(x, xk, yk):
    """Interpolación cúbica monótona (no se pasa de los puntos de control)."""
    x, xk, yk = np.asarray(x, float), np.asarray(xk, float), np.asarray(yk, float)
    h = np.diff(xk)
    d = np.diff(yk, axis=0) / (h if yk.ndim == 1 else h[:, None])
    m = np.zeros_like(yk)
    w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
    if yk.ndim > 1:
        w1, w2 = w1[:, None], w2[:, None]
    with np.errstate(divide="ignore", invalid="ignore"):
        hm = (w1 + w2) / (w1 / d[:-1] + w2 / d[1:])
    m[1:-1] = np.where(d[:-1] * d[1:] > 0, hm, 0)
    m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(xk, x, side="right") - 1, 0, len(xk) - 2)
    t = np.clip((x - xk[i]) / h[i], 0, 1)
    H = h[i]
    if yk.ndim > 1:
        t, H = t[..., None], H[..., None]
    t2, t3 = t * t, t * t * t
    return (2 * t3 - 3 * t2 + 1) * yk[i] + (t3 - 2 * t2 + t) * H * m[i] + (3 * t2 - 2 * t3) * yk[i + 1] + (t3 - t2) * H * m[i + 1]


class Malla:
    """Acumula piezas sueltas y las convierte en un solo objeto de Blender."""

    def __init__(self, nombre):
        self.nombre, self.n = nombre, 0
        self.v, self.uv, self.az, self.f = [], [], [], []

    def mete(self, pieza, mat, azar=None, suave=False):
        V, UV, F = pieza
        V = np.asarray(V, float).reshape(-1, 3)
        F = np.asarray(F, int)
        a = np.random.random() if azar is None else azar
        self.v.append(V)
        self.uv.append(np.asarray(UV, float).reshape(-1, 2))
        self.az.append(np.broadcast_to(np.asarray(a, float), (len(V),)))
        self.f.append((F + self.n, mat, suave))
        self.n += len(V)
        return self

    def objeto(self, materiales, padre=None, coleccion=None):
        V = np.concatenate(self.v).astype(np.float32)
        UV = np.concatenate(self.uv).astype(np.float32)
        AZ = np.concatenate(self.az).astype(np.float32)
        nombres = []
        for _, m, _ in self.f:
            if m not in nombres:
                nombres.append(m)
        loops, ini, mi, sm, pos = [], [], [], [], 0
        for F, m, s in self.f:
            k = F.shape[1]
            loops.append(F.ravel())
            ini.append(pos + np.arange(len(F)) * k)
            pos += F.size
            mi.append(np.full(len(F), nombres.index(m)))
            sm.append(np.full(len(F), bool(s)))
        loops = np.concatenate(loops).astype(np.int32)
        ini = np.concatenate(ini).astype(np.int32)
        me = bpy.data.meshes.new(self.nombre)
        me.vertices.add(len(V))
        me.vertices.foreach_set("co", V.ravel())
        me.loops.add(len(loops))
        me.loops.foreach_set("vertex_index", loops)
        me.polygons.add(len(ini))
        me.polygons.foreach_set("loop_start", ini)
        me.polygons.foreach_set("material_index", np.concatenate(mi).astype(np.int32))
        me.polygons.foreach_set("use_smooth", np.concatenate(sm))
        me.update(calc_edges=True)
        me.uv_layers.new(name="UV").data.foreach_set("uv", UV[loops].ravel())
        me.attributes.new("azar", "FLOAT", "POINT").data.foreach_set("value", AZ)
        for m in nombres:
            me.materials.append(materiales[m])
        ob = bpy.data.objects.new(self.nombre, me)
        (coleccion or bpy.context.scene.collection).objects.link(ob)
        if padre:
            ob.parent = padre
        return ob


def rejilla(P, UV=None, invertir=False, huecos=None):
    """Superficie a partir de una rejilla (n, m, 3)."""
    n, m = P.shape[:2]
    idx = np.arange(n * m).reshape(n, m)
    F = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1)
    if huecos is not None:
        F = F[~huecos]
    F = F.reshape(-1, 4)
    if invertir:
        F = F[:, ::-1]
    if UV is None:
        UV = np.stack(np.meshgrid(np.arange(n), np.arange(m), indexing="ij"), -1)
    return P.reshape(-1, 3), np.asarray(UV, float).reshape(-1, 2), F


def tubo(P, r, lados=8, tapas=True):
    P = np.asarray(P, float)
    k = len(P)
    r = np.broadcast_to(np.asarray(r, float), (k,))
    T = uni(np.gradient(P, axis=0))
    a = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0])
    n = uni(np.cross(T[0], a))
    Ns = [n]
    for i in range(1, k):
        n = uni(Ns[-1] - T[i] * np.dot(Ns[-1], T[i]))
        Ns.append(n)
    Ns = np.array(Ns)
    Bs = np.cross(T, Ns)
    ang = np.linspace(0, 2 * np.pi, lados + 1)
    G = P[:, None] + r[:, None, None] * (np.cos(ang)[None, :, None] * Ns[:, None] + np.sin(ang)[None, :, None] * Bs[:, None])
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    UV = np.stack(np.broadcast_arrays(ang[None] * max(r.mean(), 0.02), L[:, None]), -1)
    V, UV, F = rejilla(G, UV)
    if tapas:
        c0, c1, base = len(V), len(V) + 1, (k - 1) * (lados + 1)
        V = np.vstack([V, P[0], P[-1]])
        UV = np.vstack([UV, [0, 0], [0, L[-1]]])
        j = np.arange(lados)
        t0 = np.stack([j + 1, j, np.full(lados, c0)], -1)
        t1 = np.stack([base + j, base + j + 1, np.full(lados, c1)], -1)
        return (V, UV, F), (np.vstack([t0, t1]))
    return (V, UV, F), None


def mete_tubo(malla, P, r, mat, lados=8, tapas=True, azar=None):
    (V, UV, F), T = tubo(P, r, lados, tapas)
    a = np.random.random() if azar is None else azar
    base = malla.n
    malla.mete((V, UV, F), mat, a, True)
    if T is not None:
        malla.f.append((T + base, mat, False))


def cabos(A, B, r, caida=0.0, K=2, lados=4):
    """Muchos cabos a la vez: segmentos A→B con comba hacia abajo."""
    A, B = np.atleast_2d(np.asarray(A, float)), np.atleast_2d(np.asarray(B, float))
    n = len(A)
    r = np.broadcast_to(np.asarray(r, float), (n,))
    c = np.broadcast_to(np.asarray(caida, float), (n,))
    t = np.linspace(0, 1, K)
    P = A[:, None] + (B - A)[:, None] * t[None, :, None]
    P[..., 2] -= 4 * c[:, None] * (t * (1 - t))[None]
    d = uni(B - A)
    ref = np.where(np.abs(d[:, 2:3]) < 0.95, [[0, 0, 1.0]], [[1.0, 0, 0]])
    n1 = uni(np.cross(d, ref))
    n2 = np.cross(d, n1)
    ang = np.linspace(0, 2 * np.pi, lados + 1)
    G = P[:, :, None] + r[:, None, None, None] * (np.cos(ang)[None, None, :, None] * n1[:, None, None] + np.sin(ang)[None, None, :, None] * n2[:, None, None])
    L = np.linalg.norm(B - A, axis=1)
    UV = np.stack(np.broadcast_arrays(ang[None, None] * 0.03, L[:, None, None] * t[None, :, None]), -1)
    m = lados + 1
    idx = np.arange(n * K * m).reshape(n, K, m)
    F = np.stack([idx[:, :-1, :-1], idx[:, 1:, :-1], idx[:, 1:, 1:], idx[:, :-1, 1:]], -1).reshape(-1, 4)
    return G.reshape(-1, 3), UV.reshape(-1, 2), F


_CARAS = [(0, 1, 1, 2), (0, -1, 2, 1), (1, 1, 2, 0), (1, -1, 0, 2), (2, 1, 0, 1), (2, -1, 1, 0)]


def caja(c, h, R=None):
    """Caja de medias medidas h, con UV en metros; R tiene los ejes en columnas."""
    c, h = np.asarray(c, float), np.asarray(h, float)
    R = np.eye(3) if R is None else np.asarray(R, float)
    V, UV, F = [], [], []
    for k, (ax, s, a, b) in enumerate(_CARAS):
        for sa, sb in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = np.zeros(3)
            p[ax], p[a], p[b] = s * h[ax], sa * h[a], sb * h[b]
            V.append(c + R @ p)
            UV.append((sa * h[a], sb * h[b]) if h[a] >= h[b] else (sb * h[b], sa * h[a]))
        F.append([4 * k, 4 * k + 1, 4 * k + 2, 4 * k + 3])
    return np.array(V), np.array(UV), np.array(F)


def torno(perfil, lados=12, c=(0, 0, 0), R=None):
    """Sólido de revolución: perfil [(radio, z)] en torno al eje local Z."""
    pf = np.asarray(perfil, float)
    ang = np.linspace(0, 2 * np.pi, lados + 1)
    P = np.stack([pf[:, 0:1] * np.cos(ang), pf[:, 0:1] * np.sin(ang), np.broadcast_to(pf[:, 1:2], (len(pf), lados + 1))], -1)
    if R is not None:
        P = P @ np.asarray(R, float).T
    UV = np.stack(np.broadcast_arrays(ang[None] * max(pf[:, 0].max(), 0.02), pf[:, 1:2]), -1)
    return rejilla(P + np.asarray(c, float), UV, invertir=True)


def barrido(perfil, C, A1, A2, cerrado=True, tapas=True):
    """Moldura: perfil 2D (m, 2) llevado por la curva C con ejes A1 y A2. Aristas vivas."""
    pf, C = np.asarray(perfil, float), np.asarray(C, float)
    A1 = np.broadcast_to(np.asarray(A1, float), C.shape)
    A2 = np.broadcast_to(np.asarray(A2, float), C.shape)
    k, m = len(C), len(pf)
    P = C[:, None] + pf[None, :, 0, None] * A1[:, None] + pf[None, :, 1, None] * A2[:, None]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    V, UV, F, n = [], [], [], 0
    per = 0.0
    for j in range(m if cerrado else m - 1):
        q = (j + 1) % m
        w = np.linalg.norm(pf[q] - pf[j])
        V.append(np.stack([P[:, j], P[:, q]], 1).reshape(-1, 3))
        UV.append(np.stack([np.repeat(L, 2), np.tile([per, per + w], k)], -1))
        per += w
        i = np.arange(k - 1) * 2 + n
        F.append(np.stack([i, i + 1, i + 3, i + 2], -1))
        n += 2 * k
    if tapas and cerrado and m == 4:
        for e, orden in ((0, (0, 1, 2, 3)), (-1, (3, 2, 1, 0))):
            V.append(P[e][list(orden)])
            UV.append(pf[list(orden)])
            F.append(np.array([[n, n + 1, n + 2, n + 3]]))
            n += 4
    return np.concatenate(V), np.concatenate(UV), np.concatenate(F)


def esfera(c, r, R=None, n=8, m=12):
    r = np.broadcast_to(np.asarray(r, float), (3,))
    th = np.linspace(0, np.pi, n + 1)[:, None]
    ph = np.linspace(0, 2 * np.pi, m + 1)[None]
    P = np.stack([np.sin(th) * np.cos(ph) * r[0], np.sin(th) * np.sin(ph) * r[1], np.broadcast_to(np.cos(th) * r[2], (n + 1, m + 1))], -1)
    if R is not None:
        P = P @ np.asarray(R, float).T
    UV = np.stack(np.broadcast_arrays(ph * r[0], th * r[2]), -1)
    return rejilla(P + np.asarray(c, float), UV)


def rect(a0, a1, b0, b1, bisel=0.0):
    if not bisel:
        return np.array([(a0, b0), (a1, b0), (a1, b1), (a0, b1)], float)
    s = bisel
    return np.array([(a0, b0), (a1 - s, b0), (a1, b0 + s), (a1, b1 - s), (a1 - s, b1), (a0, b1)], float)


def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.0]])


def ejes(z, x=None):
    """Matriz con el eje local Z hacia `z` (y X lo más cerca posible de `x`)."""
    z = uni(z)
    x = np.array([0, 0, 1.0]) if x is None else np.asarray(x, float)
    if abs(np.dot(uni(x), z)) > 0.98:
        x = np.array([1.0, 0, 0])
    y = uni(np.cross(z, x))
    x = np.cross(y, z)
    return np.stack([x, y, z], -1)


def ruido2(n, octavas=6, base=4, semilla=0, persistencia=0.5, forma=None, estira=(1, 1)):
    """fBm periódico (se repite sin costura) en [0, 1], hecho en frecuencia."""
    rng = np.random.default_rng(semilla)
    h, w = forma or (n, n)
    fy = np.fft.fftfreq(h)[:, None] * h / estira[0]
    fx = np.fft.rfftfreq(w)[None] * w / estira[1]
    f = np.sqrt(fy**2 + fx**2)
    corte = base * 2 ** (octavas - 1)
    H = -math.log2(persistencia)
    amp = np.where((f >= base * 0.5) & (f <= corte * 2), np.maximum(f, 1e-6) ** (-(H + 1.0)), 0)
    esp = amp * np.exp(2j * np.pi * rng.random(amp.shape))
    r = np.fft.irfft2(esp, s=(h, w))
    lo, hi = np.percentile(r, [0.5, 99.5])
    return np.clip((r - lo) / (hi - lo), 0, 1).astype(np.float32)


def imagen(nombre, arr, espacio="sRGB"):
    """numpy (h, w, 3|4) en valores de pantalla → imagen de Blender. Fila 0 = abajo."""
    h, w = arr.shape[:2]
    if arr.ndim == 2:
        arr = np.repeat(arr[..., None], 3, -1)
    if arr.shape[2] == 3:
        arr = np.concatenate([arr, np.ones((h, w, 1), arr.dtype)], -1)
    im = bpy.data.images.new(nombre, w, h, alpha=True, float_buffer=espacio == "Linear Rec.709")
    im.colorspace_settings.name = espacio
    im.pixels.foreach_set(arr.astype(np.float32).ravel())
    im.update()
    im.pack()
    return im
