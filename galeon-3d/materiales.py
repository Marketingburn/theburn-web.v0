"""Materiales procedurales (madera, dorados, lona, agua), bruma y cielo."""
import math

import bpy
import numpy as np

import cielo
from formas import imagen


class Red:
    """Atajo para armar nodos: r("TexNoise", {"Scale": 3}) devuelve la salida lista para conectar."""

    def __init__(self, nt):
        self.nt = nt
        nt.nodes.clear()

    def __call__(self, tipo, e=None, sal=0, **props):
        n = self.nt.nodes.new("ShaderNode" + tipo)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (e or {}).items():
            self.pon(n.inputs[k], v)
        return n.outputs[sal]

    def pon(self, i, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.nt.links.new(v, i)
        elif i.type == "RGBA":
            i.default_value = (*v[:3], 1.0)
        else:
            i.default_value = v

    def m(self, op, a, b=0.0, c=0.0, tope=False):
        return self("Math", {0: a, 1: b, 2: c}, operation=op, use_clamp=tope)

    def mas(self, a, b): return self.m("ADD", a, b)
    def por(self, a, b): return self.m("MULTIPLY", a, b)
    def lin(self, a, k, c): return self.m("MULTIPLY_ADD", a, k, c)

    def mezcla(self, f, a, b, modo="MIX"):
        return self("Mix", {0: f, 6: a, 7: b}, 2, data_type="RGBA", blend_type=modo)

    def escala(self, col, f):
        return self("VectorMath", {0: col, 3: f}, operation="SCALE")

    def rango(self, v, a, b, c=0.0, d=1.0):
        return self("MapRange", {0: v, 1: a, 2: b, 3: c, 4: d}, interpolation_type="SMOOTHSTEP")

    def ruido(self, vec, escala, det=4.0, rug=0.55, dist=0.0):
        return self("TexNoise", {"Vector": vec, "Scale": escala, "Detail": det, "Roughness": rug, "Distortion": dist})

    def estira(self, vec, s, loc=(0, 0, 0)):
        return self("Mapping", {"Vector": vec, "Scale": s, "Location": loc})

    def xyz(self, v):
        return self("SeparateXYZ", {0: v}).node.outputs

    def termina(self, shader, bruma=None):
        if bruma:
            g = self.nt.nodes.new("ShaderNodeGroup")
            g.node_tree = bruma
            self.nt.links.new(shader, g.inputs[0])
            shader = g.outputs[0]
        n = self.nt.nodes.new("ShaderNodeOutputMaterial")
        self.nt.links.new(shader, n.inputs[0])


# ---------------------------------------------------------------- bruma
class Bruma:
    """Bruma calculada en cada material: crece con la distancia, se pega al agua y se mueve en ciclo."""

    def __init__(self, lejos=250.0, altura=11.0, rocio=0.5):
        im = imagen("bruma", np.repeat(cielo.bruma_horizonte()[None], 4, 0), "Linear Rec.709")
        g = self.grupo = bpy.data.node_groups.new("Bruma", "ShaderNodeTree")
        g.interface.new_socket("Shader", in_out="INPUT", socket_type="NodeSocketShader")
        g.interface.new_socket("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
        r = Red(g)
        ent, sal = g.nodes.new("NodeGroupInput"), g.nodes.new("NodeGroupOutput")
        pos = r("NewGeometry", sal="Position")
        x, y, z = r.xyz(pos)
        ix, iy, _ = r.xyz(r("NewGeometry", sal="Incoming"))
        az = r.m("ARCTAN2", r.por(iy, -1.0), r.por(ix, -1.0))
        col = r("TexImage", {0: r("CombineXYZ", {0: r.lin(az, -1 / (2 * math.pi), 0.5), 1: 0.5})}, image=im, extension="REPEAT")
        self.capas = []
        n = r.lin(self._ciclo(r, pos, (0.030, 0.030, 0.085), (0.11, 0.11, 0.24)), 3.4, 0.5)
        n = r.m("MINIMUM", r.m("MAXIMUM", n, 0.0), 1.3)
        D = r("CameraData", sal="View Distance")
        zp = r.m("MAXIMUM", z, 0.0)
        bajo = r.m("EXPONENT", r.por(zp, -1 / altura))
        tau = r.por(r.m("POWER", r.por(D, 1 / lejos), 2.2), r.mas(0.22, r.por(bajo, r.lin(n, 1.15, 0.35))))
        # rocío levantado por el casco
        el = r.m("SQRT", r.mas(r.m("POWER", r.m("ABSOLUTE", r.m("DIVIDE", x, 20.5)), 2.0), r.m("POWER", r.m("ABSOLUTE", r.m("DIVIDE", y, 11.0)), 2.0)))
        roc = r.por(r.rango(el, 2.0, 0.55), r.m("EXPONENT", r.por(zp, -1 / 2.6)))
        roc = r.por(r.por(roc, r.rango(n, 0.10, 1.05, 0.35, 0.95)), r.por(r.rango(z, 1.5, 0.3, 1.0, 2.4), rocio))
        tt = r.mas(tau, roc)
        f = r.m("SUBTRACT", 1.0, r.m("EXPONENT", r.por(tt, -1.0)))
        claro = r.mezcla(r.m("DIVIDE", roc, r.mas(tt, 1e-4)), col, r.mezcla(0.62, col, (0.72, 0.58, 0.50)))
        lp = r("LightPath").node.outputs
        f = r.por(f, r.m("MAXIMUM", lp["Is Camera Ray"], lp["Is Glossy Ray"]))
        em = r("Emission", {0: claro, 1: 1.0})
        g.links.new(r("MixShader", {0: f, 1: ent.outputs[0], 2: em}), sal.inputs[0])

    def _ciclo(self, r, pos, e1, e2, vel=1.0):
        """Ruido en movimiento que calza al cerrar el ciclo (media 0)."""
        suma = None
        for k in range(2):
            a, b = r.estira(pos, e1), r.estira(pos, e2)
            n = r.lin(r.ruido(a, 1.0, 4, 0.55, 0.4), 0.62, r.por(r.ruido(b, 1.0, 5, 0.6, 0.5), 0.38))
            p = r.por(r.m("SUBTRACT", n, 0.5), 1.0)
            self.capas.append((k, a.node, b.node, p.node, vel))
            suma = p if suma is None else r.mas(suma, p)
        return suma

    def cortina(self, nombre, alfa=0.5, semilla=0.0, techo=5.5):
        """Pared translúcida de bruma: vellones con techo irregular que se desvanecen de canto."""
        m = bpy.data.materials.new(nombre)
        r = Red(m.node_tree)
        ge = r("NewGeometry").node.outputs
        x, y, z = r.xyz(ge["Position"])
        pos = r("VectorMath", {0: ge["Position"], 1: (semilla, 2.3 * semilla, 0.7 * semilla)}, operation="ADD")
        n = r.lin(self._ciclo(r, pos, (0.085, 0.085, 0.15), (0.33, 0.33, 0.46), 2.0), 2.6, 0.5)
        d = r.rango(r.m("SUBTRACT", n, r.lin(z, 1 / techo, 0.02)), 0.0, 0.62)
        d = r.por(d, r.rango(z, 0.0, 0.9))
        canto = r.m("ABSOLUTE", r("VectorMath", {0: ge["Incoming"], 1: ge["True Normal"]}, 1, operation="DOT_PRODUCT"))
        a = r.por(r.por(d, r.rango(canto, 0.05, 0.55)), alfa)
        ix, iy, _ = r.xyz(ge["Incoming"])
        az = r.m("ARCTAN2", r.por(iy, -1.0), r.por(ix, -1.0))
        col = r("TexImage", {0: r("CombineXYZ", {0: r.lin(az, -1 / (2 * math.pi), 0.5), 1: 0.5})}, image=bpy.data.images["bruma"], extension="REPEAT")
        em = r("Emission", {0: r.mezcla(0.45, col, (0.74, 0.60, 0.52)), 1: r.lin(n, 0.22, 0.90)})
        r.termina(r("MixShader", {0: a, 1: r("BsdfTransparent"), 2: em}))
        return m

    def cuadro(self, t):
        """Dos capas que derivan y se turnan: al cerrar el ciclo quedan idénticas."""
        for k, a, b, p, v in self.capas:
            f = (t + 0.5 * k) % 1.0
            w = math.sin(math.pi * f) ** 2
            q = f - 0.5
            a.inputs["Location"].default_value = (0.42 * v * q + 7.3 * k, 0.55 * v * q, -0.10 * v * q)
            b.inputs["Location"].default_value = (1.5 * v * q + 3.1 * k, 1.9 * v * q, -0.55 * v * q)
            p.inputs[1].default_value = w / math.sqrt(math.sin(math.pi * t) ** 4 + math.cos(math.pi * t) ** 4)


def mundo(luz=1.0):
    w = bpy.data.worlds.new("cielo")
    r = Red(w.node_tree)
    d = r("TexCoord", sal="Generated")
    x, y, z = r.xyz(d)
    v0 = cielo.VENTANA
    az, el = r.m("ARCTAN2", y, x), r.m("ARCSINE", z)
    u = r.m("DIVIDE", r.m("SUBTRACT", az, v0[0]), v0[1] - v0[0])
    v = r.m("DIVIDE", r.m("SUBTRACT", el, v0[2]), v0[3] - v0[2])
    pn = r("TexEnvironment", {0: d}, image=imagen("pano", cielo.panorama(), "Linear Rec.709"))
    pa = r("TexImage", {0: r("CombineXYZ", {0: u, 1: v})}, image=imagen("parche", cielo.parche(), "Linear Rec.709"), extension="CLIP", interpolation="Cubic").node.outputs
    lp = r("LightPath").node.outputs
    cam = lp["Is Camera Ray"]
    col = r.mezcla(r.por(pa["Alpha"], cam), pn, pa["Color"])
    ve = r.m("MAXIMUM", cam, lp["Is Glossy Ray"])
    b = r("Background", {0: col, 1: r.lin(ve, 1.0 - luz, luz)})
    n = w.node_tree.nodes.new("ShaderNodeOutputWorld")
    w.node_tree.links.new(b, n.inputs[0])
    w.cycles.sampling_method = "MANUAL"
    w.cycles.sample_map_resolution = 512
    return w


# ---------------------------------------------------------------- materiales del barco
def _nuevo(nombre):
    m = bpy.data.materials.new(nombre)
    r = Red(m.node_tree)
    return m, r, r("UVMap", uv_map="UV"), r("TexCoord", sal="Object"), r("Attribute", sal="Factor", attribute_name="azar")


def madera(nombre, bru, c1, c2, tabla=None, rug=0.62, casco=False, claro=(0.30, 0.225, 0.165), gasto=0.35, veta=1.0):
    m, r, uv, ob, azar = _nuevo(nombre)
    g = r.ruido(r.estira(uv, (0.55, 8.5, 1)), 1.5 * veta, 7, 0.62, 0.3)
    b = r.ruido(ob, 0.23, 5, 0.6)
    fino = r.ruido(ob, 5.5, 5, 0.65)
    chorreo = r.ruido(r.estira(uv, (1.7, 0.13, 1)), 1.4, 6, 0.66)
    tono = r.lin(g, 1.1, -0.05)
    alto = r.por(g, 0.45)
    junta = None
    if tabla:
        k = r("TexBrick", {"Vector": uv, "Color1": (0, 0, 0), "Color2": (1, 1, 1), "Mortar": (0.5, 0.5, 0.5), "Scale": 1.0, "Mortar Size": 0.026, "Mortar Smooth": 0.35, "Brick Width": tabla[0], "Row Height": tabla[1]}, offset=0.37, offset_frequency=3).node.outputs
        junta = k["Factor"]
        tono = r.lin(r("RGBToBW", {0: k["Color"]}), 0.85, r.por(g, 0.40))
        alto = r.mas(r.lin(junta, -1.2, 1.0), r.mas(alto, r.por(r("RGBToBW", {0: k["Color"]}), 0.25)))
    c = r.mezcla(tono, c1, c2)
    c = r.escala(c, r.lin(b, 1.10, 0.42))
    c = r.escala(c, r.rango(chorreo, 0.50, 0.76, 1.0, 0.40))
    c = r.mezcla(r.por(r.rango(r.mas(r.por(chorreo, 0.4), r.por(fino, 0.6)), 0.52, 0.70), gasto), c, claro)
    c = r.escala(c, r.lin(azar, 0.50, 0.74))
    ru = r.lin(g, -0.22, rug + 0.10)
    if junta is not None:
        c = r.escala(c, r.lin(junta, -0.72, 1.0))
    if casco:
        z = r.xyz(r("NewGeometry", sal="Position"))[2]
        zz = r.mas(z, r.lin(chorreo, 1.6, -0.8))
        hum = r.rango(zz, 1.35, 0.25)
        sal = r.por(r.rango(zz, 0.7, 1.4), r.rango(zz, 2.6, 1.5))
        c = r.mezcla(r.por(sal, r.por(fino, 0.42)), c, (0.33, 0.29, 0.25))
        c = r.mezcla(r.por(hum, 0.86), c, (0.012, 0.013, 0.010))
        ru = r.lin(hum, -0.34, ru)
    n = r("Bump", {"Strength": 0.85, "Distance": 0.035, "Height": alto})
    s = r("BsdfPrincipled", {"Base Color": c, "Roughness": ru, "Specular IOR Level": 0.32, "Normal": n})
    r.termina(s, bru)
    return m


def dorado(nombre, bru, c1, c2, sucio=0.5):
    m, r, uv, ob, azar = _nuevo(nombre)
    a = r.ruido(ob, 1.7, 5, 0.6)
    f = r.ruido(ob, 9.0, 5, 0.65)
    mug = r.rango(r.mas(r.por(a, 0.5), r.por(f, 0.5)), 0.60 - 0.22 * sucio, 0.66 - 0.10 * sucio)
    c = r.escala(r.mezcla(f, c1, c2), r.lin(azar, 0.35, 0.80))
    c = r.mezcla(r.por(mug, 0.88), c, (0.045, 0.028, 0.017))
    s = r("BsdfPrincipled", {"Base Color": c, "Metallic": r.lin(mug, -0.72, 0.86), "Roughness": r.lin(mug, 0.24, 0.42), "Normal": r("Bump", {"Strength": 0.4, "Distance": 0.012, "Height": f})})
    r.termina(s, bru)
    return m


def liso(nombre, bru, col, rug=0.6, metal=0.0, emite=None, varia=0.4):
    m, r, uv, ob, azar = _nuevo(nombre)
    f = r.ruido(ob, 3.0, 4, 0.6)
    c = r.escala(r("RGB").node.outputs[0], r.lin(azar, varia, 1 - varia / 2))
    c.node.inputs[0].links[0].from_node.outputs[0].default_value = (*col, 1)
    c = r.escala(c, r.lin(f, 0.9, 0.55))
    e = {"Base Color": c, "Roughness": rug, "Metallic": metal, "Specular IOR Level": 0.35}
    if emite:
        e["Emission Color"] = emite[0]
        e["Emission Strength"] = r.por(emite[1], r.rango(azar, 0.05, 0.95, 0.35, 1.25))
    r.termina(r("BsdfPrincipled", e), bru)
    return m


def tela(nombre, bru, color, grosor=None, paso=0.52, relieve=0.02):
    """Lona: refleja y deja pasar luz. `color` y `grosor` son imágenes en numpy."""
    m, r, uv, ob, azar = _nuevo(nombre)
    ci = r("TexImage", {0: uv}, image=imagen(nombre + "_c", color), extension="EXTEND", interpolation="Cubic")
    if grosor is None:
        f, h = paso, r.ruido(ob, 2.2, 5, 0.6)
    else:
        gi = r("RGBToBW", {0: r("TexImage", {0: uv}, image=imagen(nombre + "_g", grosor, "Non-Color"), extension="EXTEND")})
        f, h = r.por(gi, paso), r.mas(r.por(gi, 0.8), r.por(r.ruido(r.estira(ob, (1, 1, 0.45)), 1.5, 6, 0.6), 1.6))
    n = r("Bump", {"Strength": 0.5, "Distance": relieve, "Height": h})
    d = r("BsdfDiffuse", {0: ci, 1: 0.6, 2: n})
    t = r("BsdfTranslucent", {0: r.mezcla(1.0, ci, (1.0, 0.93, 0.82), "MULTIPLY"), 1: n})
    r.termina(r("MixShader", {0: f, 1: d, 2: t}), bru)
    return m


def agua(bru):
    m, r, uv, ob, azar = _nuevo("agua")
    ru = r("Attribute", sal="Factor", attribute_name="rug")
    es = r("Attribute", sal="Factor", attribute_name="espuma")
    a = r("BsdfPrincipled", {"Base Color": (0.070, 0.070, 0.072), "Roughness": ru, "IOR": 1.55, "Specular IOR Level": 0.5})
    e = r("BsdfDiffuse", {0: (0.66, 0.62, 0.60)})
    r.termina(r("MixShader", {0: r.por(es, 0.80), 1: a, 2: e}), bru)
    return m


def del_barco(bru):
    M = {}
    M["casco"] = madera("casco", bru, (0.040, 0.017, 0.009), (0.200, 0.090, 0.044), (6.5, 0.30), 0.60, True, gasto=0.30)
    M["casco_alto"] = madera("casco_alto", bru, (0.045, 0.020, 0.011), (0.205, 0.096, 0.048), (5.0, 0.24), 0.62, gasto=0.36)
    M["pintura"] = madera("pintura", bru, (0.010, 0.019, 0.022), (0.022, 0.042, 0.046), (3.0, 0.26), 0.52, gasto=0.16, claro=(0.13, 0.085, 0.055))
    M["pintura_lado"] = madera("pintura_lado", bru, (0.012, 0.022, 0.025), (0.028, 0.050, 0.052), (4.0, 0.24), 0.55, gasto=0.20, claro=(0.15, 0.095, 0.06))
    M["friso"] = madera("friso", bru, (0.016, 0.026, 0.028), (0.034, 0.052, 0.050), None, 0.55, gasto=0.20, claro=(0.16, 0.10, 0.06))
    M["madera_osc"] = madera("madera_osc", bru, (0.020, 0.012, 0.008), (0.062, 0.034, 0.021), None, 0.60, gasto=0.22, claro=(0.17, 0.115, 0.08))
    M["palo"] = madera("palo", bru, (0.050, 0.026, 0.014), (0.135, 0.074, 0.040), None, 0.52, gasto=0.18, claro=(0.24, 0.16, 0.10))
    M["cubierta"] = madera("cubierta", bru, (0.16, 0.115, 0.075), (0.27, 0.20, 0.135), (4.0, 0.16), 0.70, gasto=0.2)
    M["oro"] = dorado("oro", bru, (0.50, 0.30, 0.095), (0.34, 0.185, 0.055), 0.60)
    M["oro_viejo"] = dorado("oro_viejo", bru, (0.30, 0.175, 0.060), (0.19, 0.105, 0.036), 0.92)
    M["rojo"] = liso("rojo", bru, (0.150, 0.020, 0.014), 0.55)
    M["negro"] = liso("negro", bru, (0.010, 0.009, 0.008), 0.5)
    M["hierro"] = liso("hierro", bru, (0.022, 0.020, 0.019), 0.48, 0.5)
    M["vidrio"] = liso("vidrio", bru, (0.030, 0.026, 0.022), 0.12, 0.0, ((1.0, 0.42, 0.12), 0.07))
    M["farol"] = liso("farol", bru, (0.30, 0.18, 0.08), 0.25, 0.0, ((1.0, 0.50, 0.16), 0.32), 0.1)
    M["cabo"] = liso("cabo", bru, (0.105, 0.068, 0.040), 0.85)
    M["cabo_osc"] = liso("cabo_osc", bru, (0.024, 0.016, 0.012), 0.80)
    return M
