"""Mar: oleaje por FFT que calza al cerrar el ciclo, estela del casco y espuma."""
import math

import numpy as np

from barco import S
from formas import ruido2, suavizar

G = 9.81
# lado de la loseta, longitudes de onda, qué se fija (altura o pendiente media) y cuánto, dispersión
BANDAS = (
    (163.0, 13.0, 163.0, "alto", 0.095, 6),
    (41.0, 4.2, 13.0, "pend", 0.052, 3),
    (17.0, 1.35, 4.2, "pend", 0.110, 4),
    (7.0, 0.36, 1.35, "pend", 0.150, 2),
    (3.1, 0.10, 0.36, "pend", 0.120, 1),
)


class Mar:
    def __init__(self, T=12.0, vel=1.5, rumbo=-0.45, semilla=5, n=256):
        self.T, self.vel, self.n = T, vel, n
        rng = np.random.default_rng(semilla)
        self.bandas = []
        for L, l0, l1, tipo, obj, disp in BANDAS:
            f = np.fft.fftfreq(n) * n * 2 * np.pi / L
            kx, ky = np.meshgrid(f, f, indexing="ij")
            k = np.hypot(kx, ky)
            k[0, 0] = 1
            c = (kx * math.cos(rumbo) + ky * math.sin(rumbo)) / k
            lam = 2 * np.pi / k
            P = np.exp(-((0.20 / k) ** 2)) / k**4 * (np.where(c > 0, np.abs(c) ** disp, 0) + (0.02 if disp > 2 else 0.10)) * ((lam > l0) & (lam <= l1))
            h = (rng.normal(size=k.shape) + 1j * rng.normal(size=k.shape)) * np.sqrt(P)
            pend = math.sqrt((np.abs(h) ** 2 * k**2).sum() / 2)
            h = h * obj / (math.sqrt((np.abs(h) ** 2).sum() / 2) if tipo == "alto" else pend)
            pend = math.sqrt((np.abs(h) ** 2 * k**2).sum() / 2)
            w = np.sqrt(G * k * (1 + (k / 370) ** 2)) - kx * vel  # frecuencia vista desde el barco
            self.bandas.append((L, math.sqrt(l0 * l1), h, np.round(w * T / (2 * np.pi)), kx / k, ky / k, pend))
        self._estela()
        self.f1 = ruido2(768, 7, 9, 31, 0.62)
        self.f2 = ruido2(512, 5, 4, 32, 0.55)
        u = np.linspace(0, 1, 200)
        P = S(u, 0.15 * np.ones(200), 1)
        o = np.argsort(P[:, 0])
        self.px, self.py = P[o, 0], P[o, 1]

    def _estela(self):
        """Olas de Kelvin de la proa y la popa: quietas respecto del barco."""
        self.gx, self.gy = np.linspace(-90, 22, 281), np.linspace(-60, 60, 301)
        X, Y = np.meshgrid(self.gx, self.gy, indexing="ij")
        k0 = G / self.vel**2
        Z = np.zeros_like(X)
        th = np.linspace(-1.30, 1.30, 160)
        for xs, am, fase in ((13.4, 1.0, 0.0), (-13.8, 0.75, 1.9)):
            A = xs - X
            r = np.hypot(np.maximum(A, 0), Y) + 3
            z = np.zeros_like(X)
            for t in th:
                k = k0 / math.cos(t) ** 2
                z += math.cos(t) ** 0.5 * math.exp(-((k / 5.5) ** 2)) * np.cos(k * (A * math.cos(t) + Y * math.sin(t)) + fase)
            Z += am * z / len(th) * suavizar(-1.0, 3.0, A) * np.sqrt(8 / r) * suavizar(1.02, 0.80, np.abs(Y) / (3 + 0.42 * np.maximum(A, 0)))
        self.kz = Z * 0.55

    def rejilla(self, cam, eje, hfov, baja, filas, cols):
        """Puntos del plano del mar vistos desde la cámara: densos donde la imagen los necesita."""
        az = eje + np.linspace(-hfov / 2, hfov / 2, cols)[::-1]
        dep = np.linspace(baja, cam[2] / 4200, filas)
        D = cam[2] / np.tan(dep)
        x = cam[0] + D[:, None] * np.cos(az)[None]
        y = cam[1] + D[:, None] * np.sin(az)[None]
        paso = np.maximum(D**2 / cam[2] * (dep[0] - dep[1]), D * hfov / cols)
        return x, y, np.broadcast_to(paso[:, None], x.shape), np.broadcast_to(D[:, None], x.shape)

    def _lee(self, F, u, v):
        n = F.shape[0]
        u, v = (u % 1.0) * n, (v % 1.0) * n
        i, j = u.astype(np.int32), v.astype(np.int32)
        a, b = (u - i).astype(np.float32), (v - j).astype(np.float32)
        i %= n
        j %= n
        i2, j2 = (i + 1) % n, (j + 1) % n
        if F.ndim == 3:
            a, b = a[..., None], b[..., None]
        return (F[i, j] * (1 - a) + F[i2, j] * a) * (1 - b) + (F[i, j2] * (1 - a) + F[i2, j2] * a) * b

    def cuadro(self, t, x, y, paso):
        """t va de 0 a 1. Devuelve posiciones, espuma y rugosidad por vértice."""
        n = self.n
        dx, dy, z = np.zeros(x.shape, np.float32), np.zeros(x.shape, np.float32), np.zeros(x.shape, np.float32)
        perdida = np.zeros(x.shape, np.float32)
        avance = self.vel * self.T * t
        racha = 0.45 + 1.1 * self._lee(self.f2, (x + avance) / (self.vel * self.T), y / (self.vel * self.T))  # manchas de viento
        for L, lam, h, m, cx, cy, pend in self.bandas:
            H = h * np.exp(-2j * np.pi * m * t)
            F = np.stack([np.fft.ifft2(H).real, np.fft.ifft2(1j * cx * H).real, np.fft.ifft2(1j * cy * H).real], -1).astype(np.float32) * n * n
            q = self._lee(F, x / L, y / L)
            a = suavizar(1.1, 4.0, lam / paso).astype(np.float32)
            g = a * (racha if lam < 5 else 1.0)
            z += q[..., 0] * g
            dx += 1.05 * q[..., 1] * g
            dy += 1.05 * q[..., 2] * g
            perdida += (1 - a * a) * pend**2 * (racha**2 if lam < 5 else 1.0)
        # estela y calma pegada al casco
        i, j = (x - self.gx[0]) / (self.gx[1] - self.gx[0]), (y - self.gy[0]) / (self.gy[1] - self.gy[0])
        d = (i >= 0) & (i < len(self.gx) - 1.01) & (j >= 0) & (j < len(self.gy) - 1.01)
        ii, jj = np.where(d, i, 0).astype(int), np.where(d, j, 0).astype(int)
        a, b = np.where(d, i - ii, 0), np.where(d, j - jj, 0)
        K = self.kz
        z += (np.where(d, (K[ii, jj] * (1 - a) + K[ii + 1, jj] * a) * (1 - b) + (K[ii, jj + 1] * (1 - a) + K[ii + 1, jj + 1] * a) * b, 0) * suavizar(1.2, 4.0, 5.0 / paso)).astype(np.float32)
        esp = self.espuma(t, x, y)
        z += 0.10 * esp
        rug = np.sqrt(np.sqrt(0.012**2 + 0.30 * perdida))
        return np.stack([x + dx, y + dy, z], -1), esp, rug

    def espuma(self, t, x, y):
        ax = np.abs(y)
        w = np.interp(x, self.px, self.py, left=0, right=0)
        proa, popa = self.px[-1], self.px[0]
        fuera = np.maximum(np.maximum(x - proa, popa - x), 0)
        lat = np.maximum(ax - w, 0)
        dist = np.hypot(fuera, np.where(fuera > 0, ax, lat))
        s = np.clip(proa - x, 0, 200)
        E = 0.95 * np.exp(-((dist / 0.55) ** 1.2)) * suavizar(popa - 1.5, popa + 1, x) * suavizar(proa + 1.2, proa - 0.5, x)
        cresta = 0.35 + 0.16 * s  # la ola de proa se abre hacia popa
        E = np.maximum(E, 1.05 * np.exp(-(((lat - cresta) / (0.35 + 0.075 * s)) ** 2)) * np.exp(-s / 13.0) * (x < proa + 0.4))
        atras = np.clip(popa + 1.0 - x, 0, 500)
        E = np.maximum(E, 0.86 * suavizar(1.15, 0.55, ax / (2.6 + 0.075 * atras)) * np.exp(-atras / 34.0) * (atras > 0))
        E = np.maximum(E, 0.55 * np.exp(-(((ax - 3.2 - 0.20 * atras) / (0.5 + 0.035 * atras)) ** 2)) * np.exp(-atras / 26.0) * (atras > 0))
        V = self.vel * self.T  # el tramo recorrido en un ciclo es la loseta de la espuma
        X = x + V * t
        r = 0.62 * self._lee(self.f1, X / V, y / V) + 0.38 * self._lee(self.f1, X * 3 / V + 0.31, y * 3 / V + 0.17)
        return (suavizar(1.02 - E, 1.32 - E, r + 0.10) * suavizar(0.03, 0.2, E)).astype(np.float32)
