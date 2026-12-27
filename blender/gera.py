"""Gera um ou mais ingredientes: blender -b --python blender/gera.py -- <saida> <id> [<id> ...]"""

import os
import sys
import time

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import exporta  # noqa: E402
from ingredientes import MODELOS  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1 :]
saida, ids = args[0], args[1:]
for nome in ids:
    inicio = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene
    mundo = bpy.data.worlds.new("mundo")
    cena.world = mundo
    mundo.light_settings.distance = 0.7
    objetos = MODELOS[nome]()
    exporta(os.path.join(saida, nome + ".glb"), objetos)
    tris = sum(len(p.vertices) - 2 for o in objetos for p in o.data.polygons)
    print(f"PRONTO {nome}: {tris} tris, {os.path.getsize(os.path.join(saida, nome + '.glb')) // 1024} KB, {time.time() - inicio:.0f}s", flush=True)
