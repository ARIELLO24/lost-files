# Perfil de Davi: o capacete de trabalho em cima da bancada da oficina.
import math
import os
import sys

import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

s = limpar()
s.view_settings.exposure = -0.4
fundo((0.5, 0.55, 0.62), 0.08)

# Bancada gasta e parede de chapa perfurada ao fundo.
bancada = material('bancada', (0.28, 0.2, 0.13), 0.7)
relevo(bancada, escala=6, forca=0.25, detalhe=10, distancia=0.004, variar_cor=0.45, rug=(0.5, 0.85))
caixa('bancada', (0, 0.1, -0.025), (1.4, 0.9, 0.05), bancada, 0.004)
chapa = material('perfurada', (0.42, 0.36, 0.28), 0.8)
t = chapa.node_tree
furos = t.nodes.new('ShaderNodeTexVoronoi')
furos.feature = 'F1'
furos.inputs['Scale'].default_value = 40
furos.inputs['Randomness'].default_value = 0.0
coord = t.nodes.new('ShaderNodeTexCoord')
t.links.new(coord.outputs['Object'], furos.inputs['Vector'])
corte = t.nodes.new('ShaderNodeMath')
corte.operation = 'GREATER_THAN'
corte.inputs[1].default_value = 0.12
t.links.new(furos.outputs['Distance'], corte.inputs[0])
cor = t.nodes.new('ShaderNodeMix')
cor.data_type = 'RGBA'
cor.inputs[6].default_value = (0.02, 0.02, 0.02, 1)
cor.inputs[7].default_value = (0.42, 0.36, 0.28, 1)
t.links.new(corte.outputs[0], cor.inputs[0])
t.links.new(cor.outputs[2], no(chapa, 'BSDF_PRINCIPLED').inputs['Base Color'])
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0.5, 0.6), rotation=(math.radians(90), 0, 0))
dar(bpy.context.object, chapa)
# Ferramentas penduradas, fora de foco.
metal = material('metal', (0.55, 0.55, 0.56), 0.3, metal=1.0)
vermelho = material('cabo_vermelho', (0.5, 0.04, 0.03), 0.4)
for i, x in enumerate((-0.35, -0.2, 0.25, 0.4)):
    caixa('haste', (x, 0.48, 0.42), (0.012, 0.012, 0.2), metal, 0.002, rot=(0, math.radians(6 * (i - 1.5)), 0))
    caixa('cabo', (x, 0.475, 0.28), (0.03, 0.03, 0.11), vermelho, 0.008)

# O capacete: casco (meia esfera alongada), crista no alto e aba maior na frente.
amarelo = material('casco', (0.8, 0.42, 0.0), 0.28, Coat_Weight=0.3)
relevo(amarelo, escala=180, forca=0.03, distancia=0.0005, rug=(0.22, 0.4))
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, segments=96, ring_count=48)
casco = bpy.context.object
bm = bmesh.new()
bm.from_mesh(casco.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.0001], context='VERTS')
bm.to_mesh(casco.data)
bm.free()
casco.scale = (1.0, 1.22, 0.92)
casco.location = (0, 0, 0.034)
casco.modifiers.new('espessura', 'SOLIDIFY').thickness = 0.004
suave(casco)
dar(casco, amarelo)
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.1, segments=64, ring_count=32)
crista = bpy.context.object
crista.scale = (0.3, 1.17, 0.955)
crista.location = (0, 0, 0.038)
suave(crista)
dar(crista, amarelo)
# Aba: um anel achatado, deslocado para a frente (-Y) para formar a pala.
bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=0.1, depth=0.005, location=(0, -0.026, 0.033))
aba = bpy.context.object
aba.scale = (1.13, 1.5, 1)
suave(aba, 0.0018)
dar(aba, amarelo)

# Chave inglesa largada ao lado.
caixa('chave', (0.2, -0.1, 0.004), (0.2, 0.025, 0.008), metal, 0.003, rot=(0, 0, math.radians(25)))
cilindro('boca', (0.29, -0.058, 0.005), 0.022, 0.01, metal, 0.002, lados=32)

luz('AREA', (-0.8, -0.6, 0.9), 30, (1.0, 0.9, 0.78), alvo=(0, 0, 0.05), tamanho=0.8)
luz('AREA', (0.7, -0.5, 0.3), 5, (0.8, 0.88, 1.0), alvo=(0, 0, 0.05), tamanho=1.0, nome='rebote')
camera((0.22, -0.52, 0.3), (0.0, 0.02, 0.06), lente=55, foco=0.6, f=2.4)
renderizar()
