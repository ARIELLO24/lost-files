# Perfil de Marta: o microfone de mesa do rádio da Vila, com o painel aceso ao fundo.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

s = limpar()
s.view_settings.exposure = -0.5
fundo((0.4, 0.45, 0.55), 0.04)

mesa = material('mesa', (0.2, 0.12, 0.07), 0.45)
relevo(mesa, escala=5, forca=0.15, detalhe=10, distancia=0.003, variar_cor=0.4, rug=(0.3, 0.6))
caixa('mesa', (0, 0.2, -0.02), (1.4, 1.0, 0.04), mesa, 0.004)

cromo = material('cromo', (0.8, 0.8, 0.82), 0.12, metal=1.0)
relevo(cromo, escala=300, forca=0.02, distancia=0.0004, rug=(0.08, 0.2))
preto = material('base', (0.015, 0.015, 0.017), 0.35)
relevo(preto, escala=500, forca=0.05, distancia=0.0005)
cilindro('base', (0, 0, 0.012), 0.07, 0.024, preto, 0.008, lados=96)
cilindro('haste', (0, 0, 0.09), 0.008, 0.14, cromo, 0.001, lados=32)
bpy.ops.mesh.primitive_torus_add(major_radius=0.042, minor_radius=0.005, location=(0, 0, 0.2), rotation=(0, math.radians(90), 0), major_segments=96, minor_segments=16)
dar(suave(bpy.context.object), cromo)
caixa('chave', (0.022, -0.05, 0.026), (0.016, 0.02, 0.008), cromo, 0.002)

# Cápsula em forma de pílula, com a grade em losangos.
grade = material('grade', (0.75, 0.75, 0.77), 0.25, metal=1.0)
t = grade.node_tree
tijolo = t.nodes.new('ShaderNodeTexBrick')
tijolo.inputs['Scale'].default_value = 1.0
tijolo.inputs['Brick Width'].default_value = 0.004
tijolo.inputs['Row Height'].default_value = 0.004
tijolo.inputs['Mortar Size'].default_value = 0.0008
tijolo.inputs['Color1'].default_value = (0.02, 0.02, 0.02, 1)
tijolo.inputs['Color2'].default_value = (0.02, 0.02, 0.02, 1)
tijolo.inputs['Mortar'].default_value = (0.8, 0.8, 0.82, 1)
coord = t.nodes.new('ShaderNodeTexCoord')
gira = t.nodes.new('ShaderNodeMapping')
gira.inputs['Rotation'].default_value = (math.radians(90), 0, math.radians(45))
t.links.new(coord.outputs['Object'], gira.inputs['Vector'])
t.links.new(gira.outputs['Vector'], tijolo.inputs['Vector'])
b = no(grade, 'BSDF_PRINCIPLED')
t.links.new(tijolo.outputs['Color'], b.inputs['Base Color'])
t.links.new(tijolo.outputs['Fac'], b.inputs['Metallic'])
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.036, segments=64, ring_count=32, location=(0, 0, 0.2))
capsula = bpy.context.object
capsula.scale = (1.0, 1.0, 1.45)
dar(suave(capsula), grade)
bpy.ops.mesh.primitive_torus_add(major_radius=0.0362, minor_radius=0.003, location=(0, 0, 0.2), major_segments=96, minor_segments=12)
dar(suave(bpy.context.object), cromo)
for lado in (-1, 1):
    cilindro('parafuso', (lado * 0.043, 0, 0.2), 0.007, 0.01, cromo, 0.002, rot=(0, math.radians(90), 0), lados=24)
fio = bpy.data.curves.new('fio', 'CURVE')
fio.dimensions = '3D'
fio.bevel_depth = 0.004
sp = fio.splines.new('BEZIER')
sp.bezier_points.add(2)
for p_, c in zip(sp.bezier_points, ((0, 0.06, 0.012), (0.08, 0.2, 0.004), (0.25, 0.35, 0.004))):
    p_.co = c
    p_.handle_left_type = p_.handle_right_type = 'AUTO'
o = bpy.data.objects.new('fio', fio)
bpy.context.collection.objects.link(o)
fio.materials.append(preto)

# O rádio ao fundo: caixa de madeira com o mostrador âmbar aceso.
caixa('radio', (0.05, 0.55, 0.14), (0.7, 0.3, 0.28), material('radio', (0.05, 0.028, 0.016), 0.5), 0.01)
m = bpy.data.materials.new('mostrador')
m.use_nodes = True
mb = no(m, 'BSDF_PRINCIPLED')
mb.inputs['Base Color'].default_value = (0.1, 0.05, 0.01, 1)
mb.inputs['Emission Color'].default_value = (1.0, 0.55, 0.15, 1)
mb.inputs['Emission Strength'].default_value = 4.0
caixa('mostrador', (0.12, 0.399, 0.19), (0.3, 0.004, 0.08), m)
for x in (-0.18, -0.08):
    cilindro('botao_radio', (x, 0.395, 0.1), 0.025, 0.02, preto, 0.003, rot=(math.radians(90), 0, 0), lados=32)

luz('AREA', (-0.6, -0.5, 0.7), 22, (1.0, 0.85, 0.65), alvo=(0, 0, 0.15), tamanho=0.6)
luz('AREA', (0.6, -0.4, 0.4), 6, (0.75, 0.85, 1.0), alvo=(0, 0, 0.15), tamanho=0.8, nome='rebote')
camera((0.16, -0.42, 0.25), (0.0, 0.0, 0.16), lente=55, foco=0.45, f=2.0)
renderizar()
