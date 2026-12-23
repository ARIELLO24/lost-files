# Perfil de Otávio: o anemômetro da estação, de baixo para cima, contra o céu da serra.
# Coordenador usa foto do equipamento, não do rosto.
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comum import *  # noqa: E402,F403

s = limpar()
s.view_settings.exposure = -0.3

# Céu calculado, sol de lado: o metal ganha brilho e as conchas, sombra.
w = s.world
w.use_nodes = True
ceu = w.node_tree.nodes.new('ShaderNodeTexSky')
tipos = [i.identifier for i in ceu.bl_rna.properties['sky_type'].enum_items]
ceu.sky_type = next(t for t in ('MULTIPLE_SCATTERING', 'NISHITA', 'SINGLE_SCATTERING') if t in tipos)
ceu.sun_elevation = math.radians(48)
ceu.sun_rotation = math.radians(120)
for nome, valor in (('air_density', 1.0), ('dust_density', 0.6), ('sun_disc', False)):
    if hasattr(ceu, nome):
        setattr(ceu, nome, valor)
bg = no(w, 'BACKGROUND')
w.node_tree.links.new(ceu.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.16
sol = luz('SUN', (0, 0, 10), 4.0, (1.0, 0.93, 0.82), tamanho=1.0, nome='sol')
sol.location = (6, -4, 6)
olhar(sol, (0, 0, 0))

# Nuvens: planos altos com ruído recortando a transparência.
nuvem = bpy.data.materials.new('nuvem')
nuvem.use_nodes = True
t = nuvem.node_tree
for n in list(t.nodes):
    if n.type != 'OUTPUT_MATERIAL':
        t.nodes.remove(n)
saida = no(nuvem, 'OUTPUT_MATERIAL')
coord = t.nodes.new('ShaderNodeTexCoord')
ruido = t.nodes.new('ShaderNodeTexNoise')
ruido.inputs['Scale'].default_value = 0.09
ruido.inputs['Detail'].default_value = 8
ruido.inputs['Roughness'].default_value = 0.6
t.links.new(coord.outputs['Object'], ruido.inputs['Vector'])
rampa = t.nodes.new('ShaderNodeValToRGB')
rampa.color_ramp.elements[0].position = 0.5
rampa.color_ramp.elements[1].position = 0.68
t.links.new(ruido.outputs['Fac'], rampa.inputs['Fac'])
branco = t.nodes.new('ShaderNodeBsdfDiffuse')
branco.inputs['Color'].default_value = (0.95, 0.95, 0.97, 1)
emite = t.nodes.new('ShaderNodeEmission')
emite.inputs['Color'].default_value = (0.9, 0.92, 0.96, 1)
emite.inputs['Strength'].default_value = 0.5
soma = t.nodes.new('ShaderNodeAddShader')
t.links.new(branco.outputs[0], soma.inputs[0])
t.links.new(emite.outputs[0], soma.inputs[1])
vazio = t.nodes.new('ShaderNodeBsdfTransparent')
mix = t.nodes.new('ShaderNodeMixShader')
t.links.new(rampa.outputs['Color'], mix.inputs[0])
t.links.new(vazio.outputs[0], mix.inputs[1])
t.links.new(soma.outputs[0], mix.inputs[2])
t.links.new(mix.outputs[0], saida.inputs['Surface'])
bpy.ops.mesh.primitive_plane_add(size=80, location=(4, 30, 12), rotation=(math.radians(75), 0, 0))
dar(bpy.context.object, nuvem)

# Topo do mastro: tubo galvanizado, cubo, três braços com conchas e o cata-vento numa travessa abaixo.
galv = material('galvanizado', (0.5, 0.5, 0.49), 0.42, metal=1.0)
relevo(galv, escala=80, forca=0.06, distancia=0.001, variar_cor=0.15)
cilindro('mastro', (0, 0, -0.6), 0.03, 1.4, galv, lados=48)
cilindro('cubo', (0, 0, 0.13), 0.028, 0.07, galv, 0.003, lados=48)
cilindro('tampa', (0, 0, 0.175), 0.018, 0.025, galv, 0.003, lados=48)
plastico = material('conchas', (0.86, 0.86, 0.83), 0.35)
relevo(plastico, escala=120, forca=0.04, distancia=0.0008, rug=(0.3, 0.45))
for k in range(3):
    a = math.radians(20 + k * 120)
    bx, by = 0.19 * math.cos(a), 0.19 * math.sin(a)
    caixa('braco', (bx / 2, by / 2, 0.15), (0.38, 0.009, 0.009), galv, rot=(0, 0, a))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.055, location=(bx, by, 0.15), segments=48, ring_count=24)
    conc = bpy.context.object
    # Meia esfera oca: as conchas abertas para o vento.
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(conc.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > 0.0001], context='VERTS')
    bm.to_mesh(conc.data)
    bm.free()
    conc.rotation_euler = (0, 0, a + math.radians(90))
    conc.modifiers.new('casca', 'SOLIDIFY').thickness = 0.003
    dar(suave(conc), plastico)
caixa('travessa', (0, 0, -0.3), (0.9, 0.022, 0.022), galv)
cilindro('cata_eixo', (0.42, 0, -0.22), 0.01, 0.2, galv, lados=24)
caixa('cata_vento', (0.42, 0.13, -0.15), (0.006, 0.28, 0.11), galv)
caixa('contrapeso', (0.42, -0.11, -0.15), (0.03, 0.06, 0.03), galv, 0.004)
caixa('caixa_sensor', (0.0, -0.05, -0.75), (0.16, 0.1, 0.22), material('caixa', (0.8, 0.8, 0.76), 0.5), 0.01)

camera((-0.42, -0.78, -0.32), (0.03, 0, 0.1), lente=50, foco=0.85, f=4.0)
renderizar()
