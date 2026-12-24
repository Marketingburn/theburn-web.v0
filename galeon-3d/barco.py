"""Galeón español de comienzos del siglo XVII, modelado por código.

Metros. Proa en +X, babor en +Y, línea de agua en z = 0.
El casco se define con (u, h): u = 0 en la popa y 1 en la roda; h = altura medida
sobre el arrufo, para que tablas, cintas y portas sigan la curva del barco.
"""
import math

import numpy as np

from formas import (Malla, barrido, cabos, caja, ejes, esfera, mete_tubo, pchip, rect, rejilla, rot_z, suavizar, torno, uni)

ESL = 34.5  # eslora de referencia para pasar metros a u
UK = np.array([0, 0.05, 0.12, 0.22, 0.36, 0.52, 0.68, 0.79, 0.87, 0.93, 0.972, 1.0])
HK = np.array([-2.2, 0, 1.4, 3.0, 5.2, 7.5, 10.5])
YK = np.array([
    [0.10, 0.35, 0.95, 2.20, 3.70, 4.15, 3.75, 2.90, 2.00, 1.15, 0.50, 0.10],
    [0.35, 1.25, 2.55, 4.00, 4.95, 5.15, 4.85, 4.10, 3.10, 2.00, 0.95, 0.14],
    [2.50, 3.25, 4.05, 4.85, 5.30, 5.40, 5.15, 4.60, 3.75, 2.65, 1.40, 0.16],
    [3.70, 4.05, 4.45, 4.90, 5.20, 5.28, 5.12, 4.72, 4.00, 2.95, 1.65, 0.18],
    [3.55, 3.75, 4.05, 4.35, 4.60, 4.70, 4.65, 4.40, 3.85, 2.95, 1.70, 0.20],
    [3.15, 3.30, 3.50, 3.75, 4.00, 4.10, 4.15, 4.00, 3.55, 2.75, 1.60, 0.20],
    [2.70, 2.80, 3.00, 3.30, 3.50, 3.60, 3.70, 3.60, 3.20, 2.50, 1.50, 0.20],
])
XS = np.array([-14.6, -15.3, -15.9, -17.0, -17.9, -18.7, -19.8])
XB = np.array([12.2, 14.4, 15.8, 16.7, 17.2, 17.5, 17.8])

_ug, _hg = np.linspace(0, 1, 801), np.linspace(-2.2, 10.5, 509)
_T = pchip(_hg, HK, np.stack([pchip(_ug, UK, f) for f in YK]))

# alturas (h) de cubiertas y regalas por tramo
TOLDILLA, ALCAZAR, COMBES, CASTILLO = (0.0, 0.13), (0.13, 0.37), (0.37, 0.69), (0.69, 0.93)
R_TOL, R_ALC, R_COM, R_CAS = 8.6, 6.4, 4.4, 6.2


def media_manga(u, h):
    a = np.clip(np.asarray(u, float), 0, 1) * 800
    b = (np.clip(np.asarray(h, float), -2.2, 10.5) + 2.2) / 12.7 * 508
    i, j = np.minimum(a.astype(int), 799), np.minimum(b.astype(int), 507)
    s, t = a - i, b - j
    return (_T[j, i] * (1 - s) + _T[j, i + 1] * s) * (1 - t) + (_T[j + 1, i] * (1 - s) + _T[j + 1, i + 1] * s) * t


def arrufo(u):
    u = np.asarray(u, float)
    return np.where(u < 0.45, 2.1 * np.abs((0.45 - u) / 0.45) ** 1.9, 1.3 * ((u - 0.45) / 0.55) ** 2)


def S(u, h, lado=1):
    """Punto del costado exterior."""
    u, h = np.broadcast_arrays(np.asarray(u, float), np.asarray(h, float))
    xs, xb = pchip(h, HK, XS), pchip(h, HK, XB)
    return np.stack([xs + (xb - xs) * u, lado * media_manga(u, h), h + arrufo(u) * suavizar(-0.3, 2.6, h)], -1)


def marco(u, h, lado=1):
    """Normal hacia afuera, tangente a proa y tangente hacia arriba."""
    u, h = np.broadcast_arrays(np.asarray(u, float), np.asarray(h, float))
    e = 2e-3
    tu = uni(S(np.minimum(u + e, 1), h, lado) - S(np.maximum(u - e, 0), h, lado))
    th = uni(S(u, h + 0.01, lado) - S(u, h - 0.01, lado))
    return uni(lado * np.cross(th, tu)), tu, th


# ---------------------------------------------------------------- casco
def _lineas(a, b, paso, extra=()):
    n = max(int(round((b - a) / paso)), 1)
    return np.unique(np.round(np.concatenate([np.linspace(a, b, n + 1), [e for e in extra if a < e < b]]), 6))


PORTAS = []
for _u in np.linspace(0.155, 0.835, 11):
    PORTAS.append((_u, 2.25, 0.43, 0.40))
for _u in (0.193, 0.262, 0.331, 0.432, 0.512, 0.592, 0.662, 0.735, 0.80):
    PORTAS.append((_u, 3.72, 0.36, 0.33))
for _u in (0.165, 0.23, 0.295):
    PORTAS.append((_u, 5.62, 0.29, 0.27))


def _panel(m, u0, u1, h0, h1, lado, mat, paso_u=0.0125, paso_h=0.3, grosor=0.0):
    ps = [p for p in PORTAS if u0 <= p[0] <= u1 and h0 <= p[1] <= h1]
    ul = _lineas(u0, u1, paso_u, [p[0] + s * p[2] / ESL for p in ps for s in (-1, 1)])
    hl = _lineas(h0, h1, paso_h, [p[1] + s * p[3] for p in ps for s in (-1, 1)])
    U, H = np.meshgrid(ul, hl, indexing="ij")
    P = S(U, H, lado)
    if grosor:
        P = P - marco(U, H, lado)[0] * grosor
    uc, hc = (ul[:-1] + ul[1:])[:, None] / 2, (hl[:-1] + hl[1:])[None] / 2
    hueco = np.zeros((len(ul) - 1, len(hl) - 1), bool)
    for p in ps:
        hueco |= (np.abs(uc - p[0]) < p[2] / ESL) & (np.abs(hc - p[1]) < p[3])
    m.mete(rejilla(P, np.stack([U * ESL, H], -1), invertir=(lado > 0) != bool(grosor), huecos=hueco), mat, 0.5, True)


def _cinta(m, h0, alto, sale, u0, u1, mat, lado, bisel=0.03, dentro=0.05, n=None):
    u = np.linspace(u0, u1, n or max(int((u1 - u0) * 110), 4))
    N, _, Th = marco(u, h0, lado)
    m.mete(barrido(rect(-dentro, sale, -alto / 2, alto / 2, bisel), S(u, h0, lado), N, Th), mat)


def _porta(m, p, lado):
    u, h, a, b = p
    N, Tu, Th = marco(u, h, lado)
    c = S(u, h, lado)
    q = np.array([S(u + su * a / ESL, h + sh * b, lado) for su, sh in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    d = q - N * 0.75
    for i in range(4):
        j = (i + 1) % 4
        m.mete((np.array([q[i], q[j], d[j], d[i]]), [[0, 0], [0.8, 0], [0.8, 0.75], [0, 0.75]], [[0, 1, 2, 3]]), "rojo", 0.4)
    m.mete((d, [[0, 0], [0.8, 0], [0.8, 0.8], [0, 0.8]], [[0, 1, 2, 3]]), "negro", 0.1)
    R = np.stack([Tu, Th, N], -1)
    for s in (-1, 1):
        m.mete(caja(c + Tu * s * (a + 0.05), (0.055, b + 0.1, 0.06), R), "madera_osc")
        m.mete(caja(c + Th * s * (b + 0.05), (a + 0.1, 0.055, 0.06), R), "madera_osc")
    if b > 0.3:  # tapa de la porta, abierta hacia arriba
        g = math.radians(14 + 9 * np.random.random())
        D = uni(N * math.cos(g) + np.array([0, 0, 1.0]) * math.sin(g))
        nr = uni(np.cross(Tu, D)) * (1 if lado > 0 else -1)
        nr = nr if nr[2] > 0 else -nr
        RT = np.stack([Tu, D, nr], -1)
        bis = c + Th * (b + 0.09) + N * 0.05
        m.mete(caja(bis + D * b, (a * 1.04, b * 1.04, 0.035), RT), "casco")
        m.mete(caja(bis + D * b - nr * 0.05, (a * 0.96, b * 0.96, 0.018), RT), "rojo")
    k = 1.0 if b > 0.38 else (0.85 if b > 0.3 else 0.62)
    eje = uni(N * [1, 1, 0.25])
    perfil = np.array([(0.15, -0.7), (0.135, 0.0), (0.115, 0.5), (0.105, 0.68), (0.145, 0.76), (0.145, 0.81), (0.07, 0.815), (0.065, 0.5)]) * k
    m.mete(torno(perfil, 12, c - Th * b * 0.25, ejes(eje)), "hierro", suave=True)


def _regala(m, u0, u1, h, lado, mat="madera_osc", ancho=0.34, alto=0.12):
    u = np.linspace(u0, u1, max(int((u1 - u0) * 90), 3))
    N, _, Th = marco(u, h, lado)
    m.mete(barrido(rect(0.12 - ancho, 0.12, 0, alto, 0.02), S(u, h, lado), N, [0, 0, 1.0]), mat)


def _faldon(m, ua, ub, ha, hb, lado, mat):
    """Bajada curva de una regala alta (ua, ha) a una baja (ub, hb)."""
    t = np.linspace(0, 1, 13)
    u = ua + (ub - ua) * t
    alto = hb + (ha - hb) * (1 - t) ** 1.8 * (1 - 0.12 * np.sin(np.pi * t))
    v = np.linspace(0, 1, 7)
    U = np.repeat(u[:, None], 7, 1)
    H = hb + (alto[:, None] - hb) * v[None]
    for g in (0, 0.16):
        P = S(U, H, lado) - (marco(U, H, lado)[0] * g if g else 0)
        m.mete(rejilla(P, np.stack([U * ESL, H], -1), invertir=(lado > 0) != bool(g)), mat, 0.5, True)
    C = S(u, alto, lado)
    N = marco(u, alto, lado)[0]
    T = uni(np.gradient(C, axis=0))
    up = uni(np.cross(N, T)) * lado * (1 if ub > ua else -1)
    up = np.where((up[:, 2:3] < 0), -up, up)
    m.mete(barrido(rect(-0.2, 0.12, 0, 0.13, 0.02), C, N, up), "madera_osc")
    m.mete(torno([(0.0, -0.2), (0.19, -0.2), (0.19, 0.2), (0.0, 0.2)], 12, C[-1] + [0, 0, 0.12], ejes(N[-1])), "oro_viejo", suave=False)


def casco(m):
    for lado in (1, -1):
        _panel(m, 0, 1, -2.2, R_COM, lado, "casco")
        _panel(m, *TOLDILLA, R_COM, R_TOL, lado, "pintura_lado")
        _panel(m, *ALCAZAR, R_COM, R_ALC, lado, "casco_alto")
        _panel(m, *CASTILLO, R_COM, R_CAS, lado, "casco_alto")
        # cara interior de las amuradas
        for (a, b), h0, h1 in ((TOLDILLA, 7.4, R_TOL), (ALCAZAR, 5.2, R_ALC), (COMBES, 2.9, R_COM), (CASTILLO, 5.0, R_CAS)):
            _panel(m, a, b, h0, h1, lado, "madera_osc", grosor=0.16)
        for p in PORTAS:
            _porta(m, p, lado)
        # cintas: refuerzos que recorren todo el costado
        for h, al, sa in ((1.05, 0.30, 0.16), (1.52, 0.24, 0.13), (2.98, 0.26, 0.15), (3.28, 0.10, 0.09)):
            _cinta(m, h, al, sa, 0.0, 0.995, "madera_osc", lado)
        _cinta(m, R_COM, 0.17, 0.13, 0.0, 0.985, "madera_osc", lado)
        _cinta(m, R_COM + 0.14, 0.06, 0.12, 0.0, 0.985, "oro_viejo", lado, 0)
        _cinta(m, 3.45, 0.06, 0.12, 0.0, 0.985, "oro_viejo", lado, 0)
        _cinta(m, 5.18, 0.10, 0.08, 0.0, 0.37, "madera_osc", lado, 0.01)
        _cinta(m, 6.02, 0.09, 0.08, 0.0, 0.37, "oro_viejo", lado, 0.01)
        _cinta(m, 5.2, 0.10, 0.08, 0.69, 0.93, "madera_osc", lado, 0.01)
        _cinta(m, 5.86, 0.07, 0.07, 0.69, 0.93, "oro_viejo", lado, 0.01)
        _cinta(m, 6.62, 0.12, 0.10, 0.0, 0.13, "oro_viejo", lado, 0.02)
        _cinta(m, 7.42, 0.08, 0.08, 0.0, 0.13, "oro_viejo", lado, 0.01)
        _cinta(m, 8.28, 0.09, 0.09, 0.0, 0.13, "oro_viejo", lado, 0.01)
        _regala(m, *TOLDILLA, R_TOL, lado)
        _regala(m, *ALCAZAR, R_ALC, lado)
        _regala(m, *COMBES, R_COM + 0.06, lado)
        _regala(m, *CASTILLO, R_CAS, lado)
        _regala(m, 0.93, 0.99, R_COM + 0.06, lado)
        _faldon(m, 0.13, 0.185, R_TOL, R_ALC, lado, "casco_alto")
        _faldon(m, 0.37, 0.435, R_ALC, R_COM, lado, "casco_alto")
        _faldon(m, 0.69, 0.635, R_CAS, R_COM, lado, "casco_alto")
        # ligazones verticales
        for u in np.concatenate([np.arange(0.145, 0.365, 0.0235), np.arange(0.70, 0.93, 0.0235)]):
            if min(abs(u - p[0]) * ESL - p[2] for p in PORTAS if p[1] > 3) < 0.12:
                hs = np.linspace(R_COM, 5.2, 4) if u > 0.6 or all(abs(u - p[0]) * ESL - p[2] > 0.1 for p in PORTAS if 3 < p[1] < 4) else None
            else:
                hs = np.linspace(3.3, R_ALC if u < 0.5 else R_CAS, 9)
            if hs is None:
                continue
            N, Tu, _ = marco(np.full(len(hs), u), hs, lado)
            m.mete(barrido(rect(-0.03, 0.09, -0.075, 0.075), S(u, hs, lado), N, Tu), "madera_osc")
        for u in (0.405, 0.472, 0.552, 0.627):  # defensas del combés
            hs = np.linspace(1.2, R_COM, 10)
            N, Tu, _ = marco(np.full(10, u), hs, lado)
            m.mete(barrido(rect(-0.03, 0.17, -0.10, 0.10, 0.03), S(u, hs, lado), N, Tu), "madera_osc")
        # barraganetes: cabezas de cuaderna sobre la regala
        for a, b, h in ((0.008, 0.125, R_TOL), (0.19, 0.36, R_ALC), (0.70, 0.925, R_CAS), (0.44, 0.63, R_COM + 0.06)):
            for u in np.arange(a, b, 0.0295):
                c = S(u, h, lado) + [0, -lado * 0.05, 0.27]
                m.mete(caja(c, (0.075, 0.075, 0.17)), "madera_osc")
                m.mete(caja(c + [0, 0, 0.19], (0.10, 0.10, 0.035)), "madera_osc")
    # cubiertas y mamparos
    s = np.linspace(-1, 1, 13)
    for (a, b), h in ((TOLDILLA, 7.5), (ALCAZAR, 5.3), ((0.30, 0.76), 3.0), (CASTILLO, 5.1), ((0.93, 0.99), 3.9)):
        u = np.linspace(a, b, 20)
        P = S(u[:, None], np.full((20, 13), h)) * np.stack([np.ones(13), s * 0.985, np.ones(13)], -1)[None]
        P[..., 2] += 0.12 * (1 - s**2)
        m.mete(rejilla(P, np.stack(np.broadcast_arrays(u[:, None] * ESL, s * 4.5), -1)), "cubierta", 0.5, True)
    for u, h0, h1 in ((0.13, 5.3, 7.6), (0.37, 3.0, 5.4), (0.69, 3.0, 5.2), (0.93, 3.9, 6.2)):
        hs = np.linspace(h0, h1, 6)
        P = S(u, hs[None].repeat(13, 0)) * np.stack([np.ones(13), s * 0.99, np.ones(13)], -1)[:, None]
        m.mete(rejilla(P, np.stack(np.broadcast_arrays(s[:, None] * 4.5, hs), -1)), "casco_alto", 0.5)
        for y in np.linspace(-0.8, 0.8, 7):
            p = S(u, (h0 + h1) / 2) * [1, y, 1]
            m.mete(caja(p, (0.10, 0.09, (h1 - h0) / 2)), "madera_osc")
        # balaustrada del borde de cada castillo
        p0, p1 = S(u, h1, 1), S(u, h1, -1)
        for y in np.linspace(-0.94, 0.94, 21):
            m.mete(torno([(0.03, 0), (0.05, 0.1), (0.085, 0.3), (0.04, 0.6), (0.06, 0.85)], 8, p0 * [1, y, 1]), "madera_osc", suave=True)
        m.mete(caja((p0 + p1) / 2 + [0, 0, 0.9], (0.09, p0[1] * 0.98, 0.06)), "madera_osc")
    # pala del timón y codaste
    zs = np.linspace(-3.5, 3.5, 14)
    x0 = np.interp(zs, [-3.5, 0, 1.4, 2.9, 3.5], [-14.2, -15.25, -15.85, -16.75, -17.1])
    x1 = x0 - np.interp(zs, [-3.5, 0.6, 2.0, 3.5], [1.7, 1.35, 0.72, 0.34])  # la pala se angosta hacia la caña
    P = np.stack([np.stack([a, np.full(14, q), zs], -1) for a, q in ((x0 - 0.12, 0.16), (x1, 0.10), (x1, -0.10), (x0 - 0.12, -0.16), (x0 - 0.12, 0.16))], 1)
    m.mete(rejilla(P, np.stack(np.broadcast_arrays(zs[:, None], np.linspace(0, 2.6, 5)), -1), invertir=True), "madera_osc")
    m.mete(barrido(rect(-0.2, 0.2, -0.2, 0.2), np.stack([x0 + 0.05, 0 * zs, zs], -1), [-1, 0, 0], [0, 1, 0]), "madera_osc")
    for z in (-0.2, 0.7, 1.6, 2.5):
        lg = np.interp(z, [-0.2, 0.7, 1.6, 2.5], [0.62, 0.60, 0.42, 0.28])
        m.mete(caja([np.interp(z, zs, x0) - lg + 0.12, 0, z], (lg, 0.19, 0.05)), "hierro")


# ---------------------------------------------------------------- popa
def popa(s, h, off=0.0):
    """Punto del espejo: s en [-1, 1] de estribor a babor, h de altura, off hacia afuera."""
    s, h = np.broadcast_arrays(np.asarray(s, float), np.asarray(h, float))
    p = S(0.0, h)
    curva = 0.35 * (1 - s * s) * suavizar(1.5, 4, h)
    return np.stack([p[..., 0] - curva - off, p[..., 1] * s, p[..., 2] + 0.26 * (1 - s * s) * suavizar(2.6, 6, h)], -1)


def contorno(h, lat, pop, ua, n_lado=16, n_popa=25):
    """Recorrido de una galería: babor → popa → estribor. Devuelve puntos y direcciones hacia afuera."""
    u = np.linspace(ua, 0, n_lado)
    r = suavizar(ua, ua * 0.86, u)[:, None]
    N = marco(u, h)[0] * [1, 1, 0]
    N = uni(N)
    lado = S(u, h) + N * lat * r
    esq = lado[-1] + [-pop, 0, 0]
    s = np.linspace(0.96, -0.96, n_popa)
    atr = popa(s, h, pop)
    e2 = esq * [1, -1, 1]
    C = np.vstack([lado, esq[None], atr, e2[None], (lado * [1, -1, 1])[::-1]])
    dn = np.array([-1.0, 0, 0])
    A = np.vstack([N, uni(N[-1] + dn)[None] * 1.3, np.tile(dn, (n_popa, 1)), (uni(N[-1] + dn) * [1, -1, 1])[None] * 1.3, (N * [1, -1, 1])[::-1]])
    return C, A


def _a_lo_largo(C, A, paso, borde=0.25):
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    n = max(int(round((L[-1] - 2 * borde) / paso)), 1)
    q = np.linspace(borde, L[-1] - borde, n + 1)
    f = lambda M: np.stack([np.interp(q, L, M[:, k]) for k in range(3)], -1)
    return f(C), uni(f(A))


COLUMNA = [(0.09, 0), (0.09, 0.05), (0.05, 0.09), (0.075, 0.22), (0.085, 0.34), (0.055, 0.62), (0.045, 0.80), (0.08, 0.86), (0.055, 0.90), (0.10, 0.96), (0.10, 1.0)]


def _galeria(m, h, lat, pop, ua, techo, parapeto=0.82, columnas=True):
    Z = [0, 0, 1.0]
    C, A = contorno(h, lat, pop, ua)
    m.mete(barrido(rect(-1.0, 0.10, -0.10, 0.06), C, A, Z), "madera_osc")
    m.mete(barrido(rect(-0.1, 0.17, -0.06, 0.03, 0.02), C, A, Z), "oro")
    m.mete(barrido(rect(-0.1, 0.06, -0.24, -0.10), C, A, Z), "oro_viejo")
    m.mete(barrido(rect(-0.03, 0.04, 0.06, parapeto), C, A, Z), "friso")
    m.mete(barrido(rect(-0.07, 0.12, parapeto, parapeto + 0.10, 0.02), C, A, Z), "oro")
    m.mete(barrido(rect(0.03, 0.075, 0.10, 0.15), C, A, Z), "oro")
    Q, D = _a_lo_largo(C, A, 1.12)
    for q, d in zip(Q, D):
        R = np.stack([d, np.cross(Z, d), Z], -1)
        m.mete(caja(q + d * 0.045 + [0, 0, parapeto / 2 + 0.03], (0.05, 0.07, parapeto / 2 - 0.05), R), "oro")
        m.mete(esfera(q + d * 0.10 + [0, 0, parapeto * 0.62], (0.05, 0.075, 0.1), R, 5, 8), "oro", suave=True)
        if columnas:
            alto = techo - h - parapeto - 0.10
            m.mete(torno(np.array(COLUMNA) * [1.15, alto], 10, q + [0, 0, parapeto + 0.10]), "oro", suave=True)
    if columnas:  # cenefa bajo el techo
        C2, A2 = contorno(techo, lat, pop, ua)
        m.mete(barrido(rect(-0.05, 0.05, -0.24, 0.0), C2, A2, Z), "friso")
        m.mete(barrido(rect(-0.02, 0.09, -0.29, -0.23), C2, A2, Z), "oro")
    return Q, D


def _ventana(m, c, T, U, N, a, b, arco=True):
    """Ventana con luz: marco dorado, vidrio y cuarterones."""
    R = np.stack([T, U, N], -1)
    m.mete(caja(c + N * 0.01, (a, b, 0.02), R), "vidrio", 0.3 + 0.6 * np.random.random())
    for s in (-1, 1):
        m.mete(caja(c + T * s * (a + 0.05) + N * 0.05, (0.055, b + 0.1, 0.07), R), "oro_viejo")
        m.mete(caja(c + U * s * (b + 0.05) + N * 0.05, (a + 0.12, 0.055, 0.08), R), "oro_viejo")
    for k in (-1 / 3, 1 / 3):
        m.mete(caja(c + T * a * k + N * 0.035, (0.016, b, 0.016), R), "madera_osc")
    for k in (-0.6, -0.2, 0.2, 0.6):
        m.mete(caja(c + U * b * k + N * 0.035, (a, 0.014, 0.016), R), "madera_osc")
    if arco:
        t = np.linspace(0, np.pi, 11)
        C = c + U * (b + 0.10) + np.outer(np.cos(t) * (a + 0.12), T) + np.outer(np.sin(t) * 0.26, U) + N * 0.05
        mete_tubo(m, C, 0.05, "oro", 6)
        m.mete(esfera(c + U * (b + 0.24) + N * 0.07, (0.12, 0.10, 0.06), R, 5, 8), "oro", suave=True)


def _espiral(m, c, T, U, N, r, vueltas, giro, sentido, grosor, mat="oro"):
    t = np.linspace(0, 1, 34)
    a = giro + sentido * t * vueltas * 2 * np.pi
    rr = r * (1 - t) ** 0.8 + 0.02
    C = c + np.outer(rr * np.cos(a), T) + np.outer(rr * np.sin(a), U)
    mete_tubo(m, C, grosor * (1 - 0.55 * t), mat, 6)
    m.mete(esfera(C[-1], grosor * 1.5, None, 5, 8), mat, suave=True)


def _farol(m, c, k=1.0):
    c = np.asarray(c, float)
    m.mete(torno(np.array([(0.05, -0.75), (0.06, -0.45), (0.13, -0.38), (0.05, -0.28), (0.07, -0.12), (0.20, -0.05), (0.26, 0.0)]) * k, 10, c), "hierro", suave=True)
    m.mete(torno(np.array([(0.22, 0.02), (0.37, 0.72)]) * k, 8, c), "farol", 0.9)
    for a in np.arange(8) * np.pi / 4:
        d = np.array([np.cos(a), np.sin(a), 0])
        mete_tubo(m, [c + d * 0.24 * k, c + d * 0.385 * k + [0, 0, 0.72 * k]], 0.02 * k, "hierro", 5)
    for z, r in ((0.0, 0.265), (0.36, 0.335), (0.73, 0.405)):
        m.mete(torno(np.array([(r - 0.03, z - 0.03), (r + 0.02, z - 0.02), (r + 0.02, z + 0.03), (r - 0.03, z + 0.03)]) * k, 8, c), "oro_viejo")
    m.mete(torno(np.array([(0.45, 0.74), (0.42, 0.82), (0.30, 0.98), (0.16, 1.08), (0.13, 1.16), (0.18, 1.19), (0.15, 1.25), (0.05, 1.32), (0.075, 1.40), (0.03, 1.48), (0.0, 1.58)]) * k, 12, c), "hierro", suave=True)


def espejo_de_popa(m):
    s = np.linspace(-1, 1, 25)
    Z, X = np.array([0, 0, 1.0]), np.array([1.0, 0, 0])
    N, T = -X, np.array([0, 1.0, 0])
    # parte baja, con la bovedilla que sale hacia afuera
    hs = np.concatenate([np.linspace(-2.2, 2.8, 16), np.linspace(3.0, 3.8, 7)])
    off = np.where(hs > 2.8, 0.62 * suavizar(2.8, 3.9, hs) ** 0.8, 0)
    P = popa(s[:, None], hs[None], off[None])
    m.mete(rejilla(P, np.stack(np.broadcast_arrays(s[:, None] * 4, hs), -1)), "pintura", 0.5, True)
    hs = np.linspace(3.7, 8.7, 22)
    m.mete(rejilla(popa(s[:, None], hs[None], 0.05), np.stack(np.broadcast_arrays(s[:, None] * 3.5, hs), -1)), "pintura", 0.5, True)
    for h, o, al, mat in ((1.5, 0.1, 0.26, "madera_osc"), (2.82, 0.13, 0.22, "oro_viejo"), (3.42, 0.42, 0.08, "oro")):
        q = popa(np.linspace(-1, 1, 25), h, 0)
        m.mete(barrido(rect(-0.1, o, -al / 2, al / 2, 0.02), q, N, Z), mat)
    for y in (-0.52, 0.52):  # portas de guardatimón
        c = popa(y, 2.22)
        R = np.stack([T, Z, N], -1)
        m.mete(caja(c + N * 0.02, (0.40, 0.36, 0.03), R), "negro", 0)
        for q in (-1, 1):
            m.mete(caja(c + T * q * 0.45 + N * 0.05, (0.06, 0.46, 0.06), R), "oro_viejo")
            m.mete(caja(c + Z * q * 0.41 + N * 0.05, (0.50, 0.06, 0.06), R), "oro_viejo")
        m.mete(torno([(0.14, -0.6), (0.12, 0.2), (0.10, 0.6), (0.14, 0.7), (0.14, 0.75), (0.06, 0.755)], 12, c - Z * 0.08, ejes(N)), "hierro", suave=True)
    # ménsulas bajo la galería
    for y in np.linspace(-0.92, 0.92, 8):
        h = np.array([2.75, 3.0, 3.3, 3.55, 3.75])
        o = np.array([0.06, 0.16, 0.42, 0.72, 1.0])
        q = popa(y, h, o)
        m.mete(barrido(rect(-0.10, 0.10, -0.09, 0.09, 0.02), q, N, T), "oro")
        _espiral(m, popa(y, 3.62, 0.98), N, Z, T, 0.16, 1.4, 0, 1, 0.035)
    # galerías
    for k, (h, lat, ua) in enumerate(((3.62, 0.62, 0.094), (3.40, 0.44, 0.085), (3.16, 0.27, 0.074), (2.90, 0.14, 0.062))):
        C, A = contorno(h, lat, 0.1, ua)
        m.mete(barrido(rect(-0.4, 0.05, -0.12, 0.10, 0.03), C, A, Z), "oro_viejo" if k % 2 else "madera_osc")
    _galeria(m, 3.86, 0.80, 1.02, 0.100, 5.98)
    _galeria(m, 6.12, 0.62, 0.74, 0.066, 8.30)
    C, A = contorno(8.42, 0.62, 0.74, 0.066)
    m.mete(barrido(rect(-1.0, 0.16, -0.10, 0.06, 0.02), C, A, Z), "madera_osc")
    m.mete(barrido(rect(-0.1, 0.22, 0.05, 0.12, 0.02), C, A, Z), "oro")
    Q, _ = _a_lo_largo(C, A, 1.12)
    for q in Q:
        m.mete(torno([(0.09, 0.1), (0.05, 0.2), (0.11, 0.33), (0.07, 0.45), (0.02, 0.55), (0.05, 0.62), (0.0, 0.68)], 8, q), "oro", suave=True)
    for y in (-0.74, -0.37, 0.0, 0.37, 0.74):
        _ventana(m, popa(y, 5.02, 0.06), T, Z, N, 0.36, 0.60)
    for y in (-0.66, 0.0, 0.66):
        _ventana(m, popa(y, 7.28, 0.06), T, Z, N, 0.36, 0.56)
    for y in (-0.92, -0.555, -0.185, 0.185, 0.555, 0.92):
        q = popa(y, 4.1, 0.12)
        m.mete(torno(np.array(COLUMNA) * [1.5, 1.8], 10, q), "oro", suave=True)
    for y in (-0.92, -0.36, 0.36, 0.92):
        m.mete(torno(np.array(COLUMNA) * [1.5, 1.9], 10, popa(y, 6.25, 0.12)), "oro", suave=True)
    for lado in (1, -1):
        for u, h in ((0.022, 5.05), (0.060, 5.05), (0.024, 7.2)):
            n, t, up = marco(u, h, lado)
            _ventana(m, S(u, h, lado), t, up, n, 0.33, 0.55)
        # pilastra dorada en la arista
        hs = np.linspace(2.9, 9.0, 14)
        q = popa(lado * 0.99, hs, 0.02)
        m.mete(barrido(rect(-0.16, 0.14, -0.16, 0.16, 0.03), q, N, T), "oro_viejo")
    # coronamiento
    sc = np.linspace(-1, 1, 61)
    a = np.abs(sc)
    tope = 9.20 + 1.32 * (1 - a**2.3) + 0.20 * np.exp(-((a - 0.99) / 0.05) ** 2)
    v = np.linspace(0, 1, 14)
    H = 8.45 + (tope[:, None] - 8.45) * v[None]
    for o, inv in ((0.10, False), (-0.16, True)):
        m.mete(rejilla(popa(sc[:, None], H, o), np.stack([np.repeat(sc[:, None] * 3.2, 14, 1), H], -1), invertir=inv), "pintura", 0.5, True)
    q = popa(sc, tope, 0)
    t = uni(np.gradient(q, axis=0))
    up = uni(np.cross(t, -X) * 1.0)
    up = np.where(up[:, 2:3] < 0, -up, up)
    m.mete(barrido(rect(-0.24, 0.20, -0.06, 0.10, 0.03), q, N, up), "oro")
    q2 = popa(sc[3:-3], tope[3:-3] - 0.22, 0.1)
    m.mete(barrido(rect(-0.05, 0.06, -0.03, 0.03), q2, N, up[3:-3]), "oro")
    # medallón y follaje
    c = popa(0, 9.60, 0.14)
    for r, g in ((0.74, 0.09), (0.55, 0.05)):
        t = np.linspace(0, 2 * np.pi, 41)
        mete_tubo(m, c + np.outer(np.cos(t) * r * 0.86, T) + np.outer(np.sin(t) * r, Z), g, "oro", 8, False)
    m.mete(esfera(c, (0.10, 0.46, 0.55), None, 8, 16), "rojo", suave=True)
    for g in (math.pi / 4, -math.pi / 4):
        d = T * math.cos(g) + Z * math.sin(g)
        m.mete(caja(c + N * 0.10, (0.46, 0.07, 0.03), np.stack([d, np.cross(N, d), N], -1)), "oro")
    for k in range(9):
        a = math.pi * (0.18 + 0.64 * k / 8)
        m.mete(esfera(c + T * math.cos(a) * 0.62 + Z * (0.62 * math.sin(a) + 0.42) + N * 0.05, (0.07, 0.07, 0.14), None, 5, 8), "oro", suave=True)
    for lado in (1, -1):
        for dy, dz, r, g in ((1.18, -0.28, 0.40, 0.0), (1.78, -0.42, 0.32, 0.6), (2.28, -0.55, 0.22, 1.2), (1.00, 0.36, 0.22, 2.0), (1.50, 0.16, 0.20, 0.4), (2.02, 0.02, 0.15, 0.9)):
            _espiral(m, c + T * lado * dy + Z * dz + N * 0.02, T * lado, Z, N, r, 1.6, math.pi * 0.8 + g, -1, 0.055)
        for k in range(7):
            q = popa(lado * (0.30 + 0.095 * k), 8.72, 0.14)
            m.mete(esfera(q, (0.05, 0.10, 0.07), None, 5, 8), "oro", suave=True)
        # perillas en los extremos
        q = popa(lado * 0.985, 9.42, 0)
        m.mete(torno([(0.16, 0), (0.16, 0.12), (0.08, 0.18), (0.17, 0.40), (0.12, 0.58), (0.04, 0.72), (0.08, 0.82), (0.0, 0.95)], 10, q), "oro", suave=True)
        _farol(m, popa(lado * 0.56, 11.25, 0.02), 1.32)
    m.mete(torno(np.array([(0.34, 0.0), (0.36, 0.08), (0.18, 0.16), (0.30, 0.34), (0.40, 0.62), (0.33, 0.70), (0.20, 0.72), (0.12, 0.90), (0.17, 1.02), (0.05, 1.12), (0.0, 1.45)]), 12, popa(0, 10.50, 0.0)), "oro", suave=True)


# ---------------------------------------------------------------- proa
def proa(m):
    # tajamar y beque: terminan antes de la cebadera, que cuelga por delante del mascarón
    xa = np.linspace(0, 1, 18)
    x = 14.3 + 6.9 * xa
    zb = np.interp(xa, [0, 0.12, 0.3, 0.5, 0.75, 1], [-1.2, 0.6, 2.4, 4.1, 5.9, 7.7])
    zt = np.interp(xa, [0, 0.2, 0.45, 0.7, 1], [4.6, 4.8, 5.5, 6.6, 8.5])
    v = np.linspace(0, 1, 8)
    for y, inv in ((0.17, True), (-0.17, False)):
        P = np.stack([np.repeat(x[:, None], 8, 1), np.full((18, 8), y), zb[:, None] + (zt - zb)[:, None] * v[None]], -1)
        m.mete(rejilla(P, P[..., [0, 2]], invertir=inv), "madera_osc", 0.4)
    for z in (zb, zt):
        m.mete(barrido(rect(-0.09, 0.09, -0.24, 0.24), np.stack([x, 0 * x, z], -1), [0, 0, 1.0], [0, 1.0, 0]), "madera_osc")
    t = np.linspace(0, 1, 20)
    for lado in (1, -1):
        riel = []
        for k, (h0, dz) in enumerate(((5.55, 0.0), (4.75, -0.55), (3.85, -1.15))):
            a, b = S(0.945, h0 - 0.25, lado), np.array([20.8, lado * 0.22, 8.55 + dz * 0.75])
            med = (a + b) / 2 + [0.2, lado * (0.55 - 0.12 * k), -0.95 - 0.12 * k]
            C = np.outer((1 - t) ** 2, a) + np.outer(2 * t * (1 - t), med) + np.outer(t**2, b)
            riel.append(C)
            T = uni(np.gradient(C, axis=0))
            m.mete(barrido(rect(-0.07, 0.09, -0.11, 0.11, 0.02), C, uni(np.cross(T, [0, 0, 1.0])) * lado * -1 * -1, [0, 0, 1.0]), "oro_viejo" if k == 0 else "madera_osc")
        for i in range(2, 19, 2):
            mete_tubo(m, [riel[0][i], riel[1][i], riel[2][i]], 0.055, "madera_osc", 6)
        # enjaretado del beque
        P = np.stack([riel[0] * [1, 0.98, 1] - [0, 0, 0.15], riel[0] * [1, 0.05, 1] - [0, 0, 0.1]], 1)
        m.mete(rejilla(P), "cubierta", 0.4)
    # mascarón: león rampante dorado
    for c, r, g in (((21.5, 0, 8.35), (0.85, 0.30, 0.38), 0.5), ((22.05, 0, 9.05), (0.42, 0.36, 0.42), 0.3), ((22.35, 0, 9.12), (0.28, 0.17, 0.17), 0.1), ((21.75, 0, 8.85), (0.46, 0.44, 0.46), 0.9)):
        cg, sg = math.cos(-g), math.sin(-g)
        m.mete(esfera(c, r, np.array([[cg, 0, sg], [0, 1, 0], [-sg, 0, cg]]), 8, 12), "oro", suave=True)
    for lado in (1, -1):
        mete_tubo(m, [[21.8, lado * 0.22, 8.45], [22.3, lado * 0.28, 8.35], [22.55, lado * 0.24, 8.6]], 0.09, "oro", 6)
        # serviola y ancla
        a = S(0.90, 5.6, lado)
        n = marco(0.90, 4.4, lado)[0] * [1, 1, 0]
        b = a + n * 1.5 + [0, 0, 0.35]
        mete_tubo(m, [a - n * 0.5, b], 0.14, "madera_osc", 6)
        c = b + [0, 0, -2.6]
        mete_tubo(m, [b + [0, 0, -0.5], c - [0, 0, 1.3]], 0.09, "hierro", 8)
        d = uni([0.8, lado * 0.45, 0])
        t2 = np.linspace(-1, 1, 11)
        mete_tubo(m, c - [0, 0, 1.3] + np.outer(t2 * 1.0, d) + np.outer(t2**2 * 0.7, [0, 0, 1.0]), 0.085, "hierro", 8)
        m.mete(caja(b + [0, 0, -0.85], (1.25, 0.11, 0.13), np.stack([uni(np.cross(d, [0, 0, 1.0])), d, [0, 0, 1.0]], -1)), "madera_osc")
        mete_tubo(m, [b, b + [0, 0, -0.55]], 0.05, "cabo", 6)


# ---------------------------------------------------------------- arboladura
class Palo:
    def __init__(self, x, caida, cofa, calces, tope, perilla, r, adel=0.62):
        self.x, self.caida, self.cofa, self.calces, self.tope, self.perilla, self.r, self.adel = x, caida, cofa, calces, tope, perilla, r, adel

    def p(self, z, mastelero=False):
        z = np.asarray(z, float)
        return np.stack([self.x + self.caida * (z - 3) + (self.adel if mastelero else 0), 0 * z, z], -1)


PALOS = {
    "mayor": Palo(-1.0, -0.028, 24.6, 27.0, 36.2, 42.0, 0.48),
    "trinquete": Palo(10.3, 0.0, 21.3, 23.5, 31.8, 37.4, 0.43),
    "mesana": Palo(-12.0, -0.045, 18.8, 20.6, 26.6, 31.8, 0.34, 0.48),
}
BAUPRES = (np.array([12.2, 0, 5.4]), np.array([27.4, 0, 13.6]))


def baupres(t):
    return BAUPRES[0] + (BAUPRES[1] - BAUPRES[0]) * np.asarray(t, float)[..., None]


def _cofa(m, c, r, k=1.0):
    pf = np.array([(0.45, -0.75), (0.62, -0.60), (r * 0.62, -0.36), (r * 0.92, -0.10), (r, -0.04), (r, 0.06), (r - 0.10, 0.06), (0.3, 0.04)])
    m.mete(torno(pf, 24, c), "madera_osc", suave=False)
    for a in np.arange(20) * np.pi / 10:
        d = np.array([np.cos(a), np.sin(a), 0])
        m.mete(torno([(0.03, 0), (0.05, 0.2), (0.075, 0.4), (0.04, 0.7), (0.05, 0.95 * k)], 7, c + d * (r - 0.02) + [0, 0, 0.05]), "madera_osc", suave=True)
    for z, g in ((1.0 * k, 0.07), (0.52, 0.035)):
        m.mete(torno([(r - 0.10, z - g), (r + 0.06, z - g), (r + 0.06, z + g), (r - 0.10, z + g), (r - 0.10, z - g)], 24, c), "madera_osc")


def arboladura(m):
    for nombre, P in PALOS.items():
        z = np.linspace(1.5, P.calces, 14)
        mete_tubo(m, P.p(z), P.r * np.interp(z, [1.5, 8, P.calces], [1.0, 1.0, 0.72]), "palo", 16)
        for zz in np.arange(9.0 if nombre != "mesana" else 10.4, P.cofa - 1.8, 1.9):  # reatas
            m.mete(torno([(P.r * 0.9, -0.17), (P.r * 1.04 + 0.01, -0.14), (P.r * 1.04 + 0.01, 0.14), (P.r * 0.9, 0.17)], 16, P.p(zz)), "cabo", suave=True)
        _cofa(m, P.p(P.cofa) + [P.adel * 0.4, 0, 0], 1.95 if nombre == "mayor" else (1.75 if nombre == "trinquete" else 1.45))
        z = np.linspace(P.cofa - 0.6, P.tope, 10)
        rm = P.r * 0.60
        mete_tubo(m, P.p(z, True), np.interp(z, [P.cofa, P.tope], [rm, rm * 0.60]), "palo", 12)
        m.mete(caja(P.p(P.calces) + [P.adel / 2, 0, 0.05], (P.adel * 0.5 + 0.42, 0.34, 0.17)), "madera_osc")
        m.mete(caja(P.p(P.tope, True) + [0.12, 0, 0.0], (0.42, 0.24, 0.12)), "madera_osc")
        m.mete(caja(P.p(P.tope - 1.1, True) + [0.05, 0, 0.0], (0.62, 0.62, 0.06)), "madera_osc")
        z = np.linspace(P.tope - 1.3, P.perilla, 6)
        mete_tubo(m, P.p(z, True) + [0.26, 0, 0], np.interp(z, [P.tope, P.perilla], [rm * 0.42, rm * 0.22]), "palo", 10)
        m.mete(torno([(0.0, -0.1), (0.13, -0.08), (0.15, 0.02), (0.10, 0.12), (0.05, 0.18), (0.0, 0.3)], 10, P.p(P.perilla, True) + [0.26, 0, 0]), "oro", suave=True)
    t = np.linspace(-0.05, 1, 12)
    mete_tubo(m, baupres(t), np.interp(t, [0, 1], [0.40, 0.19]), "palo", 14)
    # palo de sobrecebadera, en el extremo del bauprés
    c = baupres(np.array(0.965))
    mete_tubo(m, [c + [0, 0, 0.1], c + [0, 0, 3], c + [0, 0, 7.4]], [0.13, 0.11, 0.05], "palo", 10)
    _cofa(m, c + [0, 0, 0.75], 0.80, 0.8)


# vergas: (palo, altura, media longitud, braceo en grados, radio, sobre mastelero)
BR = 30.0
VERGAS = {
    "mayor": ("mayor", 23.4, 12.1, BR, 0.29, False),
    "gavia": ("mayor", 34.9, 6.5, BR + 1, 0.18, True),
    "trinquete": ("trinquete", 20.2, 10.2, BR + 2, 0.25, False),
    "velacho": ("trinquete", 30.6, 5.6, BR + 3, 0.16, True),
    "seca": ("mesana", 17.8, 5.6, BR - 3, 0.15, False),
    "sobremesana": ("mesana", 25.4, 4.1, BR - 1, 0.12, True),
}


def direccion(beta):
    b = math.radians(beta)
    return np.array([math.sin(b), math.cos(b), 0]), np.array([math.cos(b), -math.sin(b), 0])


def verga_eje(nombre):
    """Centro de la verga, dirección hacia babor y dirección hacia proa (sotavento)."""
    palo, z, med, beta, r, alto = VERGAS[nombre]
    P = PALOS[palo]
    d, f = direccion(beta)
    rm = P.r * (0.6 if alto else 0.85)
    return P.p(z, alto) + f * (rm + r + 0.08), d, f


def _verga(m, c, d, med, r):
    t = np.linspace(-1, 1, 15)
    mete_tubo(m, c + np.outer(t * med, d), r * (1 - 0.55 * np.abs(t) ** 1.6), "palo", 12)
    for k in (-0.92, 0.92):
        m.mete(torno([(r * 0.55, -0.1), (r * 0.62, 0.1)], 10, c + d * med * k, ejes(d)), "cabo", suave=True)
    for k in np.linspace(-0.62, 0.62, 5):
        m.mete(torno([(r, -0.14), (r * 1.08, -0.1), (r * 1.08, 0.1), (r, 0.14)], 12, c + d * med * k, ejes(d)), "cabo", suave=True)


CEBADERA = (0.70, 5.9, BR + 2)       # posición en el bauprés, media longitud, braceo
SOBRECEBADERA = (5.6, 2.7, BR + 4)   # altura sobre el extremo, media longitud, braceo
LATINA = (16.0, 50.0, 9.0, 8.4, 11)  # z de cruce, ángulo, largo del car, largo de la pena, braceo


def latina_eje():
    z, ang, car, pena, br = LATINA
    P = PALOS["mesana"]
    a, b = math.radians(ang), math.radians(br)
    e = np.array([-math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a)])  # sube hacia popa
    c = P.p(z) + [0, P.r + 0.2, 0]
    return c, e, car, pena


def vergas(m):
    for n, (_, _, med, _, r, _) in VERGAS.items():
        c, d, _ = verga_eje(n)
        _verga(m, c, d, med, r)
    t, med, br = CEBADERA
    d, _ = direccion(br)
    _verga(m, baupres(np.array(t)) - [0, 0, 0.5], d, med, 0.15)
    z, med, br = SOBRECEBADERA
    d, f = direccion(br)
    _verga(m, baupres(np.array(0.965)) + [0, 0, z] + f * 0.2, d, med, 0.085)
    c, e, car, pena = latina_eje()
    t = np.linspace(-car, pena, 16)
    mete_tubo(m, c + np.outer(t, e), 0.17 * (1 - 0.6 * np.abs(t / max(car, pena)) ** 1.5), "palo", 12)


# ---------------------------------------------------------------- jarcia
class Jarcia:
    def __init__(self):
        self.d = {"firme": [], "labor": []}

    def __call__(self, A, B, r, caida=0.0, clase="labor"):
        A, B = np.atleast_2d(np.asarray(A, float)), np.atleast_2d(np.asarray(B, float))
        A, B = np.broadcast_arrays(A, B)
        n = len(A)
        self.d[clase].append((A, B, np.broadcast_to(r, (n,)), np.broadcast_to(caida, (n,))))

    def malla(self, m):
        for clase, mat in (("firme", "cabo_osc"), ("labor", "cabo")):
            A, B, r, c = (np.concatenate(k) for k in zip(*self.d[clase]))
            curvo = c > 0.01
            for sel, K in ((~curvo, 2), (curvo, 9)):
                if sel.any():
                    az = np.repeat(np.random.random(sel.sum()), K * 6)
                    m.mete(cabos(A[sel], B[sel], r[sel], c[sel], K, 5), mat, az, True)


def _obenques(m, J, palo, u0, u1, n, h_mesa, z_cab, lado, rr=0.042, flechastes=True):
    P = PALOS[palo]
    u = np.linspace(u0, u1, n)
    # mesa de guarnición
    uu = np.linspace(u0 - 0.012, u1 + 0.012, 16)
    N = uni(marco(uu, h_mesa, lado)[0] * [1, 1, 0])
    m.mete(barrido(rect(-0.1, 0.78, -0.07, 0.07, 0.02), S(uu, h_mesa, lado), N, [0, 0, 1.0]), "madera_osc")
    N = uni(marco(u, h_mesa, lado)[0] * [1, 1, 0])
    base = S(u, h_mesa, lado) + N * 0.70 + [0, 0, 0.08]
    cab = P.p(z_cab) + np.stack([np.linspace(-0.12, 0.12, n), np.full(n, lado * 0.26), np.linspace(-0.25, 0.25, n)], -1)
    dr = uni(cab - base)
    a, b = base + dr * 0.22, base + dr * 0.98
    J(b, cab, rr, 0, "firme")
    for k in (-0.05, 0, 0.05):
        off = np.stack([np.full(n, k), 0 * u, 0 * u], -1)
        J(a + off, b + off, 0.012, 0, "labor")
    for i in range(n):
        for c in (a[i], b[i]):
            m.mete(torno([(0.0, -0.05), (0.085, -0.05), (0.105, 0), (0.085, 0.05), (0.0, 0.05)], 10, c, ejes(N[i])), "madera_osc", 0.2, True)
    cad = S(u, h_mesa - 2.3, lado) + marco(u, h_mesa - 2.3, lado)[0] * 0.16  # cadenas al costado
    J(base - [0, 0, 0.1], cad, 0.032, 0, "firme")
    for i in range(n):
        m.mete(caja(cad[i], (0.05, 0.05, 0.16)), "hierro")
    if flechastes:
        for z in np.arange(b[:, 2].max() + 0.35, z_cab - 1.0, 0.40):
            t = (z - b[:, 2]) / (cab[:, 2] - b[:, 2])
            p = b + (cab - b) * t[:, None]
            J(p[:-1], p[1:], 0.017, 0.012, "firme")
    return b, cab


def _obenquillos(J, P, r_cofa, n, lado):
    a = np.linspace(-0.62, 0.62, n) + (math.pi / 2)
    c = P.p(P.cofa) + [P.adel * 0.4, 0, 0]
    base = c + np.stack([np.cos(a) * r_cofa, np.sin(a) * r_cofa * lado, 0 * a + 0.1], -1)
    cab = P.p(P.tope - 1.2, True) + np.stack([np.cos(a) * 0.1, 0 * a + lado * 0.14, 0 * a], -1)
    J(base, cab, 0.027, 0, "firme")
    for z in np.arange(base[0, 2] + 1.3, P.tope - 2.2, 0.42):
        t = (z - base[:, 2]) / (cab[:, 2] - base[:, 2])
        p = base + (cab - base) * t[:, None]
        J(p[:-1], p[1:], 0.014, 0.008, "firme")
    J(base - [0, 0, 0.2], P.p(P.cofa - 2.6) + np.stack([0 * a, 0 * a + lado * P.r * 0.8, 0 * a], -1), 0.026, 0, "firme")  # arraigadas


def jarcia(m, velas):
    """`velas` trae los puños de cada vela para amarrar escotas, brazas y chafaldetes."""
    J = Jarcia()
    M, T, Z = PALOS["mayor"], PALOS["trinquete"], PALOS["mesana"]
    for lado in (1, -1):
        _obenques(m, J, "mayor", 0.318, 0.462, 9, R_COM + 0.02, M.cofa - 0.9, lado, 0.045)
        _obenques(m, J, "trinquete", 0.682, 0.792, 8, R_COM + 0.02, T.cofa - 0.9, lado, 0.042)
        _obenques(m, J, "mesana", 0.112, 0.178, 5, R_ALC - 0.25, Z.cofa - 0.9, lado, 0.034)
        _obenquillos(J, M, 1.93, 6, lado)
        _obenquillos(J, T, 1.73, 5, lado)
        _obenquillos(J, Z, 1.43, 4, lado)
        # brandales
        for P, us, h in ((M, (0.30, 0.312), R_ALC), (T, (0.668, 0.676), R_COM), (Z, (0.10, 0.106), R_ALC)):
            if P is T and lado == 1:  # a babor la vela mayor ocupa ese espacio
                continue
            b = S(np.array(us), h, lado) + marco(np.array(us), h, lado)[0] * 0.3
            J(b, P.p(np.array([P.tope - 0.9, P.perilla - 3.2]), True), 0.026, 0.1, "firme")
    bp = lambda t: baupres(np.array(t))
    # estayes
    J(M.p(M.cofa + 0.9), T.p(7.6) + [0.5, 0.0, 0], 0.085, 0.12, "firme")
    J(T.p(T.cofa + 0.9), bp(0.60) + [0, 0, 0.3], 0.075, 0.10, "firme")
    J(Z.p(Z.cofa + 0.5), M.p(9.2) - [0.5, 0, 0], 0.05, 0.25, "firme")
    J(M.p(M.tope - 0.5, True), T.p(T.cofa + 0.9), 0.045, 0.12, "firme")
    J(T.p(T.tope - 0.5, True), bp(0.93) + [0, 0, 0.2], 0.04, 0.12, "firme")
    J(Z.p(Z.tope - 0.5, True), M.p(M.cofa + 1.0), 0.032, 0.12, "firme")
    J(M.p(M.perilla - 3, True), T.p(T.tope, True), 0.022, 0.35, "firme")
    J(T.p(T.perilla - 2.8, True), bp(0.965) + [0, 0, 6.9], 0.02, 0.4, "firme")
    J(Z.p(Z.perilla - 2.4, True), M.p(M.tope - 6, True), 0.02, 0.4, "firme")
    J(bp(0.965) + [0, 0, 6.6], T.p(T.cofa + 1.0), 0.022, 0.5, "firme")
    J(bp(0.66) - [0, 0, 0.1], [19.0, 0, 6.45], 0.05, 0.05, "firme")
    for t in np.linspace(0.335, 0.385, 6):  # trincas del bauprés
        q = bp(t)
        for lado in (1, -1):
            J(q + [0, lado * 0.36, 0], [q[0] - 0.4, lado * 0.12, 5.6], 0.045, 0, "firme")
    # maniobra de cada verga
    for n, (palo, z, med, beta, r, alto) in VERGAS.items():
        P = PALOS[palo]
        c, d, f = verga_eje(n)
        cab = P.p(P.tope + 0.15, True) if alto else P.p(P.calces + 0.1)
        for s in (1, -1):
            pe = c + d * s * med * 0.95
            J(pe, cab, 0.021, 0.12)
            J(c + d * s * med * 0.5, cab, 0.016, 0.05)
            J(c + d * s * med * 0.06, cab - [0.2, 0, 0.3], 0.028, 0)
            # brazas hacia popa
            if n == "mayor":
                fin = S(0.075, R_TOL, s) + [0, 0, 0.2]
            elif n == "trinquete":
                a, b = M.p(M.cofa + 0.9), T.p(7.6) + [0.5, 0.0, 0]  # retorno en el estay mayor
                fin = a + (b - a) * 0.62 + [0, s * 0.12, -0.15]
            elif n == "gavia":
                a, b = Z.p(Z.cofa + 0.5), M.p(9.2) - [0.5, 0, 0]  # retorno en el estay de mesana
                fin = a + (b - a) * 0.30 + [0, s * 0.10, -0.1]
            elif n == "velacho":
                a, b = M.p(M.tope - 0.5, True), T.p(T.cofa + 0.9)
                fin = a + (b - a) * 0.60 + [0, s * 0.10, -0.12]
            else:
                fin = popa(s * 0.8, 9.3) + [0.2, 0, 0.1]
            J([pe, pe], [fin, fin + [0.25, 0.0, -0.25]], 0.018, [0.55, 0.75])
            # marchapié bajo la verga
            q = np.linspace(0.05, 0.93, 6)
            A = c + np.outer(q * s * med, d) - [0, 0, 0.05]
            J(A[:-1] - [0, 0, 0.55], A[1:] - [0, 0, 0.55], 0.014, 0.12)
            J(A, A - [0, 0, 0.55], 0.012)
        # drizas y cabos que bajan pegados al palo
        for k in range(5):
            a = 0.8 + k * 0.9 if palo != "mesana" else -0.35 - k * 0.6  # en mesana, por la banda libre de la latina
            J(P.p(z + 0.3, alto) + [0.3 * math.cos(a), 0.3 * math.sin(a), 0], P.p(6.2 if palo != "mesana" else 9.4) + [0.75 * math.cos(a), 0.9 * math.sin(a), 0], 0.017, 0.0)
    for v in velas:  # escotas, amuras, chafaldetes y apagapenoles
        c, d = v["centro"], v["d"]
        for s, pu in ((1, v["pb"]), (-1, v["pe"])):
            if v["n"] in ("mayor", "trinquete"):
                ua, ub = (0.27, 0.62) if v["n"] == "mayor" else (0.60, 0.93)
                J(pu, S(ua, R_COM + 0.3 if ua > 0.37 else R_ALC, s), 0.03, 0.45)
                J(pu, S(ub, R_COM + 0.1, s) + [0, s * 0.1, 0], 0.03, 0.18)
            elif v.get("cazada") is not None:
                J(pu, v["cazada"][0 if s > 0 else 1], 0.026)
            if v["n"] != "cebadera":
                J(pu, c + d * s * v["hw"] * 0.12, 0.018)
                for q in (0.32, 0.62):
                    bor = v["borde"](s, q)
                    J([bor, bor + (pu - bor) * 0.12], [c + d * s * v["hw"] * (0.50 - 0.2 * q)] * 2, 0.012)
    # latina de mesana
    c, e, car, pena = latina_eje()
    alto = c + e * pena
    J([alto, alto], [popa(0.2, 10.7), popa(-0.2, 10.7)], 0.016, 0.5)
    J([c + e * pena * 0.75, c + e * pena * 0.4], [Z.p(Z.calces), Z.p(Z.calces)], 0.022, 0.05)
    J(c - e * car, S(0.21, R_ALC, 1), 0.024, 0.05)
    for v in velas:
        if v["n"] == "latina":
            J([v["pe"], v["pe"]], [popa(0.3, 9.4), popa(-0.2, 9.4)], 0.024, 0.15)
    # cebadera y sobrecebadera
    t, med, br = CEBADERA
    d, _ = direccion(br)
    q = bp(t) - [0, 0, 0.5]
    for s in (1, -1):
        J(q + d * s * med * 0.95, bp(0.95), 0.018, 0.1)
        J(q + d * s * med * 0.95, S(0.92, R_CAS, s), 0.018, 0.7)
    z, med, br = SOBRECEBADERA
    d, f = direccion(br)
    q = bp(0.965) + [0, 0, z] + f * 0.2
    for s in (1, -1):
        J(q + d * s * med * 0.95, bp(0.965) + [0, 0, 7.2], 0.014, 0.05)
        J(q + d * s * med * 0.95, (T.p(T.cofa + 0.9) + bp(0.60)) / 2 + [0, s * 0.06, 0.15], 0.014, 0.6)  # retorno en el estay
    # gallardetes: la driza de cada bandera
    for P in PALOS.values():
        J(P.p(P.perilla - 0.1, True) + [0.36, 0, 0], P.p(P.cofa, True) + [0.5, 0.2, 0], 0.012, 0.15)
    J.malla(m)


def construir(velas):
    np.random.seed(7)
    partes = []
    for nombre, f in (("casco", casco), ("popa", espejo_de_popa), ("proa", proa)):
        m = Malla(nombre)
        f(m)
        partes.append(m)
    m = Malla("arboladura")
    arboladura(m)
    vergas(m)
    partes.append(m)
    m = Malla("jarcia")
    jarcia(m, velas)
    partes.append(m)
    return partes
