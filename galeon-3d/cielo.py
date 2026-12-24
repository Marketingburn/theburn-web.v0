"""Cielo de amanecer, bruma y encuadre. Los colores se midieron en la foto que reemplaza (galeon-amanecer-hd.jpg)."""
import math

import numpy as np

from formas import pchip, ruido2, suavizar

HF = 58.0  # campo horizontal del encuadre de escritorio, en grados
TAN = math.tan(math.radians(HF / 2))
AZ_BARCO = math.radians(46)  # la cámara mira desde la aleta de babor
DIST = 41 / (0.755 * 0.5625 * 2 * TAN)
ALTO_CAM = 3.6
EJE = -AZ_BARCO + math.atan(0.225 * 2 * TAN)  # rumbo del eje: el barco queda al 72 % del ancho
CABECEO = math.atan(0.23 * 0.5625 * 2 * TAN)  # horizonte al 73 % del alto


def a_foto(az, el):
    """Dirección (azimut, elevación) → coordenadas 0-1 de la foto, con el origen arriba a la izquierda."""
    d = np.clip((az - EJE + np.pi) % (2 * np.pi) - np.pi, -1.05, 1.05)
    x, y, z = np.cos(el) * np.cos(d), np.cos(el) * np.sin(d), np.sin(el)
    f = np.maximum(x * math.cos(CABECEO) + z * math.sin(CABECEO), 0.15)
    v = -x * math.sin(CABECEO) + z * math.cos(CABECEO)
    return 0.5 - y / f / (2 * TAN), 0.5 - v / f / (0.5625 * 2 * TAN)


def de_foto(x, y):
    a, b = (0.5 - x) * 2 * TAN, (0.5 - y) * 0.5625 * 2 * TAN
    h = math.cos(CABECEO) - b * math.sin(CABECEO)
    z = math.sin(CABECEO) + b * math.cos(CABECEO)
    return EJE + math.atan2(a, h), math.atan2(z, math.hypot(a, h))


SOL = de_foto(0.15, 0.545)  # azimut y elevación del sol
SOL_DIR = np.array([math.cos(SOL[1]) * math.cos(SOL[0]), math.cos(SOL[1]) * math.sin(SOL[0]), math.sin(SOL[1])])

_X = np.array([0.02, 0.08, 0.15, 0.22, 0.32, 0.42, 0.52, 0.95, 0.99])
_Y = np.array([0.02, 0.10, 0.18, 0.26, 0.34, 0.42, 0.48, 0.54, 0.58, 0.62, 0.66, 0.70, 0.725])
_C = np.array([int(k) for k in """
232 219 207 234 220 206 235 221 208 233 220 207 232 218 206 227 216 205 224 212 202 205 197 194 201 194 191
236 219 203 237 220 205 238 221 207 237 221 207 235 220 205 233 218 203 228 214 200 207 198 191 204 195 188
241 218 195 242 219 196 242 219 196 242 219 197 239 219 196 237 215 195 233 213 194 208 194 185 207 192 184
248 214 181 251 218 183 253 222 185 252 221 186 253 216 177 248 214 181 244 211 180 212 191 178 209 187 174
254 206 162 254 208 161 254 213 163 254 213 166 253 209 167 247 204 168 240 199 167 214 184 166 209 178 162
253 192 140 253 199 137 253 215 149 253 209 151 254 198 150 249 195 152 241 191 153 199 172 161 188 167 158
254 192 134 254 194 127 254 222 134 253 196 129 248 184 137 244 184 144 239 185 149 197 168 155 192 166 154
226 170 138 239 171 125 253 237 154 238 171 128 226 172 140 232 176 142 228 177 147 194 163 152 188 160 152
196 158 142 220 160 128 254 185 108 229 166 128 212 167 144 206 166 146 202 167 149 180 158 152 174 156 152
180 149 141 198 151 130 234 158 115 196 153 134 184 153 143 180 154 145 184 160 149 166 152 148 160 148 146
181 150 139 189 148 130 210 154 125 192 150 133 171 148 141 166 148 140 172 153 146 162 149 146 155 145 143
201 164 147 215 167 140 216 164 135 213 166 140 205 165 145 190 160 145 190 160 148 172 157 151 170 156 150
211 170 147 225 174 143 237 179 138 238 182 146 223 178 150 215 175 152 212 174 153 176 160 153 172 157 152
""".split()]).reshape(13, 9, 3) / 255.0


def _tabla():
    C = _C.copy()
    for k in range(5, 13):  # el resplandor del sol se agrega aparte
        C[k, 2] = (C[k, 1] + C[k, 3]) / 2
    return C


def base(x, y):
    """Color de pantalla del cielo sin nubes ni sol, en coordenadas de la foto."""
    C = _tabla()
    ny, nx = 240, 200
    gy, gx = np.linspace(-0.4, 0.80, ny), np.linspace(-0.3, 1.3, nx)
    F = pchip(np.clip(gy, _Y[0], _Y[-1]), _Y, C.reshape(13, -1)).reshape(ny, 9, 3)
    G = pchip(np.clip(gx, _X[0], _X[-1]), _X, F.transpose(1, 0, 2).reshape(9, -1)).reshape(nx, ny, 3).transpose(1, 0, 2)
    k = np.exp(-0.5 * (np.arange(-14, 15) / 5.0) ** 2)
    k /= k.sum()
    P = np.pad(G, ((14, 14), (14, 14), (0, 0)), "edge")
    P = np.apply_along_axis(lambda q: np.convolve(q, k, "valid"), 1, P)
    k2 = np.exp(-0.5 * (np.arange(-14, 15) / 2.0) ** 2)
    G = np.apply_along_axis(lambda q: np.convolve(q, k2 / k2.sum(), "valid"), 0, P)
    fy, fx = np.clip((y - gy[0]) / (gy[1] - gy[0]), 0, ny - 1.001), np.clip((x - gx[0]) / (gx[1] - gx[0]), 0, nx - 1.001)
    i, j = fy.astype(int), fx.astype(int)
    a, b = (fy - i)[..., None], (fx - j)[..., None]
    return (G[i, j] * (1 - a) + G[i + 1, j] * a) * (1 - b) + (G[i, j + 1] * (1 - a) + G[i + 1, j + 1] * a) * b


def lineal(c):
    return np.where(c <= 0.04045, c / 12.92, ((np.maximum(c, 0) + 0.055) / 1.055) ** 2.4)


def pantalla(c):
    c = np.clip(c, 0, None)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def _nubes(x, y, h, w, s=0, e=(1.0, 1.0)):
    """Pocos jirones finos, alargados: densidad 0-1 y borde inferior encendido por el sol bajo."""
    a = ruido2(0, 6, 3, 11 + s, 0.50, (h, w), (9.0 * e[0], e[1]))
    b = ruido2(0, 6, 7, 12 + s, 0.58, (h, w), (5.0 * e[0], e[1]))
    c = ruido2(0, 5, 30, 13 + s, 0.62, (h, w), (3.2 * e[0], e[1]))
    d = 0.60 * a + 0.27 * b + 0.13 * c
    franjas = 0.55 * np.exp(-(((y - 0.235) / 0.035) ** 2)) + 1.0 * np.exp(-(((y - 0.405) / 0.045) ** 2)) + 0.35 * np.exp(-(((y - 0.07) / 0.05) ** 2))
    n = suavizar(0.60 - 0.10 * np.clip(franjas, 0, 1), 0.86, d) * (0.20 + 0.80 * np.clip(franjas, 0, 1)) * suavizar(0.60, 0.50, y)
    borde = np.clip(n - np.roll(n, max(h // 160, 1), 0), 0, 1)  # la fila 0 está abajo
    return n, borde


def cielo(az, el, detalle=True, sol=True, s=0, e=(1.0, 1.0)):
    """Radiancia lineal del cielo para una rejilla (filas = elevación, columnas = azimut)."""
    x, y = a_foto(az, el)
    h, w = az.shape
    C = base(x, y)
    if detalle:
        n, borde = _nubes(x, y, h, w, s, e)
        izq = suavizar(0.95, 0.05, x)[..., None]
        C = C - n[..., None] * np.array([0.085, 0.150, 0.130]) * (0.55 + 0.45 * izq) + borde[..., None] * np.array([0.05, 0.09, 0.02]) * (0.3 + izq)
        # banco de bruma: techo irregular con bultos blandos
        g1 = ruido2(0, 5, 6, 21 + s, 0.50, (h, w), (1.9 * e[0], e[1]))
        g2 = ruido2(0, 6, 15, 23 + s, 0.60, (h, w), (2.0 * e[0], e[1]))
        g = 0.62 * g1 + 0.38 * g2
        techo = 0.572 - 0.075 * (g1 - 0.5) - 0.03 * (g2 - 0.5)
        dentro = suavizar(-0.030, 0.045, y - techo) * suavizar(0.725, 0.655, y)
        fuera = suavizar(0.50, 0.56, y) * (1 - suavizar(-0.030, 0.045, y - techo))
        C = C * (1 - (dentro * (0.055 + 0.20 * (g - 0.42)))[..., None] * np.array([0.85, 1.0, 0.92]))
        C = C + (fuera * 0.055)[..., None] * np.array([1.0, 0.72, 0.42])
    L = lineal(np.clip(C, 0, 1))
    if not sol:
        return L
    ang = np.arccos(np.clip(np.cos(el) * np.cos(az) * SOL_DIR[0] + np.cos(el) * np.sin(az) * SOL_DIR[1] + np.sin(el) * SOL_DIR[2], -1, 1))
    g = np.degrees(ang)
    halo = 0.30 * np.exp(-((g / 1.7) ** 1.2)) + 0.075 * np.exp(-(g / 7.0))
    velo = 1.0
    if detalle:
        velo = 0.80 + 0.40 * ruido2(0, 6, 9, 22, 0.55, (h, w), (4.5, 1.0))
    cerca = np.exp(-((g / 1.9) ** 1.3))[..., None]  # aureola amarilla
    L = L * (1 - cerca * np.array([0.0, 0.0, 0.42])) + cerca * np.array([0.10, 0.17, 0.0])
    L = L + (halo * velo)[..., None] * np.array([1.0, 0.60, 0.16])
    disco = suavizar(0.60, 0.42, g)
    if detalle:  # un jirón cruza el tercio inferior del sol
        baja = np.degrees(el) - np.degrees(np.arcsin(SOL_DIR[2]))
        disco = disco * (1 - 0.55 * np.exp(-(((baja + 0.27 + 0.05 * np.sin(np.degrees(az) * 5)) / 0.07) ** 2)) - 0.35 * suavizar(-0.36, -0.48, baja))
    disco = disco[..., None]
    return L * (1 - disco) + disco * np.array([1.45, 1.05, 0.40])


VENTANA = (-1.36, 0.24, -0.035, 0.66)  # azimut y elevación que cubre la imagen nítida


def parche(w=3400, h=1480, sol=True):
    az, el = np.meshgrid(np.linspace(VENTANA[0], VENTANA[1], w), np.linspace(VENTANA[2], VENTANA[3], h))
    C = cielo(az, el, True, sol)
    u, v = np.linspace(0, 1, w)[None], np.linspace(0, 1, h)[:, None]
    a = np.minimum(suavizar(0, 0.05, u) * suavizar(1, 0.95, u), suavizar(1, 0.92, v))
    return np.concatenate([C, np.broadcast_to(a, (h, w))[..., None]], -1).astype(np.float32)


def panorama(w=1024, h=512):
    """Cielo completo de baja resolución: ilumina el barco y se refleja en el agua. u = 0,5 − az/2π."""
    az, el = np.meshgrid(np.pi - (np.arange(w) + 0.5) / w * 2 * np.pi, ((np.arange(h) + 0.5) / h - 0.5) * np.pi)
    C = cielo(az, np.maximum(el, 0.0), False)
    atras = suavizar(0.9, 2.4, np.abs((az - SOL[0] + np.pi) % (2 * np.pi) - np.pi))[..., None]
    cen = suavizar(0.35, 1.3, el)[..., None]
    C = C * (1 - atras * (1 - cen)) + lineal(np.array([0.855, 0.765, 0.730])) * atras * (1 - cen)
    C = C * (1 - cen) + lineal(np.array([0.865, 0.835, 0.815])) * cen
    abajo = suavizar(0.0, -0.10, el)[..., None]
    return (C * (1 - 0.62 * abajo)).astype(np.float32)


VUELTA = (-0.035, 0.875)  # elevación que cubre el panorama del visor


def vuelta(w=4096, h=592):
    """Cielo de 360° para el visor, sin el sol ni su halo: la ventana de la foto al frente y jirones propios alrededor."""
    az1, el1 = np.pi - (np.arange(w) + 0.5) / w * 2 * np.pi, VUELTA[0] + (np.arange(h) + 0.5) / h * (VUELTA[1] - VUELTA[0])
    az, el = np.meshgrid(az1, el1)
    v = VENTANA
    escala = ((VUELTA[1] - VUELTA[0]) / (v[3] - v[2]), 2 * np.pi / (v[1] - v[0]))
    C, otro = (cielo(q, el, True, False, 100, escala) for q in (az, 2 * EJE - az))
    lado = np.abs((az - EJE + np.pi) % (2 * np.pi) - np.pi)  # detrás, los dos extremos de la foto se funden
    C = C + (otro - C) * 0.5 * suavizar(1.05, np.pi, lado)[..., None]
    atras = suavizar(0.9, 2.4, np.abs((az - SOL[0] + np.pi) % (2 * np.pi) - np.pi))[..., None]
    cen = suavizar(0.35, 0.85, el)[..., None]
    C = C * (1 - 0.55 * atras * (1 - cen)) + lineal(np.array([0.855, 0.765, 0.730])) * 0.55 * atras * (1 - cen)
    C = C * (1 - cen) + lineal(np.array([0.865, 0.835, 0.815])) * cen
    P = parche(sol=False)
    k = 3  # la imagen nítida tiene el triple de detalle: se promedia antes de leerla
    ph, pw = P.shape[0] // k, P.shape[1] // k
    P = P[: ph * k, : pw * k].reshape(ph, k, pw, k, 4).mean((1, 3))
    i = np.clip((el - v[2]) / (v[3] - v[2]) * ph - 0.5, 0, ph - 1.001)
    d = (az - v[0] + np.pi) % (2 * np.pi) - np.pi
    j = np.clip(d / (v[1] - v[0]) * pw - 0.5, 0, pw - 1.001)
    a, b = (i % 1)[..., None], (j % 1)[..., None]
    i, j = i.astype(int), j.astype(int)
    Q = (P[i, j] * (1 - a) + P[i + 1, j] * a) * (1 - b) + (P[i, j + 1] * (1 - a) + P[i + 1, j + 1] * a) * b
    borde = suavizar(0, 0.16, d) * suavizar(v[1] - v[0], v[1] - v[0] - 0.16, d) * suavizar(0.58, 0.40, el)
    m = np.where((d > 0) & (d < v[1] - v[0]), borde, 0)[..., None]
    return (C * (1 - m) + Q[..., :3] * m).astype(np.float32)


def bruma_horizonte(w=1024):
    """Tira 1-D con el color de la bruma lejana según el azimut, para fundir mar y barco con el cielo."""
    az = np.pi - (np.arange(w) + 0.5) / w * 2 * np.pi
    x, _ = a_foto(az, np.full(w, 0.0))
    C = lineal(base(x, np.full(w, 0.715)))
    g = np.abs((az - SOL[0] + np.pi) % (2 * np.pi) - np.pi)
    C = C + (0.10 * np.exp(-np.degrees(g) / 6.0))[:, None] * np.array([1.0, 0.62, 0.25])
    return C.astype(np.float32)
