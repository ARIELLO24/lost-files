# Foto "caderno_de_campo.jpg": caderno de espiral aberto na mesa, à noite, sob a luz do abajur.
# A página usa a tinta de caderno-tinta.svg (renderizada pelo fotos.mjs e passada em TINTA), para a letra seguir legível.
import math
import os
import sys

import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

TINTA = os.environ.get('TINTA')
if not TINTA:
    raise SystemExit('Falta TINTA: rode pelo scripts/art/fotos.mjs')

limpar()
fundo((0.05, 0.06, 0.08), 0.25)

# Mesa de madeira escura, com veios.
madeira = bpy.data.materials.new('madeira')
madeira.use_nodes = True
t = madeira.node_tree
b = no(madeira, 'BSDF_PRINCIPLED')
b.inputs['Roughness'].default_value = 0.55
coord = t.nodes.new('ShaderNodeTexCoord')
mapa = t.nodes.new('ShaderNodeMapping')
mapa.inputs['Scale'].default_value = (1.0, 0.25, 1.0)
t.links.new(coord.outputs['Object'], mapa.inputs['Vector'])
onda = t.nodes.new('ShaderNodeTexWave')
onda.wave_type = 'RINGS'
onda.rings_direction = 'Y'
onda.inputs['Scale'].default_value = 9.0
onda.inputs['Distortion'].default_value = 3.5
onda.inputs['Detail'].default_value = 3.0
onda.inputs['Detail Scale'].default_value = 1.5
mapa.inputs['Location'].default_value = (0.0, 0.0, -0.9)
t.links.new(mapa.outputs['Vector'], onda.inputs['Vector'])
rampa = t.nodes.new('ShaderNodeValToRGB')
rampa.color_ramp.elements[0].color = (0.035, 0.017, 0.008, 1)
rampa.color_ramp.elements[1].color = (0.17, 0.09, 0.045, 1)
rampa.color_ramp.elements.new(0.55).color = (0.10, 0.05, 0.022, 1)
# Veio fino: ruído bem esticado ao longo da tábua, somado às faixas largas.
mapa_veio = t.nodes.new('ShaderNodeMapping')
mapa_veio.inputs['Scale'].default_value = (2.0, 140.0, 2.0)
t.links.new(coord.outputs['Object'], mapa_veio.inputs['Vector'])
veio = t.nodes.new('ShaderNodeTexNoise')
veio.inputs['Scale'].default_value = 3.0
veio.inputs['Detail'].default_value = 8.0
veio.inputs['Roughness'].default_value = 0.6
t.links.new(mapa_veio.outputs['Vector'], veio.inputs['Vector'])
soma = t.nodes.new('ShaderNodeMix')
soma.data_type = 'FLOAT'
soma.inputs['Factor'].default_value = 0.45
t.links.new(onda.outputs['Fac'], soma.inputs['A'])
t.links.new(veio.outputs['Fac'], soma.inputs['B'])
t.links.new(soma.outputs['Result'], rampa.inputs['Fac'])
t.links.new(rampa.outputs['Color'], b.inputs['Base Color'])
bump = t.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.08
bump.inputs['Distance'].default_value = 0.002
t.links.new(soma.outputs['Result'], bump.inputs['Height'])
t.links.new(bump.outputs['Normal'], b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=1.6, location=(0, 0, 0))
dar(bpy.context.object, madeira)

# Caderno: capa de papelão, maço de folhas e a página de cima com a tinta.
W, H = 0.218, 0.1464
U = W / 545  # metros por unidade do SVG
capa = material('capa', (0.30, 0.19, 0.11), 0.75)
relevo(capa, escala=600, forca=0.06, distancia=0.0005, variar_cor=0.05)
caixa('capa', (0.001, 0, 0.00075), (W + 0.008, H + 0.008, 0.0015), capa, 0.0006)
borda = material('folhas', (0.86, 0.84, 0.77), 0.85)
relevo(borda, escala=3000, forca=0.05, distancia=0.0002)
caixa('folhas', (0, 0, 0.0045), (W - 0.0008, H - 0.0008, 0.006), borda, 0.0004)

papel = bpy.data.materials.new('pagina')
papel.use_nodes = True
t = papel.node_tree
b = no(papel, 'BSDF_PRINCIPLED')
b.inputs['Roughness'].default_value = 0.82
img = t.nodes.new('ShaderNodeTexImage')
img.image = bpy.data.images.load(TINTA)
img.interpolation = 'Cubic'
fibra = t.nodes.new('ShaderNodeTexNoise')
fibra.inputs['Scale'].default_value = 900.0
fibra.inputs['Detail'].default_value = 10.0
cor_papel = t.nodes.new('ShaderNodeValToRGB')
cor_papel.color_ramp.elements[0].color = (0.84, 0.81, 0.71, 1)
cor_papel.color_ramp.elements[1].color = (0.92, 0.90, 0.81, 1)
t.links.new(fibra.outputs['Fac'], cor_papel.inputs['Fac'])
mix = t.nodes.new('ShaderNodeMix')
mix.data_type = 'RGBA'
t.links.new(img.outputs['Alpha'], mix.inputs['Factor'])
t.links.new(cor_papel.outputs['Color'], mix.inputs['A'])
t.links.new(img.outputs['Color'], mix.inputs['B'])
t.links.new(mix.outputs['Result'], b.inputs['Base Color'])
bump = t.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.05
bump.inputs['Distance'].default_value = 0.0003
t.links.new(fibra.outputs['Fac'], bump.inputs['Height'])
t.links.new(bump.outputs['Normal'], b.inputs['Normal'])

bpy.ops.mesh.primitive_grid_add(x_subdivisions=120, y_subdivisions=80, size=1, location=(0, 0, 0.0081))
pagina = bpy.context.object
pagina.scale = (W, H, 1)
bpy.ops.object.transform_apply(scale=True)
# A folha não fica chapada: ondula de leve e o canto de baixo, à direita, levanta um pouco.
bm = bmesh.new()
bm.from_mesh(pagina.data)
for v in bm.verts:
    x, y = v.co.x / W + 0.5, v.co.y / H + 0.5
    canto = max(0.0, x - 0.72) / 0.28 * max(0.0, 0.35 - y) / 0.35
    v.co.z += 0.0004 * math.sin(x * 5.0 + 0.6) * math.sin(y * 3.0) + 0.006 * canto ** 2
bm.to_mesh(pagina.data)
bm.free()
dar(suave(pagina), papel)

# Espiral: um anel de arame por furo, passando pelo furo e dando a volta na borda esquerda.
arame = material('arame', (0.72, 0.72, 0.74), 0.28, 1.0)
X_FURO = -W / 2 + 11 * U
R = 0.0058
for i in range(14):
    y = H / 2 - (15 + 26 * i) * U
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=0.00075, major_segments=48, minor_segments=12,
                                     location=(X_FURO - 0.0048, y, 0.0044), rotation=(math.radians(90), math.radians(-6), 0))
    dar(suave(bpy.context.object), arame)

# Lápis amarelo de seis faces, apontado, ao lado do caderno.
tinta_lapis = material('lapis', (0.85, 0.58, 0.06), 0.4)
lapis = bpy.data.objects.new('lapis', None)
bpy.context.collection.objects.link(lapis)
cilindro('corpo', (0, 0, 0), 0.0037, 0.15, tinta_lapis, 0.0004, rot=(0, math.radians(90), 0), lados=6).parent = lapis
ponta = material('ponta', (0.78, 0.6, 0.42), 0.7)
bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.0036, radius2=0.0007, depth=0.018, location=(0.084, 0, 0), rotation=(0, math.radians(90), 0))
dar(suave(bpy.context.object), ponta)
bpy.context.object.parent = lapis
grafite = material('grafite', (0.05, 0.05, 0.055), 0.35, 0.4)
bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.0008, radius2=0.0001, depth=0.004, location=(0.0948, 0, 0), rotation=(0, math.radians(90), 0))
dar(bpy.context.object, grafite)
bpy.context.object.parent = lapis
metal = material('virola', (0.75, 0.73, 0.68), 0.3, 1.0)
cilindro('virola', (-0.079, 0, 0), 0.0039, 0.009, metal, 0.0003, rot=(0, math.radians(90), 0)).parent = lapis
borracha = material('borracha', (0.80, 0.42, 0.42), 0.7)
cilindro('borracha', (-0.087, 0, 0), 0.0037, 0.008, borracha, 0.0012, rot=(0, math.radians(90), 0)).parent = lapis
lapis.location = (0.135, -0.035, 0.0037)
lapis.rotation_euler = (0, 0, math.radians(102))

# Abajur quente vindo de cima, à esquerda; o resto da sala no escuro.
luz('AREA', (-0.32, 0.22, 0.42), 6.0, (1.0, 0.80, 0.58), alvo=(0.02, 0.0, 0.0), tamanho=0.18, nome='abajur')
luz('AREA', (0.4, -0.5, 0.5), 0.9, (0.65, 0.75, 1.0), alvo=(0, 0, 0), tamanho=0.8, nome='janela')

camera((0.006, -0.16, 0.43), (0.006, 0.004, 0.0), lente=50, foco=0.455, f=5.6)
renderizar()
