"""Escena completa. Uso:
  Blender --background --factory-startup --python escena.py -- --cuadros 0 --ancho 1920 --muestras 64 --sal carpeta
"""
import argparse
import math
import os
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

import barco
import cielo
import formas
import mar
import materiales
import telas

CACHE = os.environ.get("GALEON_CACHE", os.path.join(AQUI, "cache"))
TAU = 2 * math.pi
EXPO = -1.5  # se guarda oscuro en 16 bits para no quemar el sol; grado.py lo recupera
CORTES = {  # proporción, campo horizontal, centro del barco en x, horizonte en y
    "escritorio": (16 / 9, cielo.HF, 0.725, 0.73),
    "celular": (9 / 16, 37.5, 0.50, 0.334),  # el barco completo queda sobre el texto, también con las barras del navegador
}


def opciones():
    a = argparse.ArgumentParser()
    a.add_argument("--cuadros", default="0")
    a.add_argument("--n", type=int, default=240)
    a.add_argument("--corte", default="escritorio")
    a.add_argument("--ancho", type=int, default=1920)
    a.add_argument("--muestras", type=int, default=64)
    a.add_argument("--borde", default="")
    a.add_argument("--sal", default=os.path.join(CACHE, "cuadros"))
    a.add_argument("--ciclo", action="store_true", help="velas en movimiento (npy del ciclo)")
    a.add_argument("--luz", type=float, default=1.35)
    a.add_argument("--sol", type=float, default=3.3)
    a.add_argument("--destello", type=float, default=0.045)
    a.add_argument("--umbral", type=float, default=0, help="muestreo adaptativo; 0 lo apaga")
    a.add_argument("--filtro", type=float, default=1.5, help="ancho del filtro de pixel")
    a.add_argument("--semilla", type=int, default=7, help="la misma en todos los cuadros: medido, el parpadeo baja de 1,42 a 1,14 (referencia 1,04); -1 la cambia en cada uno")
    a.add_argument("--salta", action="store_true", help="no repite cuadros ya hechos")
    return a.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])


def guarda(nombre, hacer):
    """Las texturas pintadas tardan: se calculan una vez."""
    f = os.path.join(CACHE, nombre + ".npz")
    if not os.path.exists(f):
        np.savez(f, *hacer())
    d = np.load(f)
    return [d[k] for k in d.files]


def fija_atributo(me, nombre, v):
    a = me.attributes.get(nombre) or me.attributes.new(nombre, "FLOAT", "POINT")
    a.data.foreach_set("value", np.asarray(v, np.float32).ravel())


class Escena:
    def __init__(self, o):
        self.o = o
        bpy.ops.wm.read_factory_settings(use_empty=True)
        sc = self.sc = bpy.context.scene
        sc.render.engine = "CYCLES"
        pr = bpy.context.preferences.addons["cycles"].preferences
        pr.compute_device_type = "METAL"
        pr.get_devices()
        for d in pr.devices:
            d.use = d.type == "METAL"
        c = sc.cycles
        c.device = "GPU"
        c.samples, c.use_adaptive_sampling, c.adaptive_threshold = o.muestras, o.umbral > 0, o.umbral
        c.filter_width = o.filtro
        c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
        c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
        c.denoising_prefilter = "ACCURATE"
        c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 5, 2, 3, 3, 12
        c.sample_clamp_indirect, c.blur_glossy = 3.0, 0.8
        c.caustics_reflective = c.caustics_refractive = False
        sc.render.use_persistent_data = True
        sc.view_settings.view_transform, sc.view_settings.exposure = "Standard", EXPO
        sc.render.image_settings.file_format = "PNG"
        sc.render.image_settings.color_depth = "16"
        sc.render.image_settings.compression = 15
        razon, self.hf, self.cx, self.hy = CORTES[o.corte]
        sc.render.resolution_x, sc.render.resolution_y = o.ancho, round(o.ancho / razon / 2) * 2
        self.razon = razon
        sc.world = materiales.mundo(o.luz)
        self.bruma = materiales.Bruma()
        self._barco()
        self._mar()
        self._cortinas()
        self._luz()
        cam = self.cam = bpy.data.objects.new("camara", bpy.data.cameras.new("camara"))
        sc.collection.objects.link(cam)
        sc.camera = cam
        cam.data.sensor_width, cam.data.sensor_fit = 36, "HORIZONTAL"
        cam.data.clip_end = 9000

    def _barco(self):
        self.nave = bpy.data.objects.new("nave", None)
        self.sc.collection.objects.link(self.nave)
        M = materiales.del_barco(self.bruma.grupo)
        vs = self.velas = telas.velas()
        for p in barco.construir(vs):
            p.objeto(M, self.nave)
        self.formas_v, self.ob_v = {}, {}
        for k, v in enumerate(vs):
            n = v["n"]
            col, gr = guarda("tela_" + n, lambda v=v, k=k: telas.textura_vela(v, 72, v["n"] == "mayor", k))
            M[n] = materiales.tela("vela_" + n, self.bruma.grupo, col, gr)
            X = np.load(os.path.join(CACHE, ("ciclo_" if self.o.ciclo else "fija_") + n + ".npy"), mmap_mode="r")
            self.formas_v[n] = X
            P = telas.refinar(np.asarray(X[0] if self.o.ciclo else X, float))
            i, j = np.meshgrid(np.linspace(0, 1, P.shape[0]), np.linspace(0, 1, P.shape[1]), indexing="ij")
            m = formas.Malla("vela_" + n)
            m.mete(formas.rejilla(P, np.stack([i, j], -1)), n, 0.5, True)
            V, F = telas.relinga(P, 0.045)
            m.mete((V, np.zeros((len(V), 2)), F), "cabo", 0.5, True)
            self.ob_v[n] = m.objeto(M, self.nave)
        self.ob_b = {}
        for k, n in enumerate(telas.BANDERAS):
            col = guarda("bandera_" + n, lambda k=k: (telas.textura_bandera(512, 340, 60 + k, (0.80, 0.72, 0.58)),))[0]
            M["b_" + n] = materiales.tela("bandera_" + n, self.bruma.grupo, col, None, 0.40)
            P = telas.bandera(n, 0.0, self.viento)
            i, j = np.meshgrid(np.linspace(0, 1, P.shape[0]), np.linspace(0, 1, P.shape[1]), indexing="ij")
            m = formas.Malla("bandera_" + n)
            m.mete(formas.rejilla(P, np.stack([i, j], -1)), "b_" + n, 0.5, True)
            self.ob_b[n] = m.objeto(M, self.nave)

    viento = (-0.10, -0.99)

    def _mar(self):
        T = self.o.n / 24
        self.agua = mar.Mar(T)
        razon = self.razon
        filas = int(np.clip(self.sc.render.resolution_y * (1 - self.hy) * 2.1, 260, 1150))
        cols = int(np.clip(self.o.ancho * 0.62, 420, 1500))
        self.dim = (filas, cols)
        m = formas.Malla("mar")
        m.mete(formas.rejilla(np.zeros((filas, cols, 3))), "agua", 0.5, True)
        self.ob_mar = m.objeto({"agua": materiales.agua(self.bruma.grupo)})

    def _cortinas(self):
        """Anillos de bruma alrededor del casco: por delante lo velan, por detrás lo separan del fondo."""
        for k, (d, alfa, techo) in enumerate(((1.2, 0.42, 5.0), (3.0, 0.42, 4.6), (5.4, 0.36, 4.0), (8.6, 0.28, 3.4))):
            f = np.linspace(0, TAU, 121)
            z = np.linspace(-0.6, 9, 5)
            a, b, e = 17.6 + d, 4.7 + d, 0.80
            c, s = np.cos(f), np.sin(f)
            xy = np.stack([a * np.sign(c) * np.abs(c) ** e - 0.8, b * np.sign(s) * np.abs(s) ** e], -1)
            P = np.concatenate([np.broadcast_to(xy[:, None], (121, 5, 2)), np.broadcast_to(z[None, :, None], (121, 5, 1))], -1)
            n = f"cortina_{k}"
            m = formas.Malla(n)
            m.mete(formas.rejilla(P), n, 0.5, True)
            ob = m.objeto({n: self.bruma.cortina(n, alfa, 11.0 * k, techo)})
            ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = False

    def _luz(self):
        """Dos soles: el del barco y uno muy tenue solo para el destello en el agua."""
        barco_ = [ob for ob in bpy.data.objects if ob.type == "MESH" and ob is not self.ob_mar and not ob.name.startswith("cortina")]
        for n, e, ang, col, quienes in (("sol", self.o.sol, 6.0, (1.0, 0.77, 0.55), barco_), ("sol_mar", self.o.destello, 1.7, (1.0, 0.56, 0.20), [self.ob_mar])):
            s = bpy.data.lights.new(n, "SUN")
            s.energy, s.angle, s.color = e, math.radians(ang), col
            ob = bpy.data.objects.new(n, s)
            ob.rotation_euler = Vector(-cielo.SOL_DIR).to_track_quat("-Z", "Y").to_euler()
            self.sc.collection.objects.link(ob)
            c = bpy.data.collections.new("recibe_" + n)
            for q in quienes:
                c.objects.link(q)
            ob.light_linking.receiver_collection = c

    def camara(self, t):
        """Encuadre: arco lento alrededor del barco, un ciclo por vuelta."""
        hf = math.radians(self.hf)
        tan, alto = math.tan(hf / 2), 1 / self.razon
        d = cielo.DIST if self.o.corte == "escritorio" else 118.0
        az = cielo.AZ_BARCO + math.radians(1.2) * math.sin(TAU * t)
        p = Vector((-math.cos(az) * d, math.sin(az) * d, cielo.ALTO_CAM + 0.12 * math.sin(TAU * t + 1.0)))
        eje = math.atan2(-p.y, -p.x) + math.atan((self.cx - 0.5) * 2 * tan)
        cab = math.atan((self.hy - 0.5) * alto * 2 * tan) + math.radians(0.10) * math.sin(TAU * t + 2.2)
        q = Vector((math.cos(eje) * math.cos(cab), math.sin(eje) * math.cos(cab), math.sin(cab)))
        self.cam.location = p
        self.cam.rotation_euler = q.to_track_quat("-Z", "Y").to_euler()
        self.cam.data.lens = 18 / tan
        return p, eje, tan * alto, cab

    def cuadro(self, i):
        t = (i % self.o.n) / self.o.n
        p, eje, tv, cab = self.camara(t)
        s = lambda k, f=0.0: math.sin(TAU * k * t + f)
        self.nave.rotation_euler = Euler((math.radians(-1.1 + 1.25 * s(1, 0.4) + 0.45 * s(2, 2.0)), math.radians(0.55 * s(2, 0.3) + 0.22 * s(3, 1.0)), math.radians(0.25 * s(1, 2.4))))
        self.nave.location = (0, 0, 0.17 * s(2, 1.4) + 0.07 * s(3, 0.2))
        if self.o.ciclo:
            for n, X in self.formas_v.items():
                P = telas.refinar(np.asarray(X[i % self.o.n], float))
                V = np.concatenate([P.reshape(-1, 3), telas.relinga(P, 0.045)[0]])
                self._mueve(self.ob_v[n], V)
        for n, ob in self.ob_b.items():
            self._mueve(ob, telas.bandera(n, t, self.viento).reshape(-1, 3))
        baja = math.atan(tv) - cab + 0.035
        x, y, paso, D = self.agua.rejilla(p, eje, math.radians(self.hf) + 0.10, baja, *self.dim)
        P, esp, rug = self.agua.cuadro(t, x, y, paso)
        self._mueve(self.ob_mar, P.reshape(-1, 3))
        fija_atributo(self.ob_mar.data, "espuma", esp)
        fija_atributo(self.ob_mar.data, "rug", rug)
        self.bruma.cuadro(t)
        self.sc.cycles.seed = i if self.o.semilla < 0 else self.o.semilla

    @staticmethod
    def _mueve(ob, V):
        ob.data.vertices.foreach_set("co", np.asarray(V, np.float32).ravel())
        ob.data.update()

    def saca(self, i):
        f = os.path.join(self.o.sal, f"{i:04d}.png")
        if self.o.salta and os.path.exists(f):
            return
        t0 = time.time()
        self.cuadro(i)
        r = self.sc.render
        for k, b in enumerate(self.o.borde.split(";")):  # recortes de revisión: "x0,x1,y0,y1;..."
            if b:
                x0, x1, y0, y1 = (float(q) for q in b.split(","))
                r.use_border = r.use_crop_to_border = True
                r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
                f = os.path.join(self.o.sal, f"{i:04d}_{k}.png")
            t1 = time.time()
            r.filepath = f
            bpy.ops.render.render(write_still=True)
            print(f"CUADRO {i} · prepara {t1 - t0:.1f} s · render {time.time() - t1:.1f} s", flush=True)
            t0 = time.time()


if __name__ == "__main__":
    o = opciones()
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(o.sal, exist_ok=True)
    t0 = time.time()
    e = Escena(o)
    print(f"ARMADO {time.time() - t0:.1f} s", flush=True)
    for tramo in o.cuadros.split(","):
        a, _, b = tramo.partition("-")
        for i in range(int(a), int(b or a) + 1):
            e.saca(i)
