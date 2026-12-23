# Foto "mapa_dos_postos.png": mapa impresso, preso com tachinhas no quadro de cortiça da estação.
# A impressão é mapa-impresso.svg (renderizada pelo fotos.mjs e passada em TINTA). A câmera fica de frente
# para o quadro, com o norte para cima, para as direções do mapa continuarem certas.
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
fundo((0.05, 0.05, 0.06), 0.2)

# Quadro de cortiça: cor manchada e grão fino no relevo.
cortica = bpy.data.materials.new('cortica')
cortica.use_nodes = True
t = cortica.node_tree
b = no(cortica, 'BSDF_PRINCIPLED')
b.inputs['Roughness'].default_value = 0.9
coord = t.nodes.new('ShaderNodeTexCoord')
manchas = t.nodes.new('ShaderNodeTexNoise')
manchas.inputs['Scale'].default_value = 60.0
manchas.inputs['Detail'].default_value = 6.0
t.links.new(coord.outputs['Object'], manchas.inputs['Vector'])
grao = t.nodes.new('ShaderNodeTexNoise')
grao.inputs['Scale'].default_value = 450.0
grao.inputs['Detail'].default_value = 4.0
grao.inputs['Roughness'].default_value = 0.75
t.links.new(coord.outputs['Object'], grao.inputs['Vector'])
soma = t.nodes.new('ShaderNodeMix')
soma.data_type = 'FLOAT'
soma.inputs['Factor'].default_value = 0.7
t.links.new(manchas.outputs['Fac'], soma.inputs['A'])
t.links.new(grao.outputs['Fac'], soma.inputs['B'])
rampa = t.nodes.new('ShaderNodeValToRGB')
rampa.color_ramp.elements[0].color = (0.16, 0.08, 0.03, 1)
rampa.color_ramp.elements[1].color = (0.52, 0.33, 0.16, 1)
# O ruído fica quase todo perto de 0,5: aperta a rampa para o grão aparecer.
rampa.color_ramp.elements[0].position = 0.38
rampa.color_ramp.elements[1].position = 0.62
t.links.new(soma.outputs['Result'], rampa.inputs['Fac'])
t.links.new(rampa.outputs['Color'], b.inputs['Base Color'])
bump = t.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.6
bump.inputs['Distance'].default_value = 0.0006
t.links.new(grao.outputs['Fac'], bump.inputs['Height'])
t.links.new(bump.outputs['Normal'], b.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=1.2, location=(0, 0, 0))
dar(bpy.context.object, cortica)

# Folha A4 deitada com o mapa impresso e margem branca, onde ficam as tachinhas; o papel faz uma barriga leve entre as tachinhas.
W, H = 0.297, 0.211
papel = bpy.data.materials.new('mapa')
papel.use_nodes = True
t = papel.node_tree
b = no(papel, 'BSDF_PRINCIPLED')
b.inputs['Roughness'].default_value = 0.8
img = t.nodes.new('ShaderNodeTexImage')
img.image = bpy.data.images.load(TINTA)
img.interpolation = 'Cubic'
fibra = t.nodes.new('ShaderNodeTexNoise')
fibra.inputs['Scale'].default_value = 800.0
fibra.inputs['Detail'].default_value = 10.0
tom = t.nodes.new('ShaderNodeValToRGB')
tom.color_ramp.elements[0].color = (0.93, 0.93, 0.92, 1)
tom.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1)
t.links.new(fibra.outputs['Fac'], tom.inputs['Fac'])
mult = t.nodes.new('ShaderNodeMix')
mult.data_type = 'RGBA'
mult.blend_type = 'MULTIPLY'
mult.inputs['Factor'].default_value = 1.0
t.links.new(img.outputs['Color'], mult.inputs['A'])
t.links.new(tom.outputs['Color'], mult.inputs['B'])
t.links.new(mult.outputs['Result'], b.inputs['Base Color'])
bump = t.nodes.new('ShaderNodeBump')
bump.inputs['Strength'].default_value = 0.04
bump.inputs['Distance'].default_value = 0.0003
t.links.new(fibra.outputs['Fac'], bump.inputs['Height'])
t.links.new(bump.outputs['Normal'], b.inputs['Normal'])

bpy.ops.mesh.primitive_grid_add(x_subdivisions=150, y_subdivisions=105, size=1, location=(0, 0, 0.0012))
folha = bpy.context.object
folha.scale = (W, H, 1)
bpy.ops.object.transform_apply(scale=True)
PINOS = [(-W / 2 + 0.0045, H / 2 - 0.0045), (W / 2 - 0.0045, H / 2 - 0.0045), (-W / 2 + 0.0045, -H / 2 + 0.0045), (W / 2 - 0.0045, -H / 2 + 0.0045)]
bm = bmesh.new()
bm.from_mesh(folha.data)
for v in bm.verts:
    x, y = v.co.x / W + 0.5, v.co.y / H + 0.5
    # Barriga no meio, presa nos cantos, e a borda de baixo descolando um pouco do quadro.
    barriga = math.sin(math.pi * x) * math.sin(math.pi * y)
    solta = max(0.0, 0.12 - y) / 0.12 * math.sin(math.pi * x)
    v.co.z += 0.0035 * barriga + 0.004 * solta ** 2 + 0.0003 * math.sin(x * 9.0) * math.sin(y * 7.0)
bm.to_mesh(folha.data)
bm.free()
dar(suave(folha), papel)

# Tachinhas: cabeça de plástico com aba e pino de metal.
metal = material('pino', (0.75, 0.75, 0.76), 0.25, 1.0)
cores = [(0.55, 0.04, 0.03), (0.05, 0.16, 0.45), (0.06, 0.32, 0.10), (0.55, 0.04, 0.03)]
for (x, y), cor in zip(PINOS, cores):
    plast = material('tachinha', cor, 0.3, 0.0, Coat_Weight=0.6)
    cilindro('aba', (x, y, 0.0028), 0.0055, 0.0018, plast, 0.0006)
    cilindro('cabo', (x, y, 0.0068), 0.0032, 0.0065, plast, 0.0005)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0042, location=(x, y, 0.0105))
    bpy.context.object.scale = (1, 1, 0.55)
    dar(suave(bpy.context.object), plast)
    cilindro('pino', (x, y, 0.0012), 0.0006, 0.003, metal)

# Um bilhete amarelo, sem nada escrito, preso no canto do quadro, meio fora do quadro da foto.
nota = material('bilhete', (0.85, 0.70, 0.18), 0.75)
caixa('bilhete', (0.178, -0.128, 0.0004), (0.076, 0.076, 0.0003), nota, rot=(0, 0, math.radians(-8)))

# Luz da janela vinda do alto, à esquerda, e uma luz fria e fraca de preenchimento.
luz('AREA', (-0.35, 0.35, 0.55), 7.0, (1.0, 0.93, 0.82), alvo=(0, 0, 0), tamanho=0.5, nome='janela')
luz('AREA', (0.4, -0.3, 0.6), 1.2, (0.75, 0.82, 1.0), alvo=(0, 0, 0), tamanho=0.9, nome='sala')

camera((0.0, -0.035, 0.5), (0.0, 0.0, 0.0), lente=50, foco=0.501, f=8.0)
renderizar()
