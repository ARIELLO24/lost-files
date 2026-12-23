# Foto "vista_da_janela.jpg": de manhã cedo, a caneca de café no peitoril e a serra coberta de neblina
# lá fora, vista de dentro da estação. Sem pista: é só uma foto de quem mora lá em cima.
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403
from mathutils import Vector, noise  # noqa: E402

random.seed(5)
s = limpar()
s.view_settings.exposure = -0.2
s.cycles.volume_bounces = 1

# Céu de manhã: claro, um pouco quente perto do horizonte.
w = s.world
w.use_nodes = True
ceu = w.node_tree.nodes.new('ShaderNodeTexSky')
tipos = [i.identifier for i in ceu.bl_rna.properties['sky_type'].enum_items]
ceu.sky_type = next(t for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if t in tipos)
ceu.sun_elevation = math.radians(9)
ceu.sun_rotation = math.radians(70)
for nome, valor in (('air_density', 1.6), ('dust_density', 4.0), ('sun_disc', False)):
    if hasattr(ceu, nome):
        setattr(ceu, nome, valor)
bg = no(w, 'BACKGROUND')
w.node_tree.links.new(ceu.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.35
sol = luz('SUN', (0, 0, 10), 3.0, (1.0, 0.8, 0.6), tamanho=2.0, nome='sol')
sol.rotation_euler = (math.radians(78), 0, math.radians(200))

# Lá fora: camadas de serra arredondada, cobertas de mata; a neblina deitada nos vales e o ar apagando a distância.
NEBLINA = (0.74, 0.75, 0.77)


def mata_material(nome, vale_de=-5, vale_ate=-55):
    m = material(nome, (0.05, 0.08, 0.035), 0.9)
    t = m.node_tree
    N, L = t.nodes, t.links
    b = no(m, 'BSDF_PRINCIPLED')
    coord = N.new('ShaderNodeTexCoord')
    mancha = N.new('ShaderNodeTexNoise')
    mancha.inputs['Scale'].default_value = 0.02
    mancha.inputs['Detail'].default_value = 6
    L.new(coord.outputs['Object'], mancha.inputs['Vector'])
    campo = N.new('ShaderNodeValToRGB')
    campo.color_ramp.elements[0].position = 0.42
    campo.color_ramp.elements[0].color = (0.03, 0.05, 0.022, 1)
    campo.color_ramp.elements[1].position = 0.62
    campo.color_ramp.elements[1].color = (0.11, 0.14, 0.06, 1)
    L.new(mancha.outputs['Fac'], campo.inputs['Fac'])
    copa = N.new('ShaderNodeTexNoise')
    copa.inputs['Scale'].default_value = 0.4
    L.new(coord.outputs['Object'], copa.inputs['Vector'])
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.5
    bump.inputs['Distance'].default_value = 2.0
    L.new(copa.outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], b.inputs['Normal'])
    # Névoa de vale: quanto mais baixo o ponto, mais branco; mais o ar da distância.
    geo = N.new('ShaderNodeNewGeometry')
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(geo.outputs['Position'], sep.inputs[0])
    vale = N.new('ShaderNodeMapRange')
    vale.inputs['From Min'].default_value = vale_de
    vale.inputs['From Max'].default_value = vale_ate
    L.new(sep.outputs['Z'], vale.inputs['Value'])
    vale.inputs['To Max'].default_value = 0.8
    cam = N.new('ShaderNodeCameraData')
    longe = N.new('ShaderNodeMapRange')
    longe.inputs['From Min'].default_value = 100
    longe.inputs['From Max'].default_value = 1400
    longe.inputs['To Max'].default_value = 0.85
    L.new(cam.outputs['View Distance'], longe.inputs['Value'])
    soma = N.new('ShaderNodeMath')
    soma.operation = 'ADD'
    soma.use_clamp = True
    L.new(vale.outputs['Result'], soma.inputs[0])
    L.new(longe.outputs['Result'], soma.inputs[1])
    mix = N.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    L.new(soma.outputs[0], mix.inputs[0])
    L.new(campo.outputs['Color'], mix.inputs[6])
    mix.inputs[7].default_value = (*NEBLINA, 1)
    L.new(mix.outputs[2], b.inputs['Base Color'])
    b.inputs['Emission Color'].default_value = (*NEBLINA, 1)
    brilho = N.new('ShaderNodeMath')
    brilho.operation = 'MULTIPLY'
    brilho.inputs[1].default_value = 0.22
    L.new(soma.outputs[0], brilho.inputs[0])
    L.new(brilho.outputs[0], b.inputs['Emission Strength'])
    return m


def serra(nome, y, largura, amp, base, semente):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=360, y_subdivisions=60, size=1)
    o = bpy.context.object
    o.name = nome
    for v in o.data.vertices:
        px = v.co.x * largura
        py = y + v.co.y * largura * 0.3
        q = Vector((px * 0.0035 + semente, py * 0.0035, semente))
        r = 0.75 * (noise.fractal(q, 1.0, 2.0, 5) + 0.6) + 0.25 * noise.ridged_multi_fractal(q * 0.8, 1.0, 2.0, 4, 1.0, 1.6)
        frente = min(1.0, max(0.0, (v.co.y + 0.5) * 2.5))
        frente = frente * frente * (3 - 2 * frente)
        v.co = (px, py, base + amp * max(0.0, r) * frente)
    for p in o.data.polygons:
        p.use_smooth = True
    return dar(o, mata_material(nome))


for i, (y, larg, amp, base) in enumerate(((260, 1300, 95, -45), (520, 2200, 150, -70), (950, 3800, 240, -110))):
    serra(f'serra{i}', y, larg, amp, base, 2.7 + i * 5.1)
# A encosta logo abaixo da estação, descendo até sumir na neblina do vale.
bpy.ops.mesh.primitive_grid_add(x_subdivisions=200, y_subdivisions=120, size=1)
encosta = bpy.context.object
for v in encosta.data.vertices:
    px = v.co.x * 600
    py = 3 + (v.co.y + 0.5) * 400
    q = Vector((px * 0.02, py * 0.02, 1.3))
    v.co = (px, py, -1.2 - 0.32 * py + 2.5 * noise.fractal(q, 1.0, 2.0, 4))
for p in encosta.data.polygons:
    p.use_smooth = True
dar(encosta, mata_material('encosta', -30, -110))

# A parede da sala, com o vão da janela.
parede = material('parede', (0.42, 0.38, 0.33), 0.85)
relevo(parede, escala=30, forca=0.08, distancia=0.004, variar_cor=0.08)
VX, VZ, VL, VA = 0.0, 1.35, 1.2, 1.05  # centro e tamanho do vão
for nome, c, d in (('esq', (VX - VL / 2 - 0.75, 0, VZ), (1.5, 0.2, 3)), ('dir', (VX + VL / 2 + 0.75, 0, VZ), (1.5, 0.2, 3)),
                   ('cima', (VX, 0, VZ + VA / 2 + 0.75), (VL, 0.2, 1.5)), ('baixo', (VX, 0, VZ - VA / 2 - 0.75), (VL, 0.2, 1.5))):
    caixa('parede_' + nome, c, d, parede)

# Caixilho de madeira pintada de branco e o peitoril largo.
tinta = material('caixilho', (0.82, 0.8, 0.75), 0.45)
relevo(tinta, escala=50, forca=0.06, distancia=0.002, variar_cor=0.06)
E = 0.05
for nome, c, d in (('topo', (VX, 0.02, VZ + VA / 2 - E / 2), (VL, 0.08, E)), ('pe', (VX, 0.02, VZ - VA / 2 + E / 2), (VL, 0.08, E)),
                   ('l', (VX - VL / 2 + E / 2, 0.02, VZ), (E, 0.08, VA - 2 * E)), ('r', (VX + VL / 2 - E / 2, 0.02, VZ), (E, 0.08, VA - 2 * E)),
                   ('meio_v', (VX, 0.02, VZ), (0.035, 0.055, VA - 2 * E)), ('meio_h', (VX, 0.02, VZ + 0.05), (VL, 0.06, 0.03))):
    caixa('caixilho_' + nome, c, d, tinta)
# Sem vidro modelado: o vidro fino em Cycles refletia a sala inteira por cima da paisagem.
madeira = material('peitoril', (0.32, 0.2, 0.11), 0.5)
relevo(madeira, escala=12, forca=0.15, distancia=0.003, variar_cor=0.35)
PZ = VZ - VA / 2
caixa('peitoril', (VX, -0.14, PZ - 0.015), (VL + 0.3, 0.4, 0.04), madeira, 0.006)

# A caneca: cerâmica esmaltada, café pela metade e a alça.
esmalte = material('caneca', (0.42, 0.08, 0.05), 0.22, Coat_Weight=0.6)
cx, cy, cz = VX - 0.3, -0.27, PZ + 0.0
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.042, depth=0.1, location=(cx, cy, cz + 0.05))
caneca = bpy.context.object
import bmesh  # noqa: E402
bm = bmesh.new()
bm.from_mesh(caneca.data)
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z > 0.9], context='FACES')
bm.to_mesh(caneca.data)
bm.free()
caneca.modifiers.new('parede', 'SOLIDIFY').thickness = 0.004
dar(suave(caneca, 0.001), esmalte)
cafe = material('cafe', (0.05, 0.025, 0.012), 0.08)
cilindro('cafe', (cx, cy, cz + 0.08), 0.038, 0.002, cafe, lados=64)
bpy.ops.mesh.primitive_torus_add(major_radius=0.026, minor_radius=0.0065, location=(cx + 0.045, cy, cz + 0.05), rotation=(math.radians(90), 0, 0))
dar(suave(bpy.context.object), esmalte)
# Um caderno fechado e os óculos esquecidos, para a cena ter dono.
capa = material('capa', (0.2, 0.25, 0.3), 0.6)
caixa('caderno', (VX + 0.25, -0.18, PZ + 0.006), (0.15, 0.21, 0.012), capa, 0.002, rot=(0, 0, math.radians(-12)))

# Luz de dentro: só o rebote da janela numa sala sem lâmpada acesa.
# A luz de rebote fica no vão da janela, mas a câmera não pode vê-la.
luz('AREA', (VX, -0.05, VZ), 7, (1.0, 0.92, 0.82), alvo=(VX, -2, PZ), tamanho=1.1, nome='janela').visible_camera = False
luz('AREA', (0.4, -2.5, 1.8), 0.8, (0.75, 0.8, 0.9), alvo=(VX, 0, PZ), tamanho=2.0, nome='sala')

cam = camera((-0.2, -1.15, PZ + 0.24), (0.02, 1.0, PZ + 0.5), lente=28, foco=0.92, f=3.5)
cam.data.clip_end = 8000
renderizar()
