"""Graba en el modelo la luz calculada por Cycles, para dibujarlo en vivo en el navegador. Uso:
  Blender --background --factory-startup --python graba.py -- [--muestras 256]
Deja cache/web_barco.npz (geometría y luz por esquina), cache/web_atlas.npy y cache/web_velas.npz.
La bruma y los reflejos dependen de la cámara: no se graban, los calcula el visor."""
import argparse
import math
import os
import subprocess
import sys
import time

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
sys.dont_write_bytecode = True

import bpy
import numpy as np
from mathutils import Vector

import barco
import cielo
import escena
import formas
import materiales
import telas

CACHE = escena.CACHE
ATLAS = (2048, 1024)
# material → texeles por metro en el atlas; lo demás lleva la luz por esquina
DENSIDAD = {"casco": 43, "casco_alto": 43, "pintura_lado": 43, "pintura": 43, "friso": 43, "cubierta": 13}
BAJO_AGUA = -1.1  # el casco no se graba más abajo
LUZ_VELA = 128
VENTEO = (-0.10, -0.99)


def motor(muestras):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    pr = bpy.context.preferences.addons["cycles"].preferences
    pr.compute_device_type = "METAL"
    pr.get_devices()
    for d in pr.devices:
        d.use = d.type == "METAL"
    c = sc.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.use_denoising = "GPU", muestras, False, False
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 5, 2, 3, 3, 12
    c.sample_clamp_indirect, c.blur_glossy = 3.0, 0.8
    c.caustics_reflective = c.caustics_refractive = False
    sc.render.use_persistent_data = True
    sc.world = materiales.mundo(1.35)
    return sc


def abanicos(p):
    """Las tapas de más de cuatro lados pasan a triángulos: cada cara cabe en una celda de 2×2 texeles."""
    q = []
    for F, m, s in p.f:
        if F.shape[1] > 4:
            k = F.shape[1]
            F = np.concatenate([F[:, [0, i, i + 1]] for i in range(1, k - 1)])
        q.append((F, m, s))
    p.f = q


def orienta(mallas):
    """La luz se graba del lado de la normal: da vuelta las caras que se ven por el reverso y duplica, a 3 mm, las que
    se ven por los dos lados. Devuelve las piezas duplicadas, que van con la luz por esquina."""
    T, de, n = [], [], 0
    for p in mallas:
        V = np.concatenate(p.v)
        for F, _, _ in p.f:
            for k in range(1, F.shape[1] - 1):
                T.append(V[F[:, [0, k, k + 1]]])
                de.append(n + np.arange(len(F)))
            n += len(F)
    ent, sal = os.path.join(CACHE, "orienta_tri.bin"), os.path.join(CACHE, "orienta_vistas.bin")
    np.concatenate(T).astype(np.float32).tofile(ent)
    subprocess.run(["node", os.path.join(AQUI, "poda.mjs"), ent, sal], check=True)
    vistas = np.zeros((n, 2), int)
    np.maximum.at(vistas, np.concatenate(de), np.fromfile(sal, np.uint32).reshape(-1, 2).astype(int))
    vuelta, doble = vistas[:, 1] > vistas[:, 0], vistas.min(1) > 15
    nuevas, i = set(), 0
    for p in mallas:
        V, U, A = np.concatenate(p.v), np.concatenate(p.uv), np.concatenate(p.az)
        copias = []
        for k, (F, m, s) in enumerate(p.f):
            v, d = vuelta[i:i + len(F)], doble[i:i + len(F)]
            i += len(F)
            F = np.where(v[:, None], F[:, ::-1], F)
            p.f[k] = (F, m, s)
            if d.any():
                G = F[d]
                P = V[G]
                nor = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
                nor /= np.linalg.norm(nor, axis=1, keepdims=True) + 1e-12
                copias.append(((P - nor[:, None] * 0.003, U[G], np.arange(G.size).reshape(G.shape)[:, ::-1]), m, A[G].ravel()))
        for pieza, m, a in copias:
            nuevas.add((p.nombre, len(p.f)))
            p.mete(pieza, m, a)
    print(f"caras {n}: {vuelta.sum()} dadas vuelta, {doble.sum()} duplicadas", flush=True)
    return nuevas


def area_uv(U, F):
    a = 0.0
    for k in range(1, F.shape[1] - 1):
        p, q, r = U[F[:, 0]], U[F[:, k]], U[F[:, k + 1]]
        a += np.abs((q[:, 0] - p[:, 0]) * (r[:, 1] - p[:, 1]) - (q[:, 1] - p[:, 1]) * (r[:, 0] - p[:, 0])).sum() / 2
    return a


def reparte(mallas, salvo):
    """Rectángulos del atlas para las piezas grandes con coordenadas en metros. Devuelve {(malla, pieza): (x, y, d, u0, v0)}."""
    cajas = []
    for p in mallas:
        U = np.concatenate(p.uv)
        for k, (F, m, _) in enumerate(p.f):
            if m not in DENSIDAD or (p.nombre, k) in salvo:
                continue
            a = U[np.unique(F)]
            lo, hi = a.min(0), a.max(0)
            if m == "casco":
                lo[1] = max(lo[1], BAJO_AGUA)
            w, h = hi - lo
            if w * h < 2.5 or area_uv(U, F) > 1.25 * np.prod(a.max(0) - a.min(0)):
                continue
            d = DENSIDAD[m] * (0.5 if m == "casco_alto" and abs(w - 9.0) < 0.01 else 1.0)  # mamparos interiores
            cajas.append((math.ceil(h * d) + 6, math.ceil(w * d) + 6, (p.nombre, k), d, lo))
    cajas.sort(key=lambda c: (-c[0], -c[1]))
    sitio, estantes, y = {}, [], 0
    for h, w, clave, d, lo in cajas:
        for e in estantes:
            if e[0] + w <= ATLAS[0] and h <= e[2]:
                break
        else:
            e = [0, y, h]
            estantes.append(e)
            y += h
        sitio[clave] = (e[0] + 3, e[1] + 3, d, lo[0], lo[1])
        e[0] += w
    print(f"atlas: {len(sitio)} piezas, {y} de {ATLAS[1]} filas", flush=True)
    assert y <= ATLAS[1]
    return sitio


def coordenadas(p, sitio, ini, ancho):
    """Dos mapas UV en texeles: `celda` (2×2 por cara) y `atlas`. Devuelve también la próxima celda libre."""
    U = np.concatenate(p.uv)
    ce, at, cual = [], [], []
    porfila = ancho // 2
    for k, (F, m, _) in enumerate(p.f):
        n, c = F.shape
        s = sitio.get((p.nombre, k))
        if s:
            ce.append(np.full((n * c, 2), -8.0))
            at.append((np.array(s[:2]) + (U[F.ravel()] - np.array(s[3:5])) * s[2]))
            cual.append(np.full(n, -1))
            continue
        i = ini + np.arange(n)
        ini += n
        o = np.stack([(i % porfila) * 2, (i // porfila) * 2], -1)[:, None]
        esq = np.array([(0, 0), (2, 0), (2, 2), (0, 2)] if c == 4 else [(0.1, 0.1), (2.3, 0.1), (0.1, 2.3)], float)
        ce.append((o + esq).reshape(-1, 2))
        at.append(np.full((n * c, 2), -8.0))
        cual.append(i)
    return np.concatenate(ce), np.concatenate(at), np.concatenate(cual), ini


def capa(ob, nombre, texeles, dim):
    ob.data.uv_layers.new(name=nombre).data.foreach_set("uv", (np.asarray(texeles, float) / np.array(dim)).astype(np.float32).ravel())


def imagen_vacia(nombre, dim):
    im = bpy.data.images.new(nombre, *dim, alpha=False, float_buffer=True, is_data=True)
    im.generated_color = (0, 0, 0, 1)
    return im


def lee(im):
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], 4)[..., :3].copy()


def destino(mats, im):
    for m in mats:
        nt = m.node_tree
        n = nt.nodes.get("graba") or nt.nodes.new("ShaderNodeTexImage")
        n.name, n.image = "graba", im
        nt.nodes.active = n


def graba(obs, uv, margen, pases):
    t = time.time()
    for ob in bpy.data.objects:
        ob.select_set(False)
    for ob in obs:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=pases, margin=margen, margin_type="EXTEND", use_clear=False, uv_layer=uv, target="IMAGE_TEXTURES", save_mode="INTERNAL")
    print(f"  {uv} · {'+'.join(sorted(pases)).lower()} · {time.time() - t:.1f} s", flush=True)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--muestras", type=int, default=256)
    o = a.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    t0 = time.time()
    sc = motor(o.muestras)
    vs = telas.velas()
    mallas = barco.construir(vs)
    M = materiales.del_barco(None)
    for p in mallas:
        abanicos(p)
    solidas = [p for p in mallas if p.nombre != "jarcia"]
    sitio = reparte(solidas, orienta(solidas))
    caras = sum(len(F) for p in solidas for F, _, _ in p.f)
    dim = (1024, int(math.ceil(caras / 512) * 2))
    obs, cual, n = {}, {}, 0
    for p in mallas:
        ob = obs[p.nombre] = p.objeto(M)
        if p in solidas:
            ce, at, cual[p.nombre], n = coordenadas(p, sitio, n, dim[0])
            capa(ob, "celda", ce, dim)
            capa(ob, "atlas", at, ATLAS)

    # velas en su postura media y banderas
    velas = []
    gris = {}
    for tipo in ("Diffuse", "Translucent"):
        m = gris[tipo] = bpy.data.materials.new("medida_" + tipo)
        r = materiales.Red(m.node_tree)
        m.node_tree.nodes.clear()
        r.termina(r("Bsdf" + tipo, {0: (0.6, 0.6, 0.6)}))
    postura = {}
    for k, v in enumerate(vs):
        nom = v["n"]
        col, gr = escena.guarda("tela_" + nom, lambda v=v, k=k: telas.textura_vela(v, 72, v["n"] == "mayor", k))
        M[nom] = materiales.tela("vela_" + nom, None, col, gr)
        X = postura[nom] = np.load(os.path.join(CACHE, f"ciclo_{nom}.npy"), mmap_mode="r").mean(0).astype(float)
        P = telas.refinar(X)
        i, j = np.meshgrid(np.linspace(0, 1, P.shape[0]), np.linspace(0, 1, P.shape[1]), indexing="ij")
        m = formas.Malla("vela_" + nom)
        m.mete(formas.rejilla(P, np.stack([i, j], -1)), nom, 0.5, True)
        ob = m.objeto(M)
        uv = np.empty(len(ob.data.loops) * 2, np.float32)
        ob.data.uv_layers["UV"].data.foreach_get("uv", uv)
        L = LUZ_VELA
        capa(ob, "celda", np.array([(k % 4) * L, (k // 4) * L]) + 1 + uv.reshape(-1, 2) * (L - 2), (4 * L, 2 * L))
        velas.append(ob)
    for k, nom in enumerate(telas.BANDERAS):
        col = escena.guarda("bandera_" + nom, None)[0]
        M["b_" + nom] = materiales.tela("bandera_" + nom, None, col, None, 0.40)
        P = telas.bandera(nom, 0.0, VENTEO)
        m = formas.Malla("bandera_" + nom)
        m.mete(formas.rejilla(P), "b_" + nom, 0.5, True)
        m.objeto(M)

    # mar plano y sol
    m = formas.Malla("mar")
    m.mete(formas.rejilla(np.array([[(-500, -500, -0.5), (-500, 500, -0.5)], [(500, -500, -0.5), (500, 500, -0.5)]], float)), "agua", 0.5, True)
    ob_mar = m.objeto({"agua": materiales.agua(None)})
    escena.fija_atributo(ob_mar.data, "rug", np.full(4, 0.25))
    escena.fija_atributo(ob_mar.data, "espuma", np.zeros(4))
    s = bpy.data.lights.new("sol", "SUN")
    s.energy, s.angle, s.color = 3.3, math.radians(6.0), (1.0, 0.77, 0.55)
    sol = bpy.data.objects.new("sol", s)
    sol.rotation_euler = Vector(-cielo.SOL_DIR).to_track_quat("-Z", "Y").to_euler()
    sc.collection.objects.link(sol)
    c = bpy.data.collections.new("recibe_sol")
    for q in bpy.data.objects:
        if q.type == "MESH" and q is not ob_mar:
            c.objects.link(q)
    sol.light_linking.receiver_collection = c
    print(f"armado {time.time() - t0:.1f} s · {caras} caras · celdas {dim}", flush=True)

    # el metal refleja, no difunde: se graba como pintura y el visor le pone el reflejo
    mats = [x for x in bpy.data.materials if x.name in M]
    for x in mats:
        for nd in x.node_tree.nodes:
            if nd.type == "BSDF_PRINCIPLED":
                for l in list(nd.inputs["Metallic"].links):
                    x.node_tree.links.remove(l)
                nd.inputs["Metallic"].default_value = 0.0
    lista = [obs[p.nombre] for p in solidas]
    todo = {"DIRECT", "INDIRECT", "COLOR"}
    ia = imagen_vacia("atlas", ATLAS)
    destino(mats, ia)
    graba(lista, "atlas", 6, todo)
    np.save(os.path.join(CACHE, "web_atlas.npy"), lee(ia).astype(np.float16))

    for x in mats:  # el relieve fino no tiene sentido con dos muestras por lado de cada cara
        for nd in x.node_tree.nodes:
            if nd.type == "BSDF_PRINCIPLED":
                for l in list(nd.inputs["Normal"].links):
                    x.node_tree.links.remove(l)
    ic = imagen_vacia("celdas", dim)
    destino(mats, ic)
    graba(lista, "celda", 0, todo)
    C = lee(ic)

    sal = {}
    for p in solidas:
        me = obs[p.nombre].data
        nl = len(me.loops)
        no = np.empty(nl * 3, np.float32)
        me.corner_normals.foreach_get("vector", no)
        at = np.empty(nl * 2, np.float32)
        me.uv_layers["atlas"].data.foreach_get("uv", at)
        ce = np.empty(nl * 2, np.float32)
        me.uv_layers["celda"].data.foreach_get("uv", ce)
        ce = ce.reshape(-1, 2) * np.array(dim)
        # el texel propio de cada esquina: el centro más cercano a ella dentro de su celda
        lados = np.concatenate([np.full(len(F), F.shape[1]) for F, _, _ in p.f])
        esq = np.concatenate([np.tile(np.array([(0, 0), (1, 0), (1, 1), (0, 1)] if F.shape[1] == 4 else [(0, 0), (1, 0), (0, 1)]), (len(F), 1)) for F, _, _ in p.f])
        cu = np.repeat(cual[p.nombre], lados)
        px, py = (cu % (dim[0] // 2)) * 2 + esq[:, 0], (cu // (dim[0] // 2)) * 2 + esq[:, 1]
        luz = np.where((cu >= 0)[:, None], C[np.clip(py, 0, dim[1] - 1), np.clip(px, 0, dim[0] - 1)], 0)
        vi = np.empty(nl, np.int32)
        me.loops.foreach_get("vertex_index", vi)
        nombres = [x.name for x in me.materials]
        mi = np.empty(len(me.polygons), np.int32)
        me.polygons.foreach_get("material_index", mi)
        sm = np.empty(len(me.polygons), bool)
        me.polygons.foreach_get("use_smooth", sm)
        pieza = np.concatenate([np.full(len(F), k) for k, (F, _, _) in enumerate(p.f)])
        q = p.nombre + "_"
        sal |= {q + "v": np.concatenate(p.v).astype(np.float32), q + "vi": vi, q + "lados": lados, q + "no": no.reshape(-1, 3), q + "atlas": at.reshape(-1, 2),
                q + "luz": luz.astype(np.float32), q + "mat": np.array(nombres)[mi], q + "suave": sm, q + "pieza": pieza, q + "celda": cual[p.nombre]}
    np.savez(os.path.join(CACHE, "web_barco.npz"), **sal)

    # velas: luz que llega por cada cara, con y sin sol directo
    iv = {}
    for ob in velas:
        ob.data.materials.clear()
        ob.data.materials.append(gris["Diffuse"])
    for tipo, lado in (("Diffuse", "frente"), ("Translucent", "dorso")):
        for ob in velas:
            ob.data.materials[0] = gris[tipo]
        for pases, nom in (({"DIRECT", "INDIRECT"}, "todo"), ({"DIRECT"}, "sol")):
            if nom == "sol":
                mundo = sc.world
                sc.world = bpy.data.worlds.new("negro")
                for nd in sc.world.node_tree.nodes:
                    if nd.type == "BACKGROUND":
                        nd.inputs[0].default_value, nd.inputs[1].default_value = (0, 0, 0, 1), 0.0
            im = imagen_vacia(f"{lado}_{nom}", (4 * LUZ_VELA, 2 * LUZ_VELA))
            destino([gris[tipo]], im)
            graba(velas, "celda", 3, pases)
            iv[f"{lado}_{nom}"] = lee(im)
            if nom == "sol":
                sc.world = mundo
    np.savez(os.path.join(CACHE, "web_velas.npz"), **iv, **{"postura_" + k: v for k, v in postura.items()})
    print(f"LISTO {time.time() - t0:.1f} s", flush=True)


main()
