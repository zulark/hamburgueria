"""Ferramentas comuns: ruído, malhas paramétricas, nós de material e bake de texturas."""

import math
import os
import time

import bpy
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
TAU = math.tau
RASCUNHO = bool(os.environ.get("RASCUNHO"))  # texturas com metade do lado, para iterar rápido


# ---------------------------------------------------------------- ruído e curvas

def _hash(i, j, k, seed):
    n = (i * 374761393 + j * 668265263 + k * 1274126177 + seed * 974634777) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0


def ruido(p, escala=1.0, seed=0):
    """Ruído de valor 3D em [-1, 1]. p: (..., 3)."""
    q = np.asarray(p, float) * escala + 1000.0
    i = np.floor(q).astype(np.int64)
    f = q - i
    f = f * f * f * (f * (f * 6 - 15) + 10)
    total = np.zeros(q.shape[:-1])
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                peso = (
                    (f[..., 0] if dx else 1 - f[..., 0])
                    * (f[..., 1] if dy else 1 - f[..., 1])
                    * (f[..., 2] if dz else 1 - f[..., 2])
                )
                total += peso * _hash(i[..., 0] + dx, i[..., 1] + dy, i[..., 2] + dz, seed)
    return total * 2 - 1


def fbm(p, escala=1.0, oitavas=4, seed=0, ganho=0.5):
    total, amp, norma = 0, 1.0, 0
    for o in range(oitavas):
        total = total + amp * ruido(p, escala * 2.03**o, seed + o * 17)
        norma += amp
        amp *= ganho
    return total / norma


def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def catmull(pontos, por_trecho):
    p = np.array(pontos, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    saida = []
    for a, b, c, d in zip(p[:-3], p[1:-2], p[2:-1], p[3:]):
        t = np.linspace(0, 1, por_trecho, endpoint=False)[:, None]
        saida.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack(saida + [p[-2:-1]])


# ---------------------------------------------------------------- malhas

class Peca:
    """Vértices, faces e UV por vértice. Vértices repetidos nas costuras são soldados no fim."""

    def __init__(self, v, f, uv, attrs=None, v2=None):
        self.v, self.f, self.uv = np.asarray(v, float), np.asarray(f, int), np.asarray(uv, float)
        self.attrs = {k: np.asarray(a, float).reshape(-1) for k, a in (attrs or {}).items()}
        self.v2 = None if v2 is None else np.asarray(v2, float)

    def copia(self, fn=None):
        v = fn(self.v) if fn else self.v.copy()
        v2 = None if self.v2 is None else (fn(self.v2) if fn else self.v2.copy())
        return Peca(v, self.f, self.uv, self.attrs, v2)


def junta(pecas):
    base, v, f, uv, v2 = 0, [], [], [], []
    nomes = set().union(*[p.attrs for p in pecas])
    attrs = {n: [] for n in nomes}
    for p in pecas:
        v.append(p.v)
        f.append(p.f + base)
        uv.append(p.uv)
        v2.append(p.v if p.v2 is None else p.v2)
        for n in nomes:
            attrs[n].append(p.attrs.get(n, np.zeros(len(p.v))))
        base += len(p.v)
    tem_v2 = any(p.v2 is not None for p in pecas)
    return Peca(
        np.vstack(v), np.vstack(f), np.vstack(uv), {n: np.concatenate(a) for n, a in attrs.items()}, np.vstack(v2) if tem_v2 else None
    )


def faces_grade(nu, nv, inverte=False):
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing="ij")
    a, b, c, d = i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1
    quads = np.stack([a, b, c, d], -1).reshape(-1, 4)
    return quads[:, ::-1] if inverte else quads


def grade(p, uv, inverte=False, attrs=None, p2=None):
    nu, nv = p.shape[:2]
    return Peca(
        p.reshape(-1, 3), faces_grade(nu, nv, inverte), uv.reshape(-1, 2), attrs, None if p2 is None else p2.reshape(-1, 3)
    )


def normais(p, fecha_u=False):
    if fecha_u:
        q = np.concatenate([p[-2:-1], p, p[1:2]], 0)
        du = (q[2:] - q[:-2])
    else:
        du = np.gradient(p, axis=0)
    dv = np.gradient(p, axis=1)
    n = np.cross(du, dv)
    c = np.linalg.norm(n, axis=-1, keepdims=True)
    return n / np.maximum(c, 1e-9)


def lamina(p, uv, espessura, fecha_u=False, attrs=None, p2=None, inverte=False):
    """Folha com espessura: devolve (cima, baixo). A espessura já deve ir a zero na borda."""
    sinal = -1 if inverte else 1
    n = normais(p, fecha_u) * sinal
    e = np.broadcast_to(espessura, p.shape[:2])[..., None]
    extra = lambda s: None if p2 is None else p2 + normais(p2, fecha_u) * sinal * e * 0.5 * s
    cima = grade(p + n * e * 0.5, uv, inverte, attrs, extra(1))
    baixo = grade(p - n * e * 0.5, uv, not inverte, attrs, extra(-1))
    return cima, baixo


def disco_uv(centro, raio_uv, r, a):
    return np.stack([centro[0] + np.cos(a) * r * raio_uv, centro[1] + np.sin(a) * r * raio_uv], -1)


def torno(controle, quebras, nu, passo=8, desloca=None, modo="faixa"):
    """Gira um perfil (r, z) que vai do centro de baixo ao centro de cima.

    quebras: índices dos pontos de controle onde acabam a base e a lateral.
    modo "domo": lateral e topo num disco só. "faixa": lateral em duas tiras, topo e base em discos.
    """
    perfil = catmull(controle, passo)
    perfil[0, 0] = perfil[-1, 0] = 0
    perfil[:, 0] = np.maximum(perfil[:, 0], 0)
    arco = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(perfil, axis=0), axis=1))])
    b, t = quebras[0] * passo, quebras[1] * passo
    fim = len(perfil) - 1

    def zona(j0, j1, u0, u1, n, uv_fn):
        a = np.linspace(u0, u1, n)[:, None]
        r, z = perfil[None, j0 : j1 + 1, 0], perfil[None, j0 : j1 + 1, 1]
        p = np.stack([np.cos(a) * r, np.sin(a) * r, np.broadcast_to(z, (n, z.shape[1]))], -1)
        if desloca:
            p = desloca(p)
        s = np.broadcast_to(arco[None, j0 : j1 + 1], (n, z.shape[1]))
        return grade(p, uv_fn(s, np.broadcast_to(a, s.shape), a))

    if modo == "domo":
        base = zona(0, b, 0, TAU, nu + 1, lambda s, a, _: disco_uv((0.875, 0.125), 0.115, s / arco[b], -a))
        topo = zona(b, fim, 0, TAU, nu + 1, lambda s, a, _: disco_uv((0.43, 0.57), 0.42, (arco[fim] - s) / (arco[fim] - arco[b]), a))
        return junta([base, topo])

    alt = 0.19
    def tira(k):
        def uv(s, a, _):
            u = (a - k * math.pi) / math.pi
            v = (s - arco[b]) / (arco[t] - arco[b])
            return np.stack([0.01 + u * 0.98, 0.01 + k * (alt + 0.02) + v * alt], -1)
        return uv
    base = zona(0, b, 0, TAU, nu + 1, lambda s, a, _: disco_uv((0.79, 0.64), 0.195, s / arco[b], -a))
    lados = [zona(b, t, k * math.pi, (k + 1) * math.pi, nu // 2 + 1, tira(k)) for k in (0, 1)]
    topo = zona(t, fim, 0, TAU, nu + 1, lambda s, a, _: disco_uv((0.29, 0.71), 0.275, (arco[fim] - s) / (arco[fim] - arco[t]), a))
    return junta([base, *lados, topo])


def tubo(pontos, raio_a, raio_b, uv_ret, lados=6, attrs=None):
    """Tubo ao longo de pontos, achatado (raio_a na horizontal, raio_b na vertical)."""
    p = np.asarray(pontos, float)
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9
    lado = np.cross(np.array([0, 0, 1.0]), t)
    lado /= np.linalg.norm(lado, axis=1, keepdims=True) + 1e-9
    cima = np.cross(t, lado)
    a = np.linspace(0, TAU, lados + 1)
    n = len(p)
    ra = np.broadcast_to(raio_a, n)[:, None, None]
    rb = np.broadcast_to(raio_b, n)[:, None, None]
    malha = p[:, None] + lado[:, None] * np.cos(a)[None, :, None] * ra + cima[:, None] * np.sin(a)[None, :, None] * rb
    u0, v0, u1, v1 = uv_ret
    u = np.linspace(u0, u1, n)[:, None] + np.zeros((1, lados + 1))
    v = np.linspace(v0, v1, lados + 1)[None] + np.zeros((n, 1))
    return grade(malha, np.stack([u, v], -1), True, {k: np.full(malha.shape[:2], x) for k, x in (attrs or {}).items()})


def dobra(p, raio, rho, maximo, folga=0.0):
    """Dobra uma folha plana por cima de uma borda circular, preservando o comprimento."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    r = np.hypot(x, y)
    r0 = raio + folga - rho
    s = np.maximum(r - r0, 0)
    phi = np.minimum(s / rho, maximo)
    resto = np.maximum(s - rho * maximo, 0)
    novo = np.where(s > 0, r0 + rho * np.sin(phi) + resto * np.cos(maximo), r)
    desce = rho * (1 - np.cos(phi)) + resto * np.sin(maximo)
    k = novo / np.maximum(r, 1e-6)
    return np.stack([x * k, y * k, z - desce], -1)


def gira(v, eixo, ang):
    c, s = math.cos(ang), math.sin(ang)
    m = {
        "x": [[1, 0, 0], [0, c, -s], [0, s, c]],
        "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]],
        "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]],
    }[eixo]
    return v @ np.array(m).T


def objeto(nome, peca):
    """Solda as costuras e cria o objeto com UV, atributos e, se houver, a forma 'derretido'."""
    chave = np.round(peca.v, 5)
    if peca.v2 is not None:
        chave = np.hstack([chave, np.round(peca.v2, 5)])
    _, primeiro, mapa = np.unique(chave, axis=0, return_index=True, return_inverse=True)
    mapa = mapa.reshape(-1)
    faces, uvs = [], []
    for quad in peca.f:
        ids, canto = [], []
        for bruto in quad:
            w = int(mapa[bruto])
            if w not in ids:
                ids.append(w)
                canto.append(bruto)
        if len(ids) >= 3:
            faces.append(ids)
            uvs.extend(canto)
    malha = bpy.data.meshes.new(nome)
    malha.from_pydata(peca.v[primeiro].tolist(), [], faces)
    camada = malha.uv_layers.new(name="UVMap")
    camada.data.foreach_set("uv", peca.uv[np.array(uvs)].astype(np.float32).ravel())
    for n, a in peca.attrs.items():
        malha.attributes.new(n, "FLOAT", "POINT").data.foreach_set("value", a[primeiro].astype(np.float32))
    malha.polygons.foreach_set("use_smooth", [True] * len(malha.polygons))
    malha.update()
    o = bpy.data.objects.new(nome, malha)
    bpy.context.scene.collection.objects.link(o)
    if peca.v2 is not None:
        o.shape_key_add(name="Basis")
        o.shape_key_add(name="derretido").data.foreach_set("co", peca.v2[primeiro].astype(np.float32).ravel())
    return o


# ---------------------------------------------------------------- nós

def cor(hexa):
    c = [int(hexa[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


class Nos:
    """Açúcar para montar materiais procedurais. Toda função devolve um socket."""

    def __init__(self, arvore):
        self.t = arvore
        self.obj = self.no("ShaderNodeTexCoord").outputs["Object"]
        self.uv = self.no("ShaderNodeTexCoord").outputs["UV"]
        sep = self.no("ShaderNodeSeparateXYZ", self.obj)
        self.x, self.y, self.z = sep.outputs
        self.r = self.mat("SQRT", self.mat("ADD", self.mat("MULTIPLY", self.x, self.x), self.mat("MULTIPLY", self.y, self.y)))

    def no(self, tipo, *entradas, **props):
        n = self.t.nodes.new(tipo)
        for k, v in props.items():
            setattr(n, k, v)
        for i, e in enumerate(entradas):
            self.liga(e, n.inputs[i])
        return n

    def liga(self, valor, entrada):
        if isinstance(valor, bpy.types.NodeSocket):
            self.t.links.new(valor, entrada)
        elif valor is not None:
            if isinstance(valor, str):
                valor = cor(valor)
            elif entrada.type == "RGBA" and isinstance(valor, (int, float)):
                valor = (valor, valor, valor, 1)
            entrada.default_value = valor

    def mat(self, op, a, b=None, c=None, prende=False):
        return self.no("ShaderNodeMath", *[x for x in (a, b, c) if x is not None], operation=op, use_clamp=prende).outputs[0]

    def soma(self, *xs):
        total = xs[0]
        for x in xs[1:]:
            total = self.mat("ADD", total, x)
        return total

    def vezes(self, a, b):
        return self.mat("MULTIPLY", a, b)

    def inv(self, a):
        return self.mat("SUBTRACT", 1.0, a)

    def passo(self, a, b, x):
        n = self.no("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for nome, v in (("Value", x), ("From Min", a), ("From Max", b)):
            self.liga(v, n.inputs[nome])
        return n.outputs[0]

    def estica(self, vetor, escala):
        return self.no("ShaderNodeVectorMath", vetor, escala, operation="MULTIPLY").outputs[0]

    def ruido(self, escala, detalhe=5, aspereza=0.55, vetor=None, distorcao=0.0):
        n = self.no("ShaderNodeTexNoise")
        for nome, v in (("Vector", vetor or self.obj), ("Scale", escala), ("Detail", detalhe), ("Roughness", aspereza), ("Distortion", distorcao)):
            self.liga(v, n.inputs[nome])
        return n.outputs[0]

    def voronoi(self, escala, modo="F1", vetor=None, suavidade=None, saida=0):
        n = self.no("ShaderNodeTexVoronoi", feature=modo)
        for nome, v in (("Vector", vetor or self.obj), ("Scale", escala)):
            self.liga(v, n.inputs[nome])
        if suavidade is not None:
            n.inputs["Smoothness"].default_value = suavidade
        return n.outputs[saida]

    def torce(self, quanto, escala, vetor=None):
        """Coordenadas perturbadas por ruído, para quebrar formas regulares."""
        v = vetor or self.obj
        n = self.no("ShaderNodeTexNoise")
        self.liga(v, n.inputs["Vector"])
        n.inputs["Scale"].default_value = escala
        centro = self.no("ShaderNodeVectorMath", n.outputs["Color"], (0.5, 0.5, 0.5), operation="SUBTRACT").outputs[0]
        return self.no("ShaderNodeVectorMath", v, self.estica(centro, (quanto,) * 3), operation="ADD").outputs[0]

    def rampa(self, fator, paradas):
        n = self.no("ShaderNodeValToRGB", fator)
        els = n.color_ramp.elements
        while len(els) < len(paradas):
            els.new(0.5)
        for e, (pos, c) in zip(els, paradas):
            e.position = pos
            e.color = cor(c) if isinstance(c, str) else (c, c, c, 1)
        return n.outputs[0]

    def mistura(self, fator, a, b, modo="MIX"):
        n = self.no("ShaderNodeMix", data_type="RGBA", blend_type=modo)
        self.liga(fator, n.inputs[0])
        self.liga(a, n.inputs[6])
        self.liga(b, n.inputs[7])
        return n.outputs[2]

    def attr(self, nome):
        return self.no("ShaderNodeAttribute", attribute_name=nome).outputs["Fac"]

    def imagem(self, arquivo, vetor, **props):
        n = self.no("ShaderNodeTexImage", vetor, extension="MIRROR", interpolation="Cubic", **props)
        n.image = bpy.data.images.load(os.path.join(AQUI, "texturas", arquivo), check_existing=True)
        return n.outputs[0]

    def foto(self, arquivo, escala, proporcao=1.0, desvio=0.0):
        """Projeta uma foto pelas seis direções, espelhada para não ter emenda."""
        v = self.no("ShaderNodeVectorMath", self.obj, (desvio, desvio * 1.7, desvio * 0.6), operation="ADD").outputs[0]
        v = self.estica(v, (escala, escala, escala * proporcao))
        return self.imagem(arquivo, v, projection="BOX", projection_blend=0.3)

    def foto_variada(self, arquivo, escala, proporcao=1.0):
        """Duas leituras da mesma foto misturadas por ruído, para o olho não achar a repetição."""
        a = self.foto(arquivo, escala, proporcao)
        b = self.foto(arquivo, escala * 0.83, proporcao, 3.37)
        return self.mistura(self.passo(0.42, 0.58, self.ruido(2.1, 3)), a, b)

    def foto_disco(self, arquivo, raio):
        """Foto de uma rodela vista de cima, já retificada: o disco ocupa 96% da imagem."""
        k = 0.48 / raio
        v = self.no("ShaderNodeVectorMath", self.estica(self.obj, (k, k, 0)), (0.5, 0.5, 0), operation="ADD").outputs[0]
        return self.imagem(arquivo, v)

    def cinza(self, c):
        return self.no("ShaderNodeRGBToBW", c).outputs[0]

    def ajusta(self, c, brilho=1.0, saturacao=1.0, matiz=0.5):
        n = self.no("ShaderNodeHueSaturation")
        for nome, v in (("Hue", matiz), ("Saturation", saturacao), ("Value", brilho), ("Color", c)):
            self.liga(v, n.inputs[nome])
        return n.outputs[0]


# ---------------------------------------------------------------- bake e exportação

def material_de_bake(fonte):
    m = bpy.data.materials.new("bake")
    m.use_nodes = True
    m.node_tree.nodes.clear()
    n = Nos(m.node_tree)
    s = fonte(n)
    saida = n.no("ShaderNodeOutputMaterial")
    emissao = n.no("ShaderNodeEmission")
    relevo = n.no("ShaderNodeBump")
    relevo.inputs["Strength"].default_value = 1.0
    relevo.inputs["Distance"].default_value = s.get("relevo", 0.03)
    # a altura é assada uma vez numa imagem, e a normal sai dela: bem mais barato que reavaliar os nós
    mapa_altura = n.no("ShaderNodeTexImage", n.uv, interpolation="Cubic")
    n.t.links.new(mapa_altura.outputs[0], relevo.inputs["Height"])
    difuso = n.no("ShaderNodeBsdfDiffuse")
    n.t.links.new(relevo.outputs[0], difuso.inputs["Normal"])
    liso = n.no("ShaderNodeBsdfDiffuse")
    alvo = n.no("ShaderNodeTexImage")
    n.t.nodes.active = alvo

    def modo(qual):
        if qual in ("normal", "ao"):
            # a oclusão usa um difuso liso: recalcular o relevo a cada amostra custa minutos
            n.t.links.new((difuso if qual == "normal" else liso).outputs[0], saida.inputs["Surface"])
        else:
            for l in list(emissao.inputs["Color"].links):
                n.t.links.remove(l)
            n.liga(s[qual], emissao.inputs["Color"])
            n.t.links.new(emissao.outputs[0], saida.inputs["Surface"])

    return m, alvo, mapa_altura, modo, "brilho" in s


def assa(obj, fonte, tam, amostras_ao=48):
    """Assa cor, normal, rugosidade, oclusão (e emissão). Devolve arrays (tam, tam, 4)."""
    tam = tam // 2 if RASCUNHO else tam
    cena = bpy.context.scene
    cena.render.engine = "CYCLES"
    mat, alvo, mapa_altura, modo, tem_brilho = material_de_bake(fonte)
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    saida = {}
    for passe in ["cor", "rugosidade", "altura", "normal", "ao"] + (["brilho"] if tem_brilho else []):
        inicio = time.time()
        lado = tam // 2 if passe == "ao" else tam
        img = bpy.data.images.new(passe, lado, lado, float_buffer=True, is_data=True)
        alvo.image = img
        modo(passe)
        cena.cycles.samples = {"ao": amostras_ao, "normal": 4}.get(passe, 2)
        tipo = {"normal": "NORMAL", "ao": "AO"}.get(passe, "EMIT")
        bpy.ops.object.bake(type=tipo, margin=max(4, lado // 64), use_clear=True)
        print(f"  {passe}: {time.time() - inicio:.1f}s", flush=True)
        if passe == "altura":
            mapa_altura.image = img
            continue
        a = np.empty(lado * lado * 4, np.float32)
        img.pixels.foreach_get(a)
        a = a.reshape(lado, lado, 4)
        if passe == "ao":
            for eixo in (0, 1):
                a = (np.roll(a, 1, eixo) + 2 * a + np.roll(a, -1, eixo)) / 4
            a = a.repeat(2, 0).repeat(2, 1)
        saida[passe] = a
        bpy.data.images.remove(img)
    return saida


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


def imagem(nome, a, dados):
    img = bpy.data.images.new(nome, a.shape[1], a.shape[0], is_data=dados)
    a = a.copy()
    a[..., :3] = np.clip(a[..., :3], 0, 1) if dados else srgb(a[..., :3])
    a[..., 3] = 1
    img.pixels.foreach_set(a.astype(np.float32).ravel())
    img.pack()
    return img


def material_final(nome, t, sombra=0.45, dois_lados=False):
    ao = t["ao"][..., :1]
    c = t["cor"].copy()
    c[..., :3] *= 1 - sombra * (1 - ao)
    orm = np.concatenate([ao, t["rugosidade"][..., 1:2], np.zeros_like(ao), np.ones_like(ao)], -1)
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    m.use_backface_culling = not dois_lados
    nt = m.node_tree
    p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Metallic"].default_value = 0

    def tex(img):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = img
        return n.outputs[0]

    nt.links.new(tex(imagem(nome + "_cor", c, False)), p.inputs["Base Color"])
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(tex(imagem(nome + "_orm", orm, True)), sep.inputs[0])
    nt.links.new(sep.outputs["Green"], p.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], p.inputs["Metallic"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex(imagem(nome + "_normal", t["normal"], True)), nm.inputs["Color"])
    nt.links.new(nm.outputs[0], p.inputs["Normal"])
    if "brilho" in t:
        nt.links.new(tex(imagem(nome + "_brilho", t["brilho"], False)), p.inputs["Emission Color"])
        p.inputs["Emission Strength"].default_value = 1
    grupo = bpy.data.node_groups.get("glTF Material Output")
    if not grupo:
        grupo = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        grupo.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    g = nt.nodes.new("ShaderNodeGroup")
    g.node_tree = grupo
    nt.links.new(sep.outputs["Red"], g.inputs["Occlusion"])
    return m


def oclusores(alturas, raio):
    """Discos acima e abaixo durante o bake: imitam as camadas vizinhas na oclusão."""
    criados = []
    for z in alturas:
        bpy.ops.mesh.primitive_circle_add(vertices=48, radius=raio, fill_type="NGON", location=(0, 0, z))
        o = bpy.context.object
        o.visible_camera = False
        criados.append(o)
    return criados


def modela(nome, fonte, assar, exportar=None, tam=1024, altura=0.0, tampas=(), raio_tampa=1.2, sombra=0.45, dois_lados=False):
    """Assa `assar` e devolve o objeto final com a malha de `exportar` e as texturas."""
    alvo = objeto(nome + "_bake", assar if assar.v2 is None else Peca(assar.v2, assar.f, assar.uv, assar.attrs))
    ocl = oclusores(tampas, raio_tampa)
    t = assa(alvo, fonte, tam)
    for o in [alvo, *ocl]:
        bpy.data.objects.remove(o)
    final = objeto(nome, exportar or assar)
    for a in list(final.data.attributes):
        if a.name in (exportar or assar).attrs:
            final.data.attributes.remove(a)
    final.data.materials.append(material_final(nome, t, sombra, dois_lados))
    final["altura"] = altura
    final.hide_render = True  # não pode fazer sombra no bake da próxima peça
    return final


def exporta(caminho, objetos, qualidade=82):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objetos:
        o.hide_render = False
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=caminho,
        export_format="GLB",
        use_selection=True,
        export_extras=True,
        export_image_format="WEBP",
        export_image_quality=qualidade,
        export_morph_normal=True,
        export_animations=False,
        export_attributes=False,
    )
