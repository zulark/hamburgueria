"""Um modelo por ingrediente. 1 unidade = a escala da cena do site; z para cima, base em z = 0."""

import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from base import (
    TAU, catmull, disco_uv, dobra, fbm, gira, grade, junta, lamina, modela, ruido, suave, torno, tubo,
)

RAIO_CARNE = 1.27
CARNES = ((1.29, 0.42, 3, 1.0), (1.27, 0.4, 8, 0.75))  # raio, altura, semente, força do relevo


def onda(angulo, semente, freqs=(3, 5, 8, 13), pesos=(0.4, 0.3, 0.2, 0.1)):
    rng = np.random.default_rng(semente)
    return sum(w * np.sin(f * angulo + rng.uniform(0, TAU)) for f, w in zip(freqs, pesos))


def desloca_radial(v, quanto):
    r = np.maximum(np.hypot(v[..., 0], v[..., 1]), 1e-6)
    k = 1 + quanto / np.maximum(r, 0.35)
    return np.stack([v[..., 0] * k, v[..., 1] * k, v[..., 2]], -1)


# ---------------------------------------------------------------- pães

def sementes(n, semente, perfil_z, uv_ret):
    """Gergelim: meias gotas espalhadas pelo domo, cada uma com seu pedaço de textura."""
    rng = np.random.default_rng(semente)
    pontos, tentativas = [], 0
    while len(pontos) < n and tentativas < 20000:
        tentativas += 1
        a, r = rng.uniform(0, TAU), 1.16 * math.sqrt(rng.uniform(0, 1))
        p = np.array([math.cos(a) * r, math.sin(a) * r])
        if all(np.hypot(*(p - q)) > 0.125 for q in pontos):
            pontos.append(p)
    colunas = 6
    linhas = math.ceil(n / colunas)
    u0, v0, u1, v1 = uv_ret
    cu, cv = (u1 - u0) / colunas, (v1 - v0) / linhas
    pecas = []
    for i, (x, y) in enumerate(pontos):
        a = np.linspace(0, TAU, 11)[:, None]
        t = np.linspace(0, math.pi / 2, 5)[None]
        rr = np.sin(t)
        gota = 1 - 0.32 * np.cos(a) * rr
        lx, ly = 0.066 * rr * np.cos(a) + 0 * t, 0.036 * rr * np.sin(a) * gota
        local = np.stack([lx, ly, 0.026 * np.cos(t) + 0 * a - 0.004], -1)
        local = gira(gira(local, "z", rng.uniform(0, TAU)), "x", rng.normal(0, 0.12))
        z = perfil_z(x, y)
        e = 0.01
        nx, ny = -(perfil_z(x + e, y) - z) / e, -(perfil_z(x, y + e) - z) / e
        nz = np.array([nx, ny, 1.0]) / math.sqrt(nx * nx + ny * ny + 1)
        tx = np.cross([0, 1.0, 0], nz)
        tx /= np.linalg.norm(tx)
        ty = np.cross(nz, tx)
        mundo = local[..., :1] * tx + local[..., 1:2] * ty + local[..., 2:] * nz + np.array([x, y, z])
        c, l = i % colunas, i // colunas
        uv = np.stack([u0 + cu * (c + 0.5 + 0.42 * rr * np.cos(a)), v0 + cv * (l + 0.5 + 0.42 * rr * np.sin(a))], -1)
        pecas.append(grade(mundo, uv, True, {"semente": np.ones(mundo.shape[:2]), "sorte": np.full(mundo.shape[:2], rng.uniform())}))
    return pecas


def fonte_pao(topo, tipo):
    altura = 0.97 if topo else 0.47
    cores = {
        "brioche": dict(casca=["#f4cd84", "#e3a03a", "#c97413", "#a64d06"], miolo="#f2d391", tosta="#a9601f", rug=(0.24, 0.36)),
        "australiano": dict(casca=["#7d4523", "#66351a", "#532812", "#43200d"], miolo="#94603a", tosta="#4a2410", rug=(0.3, 0.44)),
        "sem-gluten": dict(casca=["#f5dca3", "#ebc47a", "#dfaa58", "#cd8f3c"], miolo="#f6e4b8", tosta="#bf8440", rug=(0.34, 0.48)),
    }[tipo]

    def fonte(n):
        manchas = n.ruido(1.7, 3, 0.45)
        h = n.soma(n.vezes(n.z, 1 / 0.97 if topo else 0.5), n.vezes(n.mat("SUBTRACT", manchas, 0.5), 0.4))
        casca = n.rampa(h, [(p, c) for p, c in zip((0.08, 0.36, 0.68, 1.0), cores["casca"])])
        foto = n.foto("crosta.jpg", 0.62)
        lum = n.cinza(foto)
        # só o grão da foto: a cor do scan é de pão rústico e deixava a casca com cara de velha
        casca = n.mistura({"brioche": 0.22, "australiano": 0.3, "sem-gluten": 0.35}[tipo], casca, lum, "OVERLAY")

        # miolo tostado no corte, com alvéolos
        borda = n.passo(0.86, 1.2, n.soma(n.r, n.vezes(n.mat("SUBTRACT", n.ruido(5), 0.5), 0.35)))
        alveolo = n.passo(0.0, 0.42, n.voronoi(16, vetor=n.torce(0.05, 7)))
        miolo = n.mistura(n.vezes(n.passo(0.42, 0.7, n.ruido(4, 6)), 0.75), cores["miolo"], cores["tosta"])
        miolo = n.mistura(borda, miolo, cores["tosta"])
        miolo = n.mistura(n.inv(alveolo), miolo, cores["tosta"])
        z_corte = n.soma(n.z, n.vezes(n.mat("SUBTRACT", n.ruido(6, 3), 0.5), 0.035))
        corte = n.inv(n.passo(0.012, 0.035, z_corte)) if topo else n.passo(0.425, 0.447, z_corte)
        queimado = n.inv(n.passo(0.03, 0.1, z_corte)) if topo else n.passo(0.36, 0.43, z_corte)
        cor = n.mistura(n.vezes(queimado, 0.65), casca, cores["tosta"])
        cor = n.mistura(corte, cor, miolo)

        fino = n.ruido(55, 4)
        poros = n.passo(0.0, 0.16, n.voronoi(13, vetor=n.torce(0.08, 5)))
        ruga = n.ruido(7, 3, vetor=n.estica(n.obj, (1, 1, 0.22)))
        rel = {"brioche": (0.42, 0.06, 0.35), "australiano": (0.45, 0.07, 0.3), "sem-gluten": (0.55, 0.09, 0.35)}[tipo]
        alt = n.soma(n.vezes(lum, rel[0]), n.vezes(fino, rel[1]), n.vezes(n.vezes(ruga, n.inv(n.passo(0.15, 0.6, n.z))), rel[2]), n.vezes(poros, 0.1))
        alt = n.mistura(corte, alt, n.soma(n.vezes(alveolo, 1.1), n.vezes(fino, 0.25)))
        rug = n.mistura(n.ruido(4, 5), cores["rug"][0], cores["rug"][1])
        rug = n.mistura(corte, rug, 0.86)

        if tipo == "australiano" and topo:
            # aveia e fubá por cima
            floco = n.voronoi(15, vetor=n.torce(0.1, 9))
            sorte = n.no("ShaderNodeSeparateColor", n.voronoi(15, vetor=n.torce(0.1, 9), saida=1)).outputs[0]
            m = n.vezes(n.inv(n.passo(0.2, 0.3, floco)), n.mat("GREATER_THAN", sorte, 0.62))
            m = n.vezes(m, n.passo(0.3, 0.5, n.z))
            cor = n.mistura(n.vezes(m, 0.9), cor, n.mistura(n.ruido(30), "#a87c46", "#e0c28c"))
            alt = n.soma(alt, n.vezes(m, 0.9))
            rug = n.mistura(m, rug, 0.85)
        if tipo == "brioche" and topo:
            s = n.attr("semente")
            tom = n.mistura(n.attr("sorte"), "#f3dfb0", "#dcb676")
            cor = n.mistura(s, cor, n.mistura(n.vezes(n.ruido(25), 0.35), tom, "#c08a45"))
            rug = n.mistura(s, rug, 0.42)
            alt = n.mistura(s, alt, n.vezes(fino, 0.2))
        return {"cor": cor, "rugosidade": rug, "altura": alt, "relevo": 0.022 if tipo == "brioche" else 0.032}

    return fonte


def pao(tipo):
    semente = {"brioche": 1, "australiano": 5, "sem-gluten": 9}[tipo]
    alto = {"brioche": 1.0, "australiano": 0.93, "sem-gluten": 0.88}[tipo]
    irregular = {"brioche": 1.0, "australiano": 1.0, "sem-gluten": 1.15}[tipo]

    def torta(v):
        r = fbm(v * [1, 1, 0.8], 1.1, 3, semente) * 0.075 * irregular
        vinco = fbm(np.stack([v[..., 0] * 5.5, v[..., 1] * 5.5, v[..., 2] * 1.4], -1), 1, 2, semente + 3)
        r = r + vinco * 0.032 * irregular * (1 - suave(0.12, 0.55, v[..., 2])) * suave(0.0, 0.08, v[..., 2])
        v = desloca_radial(v, r)
        v[..., 2] += fbm(v, 1.3, 3, semente + 7) * 0.04 * irregular * suave(0.2, 0.7, v[..., 2])
        return v

    h = 0.97 * alto
    ctrl = [(0, 0.015), (0.7, 0.012), (1.2, 0.0), (1.3, 0.035), (1.37, 0.15), (1.365, 0.33 * alto), (1.27, 0.54 * alto), (1.05, 0.745 * alto), (0.72, 0.89 * alto), (0.36, 0.955 * alto), (0, h)]
    topo = torno(ctrl, (3, 6), 96, 5, torta, "domo")

    def torta_baixo(v):
        r = fbm(v * [1, 1, 0.8], 1.1, 3, semente + 20) * 0.07 * irregular
        vinco = fbm(np.stack([v[..., 0] * 5, v[..., 1] * 5, v[..., 2] * 1.3], -1), 1, 2, semente + 23)
        v = desloca_radial(v, r + vinco * 0.035 * irregular * suave(0.02, 0.12, v[..., 2]) * (1 - suave(0.33, 0.44, v[..., 2])))
        v[..., 2] += fbm(v, 2.2, 2, semente + 27) * 0.022 * suave(0.3, 0.45, v[..., 2])
        return v

    baixo = torno([(0, 0), (0.7, 0), (1.12, 0.0), (1.25, 0.04), (1.33, 0.16), (1.335, 0.3), (1.29, 0.415), (1.23, 0.455), (1.05, 0.46), (0.5, 0.455), (0, 0.455)], (3, 7), 96, 4, torta_baixo)

    if tipo == "brioche":
        def z_em(x, y):
            alvo = topo.v[len(topo.v) // 2 :]
            alvo = topo.v[topo.v[:, 2] > 0.2]
            d = np.hypot(alvo[:, 0] - x, alvo[:, 1] - y)
            k = np.argpartition(d, 6)[:6]
            w = 1 / (d[k] + 1e-3) ** 2
            return float((alvo[k, 2] * w).sum() / w.sum())
        topo = junta([topo, *sementes(96, 31, z_em, (0.868, 0.28, 0.995, 0.99))])

    return [
        modela("topo", fonte_pao(True, tipo), topo, altura=h, tampas=(-0.03,), raio_tampa=1.22),
        modela("base", fonte_pao(False, tipo), baixo, altura=0.46, tampas=(-0.02, 0.5), raio_tampa=1.18),
    ]


# ---------------------------------------------------------------- carnes

def corpo_carne(raio, altura, semente, forca):
    def torta(v):
        lado = suave(0.75, 1.15, np.hypot(v[..., 0], v[..., 1]))
        q = v * [1, 1, 1.5]
        r = fbm(q, 1.5, 3, semente) * 0.12 + np.abs(fbm(q, 4.5, 3, semente + 5)) * -0.16 + 0.03
        v = desloca_radial(v, r * lado * forca)
        v[..., 2] += (fbm(q, 2.6, 3, semente + 9) * 0.05 + fbm(q, 8, 2, semente + 11) * 0.018) * forca * suave(0.03, 0.12, v[..., 2])
        return v

    a = altura
    ctrl = [(0, 0), (0.6, 0), (1.0, 0.005), (1.18, 0.05), (1.26, 0.13), (raio, a * 0.5), (1.25, a * 0.76), (1.14, a * 0.96), (0.9, a), (0.4, a), (0, a)]
    return torno(ctrl, (3, 7), 144, 5, torta)


def marcas_grelha(n, altura):
    diagonal = n.soma(n.vezes(n.x, 0.85), n.vezes(n.y, 0.53), n.vezes(n.mat("SUBTRACT", n.ruido(3), 0.5), 0.09))
    onda_ = n.mat("ABSOLUTE", n.mat("SUBTRACT", n.mat("FRACT", n.mat("ADD", n.vezes(diagonal, 2.6), 10)), 0.5))
    faixa = n.inv(n.passo(0.1, 0.2, onda_))
    return n.vezes(faixa, n.passo(altura * 0.72, altura * 0.95, n.z))


def blend():
    a = 0.42

    def fonte(n):
        foto = n.foto_variada("carne.jpg", 1.3, 1.5)
        lum = n.cinza(foto)
        grao = n.voronoi(8.5, vetor=n.torce(0.12, 4))
        fino = n.ruido(38, 6, 0.65)
        alt = n.soma(n.vezes(lum, 3.2), n.vezes(n.inv(grao), 0.6), n.vezes(fino, 0.12))
        cor = n.ajusta(foto, 1.0, 1.12)
        tosta = n.passo(0.46, 0.7, n.ruido(2.6, 5, 0.6))
        cor = n.mistura(n.vezes(tosta, 0.55), cor, n.ajusta(foto, 0.32, 1.1))
        m = marcas_grelha(n, a)
        cor = n.mistura(n.vezes(m, 0.9), cor, "#0d0705")
        rug = n.mistura(n.passo(0.35, 0.65, n.ruido(5, 5)), 0.27, 0.62)
        rug = n.mistura(m, rug, 0.7)
        return {"cor": cor, "rugosidade": rug, "altura": n.soma(alt, n.vezes(m, -0.35)), "relevo": 0.075}

    return [modela("carne", fonte, corpo_carne(1.29, a, 3, 1.0), tam=768, altura=a, tampas=(-0.03, a + 0.05), raio_tampa=1.12)]


def grao_de_bico():
    a = 0.4

    def fonte(n):
        foto = n.foto_variada("grao-de-bico.jpg", 1.1, 1.5)
        lum = n.cinza(foto)
        fino = n.ruido(45, 6, 0.7)
        alt = n.soma(n.vezes(lum, 2.6), n.vezes(fino, 0.2), n.vezes(n.inv(n.voronoi(7, vetor=n.torce(0.1, 5))), 0.3))
        cor = n.ajusta(foto, 1.25, 0.95, 0.515)
        tosta = n.passo(0.46, 0.68, n.ruido(2.7, 5, 0.6))
        cor = n.mistura(n.vezes(tosta, 0.4), cor, n.ajusta(foto, 0.6, 1.1))
        m = marcas_grelha(n, a)
        cor = n.mistura(n.vezes(m, 0.8), cor, "#2b1506")
        rug = n.mistura(n.ruido(6), 0.5, 0.8)
        return {"cor": cor, "rugosidade": rug, "altura": alt, "relevo": 0.06}

    return [modela("carne", fonte, corpo_carne(1.27, a, 8, 0.75), tam=768, altura=a, tampas=(-0.03, a + 0.05), raio_tampa=1.12)]


# ---------------------------------------------------------------- queijos

def assenta(p, folga):
    """Empurra a folha para fora das duas carnes, com o relevo delas, para nenhuma atravessar."""
    arvores = []
    for raio, alt, semente, forca in CARNES:
        carne = corpo_carne(raio, alt, semente, forca)
        arvores.append(BVHTree.FromPolygons((carne.v - [0, 0, alt]).tolist(), carne.f.tolist()))

    def empurra(q, folga):
        pontos = q.reshape(-1, 3).copy()
        for arvore in arvores:
            for i, ponto in enumerate(pontos):
                perto, normal, _, _ = arvore.find_nearest(Vector(ponto))
                fora = (Vector(ponto) - perto).dot(normal)
                if fora < folga:
                    pontos[i] = ponto + np.array(normal) * (folga - fora)
        return pontos.reshape(q.shape)

    def alisa(d):
        for _ in range(4):
            e = np.pad(d, ((1, 1), (1, 1), (0, 0)), mode="edge")
            d = (e[:-2, 1:-1] + e[2:, 1:-1] + e[1:-1, :-2] + e[1:-1, 2:] + 2 * d) / 6
        return d

    # espalha cada empurrão pela vizinhança, senão o queijo copia cada grão da carne
    q = p
    for _ in range(6):
        q = p + alisa(empurra(q, folga + 0.015) - p)
    return empurra(q, folga)


def queijo(tipo):
    semente = {"cheddar": 2, "prato": 6, "pepper-jack": 11}[tipo]
    lado, n = 1.36, 45
    t = np.linspace(-1, 1, n)
    t = np.sign(t) * (1 - (1 - np.abs(t)) ** 1.25)
    u, v = np.meshgrid(t, t, indexing="ij")
    canto = 1 - 0.05 * (np.abs(u * v)) ** 6
    plano = np.stack([u * canto * lado, v * canto * lado, 0 * u], -1)
    borda = 1 - np.maximum(np.abs(u), np.abs(v))
    uv = np.stack([0.5 + u * 0.49, 0.5 + v * 0.49], -1)

    def cai(p, rho, maximo, ondula, s):
        ang = np.arctan2(p[..., 1], p[..., 0])
        q = dobra(p, RAIO_CARNE, rho, maximo, 0.05)
        fora = suave(1.05, 1.75, np.hypot(p[..., 0], p[..., 1]))
        q = desloca_radial(q, onda(ang, s, (5, 9, 14)) * ondula * fora)
        q[..., 2] += fbm(p, 1.6, 2, s) * 0.012
        return q

    frio = cai(plano, 0.5, 0.62, 0.03, semente)
    escorre = 1 + 0.07 * onda(np.arctan2(v, u), semente + 1, (4, 7, 11)) * suave(0.7, 1.0, np.maximum(np.abs(u), np.abs(v)))
    esticado = plano * (1.03 * escorre)[..., None]
    quente = cai(esticado, 0.13, 1.42, 0.05, semente)
    grossura = 0.055 * np.sqrt(np.clip(1 - (1 - np.minimum(borda / 0.05, 1)) ** 2, 0, 1))
    pingo = suave(0.35, 0.0, borda) * suave(1.4, 1.8, np.hypot(plano[..., 0], plano[..., 1]))
    grossura = grossura * (1 + pingo * 0.8)
    frio[..., 2] += 0.028
    quente[..., 2] += 0.028
    frio, quente = assenta(frio, 0.036), assenta(quente, 0.036)
    cima, baixo = lamina(frio, uv, grossura, p2=quente)

    tons = {
        "cheddar": ("#f6aa14", "#ec9608", "#f9bb34"),
        "prato": ("#f6d263", "#edbd45", "#fbe08b"),
        "pepper-jack": ("#f3e6bd", "#e6d29a", "#fbf3d8"),
    }[tipo]

    def fonte(n):
        cor = n.mistura(n.passo(0.35, 0.68, n.ruido(2.5, 4)), tons[0], tons[1])
        cor = n.mistura(n.vezes(n.passo(0.55, 0.75, n.ruido(7, 4)), 0.4), cor, tons[2])
        alt = n.soma(n.vezes(n.ruido(3.2, 2), 0.7), n.vezes(n.ruido(24, 4), 0.05))
        rug = n.mistura(n.ruido(5, 4), 0.24, 0.42)
        if tipo == "pepper-jack":
            for escala, corte, tom in ((7, 0.68, "#b3261a"), (8.7, 0.72, "#3f7a25")):
                w = n.torce(0.09, 9)
                m = n.vezes(n.inv(n.passo(0.17, 0.24, n.voronoi(escala, vetor=w))), n.mat("GREATER_THAN", n.no("ShaderNodeSeparateColor", n.voronoi(escala, vetor=w, saida=1)).outputs[0], corte))
                cor = n.mistura(n.vezes(m, 0.9), cor, tom)
                alt = n.soma(alt, n.vezes(m, 0.35))
        if tipo == "prato":
            olho = n.passo(0.05, 0.1, n.voronoi(2.3, vetor=n.torce(0.1, 4)))
            alt = n.soma(alt, n.vezes(olho, 0.4))
        return {"cor": cor, "rugosidade": rug, "altura": alt, "relevo": 0.03}

    return [modela("queijo", fonte, cima, junta([cima, baixo]), tam=512 if tipo == "cheddar" else 768, altura=0.055, sombra=0.2, tampas=(0.17,), raio_tampa=1.05)]


# ---------------------------------------------------------------- extras

def bacon():
    fatias, versos = [], []
    for k, (y, ang, compr, s) in enumerate([(-0.62, 0.16, 3.0, 1), (0.02, -0.12, 3.25, 4), (0.62, 0.09, 3.05, 7)]):
        nu, nv = 110, 11
        u = np.linspace(-1, 1, nu)[:, None] + np.zeros((1, nv))
        v = np.linspace(-1, 1, nv)[None] + np.zeros((nu, 1))
        x = u * compr / 2
        base3 = np.stack([x, v * 0.2 + s * 3.1, 0 * x], -1)
        larg = 0.25 + 0.035 * ruido(base3 * [1, 0, 1], 2.3, s) + 0.02 * ruido(base3 * [1, 0, 1], 7, s)
        yy = v * larg + 0.09 * ruido(base3 * [1, 0, 1], 0.9, s + 2) + 0.018 * ruido(base3, 6, s + 4) * np.abs(v)
        fora = suave(0.95, 1.5, np.abs(x))
        crespo = np.sin(x * 5.1 + s + v * 0.9 + 1.4 * ruido(base3 * [1, 0, 1], 1.1, s)) * (0.035 + 0.075 * fora)
        torcao = v * ruido(base3 * [1, 0, 1], 1.7, s + 9) * (0.03 + 0.12 * fora)
        ondinha = np.sin(x * 13 + v * 2 + s) * 0.012 * np.abs(v)
        p = np.stack([x, yy, crespo + torcao + ondinha - fora**1.5 * 0.16 + 0.075 + k * 0.012], -1)
        p = gira(p, "z", ang) + [0, y, 0]
        e = 0.05 * np.sqrt(np.clip(1 - np.abs(v) ** 6, 0.0, 1)) * suave(1.0, 0.975, np.abs(u))
        uv = np.stack([0.5 + u * 0.49, 0.17 + k * 0.33 + v * 0.155], -1)
        attrs = {"ao_longo": x + s * 5, "atraves": v}
        c, b = lamina(p, uv, e, attrs=attrs)
        fatias.append(c)
        versos.append(b)

    def fonte(n):
        longe, atraves = n.attr("ao_longo"), n.attr("atraves")
        foto = n.imagem("bacon.jpg", n.estica(n.uv, (1.0, 1.0, 0)))
        fibra = n.ruido(14, 5, 0.65, n.no("ShaderNodeCombineXYZ", n.vezes(longe, 0.5), atraves, 0.0).outputs[0])
        lum = n.cinza(foto)
        # carne e gordura correm ao longo da fatia; a foto dá o grão, o brilho e a variação de tom
        vetor = n.no("ShaderNodeCombineXYZ", n.vezes(longe, 0.42), n.vezes(atraves, 1.15), 0.0).outputs[0]
        veio = n.soma(n.ruido(1.9, 3, 0.5, vetor, 0.4), n.vezes(n.mat("SUBTRACT", fibra, 0.5), 0.14))
        listra = n.mistura(n.passo(0.47, 0.56, veio), n.mistura(fibra, "#6e1a0e", "#b3452a"), n.mistura(fibra, "#d08d52", "#f0c78d"))
        cor = n.mistura(0.38, listra, n.ajusta(foto, 0.95, 1.2))
        beira = n.passo(0.72, 1.0, n.soma(n.mat("ABSOLUTE", atraves), n.vezes(n.mat("SUBTRACT", n.ruido(5), 0.5), 0.5)))
        cor = n.mistura(n.vezes(beira, 0.65), cor, "#4a1609")
        tosta = n.passo(0.52, 0.74, n.ruido(2.6, 6, 0.62))
        cor = n.mistura(n.vezes(tosta, 0.6), cor, n.ajusta(foto, 0.3, 1.35))
        bolha = n.voronoi(9, vetor=n.torce(0.1, 6))
        alt = n.soma(n.vezes(fibra, 0.2), n.vezes(lum, 0.9), n.vezes(n.inv(bolha), 0.45))
        rug = n.mistura(n.ruido(8, 5), 0.2, 0.5)
        return {"cor": cor, "rugosidade": rug, "altura": alt, "relevo": 0.045}

    return [modela("bacon", fonte, junta(fatias), junta([*fatias, *versos]), altura=0.13, sombra=0.4)]


def fios(n, semente, raio_arco, abertura, grossura, espalha, alto, caroco, uv_n=None):
    """Tiras de cebola: arcos soltos, empilhados aos poucos, caindo na borda."""
    rng = np.random.default_rng(semente)
    pecas = []
    for i in range(n):
        ra = rng.uniform(*raio_arco)
        ab = rng.uniform(*abertura)
        a = np.linspace(-ab / 2, ab / 2, 18) + rng.uniform(0, TAU)
        d, th = espalha * math.sqrt(rng.uniform(0.02, 1)), rng.uniform(0, TAU)
        ovalado = rng.uniform(0.6, 1)
        x, y = np.cos(a) * ra, np.sin(a) * ra * ovalado
        x, y = x - x.mean() + math.cos(th) * d, y - y.mean() + math.sin(th) * d
        z = alto * rng.uniform(0.1, 1) + 0.03 * np.sin(np.linspace(0, rng.uniform(3, 8), 18) + rng.uniform(0, 6))
        p = np.stack([x, y, np.maximum(z, 0.03)], -1)
        p = dobra(p, RAIO_CARNE, 0.22, rng.uniform(0.3, 1.25), 0.04)
        g = rng.uniform(*grossura)
        ponta = np.sqrt(np.clip(1 - np.abs(np.linspace(-1, 1, 18)) ** 8, 0, 1))
        lomba = 1 + caroco * ruido(np.stack([np.arange(18) * 0.9, np.full(18, i * 7.3), 0 * a], -1), 1, semente)
        v0 = i / n
        pecas.append(tubo(p, g * ponta * lomba, g * ponta * lomba * (0.42 if caroco < 0.3 else 0.6), (0.005, v0 + 0.1 / n, 0.995, v0 + 0.9 / n), 7, {"sorte": rng.uniform(), "ao_longo": i * 3.7}))
    return junta(pecas)


def cebola_caramelizada():
    malha = fios(96, 11, (0.25, 0.7), (1.4, 3.6), (0.04, 0.075), 1.12, 0.14, 0.18)

    def fonte(n):
        s = n.attr("sorte")
        fibra = n.ruido(16, 4, vetor=n.estica(n.obj, (1, 1, 0.4)))
        cor = n.rampa(s, [(0.0, "#5e2508"), (0.4, "#98480f"), (0.75, "#c4701f"), (1.0, "#dc9f4a")])
        cor = n.mistura(n.vezes(n.passo(0.45, 0.72, n.ruido(4.5, 5)), 0.7), cor, "#55200a")
        cor = n.mistura(n.vezes(fibra, 0.3), cor, "#dba354")
        return {"cor": cor, "rugosidade": n.mistura(n.ruido(7), 0.16, 0.36), "altura": fibra, "relevo": 0.03}

    return [modela("cebola", fonte, malha, tam=768, altura=0.15, sombra=0.6)]


def cebola_crispy():
    malha = fios(140, 13, (0.09, 0.3), (1.6, 4.6), (0.024, 0.046), 1.24, 0.21, 0.4)

    def fonte(n):
        bolha = n.voronoi(17, vetor=n.torce(0.06, 12))
        fino = n.ruido(48, 6, 0.7)
        alt = n.soma(n.vezes(n.inv(bolha), 0.8), n.vezes(fino, 0.5))
        cor = n.rampa(alt, [(0.5, "#9a5a1c"), (0.8, "#d79c45"), (1.1, "#f0cd86")])
        cor = n.mistura(n.vezes(n.attr("sorte"), 0.4), cor, "#a35a18")
        cor = n.mistura(n.vezes(n.passo(0.55, 0.75, n.ruido(5)), 0.5), cor, "#7b3d0e")
        return {"cor": cor, "rugosidade": n.mistura(fino, 0.5, 0.8), "altura": alt, "relevo": 0.05}

    return [modela("crispy", fonte, malha, tam=768, altura=0.2, sombra=0.6)]


def rodelas(fatia, lugares, semente):
    """Repete uma rodela em vários lugares, usando a mesma textura."""
    rng = np.random.default_rng(semente)
    saida = []
    for x, y, z, inclina, escala in lugares:
        g, dire = rng.uniform(0, TAU), math.atan2(y, x)

        def poe(v, g=g, dire=dire, x=x, y=y, z=z, inclina=inclina, escala=escala):
            v = gira(v * [escala, escala, 1], "z", g)
            v = gira(gira(gira(v, "z", -dire), "y", inclina), "z", dire)
            return v + [x, y, z]

        saida.append(fatia.copia(poe))
    return junta(saida)


def picles():
    r, h = 0.37, 0.075

    def torta(v):
        a = np.arctan2(v[..., 1], v[..., 0])
        v = desloca_radial(v, 0.012 * onda(a, 5) + 0.01 * np.cos(a * 22) * suave(0.3, 0.36, np.hypot(v[..., 0], v[..., 1])))
        v[..., 2] += 0.014 * np.cos(v[..., 0] * 48) * suave(0.0, 0.03, v[..., 2]) * suave(0.37, 0.3, np.hypot(v[..., 0], v[..., 1])) + 0.012 * ruido(v, 4, 3)
        return v

    fatia = torno([(0, 0), (0.2, 0), (r - 0.03, 0.0), (r, 0.02), (r + 0.004, h / 2), (r, h - 0.02), (r - 0.03, h), (0.2, h), (0.1, h), (0, h)], (2, 6), 40, 2, torta)
    lugares = [(math.cos(i / 8 * TAU + 0.2) * 0.98, math.sin(i / 8 * TAU + 0.2) * 0.98, 0.012 + 0.05 * (i % 2), 0.07 if i % 2 else 0.02, 1 - 0.1 * (i % 3 == 0)) for i in range(8)]
    lugares += [(0.36, 0.1, 0.01, 0, 1), (-0.36, -0.12, 0.01, 0, 1)]

    def fonte(n):
        casca = n.passo(0.315, 0.35, n.r)
        foto = n.foto_disco("picles.jpg", 0.385)
        polpa = n.ajusta(foto, 1.15, 0.95)
        pele = n.mistura(n.passo(0.4, 0.65, n.ruido(12, 4)), "#3f5a17", "#6f8428")
        cor = n.mistura(casca, polpa, pele)
        alt = n.soma(n.vezes(n.cinza(foto), 0.6), n.vezes(n.ruido(20, 4), 0.15), n.vezes(n.vezes(n.voronoi(16), casca), 0.4))
        return {"cor": cor, "rugosidade": n.mistura(n.ruido(8), 0.16, 0.34), "altura": alt, "relevo": 0.02}

    return [modela("picles", fonte, fatia, rodelas(fatia, lugares, 3), tam=512, altura=0.11, sombra=0.3)]


def tomate():
    r, h = 0.645, 0.17

    def torta(v):
        a = np.arctan2(v[..., 1], v[..., 0])
        v = desloca_radial(v, 0.022 * onda(a, 8, (2, 3, 5, 7)))
        v[..., 2] += 0.012 * ruido(v, 3, 4) * suave(0, 0.1, v[..., 2])
        return v

    fatia = torno([(0, 0), (0.35, 0), (r - 0.035, 0.0), (r - 0.012, 0.012), (r + 0.012, h / 2), (r - 0.006, h - 0.012), (r - 0.03, h), (0.4, h), (0.2, h), (0, h)], (2, 6), 64, 3, torta)
    lugares = [(math.cos(a) * 0.7, math.sin(a) * 0.7, z, t, 1) for a, z, t in ((0.5, 0.0, 0.01), (0.5 + TAU / 3, 0.02, 0.03), (0.5 + 2 * TAU / 3, 0.01, -0.02))]

    def fonte(n):
        foto = n.foto_disco("tomate.jpg", 0.66)
        cor = n.ajusta(foto, 0.95, 1.12, 0.492)
        lum = n.cinza(foto)
        pele = n.passo(0.605, 0.628, n.r)
        cor = n.mistura(pele, cor, n.mistura(n.ruido(3), "#b8200f", "#d8472a"))
        alt = n.soma(n.vezes(lum, 1.6), n.vezes(n.vezes(n.ruido(22, 5), n.inv(pele)), 0.2))
        rug = n.mistura(n.passo(0.2, 0.45, lum), 0.1, 0.34)
        rug = n.mistura(pele, rug, 0.17)
        return {"cor": cor, "rugosidade": rug, "altura": alt, "relevo": 0.028}

    return [modela("tomate", fonte, fatia, rodelas(fatia, lugares, 5), altura=0.18, sombra=0.25)]


def jalapeno():
    r, h = 0.25, 0.085
    ctrl = [(0.0, 0.012), (0.03, 0.012), (r - 0.03, 0), (r - 0.008, 0.01), (r, h / 2), (r - 0.008, h - 0.01), (r - 0.03, h), (0.19, h), (0.165, h - 0.03), (0.03, h - 0.04), (0, h - 0.04)]

    def torta(v):
        a = np.arctan2(v[..., 1], v[..., 0])
        return desloca_radial(v, 0.01 * onda(a, 12, (2, 3, 5, 7)))

    fatia = torno(ctrl, (2, 6), 32, 2, torta)
    lugares = [(math.cos(i / 11 * TAU) * (1.03 + 0.06 * (i % 2)), math.sin(i / 11 * TAU) * (1.03 + 0.06 * (i % 2)), 0.02 * (i % 3), 0.05 * (i % 3) - 0.02, 0.86 + 0.14 * ((i * 7) % 5) / 4) for i in range(11)]
    lugares += [(math.cos(i / 5 * TAU) * 0.5, math.sin(i / 5 * TAU) * 0.5, 0.0, 0, 0.95) for i in range(5)]

    def fonte(n):
        ang = n.mat("ARCTAN2", n.y, n.x)
        pele = n.passo(0.212, 0.232, n.r)
        dentro = n.inv(n.passo(0.155, 0.178, n.r))
        nervura = n.passo(0.55, 0.85, n.mat("COSINE", n.vezes(ang, 3)))
        carne = n.mistura(n.ruido(11), "#8fb04a", "#b4cc72")
        fundo = n.mistura(nervura, "#4f6d1f", "#dfe3b0")
        fundo = n.mistura(n.inv(n.passo(0.03, 0.05, n.r)), fundo, "#e4e6b8")
        w = n.no("ShaderNodeCombineXYZ", n.vezes(ang, 1.5), n.vezes(n.r, 9), 0.0).outputs[0]
        sem = n.vezes(n.inv(n.passo(0.24, 0.32, n.voronoi(1.7, vetor=w))), n.vezes(dentro, n.passo(0.045, 0.06, n.r)))
        cor = n.mistura(dentro, carne, fundo)
        cor = n.mistura(sem, cor, "#eadfa6")
        cor = n.mistura(pele, cor, n.mistura(n.ruido(5), "#1d5212", "#35761c"))
        alt = n.soma(n.vezes(sem, 1.0), n.vezes(n.vezes(nervura, dentro), 0.5), n.vezes(n.ruido(20), 0.15))
        return {"cor": cor, "rugosidade": n.mistura(pele, 0.32, 0.16), "altura": alt, "relevo": 0.022}

    return [modela("jalapeno", fonte, fatia, rodelas(fatia, lugares, 7), tam=512, altura=0.1, sombra=0.5)]


def alface():
    folhas = []
    nu, nv = 40, 30
    for k in range(5):
        rng = np.random.default_rng(170 + k)
        s = np.linspace(0, 1, nv)[None] + np.zeros((nu, 1))
        w = np.linspace(-1, 1, nu)[:, None] + np.zeros((1, nv))
        abre = 0.95 * np.sin(np.clip(s * 1.25 + 0.12, 0, math.pi / 2)) * (1 - 0.32 * s**5)
        compr = 2.0 + 0.12 * rng.uniform(-1, 1) - 0.3 * w**2
        borda = np.maximum(suave(0.5, 1, s), suave(0.45, 1, np.abs(w)) * suave(0.2, 0.6, s))
        ang = w * 2.2
        base3 = np.stack([w * 2, s * 2, np.full_like(s, k * 5.0)], -1)
        crespo = np.sin(ang * 5 + s * 3 + rng.uniform(0, 6) + 2.2 * ruido(base3, 1.6, k)) * 0.6 + 0.45 * np.sin(ang * 11.5 + 2.5 * ruido(base3, 2.4, k + 9)) + 0.3 * ruido(base3, 6, k + 3)
        x = -0.32 + s * compr
        y = w * abre + 0.05 * np.sin(s * 14 + k) * borda * np.sign(w)
        x = x + 0.07 * np.sin(ang * 7 + k * 2) * borda * s
        plano = np.stack([x, y, 0 * x], -1)
        plano = gira(plano, "z", k / 5 * TAU + 0.35 + 0.2 * rng.uniform(-1, 1))
        fora = suave(1.0, 1.42, np.hypot(plano[..., 0], plano[..., 1]))
        q = dobra(plano, 1.5, 0.36, rng.uniform(0.3, 0.75), 0)  # passa por fora do queijo
        enruga = crespo * borda * (0.03 + 0.12 * fora) + 0.02 * ruido(base3, 3, k)
        q[..., 2] += enruga + 0.06 + k * 0.012 - 0.03 * s * (1 - fora)
        r = np.maximum(np.hypot(q[..., 0], q[..., 1]), 1e-6)
        q[..., 0] += q[..., 0] / r * np.cos(ang * 5 + 1) * 0.05 * borda * fora
        q[..., 1] += q[..., 1] / r * np.cos(ang * 5 + 1) * 0.05 * borda * fora
        uv = np.stack([0.5 + w * 0.485, 0.01 + s * 0.98], -1)
        folhas.append(grade(q, uv, False, {"s": s, "w": w}))

    def fonte(n):
        s, w = n.attr("s"), n.attr("w")
        aw = n.mat("ABSOLUTE", w)
        v = n.no("ShaderNodeCombineXYZ", n.vezes(w, 1.4), n.vezes(s, 2.0), 0.0).outputs[0]
        manchas = n.ruido(3.0, 5, vetor=v)
        foto = n.imagem("alface.jpg", n.uv)
        cor = n.ajusta(foto, 0.9, 1.05)
        ponta = n.passo(0.7, 1.0, n.mat("MAXIMUM", s, n.vezes(aw, 0.95)))
        cor = n.mistura(n.vezes(ponta, 0.35), cor, n.ajusta(foto, 0.62, 1.15))
        alt = n.soma(n.vezes(n.cinza(foto), 1.8), n.vezes(n.ruido(5, 3, vetor=v), 0.7))
        return {"cor": cor, "rugosidade": n.mistura(manchas, 0.26, 0.45), "altura": alt, "relevo": 0.04}

    return [modela("alface", fonte, folhas[0], junta(folhas), altura=0.14, sombra=0.25, dois_lados=True)]


def disco_mole(raio_fn, nr, na, espessura, rho, maximo, borda_r, semente, lombada=0.0):
    a = np.linspace(0, TAU, na + 1)[:, None] + np.zeros((1, nr))
    t = np.linspace(0, 1, nr)
    t = (1 - (1 - t) ** 1.5)[None] + np.zeros((na + 1, 1))
    limite = raio_fn(a)
    r = t * limite
    p = np.stack([np.cos(a) * r, np.sin(a) * r, 0 * r], -1)
    q = dobra(p, borda_r, rho, maximo, 0.03)
    falta = (1 - t) * limite
    e = espessura * np.sqrt(np.clip(1 - (1 - np.minimum(falta / (espessura * 1.6), 1)) ** 2, 0, 1))
    e = e * (1 + lombada * suave(0.3, 0.05, falta) * suave(borda_r, borda_r + 0.3, r))
    q[..., 2] += 0.5 * espessura
    uv = disco_uv((0.5, 0.5), 0.49 / (limite.max()), r, a)
    return p, q, e, uv, a, r, t


def ovo():
    limite = lambda a: 1.38 + 0.2 * onda(a, 23, (2, 3, 5, 9), (0.45, 0.3, 0.15, 0.1)) + 0.02 * np.sin(a * 21)
    p, q, e, uv, a, r, t = disco_mole(limite, 44, 128, 0.05, 0.3, 0.7, 1.42, 4)  # passa por fora do queijo
    gx, gy = 0.62, -0.42
    d = np.hypot(p[..., 0] - gx, p[..., 1] - gy)
    # a gema escorre para a borda mais próxima
    ang = math.atan2(gy, gx)
    lateral = np.abs((a - ang + math.pi) % TAU - math.pi) * r + 0.03 * ruido(p, 5, 2)
    escorre = suave(0.17, 0.05, lateral) * suave(0.6, 0.8, r) * (1 - suave(0.86, 0.97, t))
    domo = 0.17 * np.sqrt(np.clip(1 - (d / 0.42) ** 2, 0, 1))
    crespo = suave(0.8, 1, t) * (0.022 * np.sin(a * 27 + 3 * ruido(p, 3, 1)) + 0.02 * ruido(p, 7, 5))
    clara = 0.045 * suave(0.95, 0.45, d) + 0.018 * ruido(p, 3.2, 8)
    q[..., 2] += np.maximum(domo, clara) + crespo + escorre * 0.022
    gema = np.maximum(suave(0.425, 0.4, d), escorre)
    cima, _ = lamina(q, uv, e, True, {"gema": gema, "t": t}, inverte=True)

    def fonte(n):
        g = n.attr("gema")
        t_ = n.soma(n.attr("t"), n.vezes(n.mat("SUBTRACT", n.ruido(5, 6, 0.65), 0.5), 0.3))
        clara_ = n.mistura(n.ruido(4), "#fbf7ec", "#efe6cf")
        crosta = n.rampa(t_, [(0.76, "#f6efdf"), (0.88, "#dfae62"), (0.97, "#a5601c"), (1.05, "#5f2d0a")])
        frito = n.foto_variada("ovo-borda.jpg", 1.5)
        crosta = n.mistura(0.65, crosta, frito, "MULTIPLY")
        cor = n.mistura(n.passo(0.7, 0.86, t_), clara_, n.ajusta(crosta, 1.25, 1.0))
        cor = n.mistura(g, cor, n.mistura(n.ruido(3), "#f08a02", "#fbae17"))
        bolha = n.voronoi(10, vetor=n.torce(0.1, 6))
        alt = n.vezes(n.soma(n.vezes(n.inv(bolha), n.soma(0.35, n.passo(0.7, 1.0, t_))), n.vezes(n.ruido(30), 0.12)), n.inv(n.vezes(g, 0.95)))
        rug = n.mistura(n.passo(0.8, 0.95, t_), n.mistura(n.ruido(6), 0.2, 0.36), 0.55)
        return {"cor": cor, "rugosidade": n.mistura(g, rug, 0.12), "altura": alt, "relevo": 0.045}

    return [modela("ovo", fonte, cima, dois_lados=True, altura=0.1, sombra=0.25)]


# ---------------------------------------------------------------- molhos

def molho(tipo):
    semente, tons, rug, gotas = {
        "molho-casa": (3, ("#eebd7c", "#dfa05c"), (0.16, 0.3), [(0.5, 0.42, 0.13), (1.5, 0.22, 0.1), (2.7, 0.5, 0.12), (3.9, 0.3, 0.14), (5.2, 0.44, 0.11)]),
        "molho-alho": (7, ("#f6efdb", "#ebdfbf"), (0.18, 0.32), [(0.2, 0.3, 0.16), (1.3, 0.45, 0.12), (2.4, 0.24, 0.13), (3.5, 0.48, 0.13), (4.6, 0.26, 0.1), (5.6, 0.4, 0.13)]),
        "molho-chipotle": (12, ("#d35c2a", "#b8431a"), (0.16, 0.3), [(0.8, 0.46, 0.12), (1.9, 0.28, 0.13), (3.1, 0.4, 0.12), (4.4, 0.5, 0.11), (5.5, 0.26, 0.14)]),
        "molho-barbecue": (19, ("#4b1407", "#2c0a03"), (0.1, 0.22), [(0.4, 0.5, 0.1), (1.2, 0.3, 0.1), (2.2, 0.56, 0.11), (3.4, 0.34, 0.12), (4.3, 0.54, 0.1), (5.4, 0.42, 0.11)]),
    }[tipo]

    def limite(a):
        base = 1.2 + 0.07 * onda(a, semente)
        for centro, compr, larg in gotas:
            d = (a - centro + math.pi) % TAU - math.pi
            base = base + (compr * 0.72 + 0.08) * np.exp(-(np.abs(d / (larg * 1.05)) ** 3))
        return base

    _, q, e, uv, a, r, t = disco_mole(limite, 30, 150, 0.06, 0.1, 1.5, 1.33, semente, 0.8)
    q[..., 2] += 0.014 * fbm(q, 2.6, 3, semente) * (r < 1.25)
    cima, _ = lamina(q, uv, e, True, inverte=True)

    def fonte(n):
        cor = n.mistura(n.passo(0.35, 0.7, n.ruido(3.5, 4)), tons[0], tons[1])
        alt = n.soma(n.vezes(n.ruido(3.8, 2), 0.8), n.vezes(n.ruido(12, 3), 0.1))
        ponto = lambda esc, corte, tam_: n.vezes(n.inv(n.passo(tam_ * 0.7, tam_, n.voronoi(esc, vetor=n.torce(0.05, 14)))), n.mat("GREATER_THAN", n.no("ShaderNodeSeparateColor", n.voronoi(esc, vetor=n.torce(0.05, 14), saida=1)).outputs[0], corte))
        if tipo == "molho-casa":
            pic = ponto(9, 0.62, 0.24)
            cor = n.mistura(n.vezes(pic, 0.7), cor, "#8f9a3a")
            cor = n.mistura(n.vezes(ponto(20, 0.7, 0.2), 0.8), cor, "#a3401c")
            alt = n.soma(alt, n.vezes(pic, 0.5))
        elif tipo == "molho-alho":
            cor = n.mistura(n.vezes(ponto(17, 0.72, 0.2), 0.8), cor, "#5d7a2c")
            cor = n.mistura(n.vezes(ponto(26, 0.8, 0.18), 0.7), cor, "#3b3427")
        elif tipo == "molho-chipotle":
            cor = n.mistura(n.vezes(ponto(22, 0.6, 0.22), 0.85), cor, "#5a1408")
        else:
            cor = n.mistura(n.vezes(ponto(24, 0.75, 0.2), 0.6), cor, "#120402")
        return {"cor": cor, "rugosidade": n.mistura(n.ruido(4), *rug), "altura": alt, "relevo": 0.035}

    return [modela("molho", fonte, cima, tam=768, altura=0.055, sombra=0.2, tampas=(0.1,), raio_tampa=1.05)]


# ---------------------------------------------------------------- grelha

def grelha():
    raio, fundo = 1.72, -0.46
    rng = np.random.default_rng(41)

    # grade: barras e aro, cada peça numa faixa da textura
    barras = []
    n = 13
    for i in range(n):
        y = (i - (n - 1) / 2) * 0.262
        c = math.sqrt(raio**2 - y**2)
        p = np.stack([np.linspace(-c, c, 30), np.full(30, y), np.full(30, -0.036)], -1)
        barras.append(tubo(p, 0.036, 0.034, (0.01, i / 16 + 0.005, 0.99, (i + 1) / 16 - 0.005), 8))
    for k, (rr, esp, zz) in enumerate(((raio, 0.06, -0.05), (raio * 0.5, 0.026, -0.095))):
        a = np.linspace(0, TAU, 97)
        p = np.stack([np.cos(a) * rr, np.sin(a) * rr, np.full(97, zz)], -1)
        barras.append(tubo(p, esp, esp, (0.01, (13 + k) / 16 + 0.005, 0.99, (14 + k) / 16 - 0.005), 9))

    def ferro(n):
        gasto = n.passo(0.45, 0.7, n.ruido(5, 7, 0.65))
        cor = n.mistura(gasto, "#17130f", "#3b322b")
        ferrugem = n.passo(0.58, 0.74, n.ruido(3.2, 6, 0.6))
        cor = n.mistura(n.vezes(ferrugem, 0.5), cor, "#5a2c12")
        return {"cor": cor, "rugosidade": n.mistura(n.ruido(9, 5), 0.32, 0.62), "altura": n.soma(n.ruido(18, 7, 0.7), n.vezes(gasto, 0.4)), "relevo": 0.018}

    # carvões: quatro pedras assadas, espalhadas em cópias
    pedras = []
    for k in range(4):
        a = np.linspace(0, TAU, 19)[:, None]
        t = np.linspace(-math.pi / 2, math.pi / 2, 10)[None]
        d = np.stack([np.cos(t) * np.cos(a), np.cos(t) * np.sin(a), np.sin(t) + 0 * a], -1)
        cel = np.random.default_rng(60 + k)
        planos = cel.normal(size=(16, 3))
        planos /= np.linalg.norm(planos, axis=1, keepdims=True)
        dist = cel.uniform(0.72, 1.0, 16)
        corte = np.min(np.where(d @ planos.T > 0.05, dist / np.maximum(d @ planos.T, 0.05), 9), -1)
        rr = np.minimum(corte, 1.12) * (1 + 0.05 * fbm(d + k * 9, 3, 3, k))
        v = d * rr[..., None] * [0.24, 0.185, 0.15] + [k * 0.8, 0, 0]
        uv = np.stack([(k % 2) * 0.5 + 0.01 + a / TAU * 0.48 + 0 * t, (k // 2) * 0.5 + 0.01 + (t / math.pi + 0.5) * 0.48 + 0 * a], -1)
        pedras.append(grade(v, uv))
    assar = junta(pedras)
    brasas = []
    for _ in range(78):
        k = int(rng.integers(4))
        ang, dd = rng.uniform(0, TAU), 1.36 * math.sqrt(rng.uniform())
        esc, g1, g2 = rng.uniform(0.7, 1.2), rng.uniform(0, TAU), rng.normal(0, 0.45)
        z = fundo + 0.09 * rng.uniform(-1, 1.1)
        brasas.append(pedras[k].copia(lambda v: gira(gira((v - [k * 0.8, 0, 0]) * esc, "x", g2), "z", g1) + [math.cos(ang) * dd, math.sin(ang) * dd, z]))

    def carvao(n):
        fibra = n.ruido(16, 6, 0.65, n.estica(n.obj, (0.35, 2, 2)))
        racha = n.voronoi(8, "DISTANCE_TO_EDGE", n.torce(0.12, 7))
        fenda = n.inv(n.passo(0.0, 0.12, racha))
        cinza = n.vezes(n.passo(0.42, 0.68, n.ruido(6, 7, 0.68)), n.passo(-0.06, 0.12, n.z))
        foto = n.cinza(n.foto_variada("carvao.jpg", 1.6))
        cor = n.rampa(foto, [(0.0, "#050404"), (0.2, "#1d1917"), (0.6, "#6f6863")])
        cor = n.mistura(n.vezes(cinza, 0.85), cor, n.mistura(n.ruido(30), "#6b625b", "#b3aaa2"))
        quente = n.soma(n.vezes(n.inv(n.passo(-0.12, 0.1, n.z)), 0.55), n.vezes(fenda, 0.5), n.vezes(n.mat("SUBTRACT", n.ruido(5, 5), 0.5), 1.1))
        quente = n.vezes(quente, n.inv(n.vezes(cinza, 0.55)))
        brilho = n.rampa(quente, [(0.12, "#000000"), (0.34, "#4a0800"), (0.58, "#d63a04"), (0.8, "#ff8a1e"), (1.0, "#ffd27a")])
        brilho = n.mistura(0.6, brilho, n.ajusta(n.foto_variada("brasa.jpg", 1.4), 1.9, 1.15), "MULTIPLY")
        return {"cor": cor, "rugosidade": 0.92, "altura": n.soma(n.vezes(foto, 1.6), n.vezes(fibra, 0.3), n.vezes(fenda, -0.6)), "relevo": 0.04, "brilho": brilho}

    # bacia de ferro que segura a brasa
    perfil = catmull([(1.6, fundo - 0.1), (1.72, fundo + 0.08), (1.8, -0.2), (1.83, -0.08), (1.87, -0.07), (1.87, -0.2), (1.8, fundo + 0.02), (1.62, fundo - 0.17), (0.8, fundo - 0.24), (0, fundo - 0.25)], 4)
    a = np.linspace(0, TAU, 97)[:, None]
    b = np.stack([np.cos(a) * perfil[None, :, 0], np.sin(a) * perfil[None, :, 0], np.broadcast_to(perfil[None, :, 1], (97, len(perfil)))], -1)
    uv = np.stack([a / TAU * 0.98 + 0.01 + 0 * b[..., 0], np.broadcast_to(np.linspace(0.01, 0.99, len(perfil))[None], b.shape[:2])], -1)
    bacia = grade(b, uv, True)

    def esmalte(n):
        desgaste = n.passo(0.56, 0.72, n.ruido(4, 7, 0.65))
        cor = n.mistura(n.vezes(desgaste, 0.7), "#100e0d", "#4a2c1a")
        return {"cor": cor, "rugosidade": n.mistura(desgaste, 0.34, 0.7), "altura": n.soma(n.ruido(14, 6), n.vezes(desgaste, 0.5)), "relevo": 0.012}

    return [
        modela("grade", ferro, junta(barras), tam=512),
        modela("carvao", carvao, assar, junta(brasas), tam=512, sombra=0.3),
        modela("bacia", esmalte, bacia, tam=512, tampas=(fundo,), raio_tampa=1.5),
    ]


MODELOS = {
    "brioche": lambda: pao("brioche"),
    "australiano": lambda: pao("australiano"),
    "sem-gluten": lambda: pao("sem-gluten"),
    "blend": blend,
    "grao-de-bico": grao_de_bico,
    "cheddar": lambda: queijo("cheddar"),
    "prato": lambda: queijo("prato"),
    "pepper-jack": lambda: queijo("pepper-jack"),
    "bacon": bacon,
    "cebola-caramelizada": cebola_caramelizada,
    "cebola-crispy": cebola_crispy,
    "picles": picles,
    "alface": alface,
    "tomate": tomate,
    "jalapeno": jalapeno,
    "ovo": ovo,
    "molho-casa": lambda: molho("molho-casa"),
    "molho-alho": lambda: molho("molho-alho"),
    "molho-chipotle": lambda: molho("molho-chipotle"),
    "molho-barbecue": lambda: molho("molho-barbecue"),
    "grelha": grelha,
}
