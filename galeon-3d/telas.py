"""Velas y banderas: forma por simulación de tela propia (numpy) y texturas pintadas por código.

Las velas se simulan con viento periódico, así que el movimiento calza al repetir el ciclo.
"""
import math

import numpy as np

from barco import (BAUPRES, BR, CEBADERA, PALOS, SOBRECEBADERA, VERGAS, baupres, direccion, latina_eje, verga_eje)
from formas import ruido2, suavizar, uni

NU, NV = 60, 52  # nudos de la simulación

# nombre: (verga, medio gratil, medio pujamen, z de los puños, avance, alunamiento, holgura)
CUADRAS = {
    "mayor": ("mayor", 11.2, 11.7, 9.3, 0.9, 1.1, 0.030),
    "gavia": ("gavia", 5.9, 9.9, 24.6, 0.3, 1.5, 0.028),
    "trinquete": ("trinquete", 9.4, 9.8, 8.5, 0.8, 1.0, 0.030),
    "velacho": ("velacho", 5.0, 8.3, 21.3, 0.3, 1.3, 0.028),
    "sobremesana": ("sobremesana", 3.6, 4.8, 18.8, 0.2, 0.9, 0.028),
}
CAZADAS = {"gavia": "mayor", "velacho": "trinquete", "sobremesana": "seca"}


def _plano(a, b, ca, cb, alun, baluma=0.18):
    """Rejilla plana de la vela: gratil a→b, pujamen ca→cb, con el pujamen arqueado."""
    i, j = np.linspace(0, 1, NU)[:, None, None], np.linspace(0, 1, NV)[None, :, None]
    P = (a * (1 - i) + b * i) * (1 - j) + (ca * (1 - i) + cb * i) * j
    centro = (a + b) / 2 * (1 - j) + (ca + cb) / 2 * j
    P = P + (centro - P) * (baluma / max(np.linalg.norm(a - b), 1) * 2) * np.sin(np.pi * j)  # baluma entrante
    arriba = uni((a + b) / 2 - (ca + cb) / 2)
    return P + arriba * alun * (1 - (2 * i - 1) ** 2) * j**2.2


def velas():
    V = []
    Z = np.array([0, 0, 1.0])
    for n, (vg, hw, hp, zp, av, al, ho) in CUADRAS.items():
        c, d, f = verga_eje(vg)
        r = VERGAS[vg][4]
        g = c + f * r * 0.5 - Z * (r + 0.10)
        p = np.array([g[0], g[1], zp]) + f * av
        v = dict(n=n, centro=c, d=d, f=f, hw=hw, a=g + d * hw, b=g - d * hw, pb=p + d * hp, pe=p - d * hp, holgura=ho, alun=al, tri=False)
        if n in CAZADAS:
            cc, dd, ff = verga_eje(CAZADAS[n])
            med = VERGAS[CAZADAS[n]][2]
            v["cazada"] = (cc + dd * med * 0.86 + Z * 0.2, cc - dd * med * 0.86 + Z * 0.2)
            v["pb"], v["pe"] = v["cazada"][0] * 0.93 + v["pb"] * 0.07 + Z * 0.55, v["cazada"][1] * 0.93 + v["pe"] * 0.07 + Z * 0.55
        V.append(v)
    t, med, br = CEBADERA
    d, f = direccion(br)
    c = baupres(np.array(t)) - Z * 0.5
    g = c + f * 0.08 - Z * 0.24
    p = g - Z * 5.0 + f * 1.0
    V.append(dict(n="cebadera", centro=c, d=d, f=f, hw=5.3, a=g + d * 5.3, b=g - d * 5.3, pb=p + d * 5.2, pe=p - d * 5.2, holgura=0.04, alun=0.8, tri=False))
    z, med, br = SOBRECEBADERA
    d, f = direccion(br)
    c = baupres(np.array(0.965)) + Z * z + f * 0.2
    g = c + f * 0.05 - Z * 0.15
    p = g - Z * 4.2 + f * 0.3
    V.append(dict(n="sobrecebadera", centro=c, d=d, f=f, hw=2.35, a=g + d * 2.35, b=g - d * 2.35, pb=p + d * 3.3, pe=p - d * 3.3, holgura=0.03, alun=0.5, tri=False))
    # latina: triángulo con el gratil en la entena y el puño a popa
    c, e, car, pena = latina_eje()
    off = np.array([0, 0.1, -0.22])
    a, b = c + e * (pena - 0.5) + off, c - e * (car - 0.9) + off
    pu = np.array([-19.6, 1.2, 12.9])
    V.append(dict(n="latina", centro=c, d=e, f=np.array([0.25, -0.97, 0.0]), hw=8, a=a, b=b, pb=pu, pe=pu, holgura=0.03, alun=0.0, tri=True))
    for v in V:
        if v["tri"]:
            i, j = np.linspace(0, 1, NU)[:, None, None], np.linspace(0, 1, NV)[None, :, None]
            v["plano"] = (v["a"] * (1 - i) + v["b"] * i) * (1 - j) + (pu + (v["a"] * (1 - i) + v["b"] * i - pu) * 0.012) * j
        else:
            v["plano"] = _plano(v["a"], v["b"], v["pb"], v["pe"], v["alun"])
        P = v["plano"]
        v["borde"] = lambda s, q, P=P: P[0 if s > 0 else -1, int(q * (NV - 1))]
    return V


def contactos(n):
    """Cabos firmes (o el palo) contra los que se apoya cada vela: (arriba, abajo, medio ancho del pliegue)."""
    M, T, Z = PALOS["mayor"], PALOS["trinquete"], PALOS["mesana"]
    bp = lambda t: baupres(np.array(t))
    return {
        "mayor": [(M.p(M.cofa + 0.9), T.p(7.6) + [0.5, 0, 0], 1.6), (T.p(T.cofa - 0.9), np.array([6.3, 5.4, 4.8]), 1.8)],
        "gavia": [(M.p(M.tope - 0.5, True), T.p(T.cofa + 0.9), 1.2)],
        "trinquete": [(T.p(T.cofa + 0.9), bp(0.60) + [0, 0, 0.3], 1.4)],
        "velacho": [(T.p(T.tope - 0.5, True), bp(0.93) + [0, 0, 0.2], 1.1)],
        "sobremesana": [(Z.p(Z.tope - 0.5, True), M.p(M.cofa + 1.0), 0.9)],
        # la latina se apoya en su propio palo: 12 cm más que un cabo, por el grueso
        "latina": [(Z.p(18.5) + [-0.03, 0.12, 0], Z.p(9.0) + [-0.03, 0.12, 0], 1.3)],
    }.get(n, [])


# ---------------------------------------------------------------- simulación
def _lotes(L):
    def par(ejeA, ejeB):
        return ejeA, ejeB
    s = slice
    lotes = []
    n, m = NU, NV
    todo = s(None)
    for o in (0, 1):
        lotes.append(((s(o, n - 1, 2), todo), (s(o + 1, n, 2), todo), "e"))
        lotes.append(((todo, s(o, m - 1, 2)), (todo, s(o + 1, m, 2)), "e"))
    for o in (0, 1):
        lotes.append(((s(o, n - 1, 2), s(0, m - 1)), (s(o + 1, n, 2), s(1, m)), "d"))
        lotes.append(((s(o, n - 1, 2), s(1, m)), (s(o + 1, n, 2), s(0, m - 1)), "d"))
    idx = np.arange(n - 2)
    for o in (0, 2):
        k = idx[(idx % 4 == o) | (idx % 4 == o + 1)]
        lotes.append(((k, todo), (k + 2, todo), "f"))
    idx = np.arange(m - 2)
    for o in (0, 2):
        k = idx[(idx % 4 == o) | (idx % 4 == o + 1)]
        lotes.append(((todo, k), (todo, k + 2), "f"))
    out = []
    for a, b, t in lotes:
        l0 = np.linalg.norm(L[b] - L[a], axis=-1).astype(np.float32)
        out.append((a, b, l0, {"e": (1.0, 0.55), "d": (0.32, 0.10), "f": (0.10, 0.10)}[t]))
    return out


def simular(v, cuadros=0, T=12.0, sub=2, asentar=320, its=12, semilla=0, fuerza=1.0):
    """Devuelve la forma en equilibrio (cuadros=0) o un ciclo completo [cuadros, NU, NV, 3]."""
    rng = np.random.default_rng(semilla)
    L = v["plano"].copy()
    ho = v["holgura"]
    f = uni(v["f"])
    lotes = _lotes(L * (1 + ho))
    i, j = np.linspace(0, 1, NU)[:, None], np.linspace(0, 1, NV)[None]
    alto = np.linalg.norm((v["a"] + v["b"] - v["pb"] - v["pe"]) / 2)
    X = L + f * (0.11 * alto * np.sin(np.pi * i) ** 0.7 * np.sin(np.pi * j**0.75))[..., None]
    X = X.astype(np.float32)
    W = np.ones((NU, NV), np.float32)
    W[::2, 0] = 0
    W[-1, 0] = 0
    if v["tri"]:
        W[:, -1] = 0
    else:
        W[0, -1] = W[-1, -1] = 0
        W[1, -1] = W[-2, -1] = 0.15
    fijo = W == 0
    X0 = np.where(fijo[..., None], L, 0).astype(np.float32)
    X[fijo] = X0[fijo]
    Xp = X.copy()
    fases = rng.random(6) * 2 * np.pi
    topes = []
    for A, B, w in contactos(v["n"]):
        e = uni(np.asarray(B, float) - A)
        lat = uni(np.cross(e, f))
        fr = np.cross(lat, e)
        fr = fr if fr @ f > 0 else -fr
        topes.append([np.asarray(k, np.float32) for k in (A, lat, fr)] + [w])
    g = np.array([0, 0, -9.8], np.float32)
    viento = f.astype(np.float32)
    per = cuadros * sub if cuadros else asentar
    dt = T / per if cuadros else 1 / 24
    funde = cuadros // 5
    total = asentar + (per * 2 + funde * sub if cuadros else 0)
    sal = []
    for paso in range(total):
        din = cuadros and paso >= asentar
        dtt = dt if din else 1 / 24
        a = np.zeros_like(X)
        du = np.empty_like(X)
        dv = np.empty_like(X)
        du[1:-1], du[0], du[-1] = X[2:] - X[:-2], X[1] - X[0], X[-1] - X[-2]
        dv[:, 1:-1], dv[:, 0], dv[:, -1] = X[:, 2:] - X[:, :-2], X[:, 1] - X[:, 0], X[:, -1] - X[:, -2]
        n = np.cross(du, dv)
        n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
        q = (n @ viento)
        n = n * np.sign(q)[..., None]
        pr = 7.5 * fuerza * np.clip(np.abs(q), 0.12, 1)
        if cuadros:
            t = max(paso - asentar, 0) / per
            ramp = min(1.0, max(paso - asentar, 0) / (per * 0.25)) if din else 0
            tau = 2 * np.pi
            pr = pr * (1 + ramp * (0.30 * np.sin(tau * t + fases[0]) + 0.26 * np.sin(tau * (2 * t - 0.7 * i) + fases[1])
                                   + 0.30 * np.sin(tau * (3 * t - 0.9 * j - 0.4 * i) + fases[2]) + 0.34 * np.sin(tau * (5 * t - 1.6 * j + 0.8 * i) + fases[3])
                                   + 0.55 * (np.abs(2 * i - 1) ** 5) * np.sin(tau * (9 * t - 2.4 * j) + fases[4])))
        a = n * pr[..., None] + g
        am = 0.978 if din else 0.94
        Xn = X + (X - Xp) * am + a * dtt * dtt
        Xn[fijo] = X0[fijo]
        for _ in range(its):
            for sa, sb, l0, (kt, kc) in lotes:
                A, B = Xn[sa], Xn[sb]
                d = B - A
                l = np.sqrt((d * d).sum(-1))
                wa, wb = W[sa], W[sb]
                k = np.where(l > l0, kt, kc) * (l - l0) / (np.maximum(l, 1e-6) * np.maximum(wa + wb, 1e-6))
                c = d * k[..., None]
                Xn[sa] = A + c * wa[..., None]
                Xn[sb] = B - c * wb[..., None]
            for A, lat, fr, w in topes:  # la tela no pasa hacia proa del cabo
                q = Xn - A
                s = q @ lat
                exc = np.maximum(q @ fr + 0.32 - 0.55 * (s / w) ** 2, 0) * (np.abs(s) < 2.2 * w) * W
                Xn -= exc[..., None] * fr
        Xp, X = X, Xn
        if din and paso >= asentar + per and (paso - asentar) % sub == 0:
            sal.append(X.copy())
    if not cuadros:
        return X.astype(np.float64)
    sal = np.array(sal, np.float32)
    # el comienzo se funde con la vuelta siguiente: el último cuadro continúa en el primero sin salto
    res = float(np.abs(sal[cuadros] - sal[0]).max())
    k = suavizar(0, 1, np.arange(funde) / funde)[:, None, None, None].astype(np.float32)
    sal[:funde] = sal[:funde] * k + sal[cuadros:cuadros + funde] * (1 - k)
    return sal[:cuadros], res


def refinar(X, k=2):
    """Catmull-Rom ×k en ambos sentidos: suaviza sin perder las arrugas."""
    def eje(P):
        n = len(P)
        E = np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]])
        t = np.arange((n - 1) * k + 1) / k
        i = np.minimum(t.astype(int), n - 2)
        f = (t - i).reshape((-1,) + (1,) * (P.ndim - 1))
        a, b, c, d = E[i], E[i + 1], E[i + 2], E[i + 3]
        return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3)
    return np.swapaxes(eje(np.swapaxes(eje(X), 0, 1)), 0, 1)


def relinga(P, r=0.05, lados=5):
    """Cabo que bordea la vela. Misma cantidad de vértices en cada cuadro."""
    B = np.concatenate([P[:, 0], P[-1, 1:], P[::-1, -1][1:], P[0, ::-1][1:-1]])
    T = uni(np.roll(B, -1, 0) - np.roll(B, 1, 0))
    n1 = uni(np.cross(T, [0.3, 0.2, 0.93]))
    n2 = np.cross(T, n1)
    a = np.linspace(0, 2 * np.pi, lados, endpoint=False)
    G = B[:, None] + r * (np.cos(a)[None, :, None] * n1[:, None] + np.sin(a)[None, :, None] * n2[:, None])
    n = len(B)
    i, k = np.arange(n)[:, None], np.arange(lados)[None]
    F = np.stack(np.broadcast_arrays(i * lados + k, i * lados + (k + 1) % lados, ((i + 1) % n) * lados + (k + 1) % lados, ((i + 1) % n) * lados + k), -1)
    return G.reshape(-1, 3), F.reshape(-1, 4)


# ---------------------------------------------------------------- texturas
def aspa(X, Y, ax, ay, grueso, paso, borde=0.02, ruido=0.0):
    """Cruz de Borgoña: aspas de troncos con los nudos de las ramas cortadas. Devuelve máscara 0-1."""
    M = np.zeros_like(X)
    L = math.hypot(ax, ay)
    for s in (1, -1):
        c, sn = ax / L, s * ay / L
        t, n = X * c + Y * sn, -X * sn + Y * c
        a = np.abs(t) - np.where(n > 0, 0.0, 0.5 * paso) + 0.16 * paso * np.sin(t * 1.7 + s)
        diente = suavizar(0.52, 0.93, (a / paso) % 1.0) * suavizar(1.0, 0.95, (a / paso) % 1.0)  # nudo cortado al sesgo
        borde_ = grueso * (0.93 + 0.05 * np.sin(t * 2.1 + 2 * s) + 0.24 * diente * suavizar(1.2, 2.0, np.abs(t) / grueso))
        d = np.maximum(np.abs(n) + ruido - borde_, np.abs(t) + 1.5 * ruido + 0.25 * n * s - L)
        M = np.maximum(M, 1 - suavizar(-borde, borde, d))
    return M


def _mapa(v, px):
    """Coordenadas planas en metros (x desde el centro, y desde el gratil) para cada pixel de la textura."""
    a, b, ca, cb = v["a"], v["b"], v["pb"], v["pe"]
    ex = uni(a - b)
    pie, cab = (ca + cb) / 2, (a + b) / 2
    ey = uni((pie - cab) - ex * np.dot(pie - cab, ex))
    P = v["plano"] - cab
    x, y = P @ ex, P @ ey
    ancho, alto = np.ptp(x), np.ptp(y)
    w, h = int(ancho * px) // 4 * 4, int(alto * px) // 4 * 4
    iu, jv = np.linspace(0, NU - 1, w), np.linspace(0, NV - 1, h)

    def bil(q):
        q = np.stack([np.interp(iu, np.arange(NU), q[:, k]) for k in range(NV)], -1)
        return np.stack([np.interp(jv, np.arange(NV), fila) for fila in q], 0).T
    return bil(x), bil(y)


def textura_vela(v, px=72, cruz=False, semilla=0):
    """Lona vieja: paños cosidos, fajas de rizo, remiendos, manchas y, en la mayor, la cruz de Borgoña."""
    rng = np.random.default_rng(100 + semilla)
    X, Y = _mapa(v, px)
    h, w = X.shape
    pano = 0.66
    k = np.floor(X / pano).astype(int)
    k0 = k - k.min()
    f = X / pano - k
    tono = rng.normal(0, 0.030, k0.max() + 1)[k0]
    corte = rng.uniform(0.2, 0.8, k0.max() + 1)[k0] * Y.max()
    tono += np.where(Y > corte, rng.normal(0, 0.022, k0.max() + 1)[k0], 0)
    costura = np.exp(-((np.minimum(f, 1 - f) * pano / 0.028) ** 2)) + 0.18 * np.exp(-(((Y - corte) / 0.03) ** 2))
    n1 = ruido2(0, 5, 3, semilla + 1, 0.55, (h, w))
    n2 = ruido2(0, 6, 6, semilla + 2, 0.58, (h, w), (1, 1.5))
    n3 = ruido2(0, 4, 90, semilla + 3, 0.7, (h, w))
    trama = ruido2(0, 3, max(h, w) // 5, semilla + 4, 0.8, (h, w))
    base = np.array([0.890, 0.855, 0.795])
    sucio = np.array([0.560, 0.470, 0.380])
    gris = np.array([0.720, 0.700, 0.680])
    chorro = ruido2(0, 6, 5, semilla + 6, 0.62, (h, w), (1, 7.0))  # escurrido de lluvia bajo la verga
    m = np.clip((n2 - 0.52) * 2.0, 0, 1) * 0.55 + np.clip((n1 - 0.60) * 2.6, 0, 1) * 0.40
    bx = np.abs(np.linspace(-1, 1, w))[None]
    by = np.linspace(0, 1, h)[:, None]
    m = m + 0.30 * suavizar(0.90, 1.0, bx) * (0.4 + n2) + 0.32 * suavizar(0.86, 1.0, by) * (0.3 + n2) + 0.22 * suavizar(0.08, 0.0, by)
    m = 0.62 * m + 0.13 * np.clip((chorro - 0.54) * 3.0, 0, 1) * suavizar(0.60, 0.0, by)
    C = base * (1 - np.clip(m, 0, 0.85)[..., None]) + sucio * np.clip(m, 0, 0.85)[..., None]
    g = np.clip((ruido2(0, 5, 2, semilla + 5, 0.5, (h, w)) - 0.5) * 1.6, 0, 0.5)[..., None]
    C = C * (1 - g) + gris * g
    for _ in range(5 if not v["tri"] else 3):  # remiendos
        cx, cy = rng.uniform(X.min() * 0.8, X.max() * 0.8), rng.uniform(0.12, 0.88) * Y.max()
        a, b = rng.uniform(0.25, 0.75), rng.uniform(0.25, 0.65)
        d = np.maximum(np.abs(X - cx) - a, np.abs(Y - cy) - b)
        C *= (1 + rng.uniform(-0.12, 0.06) * (d < 0))[..., None]
        costura += 0.35 * np.exp(-((d / 0.022) ** 2))
    if not v["tri"]:
        for q in (0.17,) if v["n"] in ("mayor", "trinquete") else (0.20, 0.34):  # faja de rizos
            y0 = q * Y.max()
            C *= (1 - 0.030 * (np.abs(Y - y0) < 0.13))[..., None]
            costura += 0.6 * np.exp(-(((np.abs(Y - y0) - 0.13) / 0.02) ** 2))
            largo = rng.uniform(0.10, 0.30, k0.max() + 1)[k0]
            pt = (np.abs(f - 0.5 - 0.06 * np.sin(9 * (Y - y0) + k0)) < 0.030) & (np.abs(Y - y0 - largo) < largo)
            C *= (1 - 0.17 * pt)[..., None]
    C *= (1 + tono + (n3 - 0.5) * 0.05 + (trama - 0.5) * 0.055)[..., None]
    # pliegues: verticales y suaves, más marcados bajo la verga y hacia los puños
    pl = ruido2(0, 3, 3, semilla + 7, 0.50, (h, w), (0.6, 3.6)) - 0.5
    pf = ruido2(0, 3, 5, semilla + 8, 0.55, (h, w), (0.8, 6.0)) - 0.5
    orilla = 0.25 + 0.8 * suavizar(0.30, 0.0, by) + 0.5 * suavizar(0.78, 1.0, by)
    # nubes de suciedad y humedad, de medio metro a dos metros: es lo que más se lee de lejos
    nube = 0.6 * ruido2(0, 5, 4, semilla + 9, 0.55, (h, w), (1, 1.3)) + 0.4 * ruido2(0, 5, 11, semilla + 10, 0.60, (h, w)) - 0.5
    C *= (1 + 0.15 * pl * (0.75 + 0.35 * by) + 0.13 * pf * orilla)[..., None]
    C *= 1 + 0.24 * nube[..., None] * np.array([0.80, 1.0, 1.20])
    grosor = 1 - 0.34 * np.clip(costura, 0, 1) - 0.18 * np.clip(m, 0, 1) + 0.12 * pl + 0.10 * pf * orilla + 0.20 * nube
    if cruz:
        ax, ay = X.max() * 0.80, Y.max() * 0.41
        r = (ruido2(0, 5, 26, 50, 0.6, (h, w)) - 0.5) * 0.10
        M = aspa(X, Y - Y.max() * 0.50, ax, ay, 0.80, 2.3, 0.035, r)
        gasto = 0.10 + np.clip((ruido2(0, 6, 7, 51, 0.62, (h, w)) - 0.50) * 1.1, 0, 0.32)
        M = M * (1 - gasto) * (1 - 0.35 * np.clip(costura, 0, 1))
        rojo = np.array([0.610, 0.170, 0.145]) * (0.88 + 0.24 * n1[..., None])
        C = C * (1 - M[..., None]) + rojo * M[..., None]
        grosor = grosor * (1 - 0.30 * M)
    C *= (1 - 0.15 * np.clip(costura, 0, 1) * (0.35 + 1.1 * n1))[..., None]
    return np.clip(C, 0, 1).astype(np.float32), np.clip(grosor, 0.1, 1).astype(np.float32)


def textura_bandera(w=512, h=340, semilla=0, campo=(0.86, 0.81, 0.70)):
    X, Y = np.meshgrid(np.linspace(-1.5, 1.5, w), np.linspace(-1, 1, h))
    r = (ruido2(0, 4, 12, semilla, 0.6, (h, w)) - 0.5) * 0.05
    M = aspa(X, Y, 1.22, 0.78, 0.135, 0.40, 0.02, r)
    n = ruido2(0, 5, 4, semilla + 1, 0.6, (h, w))
    C = np.array(campo) * (0.86 + 0.22 * n[..., None])
    C = C * (1 - M[..., None]) + np.array([0.58, 0.085, 0.07]) * (0.85 + 0.3 * n[..., None]) * M[..., None]
    borde = suavizar(0.93, 1.0, np.maximum(np.abs(X) / 1.5, np.abs(Y)))
    return np.clip(C * (1 - 0.25 * borde[..., None]), 0, 1).astype(np.float32)


# ---------------------------------------------------------------- banderas
BANDERAS = {  # palo: (largo, alto, ciclos por vuelta, fase)
    "mayor": (4.6, 3.0, 13, 0.0),
    "trinquete": (3.4, 2.2, 14, 1.9),
    "mesana": (3.0, 1.95, 15, 3.7),
}


def bandera(nombre, t, viento, nu=44, nv=18):
    """Bandera en el instante t (0 a 1 del ciclo). Ondas que recorren la tela sin estirarla."""
    largo, alto, n, fase = BANDERAS[nombre]
    P = PALOS[nombre]
    asta = P.p(P.perilla - 0.35, True) + [0.26, 0, 0]
    w = uni(np.array([viento[0], viento[1], 0.0]))
    q = np.array([-w[1], w[0], 0.0])
    s = np.linspace(0, 1, nu)
    v = np.linspace(0, 1, nv)[None]
    tau = 2 * np.pi
    sm = ((s[1:] + s[:-1]) / 2)[:, None]
    amp = 0.95 * (0.22 + 0.78 * sm**0.8)
    th = amp * np.sin(tau * (1.35 * sm - n * t) + fase + 0.9 * v) + 0.34 * amp * np.sin(tau * (2.7 * sm - 2 * n * t + 0.2) + 2 * fase - 0.6 * v)
    th += 0.16 * np.sin(tau * 2 * t + fase) * sm
    cae = 0.05 + 0.09 * np.sin(tau * 3 * t + fase) + 0.10 * sm
    ds = largo / (nu - 1)
    d = (np.cos(th) * np.cos(cae))[..., None] * w + (np.sin(th) * np.cos(cae))[..., None] * q - np.sin(cae)[..., None] * np.array([0, 0, 1.0]) * np.ones_like(th)[..., None]
    X = np.concatenate([np.zeros((1, nv, 3)), np.cumsum(d * ds, axis=0)])
    return asta + X - np.array([0, 0, 1.0]) * (v * alto)[..., None] * (1 - 0.10 * s[:, None, None])


if __name__ == "__main__":  # precálculo: una vela por proceso → npz
    import sys
    import time
    nombre, cuadros, T, sal = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    t0 = time.time()
    vs = velas()
    k = [v["n"] for v in vs].index(nombre)
    if cuadros:
        X, res = simular(vs[k], cuadros, T, semilla=k)
        np.save(sal, X.astype(np.float32))
        print(f"{nombre}: {X.shape} residuo {res * 100:.1f} cm · {time.time() - t0:.0f} s")
    else:
        X = simular(vs[k], semilla=k)
        np.save(sal, X.astype(np.float32))
        print(f"{nombre}: bolsa {np.max((X - vs[k]['plano']) @ uni(vs[k]['f'])):.2f} m · {time.time() - t0:.0f} s")
